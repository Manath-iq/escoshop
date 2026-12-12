import {ADDRESS,APP_URL,ASSISTANT_INTRO,SELECTION_REPLY,SYSTEM,selectionRequest} from './policy';
import {checkGemini} from './gemini-check';
type Env={DB:D1Database;BOT_TOKEN:string;GEMINI_API_KEY?:string;GEMINI_MODEL?:string;GEMINI_CHECK_SECRET?:string;WEBHOOK_SECRET:string};
type Message={message_id:number;from?:{id:number;is_bot?:boolean};chat:{id:number;type:string};text?:string};
type Update={update_id:number;message?:Message;callback_query?:{id:string;from:{id:number};message?:Message;data?:string}};
const keyboard={inline_keyboard:[[{text:'Открыть приложение',web_app:{url:APP_URL}}],[{text:'Задать вопрос',callback_data:'assistant'},{text:'Адрес магазина',callback_data:'store'}]]};
const menu={inline_keyboard:[[{text:'В меню',callback_data:'menu'}]]};
async function telegram(env:Env,method:string,body:unknown){
  let response:Response;
  try{response=await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(10000)});}
  catch{throw new Error('Telegram unavailable');}
  const result=await response.json() as {ok:boolean};
  if(!response.ok||!result.ok)throw new Error('Telegram request failed');
}
const send=(env:Env,chat_id:number,text:string,reply_markup:unknown=menu)=>telegram(env,'sendMessage',{chat_id,text,reply_markup,link_preview_options:{is_disabled:true}});
async function generate(env:Env,text:string){
  if(!env.GEMINI_API_KEY||!env.GEMINI_MODEL)throw new Error('Assistant not configured');
  const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent`,{
    method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
    body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents:[{role:'user',parts:[{text}]}],generationConfig:{temperature:0.2,maxOutputTokens:700}}),
    signal:AbortSignal.timeout(20000)
  });
  if(!response.ok)throw new Error('Assistant unavailable');
  const result=await response.json() as {candidates?:{content?:{parts?:{text?:string}[]};finishReason?:string}[]};
  const candidate=result.candidates?.[0];
  if(candidate?.finishReason!=='STOP')throw new Error('Incomplete assistant response');
  const answer=candidate.content?.parts?.map(p=>p.text||'').join('').trim();
  if(!answer)throw new Error('Empty assistant response');
  return answer.slice(0,3500);
}
export async function validWebhookSecret(actual:string,expected:string){
  if(!actual||!expected)return false;
  const encoder=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',encoder.encode(expected),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
  const signature=await crypto.subtle.sign('HMAC',key,encoder.encode(expected));
  return crypto.subtle.verify('HMAC',key,signature,encoder.encode(actual));
}
async function handle(update:Update,env:Env){
  const message=update.message||update.callback_query?.message;
  const user=update.callback_query?.from||update.message?.from;
  if(!message||message.chat.type!=='private'||!user||('is_bot' in user&&user.is_bot))return;
  const chat=message.chat.id;
  if(chat!==user.id)return;
  const callback=update.callback_query;
  if(callback)await telegram(env,'answerCallbackQuery',{callback_query_id:callback.id});
  const text=(update.message?.text||'').trim();
  const command=text.split(/\s/)[0].split('@')[0].toLowerCase();
  const action=callback?.data||command;
  const mode=async(assistant:boolean)=>{await env.DB.prepare('INSERT INTO bot_modes(user_id,assistant) VALUES (?,?) ON CONFLICT(user_id) DO UPDATE SET assistant=excluded.assistant').bind(user.id,assistant?1:0).run();};
  if(action==='/start'&&text.split(/\s/)[1]==='assistant'){
    await mode(true);await send(env,chat,ASSISTANT_INTRO);return;
  }
  if(action==='/start'||action==='/menu'||action==='menu'){
    await mode(false);
    await send(env,chat,`Привет! Это Esco.\n\nЗдесь можно открыть приложение, узнать адрес магазина или задать информационный вопрос помощнику.\n\n${ADDRESS}`,keyboard);return;
  }
  if(action==='/store'||action==='store'){
    await send(env,chat,`${ADDRESS}\n\nЧасы работы уточняйте в торговом центре.`,{inline_keyboard:[[{text:'Открыть карту',url:'https://yandex.ru/maps/?text='+encodeURIComponent(ADDRESS)}],[{text:'В меню',callback_data:'menu'}]]});return;
  }
  if(action==='/assistant'||action==='assistant'){
    await mode(true);await send(env,chat,ASSISTANT_INTRO);return;
  }
  if(action==='/help'){
    await send(env,chat,'/start — приветствие и меню\n/assistant — информационный помощник\n/store — адрес магазина\n/menu — выйти из диалога\n\nВопросы помощнику передаются Google Gemini. Не отправляй личные данные. Текст переписки не сохраняется в нашей базе.',keyboard);return;
  }
  if(callback){await send(env,chat,'Эта кнопка устарела. Открой меню заново.',keyboard);return;}
  if(!text){await send(env,chat,'Пока я понимаю только текст. Напиши вопрос сообщением.');return;}
  if(text.length>1200){await send(env,chat,'Сократи вопрос до 1 200 символов.');return;}
  const state=await env.DB.prepare('SELECT assistant FROM bot_modes WHERE user_id=?').bind(user.id).first<{assistant:number}>();
  if(!state?.assistant){await send(env,chat,'Чтобы задать вопрос помощнику, нажми «Задать вопрос» или отправь /assistant.',keyboard);return;}
  if(selectionRequest(text)){await send(env,chat,SELECTION_REPLY);return;}
  if(/(?:адрес|где\s+(?:вы|магазин)|как\s+добраться)/iu.test(text)){await send(env,chat,ADDRESS);return;}
  if(!env.GEMINI_API_KEY||!env.GEMINI_MODEL){await send(env,chat,'ИИ-помощник пока подключается. Адрес магазина можно узнать через /store, приложение — открыть через /menu.');return;}
  const now=Math.floor(Date.now()/1000),day=new Date().toISOString().slice(0,10);
  const quota=await env.DB.prepare('INSERT INTO bot_usage(user_id,day,count,last_at) VALUES (?,?,1,?) ON CONFLICT(user_id,day) DO UPDATE SET count=count+1,last_at=excluded.last_at WHERE count<20 AND last_at<? RETURNING count').bind(user.id,day,now,now-5).first();
  if(!quota){await send(env,chat,'Слишком много вопросов подряд или достигнут дневной лимит помощника (20). Попробуй позже.');return;}
  try{
    await telegram(env,'sendChatAction',{chat_id:chat,action:'typing'});
    await send(env,chat,await generate(env,text));
  }catch{await send(env,chat,'Помощник сейчас недоступен. Попробуй задать вопрос позже. Адрес магазина доступен через /store.');}
}
export default {async fetch(request:Request,env:Env):Promise<Response>{
  const path=new URL(request.url).pathname;
  if(path==='/health'&&request.method==='GET')return Response.json({ok:true,service:'esco-info-bot'});
  if(path==='/internal/gemini-check'&&request.method==='POST'){
    if(!env.GEMINI_CHECK_SECRET||!await validWebhookSecret(request.headers.get('X-Check-Secret')||'',env.GEMINI_CHECK_SECRET))return new Response('Forbidden',{status:403});
    if(!env.GEMINI_API_KEY)return Response.json({ok:false,category:'NOT_CONFIGURED'});
    return Response.json(await checkGemini(env.GEMINI_API_KEY),{headers:{'Cache-Control':'no-store'}});
  }
  if(path!=='/telegram/webhook'||request.method!=='POST')return new Response('Not found',{status:404});
  if(!await validWebhookSecret(request.headers.get('X-Telegram-Bot-Api-Secret-Token')||'',env.WEBHOOK_SECRET))return new Response('Forbidden',{status:403});
  const body=await request.text();if(body.length>32000)return new Response('Too large',{status:413});
  let update:Update;try{update=JSON.parse(body);}catch{return new Response('Invalid JSON',{status:400});}
  if(!Number.isSafeInteger(update.update_id))return new Response('Invalid update',{status:400});
  try{
    const now=Math.floor(Date.now()/1000);
    const inserted=await env.DB.prepare('INSERT OR IGNORE INTO bot_updates(id,created_at) VALUES (?,?)').bind(update.update_id,now).run();
    if(!inserted.meta.changes)return new Response('OK');
    try{await handle(update,env);}catch{
      await env.DB.prepare('DELETE FROM bot_updates WHERE id=?').bind(update.update_id).run();
      return new Response('Retry',{status:503});
    }
    await env.DB.batch([env.DB.prepare('DELETE FROM bot_updates WHERE created_at<?').bind(now-604800),env.DB.prepare('DELETE FROM bot_usage WHERE day<?').bind(new Date(Date.now()-172800000).toISOString().slice(0,10))]);
    return new Response('OK');
  }catch{return new Response('Unavailable',{status:503});}
}} satisfies ExportedHandler<Env>;
