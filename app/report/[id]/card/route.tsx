import {ImageResponse} from 'next/og';
import {getReport} from '../../../../lib/db';
import {calculate} from '../../../../lib/engine';
import {money} from '../../../result';

export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const lines=await getReport((await params).id);
  if (!lines) return new Response('Report not found',{status:404});
  return new ImageResponse(<div style={{display:'flex',flexDirection:'column',justifyContent:'center',padding:80,width:'100%',height:'100%',background:'#102e29',color:'#f1fff4'}}>
    <div style={{fontSize:42}}>TokenLedger</div><div style={{fontSize:110,color:'#a9ed89'}}>{money(calculate(lines).annual)}</div>
    <div style={{fontSize:44}}>Potential annual LLM savings</div>
  </div>,{width:1200,height:630});
}
