export type Kind = 'CE' | 'PE';
export type Side = 'BUY' | 'SELL';
export type Leg = {type: Kind; side: Side; strike: number; lots: number; premium: number};
export type Greeks = {delta:number;gamma:number;theta:number;vega:number};
export const pdf = (x:number) => Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
export function cdf(x:number):number {
  if(x===0)return .5;
  const z=Math.abs(x), t=1/(1+0.2316419*z);
  const y=1-pdf(z)*t*(0.319381530+t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return x>=0?y:1-y;
}
export function timeToExpiry(expiry:string,snapshot:string):number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry)||!/(Z|[+-]\d{2}:\d{2})$/.test(snapshot)) throw new Error('Use YYYY-MM-DD expiry and ISO timestamp with timezone');
  const end=Date.parse(expiry+'T15:30:00+05:30'), start=Date.parse(snapshot);
  if (!Number.isFinite(end)||!Number.isFinite(start)||new Date(end).toISOString().slice(0,10)!==expiry||start>=end) throw new Error('Invalid or expired snapshot');
  return (end-start)/(365*86400000);
}
export function intrinsic(type:Kind,s:number,k:number) {return Math.max(type==='CE'?s-k:k-s,0);}
function d(s:number,k:number,t:number,r:number,v:number){const d1=(Math.log(s/k)+(r+v*v/2)*t)/(v*Math.sqrt(t));return [d1,d1-v*Math.sqrt(t)] as const;}
export function price(type:Kind,s:number,k:number,t:number,r:number,v:number):number {
  if(t<=0)return intrinsic(type,s,k);
  const discounted=k*Math.exp(-r*t);
  if(s===0)return type==='PE'?discounted:0;
  if(v<=0)return intrinsic(type,s,discounted);
  const [a,b]=d(s,k,t,r,v);
  return Math.max(0,type==='CE'?s*cdf(a)-discounted*cdf(b):discounted*cdf(-b)-s*cdf(-a));
}
export function impliedVol(type:Kind,s:number,k:number,t:number,r:number,target:number):number|null {
  if(![s,k,t,r,target].every(Number.isFinite)||s<=0||k<=0||t<=0||target<intrinsic(type,s,k)-1e-8)return null;
  const loBound=price(type,s,k,t,r,0), upper=type==='CE'?s:k*Math.exp(-r*t);
  if(target<loBound-1e-7||target>=upper)return null;
  if(Math.abs(target-loBound)<1e-7)return 0;
  let lo=0,hi=1;
  while(hi<16&&price(type,s,k,t,r,hi)<target)hi*=2;
  if(price(type,s,k,t,r,hi)<target)return null;
  for(let i=0;i<120;i++){const mid=(lo+hi)/2,p=price(type,s,k,t,r,mid);if(Math.abs(p-target)<1e-7)return mid;if(p>target)hi=mid;else lo=mid;}
  return null;
}
export function greeks(type:Kind,s:number,k:number,t:number,r:number,v:number):Greeks|null {
  if(v<=0||s<=0||t<=0)return null;
  const [a,b]=d(s,k,t,r,v), disc=k*Math.exp(-r*t);
  const decay=-s*pdf(a)*v/(2*Math.sqrt(t));
  return {delta:type==='CE'?cdf(a):cdf(a)-1,gamma:pdf(a)/(s*v*Math.sqrt(t)),theta:(decay+(type==='CE'?-r*disc*cdf(b):r*disc*cdf(-b)))/365,vega:s*pdf(a)*Math.sqrt(t)/100};
}
export const units=(l:Leg,lotSize:number)=>(l.side==='BUY'?1:-1)*l.lots*lotSize;
export const payoff=(legs:Leg[],lotSize:number,s:number)=>legs.reduce((a,l)=>a+units(l,lotSize)*(intrinsic(l.type,s,l.strike)-l.premium),0);
export function payoffMetrics(legs:Leg[],lotSize:number){
  const xs=[0,...new Set(legs.map(l=>l.strike))].sort((a,b)=>a-b), ys=xs.map(x=>payoff(legs,lotSize,x));
  const slope=legs.filter(l=>l.type==='CE').reduce((a,l)=>a+units(l,lotSize),0);
  const roots:number[]=[], zeroIntervals:{from:number;to:number|null}[]=[];
  const zero=(v:number)=>Math.abs(v)<1e-8;
  for(let i=0;i<xs.length;i++){
    if(zero(ys[i]))roots.push(xs[i]);
    if(i>0){if(zero(ys[i-1])&&zero(ys[i]))zeroIntervals.push({from:xs[i-1],to:xs[i]});
      else if(ys[i-1]*ys[i]<0)roots.push(xs[i-1]-ys[i-1]*(xs[i]-xs[i-1])/(ys[i]-ys[i-1]));}
  }
  const last=xs.length-1;
  if(slope!==0){const root=xs[last]-ys[last]/slope;if(root>xs[last])roots.push(root);}
  else if(zero(ys[last]))zeroIntervals.push({from:xs[last],to:null});
  return {maxProfit:slope>0?'Unlimited' as const:Math.max(0,...ys),maxLoss:slope<0?'Unlimited' as const:Math.max(0,...ys.map(y=>-y)),breakevens:[...new Set(roots)].sort((a,b)=>a-b),zeroIntervals,netPremium:-legs.reduce((a,l)=>a+units(l,lotSize)*l.premium,0)};
}
export function analyze(legs:Leg[],lotSize:number,spot:number,t:number,r:number){
  const details=legs.map(l=>{const iv=impliedVol(l.type,spot,l.strike,t,r,l.premium);const g=iv===null?null:greeks(l.type,spot,l.strike,t,r,iv);const q=units(l,lotSize);return {...l,iv,greeks:g?{delta:g.delta*q,gamma:g.gamma*q,theta:g.theta*q,vega:g.vega*q}:null,warning:iv===null?'No valid IV':g===null?'Greeks undefined at zero volatility':null};});
  const netGreeks=details.every(l=>l.greeks!==null)?details.reduce((a,l)=>({delta:a.delta+l.greeks!.delta,gamma:a.gamma+l.greeks!.gamma,theta:a.theta+l.greeks!.theta,vega:a.vega+l.greeks!.vega}),{delta:0,gamma:0,theta:0,vega:0}):null;
  const metrics=payoffMetrics(legs,lotSize);
  const lo=Math.max(0,Math.min(spot*.8,...legs.map(l=>l.strike*.9),...metrics.breakevens)),hi=Math.max(spot*1.2,...legs.map(l=>l.strike*1.1),...metrics.breakevens);
  const xs=[...new Set([...Array.from({length:101},(_,i)=>lo+(hi-lo)*i/100),spot,...legs.map(l=>l.strike),...metrics.breakevens])].sort((a,b)=>a-b);
  const curve=xs.map(s=>({spot:s,expiry:payoff(legs,lotSize,s),today:details.every(l=>l.iv!==null)?details.reduce((a,l)=>a+units(l,lotSize)*(price(l.type,s,l.strike,t,r,l.iv!)-l.premium),0):null}));
  return {legs:details,netGreeks,...metrics,curve,spot,lotSize,timeYears:t,riskFreeRate:r};
}

export function scenario(result:ReturnType<typeof analyze>,daysForward:number,ivPoints:number){
 const remaining=Math.max(0,result.timeYears-daysForward/365);
 return result.curve.map(point=>({spot:point.spot,expiry:point.expiry,today:remaining===0?point.expiry:result.legs.every(l=>l.iv!==null)?result.legs.reduce((total,l)=>total+units(l,result.lotSize)*(price(l.type,point.spot,l.strike,remaining,result.riskFreeRate,Math.max(0,l.iv!+ivPoints/100))-l.premium),0):null}));
}
