export type Fill={id:string;orderId:string;symbol:string;side:'BUY'|'SELL';lots:number;price:number;time:string};
export type Position={symbol:string;qty:number;avgPrice:number;realised:number};
export type LotSizes=Record<string,number>;
function normalized(fills:Fill[],sizes:LotSizes){
 const seen=new Map<string,Fill>();const rows:Fill[]=[];
 for(const f of fills){const old=seen.get(f.id);if(old){if(JSON.stringify(old)!==JSON.stringify(f))throw Error('Conflicting duplicate fill '+f.id);continue;}
 if(!f.id||!f.orderId||!f.symbol||!['BUY','SELL'].includes(f.side)||!Number.isInteger(f.lots)||f.lots<=0||!Number.isFinite(f.price)||f.price<0||!Number.isFinite(Date.parse(f.time))||!Number.isInteger(sizes[f.symbol])||sizes[f.symbol]<=0)throw Error('Invalid fill '+f.id);
 seen.set(f.id,f);rows.push(f);}
 return rows.sort((a,b)=>Date.parse(a.time)-Date.parse(b.time));
}
export function buildPositions(fills:Fill[],sizes:LotSizes){
 const map=new Map<string,Position>();
 for(const f of normalized(fills,sizes)){
  const q=f.lots*sizes[f.symbol],signed=f.side==='BUY'?q:-q;
  const p=map.get(f.symbol)??{symbol:f.symbol,qty:0,avgPrice:0,realised:0};
  if(p.qty===0||Math.sign(p.qty)===Math.sign(signed)){
   p.avgPrice=(Math.abs(p.qty)*p.avgPrice+q*f.price)/(Math.abs(p.qty)+q);p.qty+=signed;
  }else{
   const direction=Math.sign(p.qty),closing=Math.min(q,Math.abs(p.qty));
   p.realised+=(f.price-p.avgPrice)*closing*direction;p.qty+=signed;
   if(p.qty===0)p.avgPrice=0;else if(Math.sign(p.qty)!==direction)p.avgPrice=f.price;
  }
  map.set(f.symbol,p);
 }
 return map;
}
export function dayPnl(fills:Fill[],ltp:Record<string,number>,sizes:LotSizes,brokerage=20,sttRate=.001){
 const rows=normalized(fills,sizes),positions=buildPositions(rows,sizes);
 let realised=0,unrealised=0,charges=0;const orders=new Set<string>(),missing:string[]=[];
 for(const p of positions.values()){
  realised+=p.realised;if(p.qty===0)continue;
  if(!Number.isFinite(ltp[p.symbol])||ltp[p.symbol]<0){missing.push(p.symbol);continue;}
  unrealised+=(ltp[p.symbol]-p.avgPrice)*p.qty;
 }
 for(const f of rows){if(!orders.has(f.orderId)){charges+=brokerage;orders.add(f.orderId);}if(f.side==='SELL')charges+=f.price*f.lots*sizes[f.symbol]*sttRate;}
 return {realised,unrealised:missing.length?null:unrealised,charges,total:missing.length?null:realised+unrealised-charges,missing};
}
