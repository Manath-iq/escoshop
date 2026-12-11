import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowUpRight, ArrowLeft, ArrowRight, Check, ChevronRight, Heart, House, LayoutGrid, MapPin, Search, SlidersHorizontal, UserRound, X, Sparkles, Plus, Minus, Wallet, Navigation, Copy } from 'lucide-react';
import { TactileGlassFx } from 'tactile-glass-ui';
import '@fontsource-variable/manrope';
import { categories, products, type Product } from './catalog';
import { haptic, setupTelegram, supports, telegram } from './telegram';
import type { TelegramUser } from '../worker/auth';
import './styles.css';
import './refinement.css';

const local = import.meta.env.DEV && ['localhost','127.0.0.1'].includes(location.hostname);
const tabs = [{id:'home',label:'Главная',icon:House},{id:'catalog',label:'Каталог',icon:LayoutGrid},{id:'favorites',label:'Избранное',icon:Heart},{id:'profile',label:'Профиль',icon:UserRound}] as const;
type Screen = 'home'|'catalog'|'favorites'|'profile'|'store';
const readLocal=():string[]=>{try{return JSON.parse(localStorage.getItem('esco-local-favorites')||'[]').filter((id:unknown)=>typeof id==='string'&&products.some(p=>p.id===id));}catch{return [];}};

function Glass({children,className=''}:{children:ReactNode;className?:string}) {
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=document.createElement('canvas'); const gl=canvas.getContext('webgl2');
    const supported=!!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext();
    const update=()=>setEnabled(supported&&!motion.matches);update();motion.addEventListener('change',update);
    return ()=>motion.removeEventListener('change',update);
  },[]);
  const content=<div className="glass-content">{children}</div>;
  return enabled?<TactileGlassFx className={`glass-hull ${className}`} dispersion={8} fluidBrightness={14} rim={24} frost={12} sheen={18} thickness={24} bevelWidth={3} shockwaveStrength={24} hoverBrightness={80}>{content}</TactileGlassFx>:<div className={`glass-fallback ${className}`}>{content}</div>;
}

function ObjectArt({family,hero=false}:{family:Product['family'];hero?:boolean}) {
  return <div aria-hidden="true" className={`object-art art-${family} ${hero?'art-hero':''}`}>
    {hero&&<><div className="orbital-ring"/><div className="glass-disc"/></>}
    {family==='orbit'?<div className="bottle"><div className="bottle-cap"/><div className="bottle-band"/><div className="bottle-body"><i/><span/></div></div>:family==='loop'?<div className="pouch"><div className="pouch-loop"/><div className="pouch-seam"/></div>:<div className="lamp"><div className="lamp-globe"/><div className="lamp-base"/></div>}
    <div className="object-shadow"/>
  </div>;
}
function Media({family,hero=false}:{family:Product['family'];hero?:boolean}) {
  const [failed,setFailed]=useState(false);
  return <div className={`media ${hero?'hero-media':''}`}><ObjectArt family={family} hero={hero}/>{!failed&&<img src={`/assets/esco/${hero?'hero':family}.webp`} alt="" onError={()=>setFailed(true)} loading={hero?'eager':'lazy'}/>}</div>;
}
function Avatar({user}:{user:TelegramUser|null}) {
  const [failed,setFailed]=useState(false);
  return <span className="avatar">{user?.photo_url&&!failed?<img src={user.photo_url} onError={()=>setFailed(true)} alt=""/>:user?`${user.first_name[0]||''}${user.last_name?.[0]||''}`:<UserRound size={23}/>}</span>;
}
function Sheet({title,children,footer,onClose}:{title:string;children:ReactNode;footer?:ReactNode;onClose:()=>void}) {
  const ref=useRef<HTMLDialogElement>(null);const start=useRef(0);
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close();},[]);
  return <dialog ref={ref} className="sheet" aria-labelledby="sheet-title" onClose={onClose} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right)ref.current?.close();}}>
    <div className="sheet-handle" onPointerDown={e=>{start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(e.clientY-start.current>65)ref.current?.close();}}><span/></div>
    <div className="sheet-heading"><h1 id="sheet-title" tabIndex={-1} autoFocus>{title}</h1><button className="icon-button" aria-label="Закрыть" onClick={()=>ref.current?.close()}><X/></button></div><div className="sheet-content">{children}</div>{footer&&<div className="sheet-footer">{footer}</div>}
  </dialog>;
}

