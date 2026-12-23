'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { calculate, intakeSchema, models, quality, tasks, workloadSchema, type Line } from '../lib/engine';
import { Result } from './result';
import { SaveReport } from './save-report';

const initial: Line = {model:models[0].id,requests:40000,input:2000,output:500,task:tasks[0],quality:quality[1],prefix:0,batch:0};
const numbers = [
  ['requests','Requests / month',1,1e9],['input','Input tokens / request',1,200000],
  ['output','Output tokens / request',1,16000],['prefix','Repeated input prefix (%)',0,100],
  ['batch','Requests that can wait 24h (%)',0,100],
] as const;

export default function Optimizer() {
  const [lines,setLines] = useState<Line[]>([initial]);
  const [ready,setReady] = useState(false);
  const [description,setDescription] = useState('');
  const [inferred,setInferred] = useState<string[][]>([]);
  const [notice,setNotice] = useState('');
  const [busy,setBusy] = useState(false);
  const [result,setResult] = useState<Line[]>();
  useEffect(()=>{
    try {
      const saved = workloadSchema.safeParse(JSON.parse(localStorage.getItem('tokenledger') ?? 'null'));
      if (saved.success) setLines(saved.data);
    } catch {}
    setReady(true);
  },[]);
  useEffect(()=>{
    if (ready && workloadSchema.safeParse(lines).success) localStorage.setItem('tokenledger',JSON.stringify(lines));
  },[lines,ready]);

  function edit<K extends keyof Line>(index:number,key:K,value:Line[K]) {
    setLines(previous=>previous.map((line,i)=>i===index?{...line,[key]:value}:line));
    setInferred(previous=>previous.map((fields,i)=>i===index?fields.filter(field=>field!==key):fields));
  }

  async function extract(event:FormEvent) {
    event.preventDefault();
    setBusy(true);
    setNotice('');
    try {
      const response = await fetch('/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({description})});
      const data = await response.json();
      if (!response.ok) { setNotice(data.error); return; }
      const parsed = intakeSchema.parse(data);
      setInferred(parsed.lines.map(line=>line.inferred));
      setLines(parsed.lines.map(({inferred: _inferred,...line})=>line));
      setResult(undefined);
      setNotice('Review the extracted workloads below. Inferred values are marked.');
    } catch { setNotice('AI intake failed. Use the manual form below.'); }
    finally { setBusy(false); }
  }

  function submit(event:FormEvent) {
    event.preventDefault();
    const validated = workloadSchema.safeParse(lines);
    if (!validated.success) { setNotice('Check the workload inputs before calculating.'); return; }
    setNotice('');
    setResult(validated.data);
    requestAnimationFrame(()=>document.getElementById('results')?.focus());
  }

  const report = result && calculate(result);
  return <section id="calculator">
    <p className="eyebrow">WORKLOAD CALCULATOR</p><h2>What are you running?</h2>
    <form className="panel intake" onSubmit={extract}>
      <label htmlFor="description">Describe your workload in plain English</label>
      <textarea id="description" placeholder="We run a support bot on GPT-6.3 Astra with about 40,000 requests a month..." value={description} required minLength={10} maxLength={2000} onChange={e=>setDescription(e.target.value)}/>
      <button className="secondary" disabled={busy}>{busy?'Extracting…':'Extract with AI'}</button>
    </form>
    <p role="status">{notice}</p>
    <form onSubmit={submit}>
      {lines.map((line,index)=>{
        const mark = (key:string)=>inferred[index]?.includes(key)?' (inferred)':'';
        const provider = models.find(model=>model.id===line.model)?.provider;
        return <fieldset className="panel" key={index}>
          <legend>Workload {index+1}</legend>
          <div className="fields">
            <label>Provider<select value={provider} onChange={e=>edit(index,'model',models.find(model=>model.provider===e.target.value&&!model.legacy)!.id)}>{[...new Set(models.map(model=>model.provider))].map(name=><option key={name}>{name}</option>)}</select></label>
            <label>Model{mark('model')}<select value={line.model} onChange={e=>edit(index,'model',e.target.value)}>{models.filter(model=>model.provider===provider&&(!model.legacy||model.id===line.model)).map(model=><option key={model.id}>{model.id}</option>)}</select></label>
            <label>Task{mark('task')}<select value={line.task} onChange={e=>edit(index,'task',e.target.value as Line['task'])}>{tasks.map(task=><option key={task}>{task}</option>)}</select></label>
            <label>Quality{mark('quality')}<select value={line.quality} onChange={e=>edit(index,'quality',e.target.value as Line['quality'])}>{quality.map(value=><option key={value}>{value}</option>)}</select></label>
            {numbers.map(([key,label,min,max])=><label key={key}>{label}{mark(key)}<input required type="number" min={min} max={max} step={max===100?'any':1} value={Number.isFinite(line[key])?line[key]:''} onChange={e=>edit(index,key,e.target.valueAsNumber)}/></label>)}
          </div>
          {lines.length>1&&<button type="button" className="secondary" onClick={()=>{setLines(lines.filter((_,i)=>i!==index));setInferred(inferred.filter((_,i)=>i!==index));}}>Remove workload {index+1}</button>}
        </fieldset>;
      })}
      <div className="actions"><button type="button" className="secondary" disabled={lines.length>=12} onClick={()=>setLines([...lines,initial])}>+ Add workload</button><button>Calculate savings</button></div>
    </form>
    {report&&<><Result report={report}/><SaveReport key={JSON.stringify(result)} lines={result} savings={report.savings}/></>}
  </section>;
}
