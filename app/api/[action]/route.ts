import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { database, takeQuota } from '../../../lib/db';
import { intakeSchema, workloadSchema, models, tasks, quality } from '../../../lib/engine';
import { intakePrompt } from '../../../lib/prompt';

const fail = (error: string, status: number) => Response.json({error},{status});
const leadSchema = z.object({
  id:z.string().uuid(), email:z.string().trim().email().max(254), company:z.string().max(120),
  role:z.string().max(120), spend:z.enum(['','Under $500','$500 to $5,000','Over $5,000'])
});

async function readBody(request: Request) {
  const reader = request.body?.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let body = '';
  if (!reader) throw new Error('Missing body');
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) return JSON.parse(body+decoder.decode());
    size += chunk.value.length;
    if (size > 12000) {
      await reader.cancel();
      throw new Error('Body too large');
    }
    body += decoder.decode(chunk.value,{stream:true});
  }
}

export async function POST(request: Request, context: {params: Promise<{action:string}>}) {
  const {action} = await context.params;
  if (!['intake','report','lead'].includes(action)) return fail('Unknown endpoint.',404);
  let body: unknown;
  try { body = await readBody(request); } catch { return fail('Invalid or oversized request.',400); }
  const platformIp = request.headers.get('x-vercel-forwarded-for') ?? request.headers.get('x-forwarded-for');
  const ip = createHash('sha256').update(platformIp?.split(',').at(-1)?.trim() || 'local').digest('hex');
  try {
    if (action === 'intake') {
      const parsed = z.object({description:z.string().trim().min(10).max(2000)}).safeParse(body);
      if (!parsed.success) return fail('Enter a description of 10 to 2,000 characters.',400);
      if (!process.env.GROQ_API_KEY) return fail('AI intake is unavailable. Use the manual form below.',503);
      if (!(await takeQuota('intake:'+ip,5,3600000)) || !(await takeQuota('intake:global',190,86400000))) {
        return fail('AI intake limit reached. Use the manual form below.',429);
      }
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions',{
        method:'POST',headers:{Authorization:'Bearer '+process.env.GROQ_API_KEY,'Content-Type':'application/json'},
        signal:AbortSignal.timeout(12000),
        body:JSON.stringify({model:'openai/gpt-oss-20b',max_completion_tokens:3000,response_format:{type:'json_schema',json_schema:{name:'workload_intake',strict:true,schema:z.toJSONSchema(intakeSchema)}},
          messages:[{role:'system',content:intakePrompt+' '+JSON.stringify({models:models.filter(m=>!m.legacy).map(m=>m.id),tasks,quality})},
            {role:'user',content:parsed.data.description}]})
      });
      if (!response.ok) return fail('AI intake is unavailable. Use the manual form below.',502);
      const data = await response.json();
      const extracted = intakeSchema.parse(JSON.parse(data.choices[0].message.content));
      return Response.json(extracted);
    }
    if (action === 'report') {
      const lines = workloadSchema.safeParse(body);
      if (!lines.success) return fail('Check the workload fields.',400);
      if (!(await takeQuota('report:'+ip,30,3600000))) return fail('Report limit reached. Try again later.',429);
      const id = randomUUID();
      await (await database()).query('INSERT INTO reports VALUES ($1,$2)',[id,JSON.stringify(lines.data)]);
      return Response.json({id});
    }
    const lead = leadSchema.safeParse(body);
    if (!lead.success) return fail('Check the email and optional fields.',400);
    if (!(await takeQuota('lead:'+ip,5,3600000))) return fail('Email limit reached. Try again later.',429);
    const {id,email,company,role,spend} = lead.data;
    const db = await database();
    const saved = await db.query(
      'INSERT INTO leads SELECT id,$2,$3,$4,$5 FROM reports WHERE id=$1 ON CONFLICT (report,email) DO UPDATE SET company=$3,role=$4,spend=$5 RETURNING report',
      [id,email.toLowerCase(),company,role,spend]
    );
    if (!saved.rowCount) return fail('Report not found.',404);
    if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM || !process.env.APP_URL) {
      return Response.json({message:'Email saved. Report delivery is currently unavailable.'});
    }
    const sent = await fetch('https://api.resend.com/emails',{
      method:'POST',signal:AbortSignal.timeout(10000),
      headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json',
        'Idempotency-Key':createHash('sha256').update(id+email.toLowerCase()).digest('hex')},
      body:JSON.stringify({from:process.env.MAIL_FROM,to:[email],subject:'Your TokenLedger report',
        text:'View your LLM cost report: '+new URL('/report/'+id,process.env.APP_URL)})
    }).catch(() => undefined);
    return Response.json({message:sent?.ok ? 'Report link sent.' : 'Email saved. Delivery failed. Try again later.'});
  } catch {
    return action === 'intake' ? fail('AI intake failed. Use the manual form below.',502) : fail('Storage is unavailable. Try again later.',503);
  }
}
