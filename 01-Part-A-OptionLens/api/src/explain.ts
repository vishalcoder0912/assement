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
    const response=await fetch(process.env.LLM_URL||'https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+process.env.LLM_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.LLM_MODEL||'gpt-4o-mini',messages:[{role:'system',content:EXPLAIN_PROMPT},{role:'user',content:JSON.stringify({legs:r.legs,metrics:{maxProfit:r.maxProfit,maxLoss:r.maxLoss,netGreeks:r.netGreeks},allowed:a})}],temperature:0}),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw Error('Provider failed');
    const body=await response.json() as {choices:{message:{content:string}}[]};
    const value=JSON.parse(body.choices[0].message.content) as Explanation;
    if(!a.direction.includes(value.direction)||!a.risk.includes(value.risk)||!a.sensitivities.includes(value.sensitivities))throw Error('Explanation failed grounding check');
    return {direction:value.direction,risk:value.risk,sensitivities:value.sensitivities};
  }
}
@Injectable() export class ExplainService{
  async explain(r:Result){const allowed=statements(r);if(process.env.EXPLAIN_PROVIDER==='real'&&process.env.LLM_API_KEY){try{return {provider:'real',...await new RealProvider().explain(r,allowed)};}catch{return {provider:'mock-fallback',...await new MockProvider().explain(r,allowed)};}}return {provider:'mock',...await new MockProvider().explain(r,allowed)};}
}
@Module({providers:[ExplainService],exports:[ExplainService]}) export class ExplainModule{}
