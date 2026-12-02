import {validateChain} from './chains';
const head='symbol,expiry,strike,type,ltp,bid,ask,oi\n';
const dto={spot:100,lotSize:75,snapshotTime:'2026-12-01T10:00:00+05:30'};
test('rejects crossed quote with row number',()=>expect(()=>validateChain({...dto,csv:head+'NIFTY,2026-12-29,100,CE,5,6,4,10'})).toThrow('Row 2'));
test('rejects duplicate contract',()=>expect(()=>validateChain({...dto,csv:head+'NIFTY,2026-12-29,100,CE,5,4,6,10\nNIFTY,2026-12-29,100,CE,5,4,6,10'})).toThrow('Row 3'));
test('valid chain',()=>expect(validateChain({...dto,csv:head+'NIFTY,2026-12-29,100,CE,5,4,6,10'})).toHaveLength(1));
