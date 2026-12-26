import { z } from 'zod';

export const tasks = ['Chat', 'Classification / extraction', 'Summarisation', 'Code generation', 'RAG / Q&A', 'Agentic / multi-step'] as const;
export const quality = ['Cheapest that works', 'Good enough is fine', 'Must stay frontier'] as const;
type Model = { id: string; provider: string; tier: number; input: number; output: number; read?: number; write?: number; batch?: number; floor?: number; legacy?: boolean; context?: number };
export const sources = [
  ['OpenAI', 'https://openai.com/api/pricing/', 'https://platform.openai.com/docs/models/gpt-5.4'],
  ['Anthropic', 'https://platform.claude.com/docs/en/about-claude/pricing', 'https://platform.claude.com/docs/en/about-claude/models/overview'],
  ['Google', 'https://ai.google.dev/gemini-api/docs/pricing', 'https://ai.google.dev/gemini-api/docs/models'],
  ['Mistral', 'https://mistral.ai/pricing', 'https://docs.mistral.ai/getting-started/models/models_overview/'],
  ['DeepSeek', 'https://api-docs.deepseek.com/quick_start/pricing', 'https://api-docs.deepseek.com/quick_start/pricing'],
  ['Groq', 'https://groq.com/pricing', 'https://console.groq.com/docs/models'],
] as const;

const groups: [string, number, number, number?, number?, number?, number?][][] = [
  [['gpt-6.3-astra',8,40,.4,10,undefined,1024],['gpt-6.2-sol',2,10,.1,2.5,undefined,1024],['gpt-6.1-terra',1,5,.05,1.25,undefined,1024],['gpt-5.4',2.5,15,.25,2.5,.5,1024],['gpt-5.4-mini',.75,4.5,.075,.75,.5,1024],['gpt-5.4-nano',.2,1.25,.02,.2,.5,1024]],
  [['claude-opus-4-6',5,25,.5,6.25,.5,4096],['claude-sonnet-4-6',3,15,.3,3.75,.5,2048],['claude-haiku-4-5',1,5,.1,1.25,.5,4096]],
  [['gemini-4-carbon',4,20,.2,4,.5,4096],['gemini-4-neon',3,15,.15,3,.5,4096],['gemini-4-hydrogen',1.5,7.5,.075,1.5,.5,4096]],
  [['mistral-large-latest',.7,2,.07,.7],['mistral-medium-latest',.4,2],['mistral-small-latest',.15,.6]],
  [['deepseek-v4-pro',1.32,3.96,.044,1.32],['deepseek-flash',.3,1.2,.006,.3]],
  [['qwen/qwen3.8-27b',.8,4],['openai/gpt-oss-120b',.33,.71,.17,.33,undefined,1024],['openai/gpt-oss-20b',.17,.36,.09,.17,undefined,1024],['meta-llama/llama-4-maverick-17b-128e-instruct',.2,.6],['llama-3.3-70b-versatile',.59,.79],['llama-3.1-8b-instant',.05,.08]],
];
export const models: Model[] = groups.flatMap((group, index) => group.map(([id,input,output,read,write,batch,floor], rank) => ({
  id, provider:sources[index][0], tier:3-rank%3, input, output, read, write, batch, floor,
  legacy: index === 5 && rank >= 3, context: index === 5 ? 131072 : undefined,
})));
export const lineSchema = z.object({
  model: z.string().refine(id => models.some(model => model.id === id)),
  requests: z.number().int().min(1).max(1e9),
  input: z.number().int().min(1).max(200000),
  output: z.number().int().min(1).max(16000),
  task: z.enum(tasks),
  quality: z.enum(quality),
  prefix: z.number().min(0).max(100),
  batch: z.number().min(0).max(100),
}).strict();
export const workloadSchema = z.array(lineSchema).min(1).max(12);
export const inferredKeys = ['model','requests','input','output','task','quality','prefix','batch'] as const;
export const intakeSchema = z.object({
  lines: z.array(lineSchema.extend({ inferred: z.array(z.enum(inferredKeys)).max(8) })).min(1).max(12)
}).strict();
export type Line = z.infer<typeof lineSchema>;

export const tier = (m: Model, task: Line['task']) => {
  if ((task === 'Agentic / multi-step' || task === 'Code generation') && m.tier === 1) return 0;
  if (m.provider === 'Groq' && m.tier === 3) return 2;
  return m.tier;
};
const listCost = (l: Line, m: Model) => (l.input*m.input + l.output*m.output)*l.requests/1e6;

// The monthly cost of a whole workload on one model, and what each of that model's own discounts takes off the list price.
function price(line: Line, model: Model) {
  const list = listCost(line,model);
  const batchShare = model.batch ? line.batch/100 : 0;
  const batch = list*batchShare*(1-(model.batch ?? 1));
  const prefix = Math.floor(line.input*line.prefix/100);
  let caching = 0;
  if (model.read !== undefined && prefix >= (model.floor ?? 1)) {
    // Estimate one write and nine reads per ten eligible online requests.
    const cached = (model.write ?? model.input)*.1 + model.read*.9;
    caching = Math.max(0,model.input-cached)*prefix*line.requests*(1-batchShare)/1e6;
  }
  return {batch, caching, net:Math.max(0,list-batch-caching)};
}

export function calculate(lines: Line[]) {
  const rows = lines.map(line => {
    const current = models.find(model => model.id === line.model)!;
    const baseline = listCost(line,current);
    const stay = price(line,current);
    const required = quality.indexOf(line.quality)+1;
    // Models are compared after discounts. The lowest list price can cost more than staying put with caching or batch.
    const available = models.filter(m => !m.legacy && (!m.context || line.input + line.output <= m.context))
      .map(m => ({model:m, tier:tier(m,line.task), cost:price(line,m).net}))
      .sort((a,b) => a.cost-b.cost);
    const options = available.filter(option => option.tier >= required).slice(0,3);
    const replacement = options[0]?.cost < stay.net ? options[0] : {model:current, cost:stay.net};
    const small = available.find(option => option.tier === 1);
    const canRoute = !current.legacy && required === 2 && ['Chat', 'Classification / extraction', 'RAG / Q&A'].includes(line.task) && small && small.cost < stay.net;
    const routed = canRoute ? stay.net*.8 + small.cost*.2 : stay.net;
    const route = routed < replacement.cost;
    const optimized = route ? routed : replacement.cost;
    // Batch and caching are credited on the current model first. Switching or routing gets only what it adds on top.
    const levers = { downgrade:route ? 0 : stay.net-optimized, routing:route ? stay.net-optimized : 0, batch:stay.batch, caching:stay.caching };
    return {line, baseline, optimized, levers, options, recommended:route ? current.id+' + '+small!.model.id : replacement.model.id,
      reason:route ? 'Route 20% of requests to a smaller model as an easy-traffic scenario.' :
        replacement.model !== current ? 'This model has the lowest cost, after batch and caching discounts, among the options that meet your task tier.' :
        current.legacy ? 'This saved workload uses a legacy model. Compare the available options before migrating.' : 'The current model is already the lowest-cost eligible option or cheaper than the eligible alternatives.'};
  });
  const current = rows.reduce((sum,r) => sum+r.baseline,0);
  const optimized = rows.reduce((sum,r) => sum+r.optimized,0);
  return {rows,current,optimized,savings:current-optimized,annual:(current-optimized)*12,commitment:optimized*.2};
}
