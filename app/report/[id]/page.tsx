import Link from 'next/link';
import { notFound } from 'next/navigation';
import type {Metadata} from 'next';
import {getReport} from '../../../lib/db';
import {calculate} from '../../../lib/engine';
import {money,Result} from '../../result';
import {SaveReport} from '../../save-report';

type Props={params:Promise<{id:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata> {
  const {id}=await params;
  const lines=await getReport(id);
  if (!lines) return {};
  const title=money(calculate(lines).annual)+' in potential annual LLM savings';
  const image='/report/'+id+'/card';
  return {title,metadataBase:new URL(process.env.APP_URL ?? 'http://localhost:3000'),
    openGraph:{title,images:[image]},twitter:{card:'summary_large_image',title,images:[image]}};
}
export default async function Report({params}:Props) {
  const {id}=await params;
  const lines=await getReport(id);
  if (!lines) notFound();
  const report=calculate(lines);
  return <main><Result report={report}/><SaveReport reportId={id} savings={report.savings}/><Link className="button" href="/#calculator">Estimate your own savings</Link></main>;
}
