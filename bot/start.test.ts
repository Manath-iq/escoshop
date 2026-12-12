import {test} from 'node:test';
import assert from 'node:assert/strict';
import worker from './index';

test('/start works for two different users without Gemini',async()=>{
  const original=globalThis.fetch;const sent:{chat_id:number;text:string;reply_markup?:unknown}[]=[];
  globalThis.fetch=async(_input,init)=>{sent.push(JSON.parse(String(init?.body)));return Response.json({ok:true});};
  const statement={bind(){return this;},async run(){return {meta:{changes:1}};}};
  const db={prepare(){return statement;},async batch(){return [];}} as unknown as D1Database;
  try{
    for(const id of [101,202]){
      const request=new Request('https://example.test/telegram/webhook',{method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':'test-secret'},body:JSON.stringify({update_id:id,message:{message_id:1,chat:{id,type:'private'},from:{id},text:'/start'}})});
      const response=await worker.fetch(request,{DB:db,BOT_TOKEN:'synthetic-token',WEBHOOK_SECRET:'test-secret'});
      assert.equal(response.status,200);
    }
    assert.deepEqual(sent.map(s=>s.chat_id),[101,202]);
    for(const message of sent){assert.match(message.text,/Привет! Это Esco/);assert.ok(message.reply_markup);}
  }finally{globalThis.fetch=original;}
});
