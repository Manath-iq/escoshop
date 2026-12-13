import {Bell,BellRing,Heart} from 'lucide-react';
import type {Product} from './catalog';
import {Glass} from './Glass';

/** Помощник → избранные товары и напоминания «сообщить, когда появится» (бот пишет в Telegram). */
export function StockReminders({products,favorites,alerts,onToggle,onOpen,onCatalog}:{products:Product[];favorites:Set<string>;alerts:Set<string>;onToggle:(kind:'favorite'|'alert',p:Product)=>void;onOpen:(p:Product)=>void;onCatalog:()=>void}){
  const list=products.filter(p=>favorites.has(p.id)||alerts.has(p.id));
  return <section className="stock-reminders" aria-labelledby="stock-title">
    <div className="stock-head"><h2 id="stock-title">Напоминания о наличии</h2><p>Добавь товар в избранное. Если его нет в наличии, включи колокольчик, и бот напишет, когда он появится.</p></div>
    <div className="list-stage"><Glass className="faq-list stock-list">{list.length?list.map(p=>{
      const out=p.inStock===false,on=alerts.has(p.id);
      return <div className="stock-row" key={p.id}>
        <button className="stock-open" onClick={()=>onOpen(p)}><img src={p.image} alt="" width={44} height={44}/><span><strong>{p.name}</strong><small className={out?'out':'in'}>{out?(on?'Нет в наличии · напомним':'Нет в наличии'):'В наличии'}</small></span></button>
        {out?<button className="icon-button stock-bell" aria-pressed={on} aria-label={on?`Не напоминать про ${p.name}`:`Сообщить, когда появится ${p.name}`} onClick={()=>onToggle('alert',p)}>{on?<BellRing size={20}/>:<Bell size={20}/>}</button>
          :<button className="icon-button stock-heart" aria-pressed="true" aria-label={`Убрать из избранного ${p.name}`} onClick={()=>onToggle('favorite',p)}><Heart size={19} fill="currentColor"/></button>}
      </div>;}):<button className="stock-empty" onClick={onCatalog}><Heart size={19}/><span>Избранного пока нет. Открой каталог и нажми «В избранное» у товара.</span></button>}
    </Glass></div>
  </section>;
}
