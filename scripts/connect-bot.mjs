import {writeFileSync,unlinkSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// Called only through the private secret runner. No secret values in arguments or logs.
const token=process.env.BOT_TOKEN;
if(!token) throw new Error('BOT_TOKEN is required through the private secret card');
const origin='https://esco-miniapp.todominate-ai.workers.dev';
async function telegram(method,body){
  let response;
  try {response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
  catch {throw new Error('Telegram connection failed');}
  const data=await response.json();
  if(!data.ok)throw new Error(`Telegram ${method} failed (${response.status})`);
  return data.result;
}
const bot=await telegram('getMe',{});
const secretsPath='.dev.vars.deploy.json';
try{
  writeFileSync(secretsPath,JSON.stringify({BOT_TOKEN:token}),{mode:0o600});
  const result=spawnSync('npx',['cf','deploy','--prebuilt','--secrets-file',secretsPath],{stdio:'inherit'});
  if(result.status!==0)process.exitCode=result.status||1;
  else {
    await telegram('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Esco',web_app:{url:origin}}});
    console.log(JSON.stringify({deployed:origin,bot:`https://t.me/${bot.username}`,menuButton:'Открыть Esco'}));
  }
} finally {unlinkSync(secretsPath);}
