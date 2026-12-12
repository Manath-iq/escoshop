import {writeFileSync,unlinkSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const key=process.env.GEMINI_API_KEY;
if(!key)throw new Error('Provide GEMINI_API_KEY through the private card');
const checkSecret=randomBytes(32).toString('hex');
const path=resolve('bot/.dev.vars.cloud-check.json');
function deploy(values){
  writeFileSync(path,JSON.stringify(values),{mode:0o600});
  const result=spawnSync('npx',['cf','deploy','--prebuilt','--secrets-file',path],{cwd:resolve('bot'),stdio:'inherit'});
  if(result.status!==0)throw new Error('Cloudflare deployment failed');
}
try{
  // Existing BOT_TOKEN and WEBHOOK_SECRET are preserved; no webhook changes.
  deploy({GEMINI_API_KEY:key,GEMINI_CHECK_SECRET:checkSecret});
  const response=await fetch('https://esco-info-bot.todominate-ai.workers.dev/internal/gemini-check',{method:'POST',headers:{'X-Check-Secret':checkSecret},signal:AbortSignal.timeout(55000)});
  if(!response.ok)throw new Error(`Protected check failed: HTTP ${response.status}`);
  const result=await response.json();console.log(JSON.stringify({source:'Cloudflare Worker',...result}));
  if(result.ok&&typeof result.model==='string'){
    deploy({GEMINI_MODEL:result.model,GEMINI_CHECK_SECRET:''});
    console.log('Gemini activated; existing bot webhook preserved.');
  }else{
    deploy({GEMINI_CHECK_SECRET:''});
    process.exitCode=2;
  }
}finally{unlinkSync(path);}
