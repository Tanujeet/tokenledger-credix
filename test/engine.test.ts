import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,intakeSchema,models,quality,tasks,tier,type Line} from '../lib/engine';
import {finalizeIntake} from '../lib/intake';

const line:Line={model:'gpt-5.4',requests:1000000,input:2000,output:500,task:'Chat',quality:'Must stay frontier',prefix:0,batch:0};
const row=(changes:Partial<Line>={})=>calculate([{...line,...changes}]).rows[0];

test('computes list spend from both token types',()=>assert.equal(row().baseline,12500));
test('keeps model choices within the quality floor',()=>assert.ok(row().options.every(option=>option.tier===3)));
test('switches to a cheaper tier for low-stakes work',()=>assert.ok(row({quality:'Cheapest that works'}).levers.downgrade>0));
test('does not cache prefixes below the threshold',()=>assert.equal(row({model:'gpt-5.4-nano',prefix:1}).levers.caching,0));
test('does not count batch tokens again as cache traffic',()=>{
  const full=row({model:'gpt-5.4-nano',prefix:100});
  const mixed=row({model:'gpt-5.4-nano',prefix:100,batch:50});
  assert.ok(full.levers.caching>0);
  assert.ok(mixed.levers.batch>0);
  assert.ok(Math.abs(mixed.levers.caching-full.levers.caching/2)<1e-8);
  assert.ok(Math.abs(mixed.baseline-mixed.optimized-Object.values(mixed.levers).reduce((a,b)=>a+b,0))<1e-8);
});
test('aggregates both workloads and keeps commitment separate',()=>{
  const report=calculate([line,line]);
  assert.equal(report.current,25000);
  assert.equal(report.annual,report.savings*12);
  assert.equal(report.commitment,report.optimized*.2);
});
test('accepts valid intake and identified inferences',()=>assert.ok(intakeSchema.safeParse({lines:[{...line,inferred:['output']}]}).success));
test('rejects invented model IDs and invalid percentages',()=>{
  assert.ok(!intakeSchema.safeParse({lines:[{...line,model:'invented',inferred:[]}]}).success);
  assert.ok(!intakeSchema.safeParse({lines:[{...line,batch:101,inferred:[]}]}).success);
});

test('keeps old reports readable and excludes retired or undersized Groq options',()=>{
  assert.equal(row({model:'llama-3.1-8b-instant'}).baseline,140);
  const long = row({input:180000,quality:'Cheapest that works'});
  assert.ok(long.options.every(option=>option.model.provider!=='Groq'));
  assert.ok(!long.recommended.includes('llama-3.1-8b-instant'));
});

test('intake request offers only current models with their size tier',async()=>{
  const {intakeRequest}=await import('../lib/prompt');
  const catalog=JSON.parse(intakeRequest('x').messages[0].content.split('\nCatalog: ')[1]);
  assert.ok(!catalog.models.some((model:{id:string})=>model.id==='llama-3.1-8b-instant'));
  assert.deepEqual(catalog.models.find((model:{id:string})=>model.id==='gemini-4-hydrogen'),{id:'gemini-4-hydrogen',provider:'Google',size:'small'});
});

const small:Line={...line,task:'Classification / extraction',quality:'Good enough is fine'};

