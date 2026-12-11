export type TelegramUser = {id:number;first_name:string;last_name?:string;username?:string;photo_url?:string};
const enc = new TextEncoder();
async function key(raw:BufferSource) { return crypto.subtle.importKey('raw',raw,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']); }
export async function validateInitData(raw:string,token:string,now=Math.floor(Date.now()/1000)):Promise<TelegramUser> {
  if (!raw || raw.length>12000) throw new Error('Invalid data');
  const params=new URLSearchParams(raw);
  const keys=[...params.keys()];
  if(new Set(keys).size!==keys.length) throw new Error('Duplicate fields');
  const hash=params.get('hash') || '';
  if(!/^[a-f0-9]{64}$/i.test(hash)) throw new Error('Invalid signature');
  params.delete('hash');
  const data=[...params.entries()].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([k,v])=>`${k}=${v}`).join('\n');
  const secret=await crypto.subtle.sign('HMAC',await key(enc.encode('WebAppData')),enc.encode(token));
  const signature=Uint8Array.from(hash.match(/../g)!,x=>parseInt(x,16));
  if(!await crypto.subtle.verify('HMAC',await key(secret),signature,enc.encode(data))) throw new Error('Invalid signature');
  const date=Number(params.get('auth_date'));
  if(!Number.isInteger(date)||date>now+30||now-date>600) throw new Error('Expired data');
  const user=JSON.parse(params.get('user')||'null');
  if(!user || !Number.isSafeInteger(user.id)||user.id<=0||typeof user.first_name!=='string') throw new Error('Invalid user');
  return {id:user.id,first_name:user.first_name.slice(0,128),last_name:typeof user.last_name==='string'?user.last_name.slice(0,128):undefined,username:typeof user.username==='string'?user.username:undefined,photo_url:typeof user.photo_url==='string'&&user.photo_url.startsWith('https://')?user.photo_url:undefined};
}
export async function digest(value:string) {return [...new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');}
