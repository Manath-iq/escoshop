import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {readFile} from 'node:fs/promises';
import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';

const token='synthetic-integration-token';
const mf=new Miniflare(convertV4MiniflareOptions({modules:true,scriptPath:'.cloudflare/output/v1/workers/default/bundle/index.js',compatibilityDate:'2026-12-08',d1Databases:['DB'],bindings:{BOT_TOKEN:token}}));
try{
  const db=await mf.getD1Database('DB');
  for(const file of ['migrations/0001_init.sql','migrations/0002_catalog.sql']){
    const sql=await readFile(file,'utf8');
    await db.batch(sql.split(';').map(s=>s.trim()).filter(Boolean).map(s=>db.prepare(s)));
  }
  const origin='http://localhost';
  async function session(id){
    const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id,first_name:'Test'})});
    const secret=createHmac('sha256','WebAppData').update(token).digest();
    const check=[...params.entries()].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>`${k}=${v}`).join('\n');
    params.set('hash',createHmac('sha256',secret).update(check).digest('hex'));
    const response=await mf.dispatchFetch(origin+'/api/session',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify({initData:params.toString()})});
    assert.equal(response.status,200);return {cookie:response.headers.get('Set-Cookie').split(';')[0],data:await response.json()};
  }
  const admin=await session(726186585),second=await session(784079458),guest=await session(999);
  assert.equal(admin.data.isAdmin,true);assert.equal(second.data.isAdmin,true);assert.equal(guest.data.isAdmin,false);
  const image=await readFile('public/assets/products/magsafe-case.webp');
  const fields={name:'iPhone Test',brand:'Apple',category:'Смартфоны',caption:'256 ГБ',color:'Чёрный',description:'Integration fixture',specs:[['Память','256 ГБ']],imageData:'data:image/webp;base64,'+image.toString('base64')};
  const mutate=(method,body,cookie=admin.cookie)=>mf.dispatchFetch(origin+'/api/admin/products',{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},body:JSON.stringify(body)});
  assert.equal((await mutate('POST',fields,guest.cookie)).status,403);
  const created=await mutate('POST',fields);assert.equal(created.status,201);const {id}=await created.json();
  let all=await (await mf.dispatchFetch(origin+'/api/products')).json();let item=all.products.find(p=>p.id===id);assert.equal(item.name,'iPhone Test');
  const photo=await mf.dispatchFetch(origin+item.image);assert.equal(photo.status,200);assert.equal(photo.headers.get('Content-Type'),'image/webp');
  assert.ok(Buffer.from(await photo.arrayBuffer()).equals(image),'Returned image bytes must exactly match upload');
  assert.equal((await mutate('PUT',{...item,name:'iPhone Updated'},second.cookie)).status,200);
  assert.equal((await mutate('PUT',{...item,name:'Stale update'})).status,409);
  all=await (await mf.dispatchFetch(origin+'/api/products')).json();item=all.products.find(p=>p.id===id);
  assert.equal(item.name,'iPhone Updated');
  assert.equal((await mutate('DELETE',{id,revision:item.revision},second.cookie)).status,200);
  all=await (await mf.dispatchFetch(origin+'/api/products')).json();assert.ok(!all.products.some(p=>p.id===id));
  const seed=all.products[0];assert.equal((await mutate('PUT',{...seed,name:'Edited seed'})).status,200);
  all=await (await mf.dispatchFetch(origin+'/api/products')).json();assert.equal(all.products.find(p=>p.id===seed.id).name,'Edited seed');
  console.log('PASS: real Worker + D1 sessions, both admins, guest denial, create, binary image, edit, stale-write rejection, delete, seeded-product edit.');
}finally{await mf.dispose();}