test('marks only the intake fields the description does not state',()=>{
  const intake=(text:string,...lines:Line[])=>finalizeIntake(text,lines).lines.map(item=>item.inferred);
  assert.deepEqual(
    intake('gpt-5.4 for chat, 1.5 million requests a month, 2,000 tokens in and 500 out, 40% shared prefix, 20% nightly batch',{...line,requests:1500000,prefix:40,batch:20}),
    [['quality']]
  );
  const [bot]=intake('support bot, about 40k chats a month, long system prompt',{...line,requests:40000,prefix:50});
  assert.ok(!bot.includes('requests'));
  assert.ok(bot.includes('prefix')&&bot.includes('input')&&bot.includes('model'));
});
test('does not credit a number to the wrong field or workload',()=>{
  const inferred=(text:string,...lines:Line[])=>finalizeIntake(text,lines).lines.map(item=>item.inferred);
  // 2,000 is a token count here, so requests stay marked.
  assert.ok(inferred('prompts are 2,000 tokens',{...line,requests:2000})[0].includes('requests'));
  // The answer length is output, not input.
  const [reply]=inferred('answers are 500 tokens',{...line,input:500,output:500});
  assert.ok(reply.includes('input')&&!reply.includes('output'));
  // A booking takes 15 calls, so the number of bookings is not the number of requests. The other workload keeps its number.
  assert.deepEqual(
    inferred('15 tool calls per booking and 2,000 bookings a month, plus 300k messages a month to sort',{...line,requests:2000},{...line,requests:300000}).map(item=>item.includes('requests')),
    [true,false]
  );
  assert.ok(!inferred('300k calls per month',{...line,requests:300000})[0].includes('requests'));
  // Converted from a daily volume.
  assert.ok(inferred('100k requests per day',{...line,requests:3000000})[0].includes('requests'));
  // One mention, two workloads with the same volume.
  assert.ok(inferred('a bot with 40k chats and a tagger',{...line,requests:40000},{...small,requests:40000}).every(item=>item.includes('requests')));
});
test('corrects a model size only when the wording is unambiguous',()=>{
  const chosen=(text:string,...ids:string[])=>finalizeIntake(text,ids.map(model=>({...small,model}))).lines.map(item=>item.model);
  assert.deepEqual(chosen('2 million emails to Gemini Flash','gemini-4-neon'),['gemini-4-hydrogen']);
  assert.deepEqual(chosen('gemini 4 flash','gemini-4-hydrogen'),['gemini-4-hydrogen']);
  assert.deepEqual(chosen('opus for review, haiku for tags','claude-sonnet-4-6'),['claude-sonnet-4-6']);
  assert.deepEqual(chosen('claude for review, haiku for tags','claude-opus-4-6','claude-haiku-4-5'),['claude-opus-4-6','claude-haiku-4-5']);
  assert.deepEqual(chosen('Claude reviews every PR','gpt-5.4'),['claude-opus-4-6']);
  assert.deepEqual(chosen('move from Claude to Mistral','gpt-5.4'),['gpt-5.4']);
  assert.deepEqual(chosen('gemini-4-neon, we left gemini flash','gemini-4-neon'),['gemini-4-neon']);
});
test('maps model IDs the LLM made up onto the catalog',()=>{
  const chosen=(text:string,model:string)=>{
    const result=finalizeIntake(text,[{...small,model}]);
    assert.ok(intakeSchema.safeParse(result).success);
    return result.lines[0].model;
  };
  assert.equal(chosen('2 million emails to gemini flash','gemini-4-flash'),'gemini-4-hydrogen');
  assert.equal(chosen('a bot','claude-haiku-9'),'claude-haiku-4-5');
  assert.equal(chosen('a bot','something-else'),'gpt-6.3-astra');
  // DeepSeek has no small tier, so the closest current model is used.
  assert.equal(chosen('deepseek for tagging','gpt-5.4-nano'),'deepseek-flash');
});
test('retries intake once when the reply does not fit the schema, and not on other errors',async context=>{
  const {callIntake}=await import('../lib/prompt');
  const misfit=()=>Response.json({error:{code:'json_validate_failed'}},{status:400});
  const run=async(...replies:Response[])=>{
    const mock=context.mock.method(globalThis,'fetch',async()=>replies.shift()!);
    const {status}=await callIntake('a support bot',1000);
    const calls=mock.mock.callCount();
    mock.mock.restore();
    return [status,calls];
  };
  assert.deepEqual(await run(misfit(),Response.json({})),[200,2]);
  assert.deepEqual(await run(misfit(),misfit(),Response.json({})),[400,2]);
  assert.deepEqual(await run(Response.json({error:{code:'other'}},{status:400})),[400,1]);
  assert.deepEqual(await run(Response.json({},{status:429})),[429,1]);
});
test('names both models when it recommends routing',()=>{
  const names=new Set(models.map(model=>model.id));
  const routed=models.flatMap(model=>[0,90].map(prefix=>row({model:model.id,quality:'Good enough is fine',prefix}))).filter(item=>item.levers.routing>0);
  assert.ok(routed.length>0);
  assert.ok(routed.every(item=>item.recommended.split(' + ').length===2&&item.recommended.split(' + ').every(id=>names.has(id))));
});
test('never recommends a setup that costs more than another eligible one after discounts',()=>{
  // Lowest list price is openai/gpt-oss-120b, but deepseek-flash with its cached prefix costs less than half of that.
  const cached=row({model:'deepseek-flash',task:'Summarisation',quality:'Good enough is fine',requests:100000,input:500,output:50,prefix:90});
  assert.equal(cached.recommended,'deepseek-flash');
  assert.ok(Math.abs(cached.optimized-9.093)<1e-6);
  // The cost of a whole workload on one model, written out separately from the engine.
  const own=(item:Line,model:(typeof models)[number])=>{
    const batch=model.batch?item.batch/100:0;
    const prefix=Math.floor(item.input*item.prefix/100);
    const hit=model.read!==undefined&&prefix>=(model.floor??1)?prefix:0;
    const cachedPrice=(model.write??model.input)*.1+(model.read??0)*.9;
    const online=(item.input-hit)*model.input+hit*Math.min(model.input,cachedPrice)+item.output*model.output;
    const batched=(item.input*model.input+item.output*model.output)*(model.batch??1);
    return item.requests*(online*(1-batch)+batched*batch)/1e6;
  };
  for (const current of models) for (const level of quality) for (const task of tasks)
    for (const [input,output] of [[500,50],[2000,500],[20000,500]]) for (const prefix of [0,50,90]) for (const batch of [0,50,100]) {
      const item:Line={model:current.id,requests:100000,input,output,task,quality:level,prefix,batch};
      const [result]=calculate([item]).rows;
      const best=Math.min(own(item,current),...models
        .filter(model=>!model.legacy&&tier(model,task)>=quality.indexOf(level)+1&&(!model.context||input+output<=model.context))
        .map(model=>own(item,model)));
      const saved=Object.values(result.levers).reduce((a,b)=>a+b,0);
      const label=JSON.stringify(item);
      assert.ok(result.optimized<=best+1e-6,label);
      assert.ok(Object.values(result.levers).every(amount=>amount>=-1e-9),label);
      assert.ok(Math.abs(result.baseline-result.optimized-saved)<1e-6,label);
    }
});
