import {useEffect,useState} from 'react';
import {BellPlus,X} from 'lucide-react';
import type {Product} from './catalog';
import {Glass} from './Glass';
import {haptic} from './telegram';

export type CatalogSub={id:string;category:string;brand:string};
const label=(s:CatalogSub)=>[s.category||'Все категории',s.brand?`· ${s.brand}`:''].filter(Boolean).join(' ');

/** Подписка по параметрам товара: категория и бренд. Бот пишет, когда такой товар добавят или вернут в наличие. */
export function CatalogSubscriptions({products,live,local,onNotice}:{products:Product[];live:boolean;local:boolean;onNotice:(text:string)=>void}){
  const categories=[...new Set(products.map(p=>p.category).filter(Boolean))];
  const [category,setCategory]=useState(''),[brand,setBrand]=useState('');
  const brands=[...new Set(products.filter(p=>!category||p.category===category).map(p=>p.brand).filter(Boolean))];
  const [subs,setSubs]=useState<CatalogSub[]>([]),[busy,setBusy]=useState(false);
  useEffect(()=>{if(!live)return;void fetch('/api/subs').then(r=>r.ok?r.json() as Promise<{subs:CatalogSub[]}>:{subs:[]}).then(d=>setSubs(d.subs)).catch(()=>undefined);},[live]);
  useEffect(()=>{if(brand&&!brands.includes(brand))setBrand('');},[category]);
  async function call(method:'POST'|'DELETE',body:unknown){
    if(!live&&!local){onNotice('Открой приложение из Telegram');return null;}
    if(!live){const b=body as Partial<CatalogSub>;return method==='POST'?[...subs,{id:String(Date.now()),category:b.category||'',brand:b.brand||''}]:subs.filter(s=>s.id!==b.id);}
    const response=await fetch('/api/subs',{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const data=await response.json() as {subs?:CatalogSub[];error?:string};
    if(!response.ok)throw new Error(data.error||'Не удалось сохранить');
    return data.subs||[];
  }
  async function add(){
    if(busy)return;setBusy(true);
    try{const next=await call('POST',{category,brand});if(next){setSubs(next);haptic('success');onNotice('Подписка оформлена, бот напишет');}}
    catch(e){onNotice(e instanceof Error?e.message:'Не удалось сохранить');}finally{setBusy(false);}
  }
  async function remove(id:string){
    try{const next=await call('DELETE',{id});if(next){setSubs(next);haptic('selection');}}catch{onNotice('Не удалось удалить. Попробуй ещё раз.');}
  }
  const chips=(items:string[],value:string,set:(v:string)=>void,any:string)=><div className="sub-chips">{['',...items].map(item=><button key={item||'any'} aria-pressed={value===item} onClick={()=>set(item)}>{item||any}</button>)}</div>;
  return <section className="catalog-subs" aria-labelledby="subs-title">
    <div className="stock-head"><h2 id="subs-title">Новые поступления</h2><p>Выбери категорию и бренд. Бот напишет в Telegram, когда такой товар появится в каталоге или вернётся в наличие.</p></div>
    <div className="list-stage"><Glass className="faq-list sub-form">
      <span className="sub-label">Категория</span>{chips(categories,category,setCategory,'Любая')}
      <span className="sub-label">Бренд</span>{chips(brands,brand,setBrand,'Любой')}
      <button className="button button-primary sub-add" disabled={busy} onClick={()=>void add()}><BellPlus size={18}/> Подписаться</button>
    </Glass></div>
    {subs.length>0&&<div className="list-stage"><Glass className="faq-list stock-list">{subs.map(s=><div className="stock-row" key={s.id}><span className="sub-name">{label(s)}</span><button className="icon-button" aria-label={`Отписаться: ${label(s)}`} onClick={()=>void remove(s.id)}><X size={18}/></button></div>)}</Glass></div>}
  </section>;
}
