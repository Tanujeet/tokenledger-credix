import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate,intakeSchema,type Line} from '../lib/engine';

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
