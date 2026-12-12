import {writeFileSync,unlinkSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {resolve} from 'node:path';

const token=process.env.BOT_TOKEN,key=process.env.GEMINI_API_KEY;
if(!token||!key)throw new Error('Provide both credentials through the private secret card');
const target='https://esco-info-bot.todominate-ai.workers.dev';
async function api(method,body){
  let response;
  try{response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});}
  catch{throw new Error('Telegram connection failed');}
  const data=await response.json();if(!response.ok||!data.ok)throw new Error(`Telegram ${method} failed (HTTP ${response.status})`);
  return data.result;
}
const bot=await api('getMe',{});
const existing=await api('getWebhookInfo',{});
if(existing.url&&existing.url!==`${target}/telegram/webhook`)throw new Error('Another webhook is already installed. No changes were made.');
let response;
try{response=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers:{'x-goog-api-key':key},signal:AbortSignal.timeout(20000)});}
catch{throw new Error('Gemini connection failed');}
if(!response.ok)throw new Error(`Gemini credentials or API access rejected (HTTP ${response.status})`);
const {models=[]}=await response.json();
const available=models.filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.replace('models/',''));
const model=['gemini-2.5-flash-lite','gemini-2.5-flash','gemini-3.1-flash-lite','gemini-3-flash-preview'].find(m=>available.includes(m))||available.find(m=>/flash-lite/.test(m)&&!/(preview|image|audio)/.test(m));
if(!model)throw new Error('No supported Flash model available');
let probe;
try{probe=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:'Ответь одним словом: готово'}]}],generationConfig:{maxOutputTokens:64}}),signal:AbortSignal.timeout(25000)});}
catch{throw new Error('Gemini generation probe timed out');}
if(!probe.ok)throw new Error(`Gemini generation unavailable (HTTP ${probe.status}). No deployment performed.`);
const answer=await probe.json();
if(!answer.candidates?.[0]?.content?.parts?.some(p=>p.text))throw new Error('Gemini returned no text');
console.log(`Gemini connection verified: ${model}`);
const webhookSecret=randomBytes(32).toString('hex');
const path=resolve('bot/.dev.vars.activation.json');
try{
  writeFileSync(path,JSON.stringify({BOT_TOKEN:token,GEMINI_API_KEY:key,GEMINI_MODEL:model,WEBHOOK_SECRET:webhookSecret}),{mode:0o600});
  const result=spawnSync('npx',['cf','deploy','--prebuilt','--secrets-file',path],{cwd:resolve('bot'),stdio:'inherit'});
  if(result.status!==0)throw new Error('Worker deployment failed');
  const health=await fetch(`${target}/health`);if(!health.ok)throw new Error('Worker health check failed');
  const denied=await fetch(`${target}/telegram/webhook`,{method:'POST',body:'{}'});if(denied.status!==403)throw new Error('Webhook secret validation failed');
  await api('setMyCommands',{commands:[{command:'start',description:'Приветствие и меню'},{command:'assistant',description:'Задать информационный вопрос'},{command:'store',description:'Адрес магазина'},{command:'menu',description:'Вернуться в меню'},{command:'help',description:'Помощь и обработка данных'}]});
  await api('setChatMenuButton',{menu_button:{type:'web_app',text:'Открыть Esco',web_app:{url:'https://esco-miniapp.todominate-ai.workers.dev'}}});
  await api('setWebhook',{url:`${target}/telegram/webhook`,secret_token:webhookSecret,allowed_updates:['message','callback_query'],max_connections:2,drop_pending_updates:false});
  const confirmed=await api('getWebhookInfo',{});if(confirmed.url!==`${target}/telegram/webhook`)throw new Error('Webhook verification failed');
  console.log(JSON.stringify({bot:`https://t.me/${bot.username}`,worker:target,model,webhook:'active',commands:'configured',generationProbe:'passed'}));
}finally{unlinkSync(path);}
