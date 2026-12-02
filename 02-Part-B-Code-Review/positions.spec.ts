import {buildPositions,Fill} from './positions';
const sizes={NIFTY:75};
const fill=(id:string,side:Fill['side'],price:number,lots=1):Fill=>({id,orderId:id,symbol:'NIFTY',side,price,lots,time:'2026-12-01T10:00:00+05:30'});
test('closing shorts reports correct realised sign',()=>{
 expect(buildPositions([fill('1','SELL',100),fill('2','BUY',50)],sizes).get('NIFTY')?.realised).toBe(3750);
 expect(buildPositions([fill('1','SELL',100),fill('2','BUY',150)],sizes).get('NIFTY')?.realised).toBe(-3750);
});
test('weighted entry cost',()=>expect(buildPositions([fill('1','BUY',100),fill('2','BUY',200,3)],sizes).get('NIFTY')?.avgPrice).toBe(175));
test('reversal resets basis to new fill',()=>expect(buildPositions([fill('1','BUY',100),fill('2','SELL',150,2)],sizes).get('NIFTY')).toMatchObject({qty:-75,avgPrice:150,realised:3750}));
