import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {validateInitData} from './auth';
const token='synthetic-test-token';
const now=1800000000;
function signed(date=now,user={id:42,first_name:'Ирина'}){
  const p=new URLSearchParams({auth_date:String(date),query_id:'test',user:JSON.stringify(user)});
  const secret=createHmac('sha256','WebAppData').update(token).digest();
  const check=[...p.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join('\n');
  p.set('hash',createHmac('sha256',secret).update(check).digest('hex'));return p.toString();
}
test('accepts a signed user without username or photo',async()=>{const user=await validateInitData(signed(),token,now);assert.equal(user.id,42);assert.equal(user.username,undefined);});
test('rejects tampered user',async()=>{const p=new URLSearchParams(signed());p.set('user',JSON.stringify({id:9,first_name:'Other'}));await assert.rejects(validateInitData(p.toString(),token,now));});
test('rejects old and future data',async()=>{await assert.rejects(validateInitData(signed(now-601),token,now));await assert.rejects(validateInitData(signed(now+31),token,now));});
test('rejects duplicate fields and wrong bot',async()=>{await assert.rejects(validateInitData(signed()+'&auth_date='+now,token,now));await assert.rejects(validateInitData(signed(),'other',now));});
test('rejects unsigned browser identity',async()=>{await assert.rejects(validateInitData('user='+encodeURIComponent(JSON.stringify({id:42,first_name:'Fake'})),token,now));});
