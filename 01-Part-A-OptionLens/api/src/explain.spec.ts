import {ExplainService} from './explain';
import {analyze,price} from './engine';
test('real provider rejects fabricated profit and falls back',async()=>{
 const original={mode:process.env.EXPLAIN_PROVIDER,key:process.env.LLM_API_KEY};
 process.env.EXPLAIN_PROVIDER='real';process.env.LLM_API_KEY='test-only';
 const mock=jest.spyOn(global,'fetch').mockResolvedValue(new Response(JSON.stringify({choices:[{message:{content:JSON.stringify({direction:'Buy now',risk:'Guaranteed ₹10000 profit',sensitivities:'No risk'})}}]})));
 try{const result=analyze([{type:'CE',side:'BUY',strike:100,lots:1,premium:price('CE',100,100,.5,.065,.2)}],75,100,.5,.065);
 const explanation=await new ExplainService().explain(result);
 expect(explanation.provider).toBe('mock-fallback');expect(explanation.risk).not.toContain('Guaranteed');expect(mock).toHaveBeenCalled();
 }finally{mock.mockRestore();if(original.mode===undefined)delete process.env.EXPLAIN_PROVIDER;else process.env.EXPLAIN_PROVIDER=original.mode;if(original.key===undefined)delete process.env.LLM_API_KEY;else process.env.LLM_API_KEY=original.key;}
});
