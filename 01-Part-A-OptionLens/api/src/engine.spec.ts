import {price,impliedVol,payoffMetrics,timeToExpiry,analyze,Leg} from './engine';
const leg=(side:Leg['side'],type:Leg['type'],strike:number,premium:number):Leg=>({side,type,strike,premium,lots:1});
test('iron condor: credit 40, width 100, both roots',()=>{const m=payoffMetrics([leg('BUY','PE',900,10),leg('SELL','PE',1000,30),leg('SELL','CE',1100,30),leg('BUY','CE',1200,10)],75);expect(m.maxProfit).toBe(3000);expect(m.maxLoss).toBe(4500);expect(m.breakevens).toEqual([960,1140]);});
test('short straddle has unlimited upside loss',()=>{expect(payoffMetrics([leg('SELL','CE',1000,50),leg('SELL','PE',1000,50)],75).maxLoss).toBe('Unlimited');});
test('IV recovers known volatility',()=>{const p=price('CE',100,105,.5,.065,.23);expect(impliedVol('CE',100,105,.5,.065,p)).toBeCloseTo(.23,6);});
test('put call parity',()=>{expect(price('CE',100,105,.5,.065,.23)-price('PE',100,105,.5,.065,.23)).toBeCloseTo(100-105*Math.exp(-.065*.5),8);});
test('expiry IST and rejected expiry',()=>{expect(timeToExpiry('2026-12-29','2026-12-28T15:30:00+05:30')).toBeCloseTo(1/365,12);expect(()=>timeToExpiry('2026-12-29','2026-12-29T15:30:00+05:30')).toThrow();});
test('opposite legs cancel Greeks',()=>{const p=price('CE',100,100,.5,.065,.2);const result=analyze([leg('BUY','CE',100,p),leg('SELL','CE',100,p)],75,100,.5,.065);expect(result.netGreeks).toEqual({delta:0,gamma:0,theta:0,vega:0});});
test('invalid premium produces null IV',()=>expect(impliedVol('CE',100,90,.5,.065,1)).toBeNull());

test('bull call spread matches hand calculation',()=>{const m=payoffMetrics([leg('BUY','CE',24000,150),leg('SELL','CE',24200,70)],75);expect(m).toMatchObject({netPremium:-6000,maxProfit:9000,maxLoss:6000,breakevens:[24080]});});
test('long call has unlimited profit and finite loss',()=>expect(payoffMetrics([leg('BUY','CE',100,5)],10)).toMatchObject({maxProfit:'Unlimited',maxLoss:50,breakevens:[105]}));
test('short put risk is finite at zero spot',()=>expect(payoffMetrics([leg('SELL','PE',100,5)],10)).toMatchObject({maxProfit:50,maxLoss:950,breakevens:[95]}));
test('IV failure does not hide expiry risk',()=>{const m=analyze([leg('BUY','CE',90,1)],75,100,.5,.065);expect(m.legs[0].iv).toBeNull();expect(m.netGreeks).toBeNull();expect(m.curve.every(p=>p.today===null)).toBe(true);expect(m.maxLoss).toBe(75);});
test('Greeks agree with independent finite differences',()=>{const s=100,k=105,t=.5,r=.065,v=.23,h=.01,p=price('CE',s,k,t,r,v);const m=analyze([leg('BUY','CE',k,p)],1,s,t,r);const g=m.netGreeks!;expect(g.delta).toBeCloseTo((price('CE',s+h,k,t,r,v)-price('CE',s-h,k,t,r,v))/(2*h),4);expect(g.gamma).toBeCloseTo((price('CE',s+h,k,t,r,v)-2*p+price('CE',s-h,k,t,r,v))/(h*h),3);expect(g.vega).toBeCloseTo((price('CE',s,k,t,r,v+.0001)-price('CE',s,k,t,r,v-.0001))/.0002/100,4);});
