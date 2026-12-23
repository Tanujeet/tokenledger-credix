import Optimizer from './optimizer';

const faq = [
  ['Is my data stored?', 'Draft workloads stay in this browser. When you create a share link, the model and usage numbers are saved publicly. Contact details are stored separately and never shown on a report. AI intake sends the description to the configured model provider.'],
  ['How accurate is this?', 'Estimates use published token rates and simplified cache, batch, and routing assumptions. Check your actual bill and run a quality evaluation before switching.'],
  ['Do I need an account?', 'No. Email is optional and appears after you calculate a report.'],
  ['Can I compare multiple workloads?', 'Yes. Add one line per model and task to see individual recommendations and total savings.'],
  ['What is committed capacity?', 'Meterline is a fictional provider. Its illustrative offer applies a 20% discount to your optimized estimate.'],
];

export default function Home() {
  return <main>
    <section className="hero">
      <div><p className="eyebrow">LLM COST OPTIMIZER</p><h1>Find out what your<br/>AI should cost.</h1><p>Compare models, find overlooked discounts, and estimate how much your LLM workloads could save each month.</p><a className="button" href="#calculator">Calculate my savings <span aria-hidden="true">→</span></a></div>
      <aside className="mock"><p className="eyebrow">ILLUSTRATIVE REPORT</p><p>Estimated monthly savings</p><strong>$1,280<span> / mo</span></strong><div className="mockbar"/><p>Model choice · Batch pricing · Prompt caching</p></aside>
    </section>
    <Optimizer/>
    <section id="faq"><h2>Frequently asked questions</h2>{faq.map(([q,a])=><details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>
  </main>;
}
