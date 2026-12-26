import type { calculate } from '../lib/engine';

export const money = (value:number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(value);
const bookingUrl = process.env.NEXT_PUBLIC_METERLINE_CALL_URL;
const labels = {downgrade:'Model switch',routing:'Routing',batch:'Batch pricing',caching:'Prompt caching'} as const;

export function Result({report}:{report:ReturnType<typeof calculate>}) {
  return <section id="results" tabIndex={-1}>
    <p className="eyebrow">COST REPORT</p><h2>Your savings estimate</h2>
    <div className="metrics">
      {([['Current monthly spend',report.current],['Optimized monthly spend',report.optimized],['Annual savings',report.annual]] as const).map(([label,amount])=><div className="panel" key={label}><span>{label}</span><strong>{money(amount)}</strong></div>)}
    </div>
    {report.savings<50 && <p>Your estimated savings are under $50 per month. Your current setup may already be efficient.</p>}
    <div className="panel"><h3>Monthly savings by lever</h3>
      {Object.entries(labels).map(([key,label])=>{
        const amount=report.rows.reduce((sum,row)=>sum+row.levers[key as keyof typeof labels],0);
        return <div className="chart-row" key={key}><span>{label}</span><div className="track"><div style={{width:(report.savings?amount/report.savings*100:0)+'%'}}/></div><strong>{money(amount)}</strong></div>;
      })}
      <p>We compare models after batch and caching discounts. Batch pricing and caching show what your current model can save; a switch or routing shows only what it adds on top. Caching covers online traffic and assumes a 90% hit rate. Estimates exclude long-context surcharges and explicit cache storage fees.</p>
      <p>Meterline committed capacity could save a further <strong>{money(report.commitment)}/month</strong> at an assumed flat 20% discount on optimized spend.</p>
      {report.savings>1000&&<p className="highlight"><strong>Save more with Meterline.</strong> {bookingUrl ? <a href={bookingUrl}>Book a capacity planning call</a> : 'Leave your work email below to request a capacity planning call.'}</p>}
    </div>
    {report.rows.map((row,index)=><article key={index} className="panel">
      <h3>{row.line.task} · Workload {index+1}</h3>
      <p>{row.line.model} · {row.line.requests.toLocaleString('en-US')} requests/month · {row.line.input} input / {row.line.output} output tokens</p>
      <p><strong>{money(row.baseline)}</strong> → <strong>{row.recommended} · {money(row.optimized)}</strong> · Save {money(row.baseline-row.optimized)}/month</p>
      <p>{row.reason}</p>
      <div className="table"><table><caption>Lowest cost after discounts</caption><thead><tr><th>Model</th><th>Monthly</th><th>Tier</th><th>Trade-off</th></tr></thead><tbody>
        {row.options.map(option=><tr key={option.model.id}><td>{option.model.id}</td><td>{money(option.cost)}</td><td>{['','Small','Mid-tier','Frontier'][option.tier]}</td><td>{['','Benchmark on easy requests','Validate quality on complex cases','Benchmark cost and latency'][option.tier]}</td></tr>)}
      </tbody></table></div>
    </article>)}
  </section>;
}
