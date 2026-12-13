import { validateInitData, digest, type TelegramUser } from './auth';
import {isAdmin,listProducts,parseProduct,decodeImage} from './catalog';
import {notifyCatalogEvent} from './stock';
type Bindings = { DB:D1Database; BOT_TOKEN:string; ASSETS:Fetcher };
const json=(data:unknown,status=200,headers:Record<string,string>={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
export default {
  async fetch(request:Request,env:Bindings,ctx?:ExecutionContext):Promise<Response> {
    const url=new URL(request.url);
    if(!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);
    if(request.method!=='GET' && request.headers.get('Origin')!==url.origin) return json({error:'Недопустимый источник запроса'},403);
    try {
      if(url.pathname==='/api/products'&&request.method==='GET')return json({products:await listProducts(env.DB)});
      if(url.pathname.startsWith('/api/product-images/')&&request.method==='GET'){
        const id=url.pathname.split('/').at(-1)!;
        if(!/^[a-zA-Z0-9-]{1,80}$/.test(id))return json({error:'Не найдено'},404);
        const row=await env.DB.prepare('SELECT image,image_type FROM catalog_products WHERE id=? AND deleted=0').bind(id).first<{image:number[];image_type:string}>();
        if(!row?.image||!row.image_type)return json({error:'Фото не найдено'},404);
        return new Response(Uint8Array.from(row.image),{headers:{'Content-Type':row.image_type,'Cache-Control':'public, max-age=300','X-Content-Type-Options':'nosniff'}});
      }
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
        return json({user,isAdmin:isAdmin(user.id)},200,{'Set-Cookie':`esco_session=${token}; HttpOnly; Secure; SameSite=None; Path=/api; Max-Age=86400`});
      }
      const token=request.headers.get('Cookie')?.match(/(?:^|;\s*)esco_session=([^;]+)/)?.[1];
      if(!token) return json({error:'Откройте приложение из Telegram'},401);
      const session=await env.DB.prepare('SELECT user_id FROM sessions WHERE token_hash=? AND expires>?').bind(await digest(token),Math.floor(Date.now()/1000)).first<{user_id:number}>();
      if(!session) return json({error:'Сессия истекла. Откройте приложение заново.'},401);
      if(url.pathname==='/api/admin/products'){
        if(!isAdmin(session.user_id))return json({error:'Нет доступа к управлению каталогом'},403);
        if(!['POST','PUT','DELETE'].includes(request.method))return json({error:'Метод не поддерживается'},405);
        const raw=await request.text();if(raw.length>570000)return json({error:'Слишком большой запрос'},413);
        let body:Record<string,unknown>;try{body=JSON.parse(raw);if(!body||typeof body!=='object')throw new Error();}catch{return json({error:'Некорректный запрос'},400);}
        const create=request.method==='POST';
        const current=create?null:(await listProducts(env.DB)).find(p=>p.id===body.id);
        if(!create&&!current)return json({error:'Товар уже удалён или не найден'},404);
        if(!create&&body.revision!==current!.revision)return json({error:'Товар уже изменён. Обнови каталог и открой его заново.'},409);
        const id=create?crypto.randomUUID():current!.id,revision=create?1:current!.revision+1;
        if(request.method==='DELETE'){
          const result=await env.DB.prepare('INSERT INTO catalog_products(id,data,revision,deleted,updated_by) VALUES (?, ?, ?, 1, ?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,image=NULL,image_type=NULL,revision=excluded.revision,deleted=1,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP WHERE catalog_products.revision=? AND catalog_products.deleted=0').bind(id,'{}',revision,session.user_id,current!.revision).run();
          if(!result.meta.changes)return json({error:'Товар изменён другим администратором. Обнови каталог.'},409);
          return json({ok:true});
        }
        try{
          const fields=parseProduct(body),image=decodeImage(body.imageData);
          if(create&&!image)return json({error:'Добавь фотографию товара'},400);
          const data=JSON.stringify({...fields,image:current?.image||`/api/product-images/${id}?v=${revision}`});
          const result=await env.DB.prepare('INSERT INTO catalog_products(id,data,image,image_type,revision,updated_by) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data,image=COALESCE(excluded.image,catalog_products.image),image_type=COALESCE(excluded.image_type,catalog_products.image_type),revision=excluded.revision,updated_by=excluded.updated_by,updated_at=CURRENT_TIMESTAMP WHERE catalog_products.revision=? AND catalog_products.deleted=0').bind(id,data,image?.bytes||null,image?.type||null,revision,session.user_id,current?.revision??0).run();
          if(!result.meta.changes)return json({error:'Товар изменён другим администратором. Обнови каталог.'},409);
          const reason=create?(fields.inStock?'new':null):(current?.inStock===false&&fields.inStock?'restock':null);
          if(reason&&env.BOT_TOKEN){const job=notifyCatalogEvent(env.DB,env.BOT_TOKEN,{id,name:fields.name,category:fields.category,brand:fields.brand},url.origin,reason).catch(()=>0);if(ctx)ctx.waitUntil(job);else await job;}
          return json({ok:true,id,revision},create?201:200);
        }catch(e){if(e instanceof Error&&!(e.message.includes('D1')||e.message.includes('SQL')))return json({error:e.message},400);throw e;}
      }
      if(url.pathname==='/api/favorites') {
        if(request.method==='GET') {
          const result=await env.DB.prepare('SELECT product_id FROM favorites WHERE user_id=? ORDER BY created_at DESC').bind(session.user_id).all<{product_id:string}>();
          return json({ids:result.results.map(x=>x.product_id)});
        }
        if(request.method==='PUT') {
          const text=await request.text();
          if(text.length>512) return json({error:'Слишком большой запрос'},413);
          const body=JSON.parse(text);
           if(!(await listProducts(env.DB)).some(p=>p.id===body.id)||typeof body.saved!=='boolean') return json({error:'Неизвестный предмет'},400);
          await (body.saved?env.DB.prepare('INSERT OR IGNORE INTO favorites(user_id,product_id) VALUES (?,?)'):env.DB.prepare('DELETE FROM favorites WHERE user_id=? AND product_id=?')).bind(session.user_id,body.id).run();
          return json({ok:true});
        }
      }
      if(url.pathname==='/api/subs') {
        const list=async()=>(await env.DB.prepare('SELECT id,category,brand FROM catalog_subs WHERE user_id=? ORDER BY created_at').bind(session.user_id).all<{id:string;category:string;brand:string}>()).results;
        if(request.method==='GET') return json({subs:await list()});
        const text=await request.text();
        if(text.length>512) return json({error:'Слишком большой запрос'},413);
        let body:{id?:unknown;category?:unknown;brand?:unknown};try{body=JSON.parse(text);}catch{return json({error:'Некорректный запрос'},400);}
        if(request.method==='POST') {
          const category=typeof body.category==='string'?body.category.trim().slice(0,50):'',brand=typeof body.brand==='string'?body.brand.trim().slice(0,60):'';
          const current=await list();
          if(current.some(s=>s.category===category&&s.brand===brand)) return json({subs:current});
          if(current.length>=10) return json({error:'Не больше 10 подписок. Удали ненужные.'},409);
          await env.DB.prepare('INSERT INTO catalog_subs(id,user_id,category,brand) VALUES (?,?,?,?)').bind(crypto.randomUUID(),session.user_id,category,brand).run();
          return json({subs:await list()},201);
        }
        if(request.method==='DELETE') {
          if(typeof body.id!=='string') return json({error:'Некорректный запрос'},400);
          await env.DB.prepare('DELETE FROM catalog_subs WHERE id=? AND user_id=?').bind(body.id,session.user_id).run();
          return json({subs:await list()});
        }
        return json({error:'Метод не поддерживается'},405);
      }
      if(url.pathname==='/api/stock-alerts') {
        if(request.method==='GET') {
          const result=await env.DB.prepare('SELECT product_id FROM stock_alerts WHERE user_id=? ORDER BY created_at DESC').bind(session.user_id).all<{product_id:string}>();
          return json({ids:result.results.map(x=>x.product_id)});
        }
        if(request.method==='PUT') {
          const text=await request.text();
          if(text.length>512) return json({error:'Слишком большой запрос'},413);
          let body:{id?:unknown;on?:unknown};try{body=JSON.parse(text);}catch{return json({error:'Некорректный запрос'},400);}
          const product=(await listProducts(env.DB)).find(p=>p.id===body.id);
          if(!product||typeof body.on!=='boolean') return json({error:'Неизвестный товар'},400);
          if(body.on&&product.inStock!==false) return json({error:'Товар уже в наличии'},409);
          await (body.on?env.DB.prepare('INSERT OR IGNORE INTO stock_alerts(user_id,product_id) VALUES (?,?)'):env.DB.prepare('DELETE FROM stock_alerts WHERE user_id=? AND product_id=?')).bind(session.user_id,product.id).run();
          return json({ok:true});
        }
      }
      return json({error:'Не найдено'},404);
    } catch {return json({error:'Не удалось связаться с магазином. Попробуйте ещё раз.'},503);}
  }
} satisfies ExportedHandler<Bindings>;
