import { validateInitData, digest, type TelegramUser } from './auth';
import { products } from '../src/catalog';
type Bindings = { DB:D1Database; BOT_TOKEN:string; ASSETS:Fetcher };
const json=(data:unknown,status=200,headers:Record<string,string>={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export default {
  async fetch(request:Request,env:Bindings):Promise<Response> {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if(request.method!=='GET' && request.headers.get('Origin')!==url.origin) return json({error:'Недопустимый источник запроса'},403);
    try {
      if(url.pathname==='/api/session' && request.method==='POST') {
        if(!env.BOT_TOKEN) return json({error:'Вход пока недоступен. Попробуйте позже.'},503);
        if(Number(request.headers.get('Content-Length'))>16000) return json({error:'Слишком большой запрос'},413);
        const text=await request.text();
        if(text.length>16000) return json({error:'Слишком большой запрос'},413);
        let user:TelegramUser;
        try { const body=JSON.parse(text); user=await validateInitData(body.initData,env.BOT_TOKEN); }
        catch {return json({error:'Не удалось подтвердить вход. Откройте приложение заново из Telegram.'},401);}
        const token=crypto.randomUUID()+crypto.randomUUID();
        const expires= Math.floor(Date.now()/1000)+86400;
        await env.DB.batch([
          env.DB.prepare('INSERT INTO users (id,profile) VALUES (?,?) ON CONFLICT(id) DO UPDATE SET profile=excluded.profile').bind(user.id,JSON.stringify(user)),
          env.DB.prepare('INSERT INTO sessions (token_hash,user_id,expires) VALUES (?,?,?)').bind(await digest(token),user.id,expires),
          env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Math.floor(Date.now()/1000))
        ]);
        return json({user},200,{'Set-Cookie':`esco_session=${token}; HttpOnly; Secure; SameSite=None; Path=/api; Max-Age=86400`});
      }
      const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)esco_session=([^;]+)/)?.[1];
      if(!token) return json({error:'Откройте приложение из Telegram'},401);
      const session=await env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires>?').bind(await digest(token),Math.floor(Date.now()/1000)).first<{user_id:number}>();
      if(!session) return json({error:'Сессия истекла. Откройте приложение заново.'},401);
      if(url.pathname==='/api/favorites') {
        if(request.method==='GET') {
          const result=await env.DB.prepare('SELECT product_id FROM favorites WHERE user_id=? ORDER BY created_at DESC').bind(session.user_id).all<{product_id:string}>();
          return json({ids:result.results.map(x=>x.product_id)});
        }
        if(request.method==='PUT') {
          const text=await request.text();
          if(text.length>512) return json({error:'Слишком большой запрос'},413);
          const body=JSON.parse(text);
          if(!products.some(p=>p.id===body.id)||typeof body.saved!=='boolean') return json({error:'Неизвестный предмет'},400);
          await (body.saved?env.DB.prepare('INSERT OR IGNORE INTO favorites(user_id,product_id) VALUES (?,?)'):env.DB.prepare('DELETE FROM favorites WHERE user_id=? AND product_id=?')).bind(session.user_id,body.id).run();
          return json({ok:true});
        }
      }
      return json({error:'Не найдено'},404);
    } catch {return json({error:'Не удалось связаться с магазином. Попробуйте ещё раз.'},503);}
  }
} satisfies ExportedHandler<Bindings>;
