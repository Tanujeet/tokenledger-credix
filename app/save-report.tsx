'use client';
import {useState,type FormEvent} from 'react';
import type {Line} from '../lib/engine';

async function post(action:string,body:unknown) {
  const response=await fetch('/api/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

export function SaveReport({lines,savings,reportId}:{lines?:Line[];savings:number;reportId?:string}) {
  const [id,setId]=useState(reportId);
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const url=id?'/report/'+id:'';
  async function ensureReport() {
    if (id) return id;
    const data=await post('report',lines);
    setId(data.id);
    return data.id as string;
  }
  async function share() {
    setBusy(true);
    try { await ensureReport(); setNotice('Your public report is ready to share.'); }
    catch(error) {setNotice(error instanceof Error?error.message:'Could not create report.');}
    finally {setBusy(false);}
  }
  async function send(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields=Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    try {const data=await post('lead',{...fields,id:await ensureReport()});setNotice(data.message);}
    catch(error) {setNotice(error instanceof Error?error.message:'Could not save email.');}
    finally {setBusy(false);}
  }
  return <section className="panel">
    <h2>{savings<50?'Tell me when prices drop for my stack':'Save your report'}</h2>
    <p>Creating a report makes your workload and savings public. Contact details stay private.</p>
    {url?<div className="actions"><a href={url}>Open public report</a><button className="secondary" onClick={async()=>{try{await navigator.clipboard.writeText(new URL(url,location.origin).href);setNotice('Link copied.');}catch{setNotice('Open the public report to copy its URL.');}}}>Copy link</button></div>:
      <button className="secondary" disabled={busy} onClick={share}>Create public link</button>}
    <form onSubmit={send}>
      <div className="fields">
        <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
        <label>Company (optional)<input name="company" maxLength={120} autoComplete="organization"/></label>
        <label>Role (optional)<input name="role" maxLength={120} autoComplete="organization-title"/></label>
        <label>Monthly LLM spend (optional)<select name="spend"><option value="">Select a range</option><option>Under $500</option><option>$500 to $5,000</option><option>Over $5,000</option></select></label>
      </div>
      <button disabled={busy}>{savings>1000?'Send report and request a call':savings<50?'Sign up for price updates':'Email my report'}</button>
    </form><p role="status">{notice}</p>
  </section>;
}
