import {test} from 'node:test';
import assert from 'node:assert/strict';
import {decodeImage,isAdmin,parseProduct} from './catalog';
import worker from './index';

test('only the two exact verified Telegram IDs have admin access',()=>{
  assert.equal(isAdmin(726186585),true);assert.equal(isAdmin(784079458),true);
  for(const id of [0,1,726186584,784079459,NaN])assert.equal(isAdmin(id),false);
});
test('product validation rejects missing names and excessive data',()=>{
  const product={name:' iPhone 16 ',brand:'Apple',category:'Смартфоны',color:'Чёрный',caption:'256 ГБ',description:'Телефон',specs:[['Память','256 ГБ']]};
  assert.equal(parseProduct(product).name,'iPhone 16');
  assert.equal(parseProduct(product).inStock,true);assert.equal(parseProduct({...product,inStock:false}).inStock,false);
  assert.throws(()=>parseProduct({...product,name:''}));assert.throws(()=>parseProduct({...product,description:'x'.repeat(3001)}));assert.throws(()=>parseProduct({...product,specs:[['invalid']]}));
});
test('image validator refuses SVG, mismatched and oversized files',()=>{
  assert.equal(decodeImage(undefined),null);
  assert.throws(()=>decodeImage('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='));
  assert.throws(()=>decodeImage('data:image/png;base64,'+btoa('not a real png image')));
  assert.throws(()=>decodeImage('x'.repeat(550001)));
});
test('admin API rejects guest, other user, and cross-origin writes',async()=>{
  const db={prepare(){return {bind(){return this;},async first(){return {user_id:999};}};}} as unknown as D1Database;
  const env={DB:db,BOT_TOKEN:'test',ASSETS:{} as Fetcher};
  const base={method:'POST',body:JSON.stringify({name:'iPhone',isAdmin:true,user_id:726186585})};
  const guest=await worker.fetch(new Request('https://esco.test/api/admin/products',{...base,headers:{Origin:'https://esco.test'}}),env);assert.equal(guest.status,401);
  const other=await worker.fetch(new Request('https://esco.test/api/admin/products',{...base,headers:{Origin:'https://esco.test',Cookie:'esco_session=test'}}),env);assert.equal(other.status,403);
  const cross=await worker.fetch(new Request('https://esco.test/api/admin/products',{...base,headers:{Origin:'https://other.test',Cookie:'esco_session=test'}}),env);assert.equal(cross.status,403);
});