function App(){
  const [history,setHistory]=useState<Screen[]>(['home']);const screen=history.at(-1)!;
  const [product,setProduct]=useState<Product|null>(null);const [filters,setFilters]=useState(false);
  const [category,setCategory]=useState('Всё');const [color,setColor]=useState('Все цвета');const [draftColor,setDraftColor]=useState(color);
  const [query,setQuery]=useState('');const [favorites,setFavorites]=useState<string[]>([]);
  const [user,setUser]=useState<TelegramUser|null>(null);const [auth,setAuth]=useState<'loading'|'ready'|'guest'|'error'>('loading');
  const [authError,setAuthError]=useState('');const [busy,setBusy]=useState<string[]>([]);const [toast,setToast]=useState('');
  const [retry,setRetry]=useState(0);const [walletInfo,setWalletInfo]=useState(false);
  const heading=useRef<HTMLHeadingElement>(null);
  const notify=(message:string)=>setToast(message);
  useEffect(()=>setupTelegram(),[]);
  useEffect(()=>{if(!toast)return;const t=setTimeout(()=>setToast(''),3600);return ()=>clearTimeout(t);},[toast]);
  useEffect(()=>{
    let active=true;const controller=new AbortController();
    async function init(){
      setAuth('loading');
      const initData=telegram()?.initData;
      if(!initData){if(local){setUser({id:0,first_name:'Александр',last_name:'Миронов'});setFavorites(readLocal());setAuth('ready');}else setAuth('guest');return;}
      try{
        const res=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData}),signal:controller.signal});const body=await res.json() as {user:TelegramUser;error?:string};
        if(!res.ok)throw new Error(body.error);
        const saved=await fetch('/api/favorites',{signal:controller.signal});const data=await saved.json() as {ids:string[];error?:string};if(!saved.ok)throw new Error(data.error);
        if(active){setUser(body.user);setFavorites(data.ids);setAuth('ready');}
      }catch(error){if(active){setAuth('error');setAuthError(error instanceof Error?error.message:'Не удалось войти');}}
    }void init();return ()=>{active=false;controller.abort();};
  },[retry]);
  const navigate=(next:Screen)=>{if(next===screen)return;setHistory(h=>[...h,next]);window.scrollTo({top:0});};
  const back=()=>{if(product)setProduct(null);else if(filters)setFilters(false);else if(walletInfo)setWalletInfo(false);else {setHistory(h=>h.length>1?h.slice(0,-1):h);window.scrollTo({top:0});}};
  useEffect(()=>{
    if(!supports('6.1'))return;const button=telegram()?.BackButton;if(!button)return;
    if(screen!=='home'||product||filters||walletInfo)button.show();else button.hide();button.onClick(back);return ()=>button.offClick(back);
  },[screen,product,filters,walletInfo]);
  useEffect(()=>{heading.current?.focus({preventScroll:true});},[screen]);
  async function toggle(p:Product){
    if(busy.includes(p.id))return;
    if(auth!=='ready'){notify(auth==='loading'?'Подключаем профиль…':'Откройте Esco в Telegram, чтобы сохранить предмет');return;}
    const saved=!favorites.includes(p.id);setBusy(b=>[...b,p.id]);
    try{
      if(local&&!telegram()?.initData){const next=saved?[...favorites,p.id]:favorites.filter(id=>id!==p.id);localStorage.setItem('esco-local-favorites',JSON.stringify(next));setFavorites(next);}
      else {const res=await fetch('/api/favorites',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:p.id,saved})});if(!res.ok){const body=await res.json() as {error?:string};throw new Error(body.error);}setFavorites(f=>saved?[...f,p.id]:f.filter(id=>id!==p.id));}
      if(saved)haptic('light');notify(saved?'В избранном. Хороший выбор.':'Удалено из избранного');
    }catch(error){notify(error instanceof Error?error.message:'Не удалось сохранить. Попробуйте ещё раз.');}finally{setBusy(b=>b.filter(id=>id!==p.id));}
  }
  const selectCategory=(c:string)=>{if(c!==category)haptic('selection');setCategory(c);};
  const visible=products.filter(p=>(category==='Всё'||category===p.category)&&(color==='Все цвета'||p.color===color)&&`${p.name} ${p.detail} ${p.category} ${p.color}`.toLowerCase().includes(query.toLowerCase().trim()));
  const cards=(list:Product[])=> <div className="product-grid">{list.map(p=><article className="product-card" key={p.id}>
    <div className="product-picture"><button className="product-open" aria-label={`Подробнее: ${p.name}`} onClick={()=>setProduct(p)}><Media family={p.family}/></button>{p.tag&&<span className="product-tag">{p.tag}</span>}<button className={`favorite-button ${favorites.includes(p.id)?'is-saved':''}`} aria-label={`${favorites.includes(p.id)?'Убрать':'Сохранить'} ${p.name}`} aria-pressed={favorites.includes(p.id)} disabled={busy.includes(p.id)} onClick={()=>void toggle(p)}><Heart size={19}/></button></div>
    <button className="product-name" onClick={()=>setProduct(p)}><span><strong>{p.name}</strong><small>{p.category} / {p.size}</small></span><ArrowUpRight size={19}/></button>
  </article>)}</div>;
  const empty=(title:string,text:string)=><div className="empty"><Heart size={36}/><h2>{title}</h2><p>{text}</p><button className="primary-button" onClick={()=>{setCategory('Всё');setQuery('');setColor('Все цвета');navigate('catalog');}}>Посмотреть коллекцию <ArrowRight size={18}/></button></div>;
  return <div className="app-shell">
    <header className="topbar"><button className="wordmark" onClick={()=>navigate('home')} aria-label="Esco, главная">esco<span>®</span></button><button className="location-button" onClick={()=>navigate('store')}><MapPin size={14}/><span>Нижнекамск</span><ChevronRight size={13}/></button><button className="avatar-button" onClick={()=>navigate('profile')} aria-label="Мой профиль"><Avatar user={user}/></button></header>
    {auth==='error'&&<div className="auth-error" role="alert"><span>{authError}</span><button onClick={()=>setRetry(r=>r+1)}>Повторить</button></div>}
    <main key={screen}>
    {screen==='home'&&<>
      <div className="intro"><span className="little-star">✳</span><p>Хорошие вещи. Твой характер.</p></div>
      <section className="hero"><Media family="orbit" hero/><div className="hero-topline"><span className="collection-pill"><span/> Коллекция Esco</span><span className="hero-year">Вещи на каждый день</span></div><div className="hero-copy"><h1 ref={heading} tabIndex={-1}>В твоём<br/>ритме.</h1><p>Меньше лишнего.<br/>Больше того, что нравится.</p><button className="hero-cta" onClick={()=>navigate('catalog')}>Найти своё <ArrowUpRight size={22}/></button></div><span className="hero-caption">Форма. Фактура. Ощущение.</span></section>
      <button className="club-strip" onClick={()=>navigate('profile')}><span className="club-symbol"><Sparkles size={22}/></span><span><strong>Твоё место в Esco</strong><small>Коллекция, которая всегда с тобой</small></span><ArrowUpRight size={21}/></button>
      <div className="section-heading"><h2>В центре внимания</h2><button onClick={()=>navigate('catalog')}>Все вещи <ArrowRight size={16}/></button></div>{cards(products.slice(0,2))}
      <button className="store-teaser" onClick={()=>navigate('store')}><span><small>Увидимся в городе</small><strong>Онлайн — хорошо.<br/>Вживую — ещё лучше.</strong><span>Рамус Молл <ArrowUpRight size={16}/></span></span><div className="mini-pin"><MapPin/></div></button>
    </>}
    {screen==='catalog'&&<><div className="page-title"><p>Найди свою форму</p><h1 ref={heading} tabIndex={-1}>Коллекция<span>{products.length}</span></h1></div><div className="search-row"><label className="search-box"><Search size={20}/><input aria-label="Поиск по коллекции" type="search" placeholder="Что тебе по душе?" value={query} onChange={e=>setQuery(e.target.value)}/></label><button aria-label="Фильтры" className={`filter-button ${color!=='Все цвета'?'active':''}`} onClick={()=>{setDraftColor(color);setFilters(true);}}><SlidersHorizontal size={21}/>{color!=='Все цвета'&&<i/>}</button></div><div className="categories" aria-label="Категории">{categories.map(c=><button key={c} aria-pressed={c===category} className={c===category?'selected':''} onClick={()=>selectCategory(c)}>{c}</button>)}</div><div className="results-line"><span>{query?'Результаты поиска':category==='Всё'?'Все предметы':category}</span><span>{visible.length} из {products.length}</span></div>{color!=='Все цвета'&&<button className="filter-chip" onClick={()=>setColor('Все цвета')}>{color}<X size={14}/></button>}{visible.length?cards(visible):empty('Пока ничего','Попробуй другое название или сбрось фильтры.')}</>}
    {screen==='favorites'&&<><div className="page-title"><p>То, что откликнулось</p><h1 ref={heading} tabIndex={-1}>Избранное<span>{favorites.length}</span></h1></div>{auth==='loading'?<div className="skeleton-grid" aria-label="Загружаем избранное"><i/><i/></div>:favorites.length?cards(products.filter(p=>favorites.includes(p.id))):empty('Здесь будет твоё','Нажми на сердечко у понравившейся вещи. Сохраним её здесь.')}</>}
    {screen==='profile'&&<><div className="page-title"><p>Твоё пространство</p><h1 ref={heading} tabIndex={-1}>Профиль</h1></div><div className="profile-identity"><Avatar user={user}/><div><h2>{auth==='loading'?'Подключаем профиль…':user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Рады знакомству'}</h2>{user?.username?<p>@{user.username}</p>:!user&&auth!=='loading'?<p>Открой Esco из Telegram</p>:<p>Хороший вкус объединяет</p>}</div></div>
      <div className="wallet-stage"><div className="wallet-glow"/><Glass className="wallet-card"><div className="wallet-header"><span>esco club</span><Sparkles size={25}/></div><p>Твоя коллекция впечатлений</p><div className="wallet-balance">1 280 <span>ед.</span></div><div className="wallet-bottom"><span>Без денежной стоимости</span><span className="card-orbits">◎</span></div></Glass></div>
      <button className="wallet-explainer" onClick={()=>setWalletInfo(true)}><Wallet size={17}/><span>Как устроен кошелёк</span><ChevronRight size={17}/></button>
      <div className="section-heading"><h2>История впечатлений</h2></div><p className="history-note">Пример наполнения кошелька. Не реальные начисления.</p><div className="history-list">{[{name:'Первое знакомство',sub:'Начало истории',value:'+1 000',icon:Sparkles},{name:'Новые открытия',sub:'Пополнение коллекции',value:'+400',icon:Plus},{name:'Маленький ритуал',sub:'Сохранённое впечатление',value:'−120',icon:Minus}].map(item=><div className="history-item" key={item.name}><span className="history-icon"><item.icon size={19}/></span><span><strong>{item.name}</strong><small>{item.sub}</small></span><b>{item.value}</b></div>)}</div><button className="profile-store" onClick={()=>navigate('store')}><MapPin size={21}/><span>Наш магазин<small>Нижнекамск, Рамус Молл</small></span><ChevronRight size={20}/></button>
    </>}
    {screen==='store'&&<><div className="page-title store-title"><button className="back-link" onClick={back}><ArrowLeft size={17}/> Назад</button><h1 ref={heading} tabIndex={-1}>Ближе,<br/>чем кажется.</h1><p>Заходи познакомиться с Esco.</p></div><div className="store-art"><div className="store-grid"/><span className="map-word">НИЖНЕКАМСК</span><div className="store-marker"><MapPin size={40}/><span>esco</span></div><span className="map-caption">Твоё место в городе</span></div><div className="store-address"><span className="small-label">Ждём в Esco</span><h2>Рамус Молл</h2><p>Нижнекамск, ул. Сююмбике, 7</p><span className="floor-pill">Первый этаж</span></div><a className="primary-button" href="https://yandex.ru/maps/?text=%D0%9D%D0%B8%D0%B6%D0%BD%D0%B5%D0%BA%D0%B0%D0%BC%D1%81%D0%BA%20%D0%A1%D1%8E%D1%8E%D0%BC%D0%B1%D0%B8%D0%BA%D0%B5%207%20%D0%A0%D0%B0%D0%BC%D1%83%D1%81%20%D0%9C%D0%BE%D0%BB%D0%BB" target="_blank" rel="noreferrer"><Navigation size={19}/> Открыть на карте <ArrowUpRight size={19}/></a><button className="copy-address" onClick={()=>void navigator.clipboard.writeText('Нижнекамск, Рамус Молл, ул. Сююмбике, 7, первый этаж').then(()=>{notify('Адрес скопирован');haptic('success');}).catch(()=>notify('Не удалось скопировать. Адрес указан выше.'))}><Copy size={16}/> Скопировать адрес</button><p className="store-footnote">Часы работы уточняйте в торговом центре.</p></>}
    </main>
    <div className="nav-dock"><Glass className="bottom-glass"><nav aria-label="Основная навигация">{tabs.map(t=><button key={t.id} className={screen===t.id?'active':''} aria-current={screen===t.id?'page':undefined} onClick={()=>navigate(t.id)}><t.icon size={21} strokeWidth={screen===t.id?2.2:1.6}/><span>{t.label}</span>{t.id==='favorites'&&favorites.length>0&&<i/>}</button>)}</nav></Glass></div>
    {toast&&<div className="toast" role="status">{toast}</div>}
    {product&&<Sheet title={product.name} onClose={()=>setProduct(null)} footer={<><button className={`primary-button ${favorites.includes(product.id)?'saved-cta':''}`} disabled={busy.includes(product.id)} onClick={()=>void toggle(product)}>{favorites.includes(product.id)?<Check size={20}/>:<Heart size={20}/>} {busy.includes(product.id)?'Сохраняем…':favorites.includes(product.id)?'В избранном':'Сохранить в избранное'}</button><span className="sheet-feedback" role="status">{toast||'Сохрани, чтобы вернуться к этой вещи'}</span></>}><div className="detail-media"><Media family={product.family}/><span className="detail-color"><i className={`color-dot color-${product.family}`}/>{product.color}</span></div><div className="detail-body"><span className="small-label">{product.category}</span><h2>{product.name}</h2><p>{product.detail}</p><dl><div><dt>Материал</dt><dd>{product.material}</dd></div><div><dt>Размер</dt><dd>{product.size}</dd></div></dl></div></Sheet>}
    {filters&&<Sheet title="Твой выбор" onClose={()=>setFilters(false)}><div className="filter-content"><h2>Цвет</h2><div className="filter-options">{['Все цвета','Графит','Ледяной синий','Молочный'].map(c=><button key={c} aria-pressed={draftColor===c} onClick={()=>setDraftColor(c)}><span>{c}</span>{draftColor===c?<Check size={20}/>:<span className="radio-empty"/>}</button>)}</div><button className="primary-button" onClick={()=>{setColor(draftColor);setFilters(false);}}>Показать предметы <ArrowRight size={19}/></button><button className="reset-filters" onClick={()=>setDraftColor('Все цвета')}>Сбросить цвет</button></div></Sheet>}
    {walletInfo&&<Sheet title="Кошелёк впечатлений" onClose={()=>setWalletInfo(false)}><div className="filter-content wallet-info"><Sparkles size={36}/><h2>Ценность —<br/>в ощущениях.</h2><p>1 280 единиц — заранее заполненный пример личного кошелька. У них нет денежной стоимости.</p><p>Их нельзя купить, потратить, обменять или вывести. История не связана с покупками и реальными начислениями.</p><button className="primary-button" onClick={()=>setWalletInfo(false)}>Понятно <Check size={20}/></button></div></Sheet>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
