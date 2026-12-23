import Link from 'next/link';
import type { Metadata } from 'next';
import './style.css';

export const metadata: Metadata = {title:'TokenLedger | LLM Cost Optimizer',description:'Find out what your AI workloads should cost.'};
export default function Layout({children}:{children:React.ReactNode}) {
  return <html lang="en"><body><header><Link className="brand" href="/">◈ TokenLedger</Link><nav><Link href="/#calculator">Calculator</Link><Link href="/#faq">FAQ</Link></nav></header>{children}<footer>TokenLedger <span>Built for teams paying for LLM APIs.</span></footer></body></html>;
}
