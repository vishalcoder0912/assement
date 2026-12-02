import {analyze,timeToExpiry,price,greeks} from './engine';
const t=timeToExpiry('2026-12-29','2026-12-01T10:00:00+05:30');
test('matches independent SciPy norm.cdf + brentq reference for sample spread',()=>{
 const m=analyze([{type:'CE',side:'BUY',strike:24000,lots:1,premium:320},{type:'CE',side:'SELL',strike:24100,lots:1,premium:255}],75,24000,t,.065);
 expect(Math.abs(m.legs[0].iv!-.09613329158607832)).toBeLessThan(2e-6);
 expect(Math.abs(m.legs[1].iv!-.09184126928137014)).toBeLessThan(2e-6);
 const expected={delta:75*(.5798086075577509-.51866292162052),gamma:75*(.0006092761218062147-.0006501039197549913),theta:75*(-6.863947305592654+6.498053893740006),vega:75*(26.092497319007045-26.59796061539184)};
 expect(Math.abs(m.netGreeks!.delta-expected.delta)).toBeLessThan(.001);
 expect(Math.abs(m.netGreeks!.gamma-expected.gamma)).toBeLessThan(.00001);
 expect(Math.abs(m.netGreeks!.theta-expected.theta)).toBeLessThan(.02);
 expect(Math.abs(m.netGreeks!.vega-expected.vega)).toBeLessThan(.02);
});
test('standard zero-rate at-the-money call and put match normal distribution reference',()=>{
 expect(price('CE',100,100,1,0,.2)).toBeCloseTo(7.9655674554,4);
 expect(price('PE',100,100,1,0,.2)).toBeCloseTo(7.9655674554,4);
 expect(greeks('CE',100,100,1,0,.2)!.delta).toBeCloseTo(.5398278373,6);
});
