import {Injectable,Module} from '@nestjs/common';
import {EXPLAIN_PROMPT} from './explain.prompt';
import {analyze} from './engine';
type Result=ReturnType<typeof analyze>;
type Statements={direction:string[];risk:string[];sensitivities:string[]};
type Explanation={direction:string;risk:string;sensitivities:string};
export interface ExplainProvider{explain(result:Result,allowed:Statements):Promise<Explanation>;}
export function statements(r:Result):Statements{
  const money=(v:number|string)=>typeof v==='string'?v:'₹'+v.toFixed(2);
  const g=r.netGreeks;
  return {direction:[g===null?'Directional sensitivity is unavailable because at least one leg has invalid or undefined Greeks.':g.delta>1e-8?'At the snapshot, a small rise in the underlying tends to help the strategy; this is a local sensitivity, not a forecast.':g.delta< -1e-8?'At the snapshot, a small fall in the underlying tends to help the strategy; this is a local sensitivity, not a forecast.':'At the snapshot, first-order directional sensitivity is near neutral.'],
    risk:['At expiry, maximum loss is '+money(r.maxLoss)+' and maximum profit is '+money(r.maxProfit)+'. This excludes transaction charges.'],
    sensitivities:[g===null?'Time and volatility sensitivities are unavailable.':(g.theta>=0?'Time passing tends to help or leave value unchanged locally.':'Time passing tends to hurt locally.')+' '+(g.vega>=0?'Higher volatility tends to help or leave value unchanged locally.':'Higher volatility tends to hurt locally.')+' Sensitivities change as market conditions change.']};
}
class MockProvider implements ExplainProvider{async explain(r:Result,a:Statements){void r;return {direction:a.direction[0],risk:a.risk[0],sensitivities:a.sensitivities[0]};}}
class RealProvider implements ExplainProvider{
  async explain(r:Result,a:Statements):Promise<Explanation>{
    const headers:Record<string,string>={'Content-Type':'application/json'};
    if(process.env.LLM_API_KEY) headers.Authorization='Bearer '+process.env.LLM_API_KEY;
    const schema={type:'object',properties:{direction:{type:'string'},risk:{type:'string'},sensitivities:{type:'string'}},required:['direction','risk','sensitivities']};
    const payload:Record<string,unknown>={model:process.env.LLM_MODEL||'gpt-4o-mini',messages:[{role:'system',content:EXPLAIN_PROMPT},{role:'user',content:'Copy each value verbatim into this exact JSON shape:\n'+JSON.stringify({direction:a.direction[0],risk:a.risk[0],sensitivities:a.sensitivities[0]})}],temperature:0};
    const local=/localhost|127\.0\.0\.1|host\.docker\.internal|11434/i.test(process.env.LLM_URL||'');
    if(local) payload.format=schema; else payload.response_format={type:'json_schema',json_schema:{name:'explanation',strict:true,schema}};
    const response=await fetch(process.env.LLM_URL||'https://api.openai.com/v1/chat/completions',{method:'POST',headers,body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error('Provider failed');
    const body=await response.json() as {choices?:{message?:{content?:string}}[]};
    const content=body.choices?.[0]?.message?.content;
    if(!content) throw Error('Provider returned empty response');
    const cleaned=content.replace(/```json\s*/gi,'').replace(/```\s*/g,'').trim();
    let value:Record<string,unknown>={};
    try{ value=JSON.parse(cleaned) as Record<string,unknown>; }catch{ /* fall back to content search */ }
    const findExact=(v:unknown,allowed:string[]):string|undefined=>{
      if(typeof v==='string'&&allowed.includes(v)) return v;
      if(Array.isArray(v)) for(const item of v){const m=findExact(item,allowed); if(m) return m;}
      if(v&&typeof v==='object') for(const item of Object.values(v as Record<string,unknown>)){const m=findExact(item,allowed); if(m) return m;}
      return undefined;
    };
    const pick=(key:string,allowed:string[])=>{
      const exact=findExact(value[key],allowed) ?? findExact(value,allowed);
      if(exact) return exact;
      const found=allowed.find(s=>cleaned.includes(s));
      if(found) return found;
      throw Error('Explanation failed grounding check');
    };
    return {direction:pick('direction',a.direction),risk:pick('risk',a.risk),sensitivities:pick('sensitivities',a.sensitivities)};
  }
}
@Injectable() export class ExplainService{
  async explain(r:Result){const allowed=statements(r);const url=process.env.LLM_URL; const key=process.env.LLM_API_KEY; const local=/localhost|127\.0\.0\.1|host\.docker\.internal/i.test(url||''); if(process.env.EXPLAIN_PROVIDER==='real'&&(key||local||url)){try{return {provider:'real',...await new RealProvider().explain(r,allowed)};}catch{return {provider:'mock-fallback',...await new MockProvider().explain(r,allowed)};}}return {provider:'mock',...await new MockProvider().explain(r,allowed)};}
}
@Module({providers:[ExplainService],exports:[ExplainService]}) export class ExplainModule{}
