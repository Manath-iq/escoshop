import {writeFileSync,unlinkSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';
const token=process.env.BOT_TOKEN;
if(!token)throw new Error('BOT_TOKEN required through private card');
const target='https://esco-info-bot.todominate-ai.workers.dev';
async function api(method,body={}){
  let response;try{response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});}catch{throw new Error('Telegram connection failed');}
  const data=await response.json();if(!response.ok||!data.ok)throw new Error(`Telegram ${method} failed (HTTP ${response.status})`);return data.result;
}
const bot=await api('getMe');
const old=await api('getWebhookInfo');
if(old.url&&old.url!==`${target}/telegram/webhook`)throw new Error('Another webhook exists; stopped without changes');
const secret=randomBytes(32).toString('hex'),file=resolve('bot/.dev.vars.basic.json');
try{
  writeFileSync(file,JSON.stringify({BOT_TOKEN:token,WEBHOOK_SECRET:secret}),{mode:0o600});
  const deploy=spawnSync('npx',['cf','deploy','--prebuilt','--secrets-file',file],{cwd:resolve('bot'),stdio:'inherit'});
  if(deploy.status!==0)throw new Error('Deploy failed');
  let healthy=false;
  for(let attempt=0;attempt<6;attempt++){
    try{const health=await fetch(`${target}/health`);healthy=health.ok;}catch{healthy=false;}
    if(healthy)break;
    await new Promise(resolve=>setTimeout(resolve,2000));
  }
  if(!healthy)throw new Error('Health check failed after deployment propagation');
  const forbidden=await fetch(`${target}/telegram/webhook`,{method:'POST',body:'{}'});if(forbidden.status!==403)throw new Error('Webhook validation failed');
  await api('setMyCommands',{commands:[{command:'start',description:'Приветствие и меню'},{command:'assistant',description:'Информационный помощник'},{command:'store',description:'Адрес магазина'},{command:'menu',description:'Вернуться в меню'},{command:'help',description:'Помощь'}]});
  await api('setMyDescription',{description:'Esco в Telegram. Открой приложение, узнай адрес магазина или задай информационный вопрос. Нажми «Старт», чтобы открыть меню.'});
  await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Esco',web_app:{url:'https://esco-miniapp.todominate-ai.workers.dev'}}});
  await api('setWebhook',{url:`${target}/telegram/webhook`,secret_token:secret,allowed_updates:['message','callback_query'],max_connections:2,drop_pending_updates:false});
  const check=await api('getWebhookInfo');
  if(check.url!==`${target}/telegram/webhook`)throw new Error('Webhook not set');
  const menu=await api('getChatMenuButton');
  console.log(JSON.stringify({bot:`https://t.me/${bot.username}`,webhook:'active',pending:check.pending_update_count,defaultMenu:menu.type,appUrl:menu.web_app?.url,previousWebhook:old.url?'present':'absent',commands:(await api('getMyCommands')).map(c=>c.command)}));
}finally{unlinkSync(file);}
