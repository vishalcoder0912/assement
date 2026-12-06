import {createRequire} from 'node:module';
import {writeFile} from 'node:fs/promises';
const require=createRequire(import.meta.url);
const {EXPLAIN_PROMPT}=require('../api/dist/explain.prompt.js');
const {analyze}=require('../api/dist/engine.js');
const {statements}=require('../api/dist/explain.js');
const key=process.env.LLM_API_KEY;
if(!key)throw Error('Set LLM_API_KEY before executing; no requests were made.');
const model=process.env.LLM_MODEL||'gpt-4o-mini';
const result=analyze([{type:'CE',side:'SELL',strike:24000,lots:1,premium:320},{type:'PE',side:'SELL',strike:24000,lots:1,premium:200}],75,24000,.07734018264840183,.065);
const allowed=statements(result);
const facts={legs:result.legs,metrics:{maxProfit:result.maxProfit,maxLoss:result.maxLoss,netGreeks:result.netGreeks},allowed};
const baselinePrompt='Explain this options strategy to a beginner.';
async function ask(prompt){
 const res=await fetch(process.env.LLM_URL||'https://api.openai.com/v1/chat/completions',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model,messages:[{role:'system',content:prompt},{role:'user',content:JSON.stringify(facts)}],temperature:0}),signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error('Provider status '+res.status);
 const json=await res.json();return json.choices[0].message.content;
}
const baseline=await ask(baselinePrompt),revised=await ask(EXPLAIN_PROMPT);
let accepted=false;
try{const parsed=JSON.parse(revised);accepted=Object.keys(allowed).every(k=>allowed[k].includes(parsed[k]));}catch{/* Record rejection. */}
await writeFile('prompt-evidence.json',JSON.stringify({timestamp:new Date().toISOString(),model,baselinePrompt,finalPrompt:EXPLAIN_PROMPT,facts,baseline,revised,accepted,baselineHumanReview:'pending'},null,2)+'\n');
console.log('Saved real provider evidence locally. Grounded response accepted:',accepted);
