import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUpRight,Check,ChevronRight,House,LayoutGrid,MapPin,UserRound,X,Plus,Minus,Navigation,Copy,MessageCircle,Info,Clock,ArrowLeft,Send,Settings2} from 'lucide-react';
import '@fontsource-variable/inter';
import {haptic,setupTelegram,supports,telegram} from './telegram';
import type {TelegramUser} from '../worker/auth';
import './styles.css';
import {CatalogScreen} from './CatalogScreen';
import type {Product} from './catalog';
import {Glass} from './Glass';
import {AdminCatalog} from './AdminCatalog';
import {products as initialProducts} from './catalog';
import './brand.css';

type Screen='home'|'catalog'|'store'|'assistant'|'profile'|'admin';
type SheetName='wallet'|'history'|'hours'|'about'|null;
const tabs=[{id:'home',label:'Главная',icon:House},{id:'catalog',label:'Каталог',icon:LayoutGrid},{id:'assistant',label:'Помощник',icon:MessageCircle},{id:'profile',label:'Профиль',icon:UserRound}] as const;
const ADDRESS='Нижнекамск, Рамус Молл, ул. Сююмбике, 7, первый этаж';
const MAP='https://yandex.ru/maps/?text='+encodeURIComponent(ADDRESS);
const BOT='https://t.me/esco_shop_robot';
const local=import.meta.env.DEV&&['localhost','127.0.0.1'].includes(location.hostname);
const faq=[
  {question:'Где находится магазин?',answer:'Нижнекамск, «Рамус Молл», ул. Сююмбике, 7. Мы на первом этаже.'},
  {question:'Какие часы работы?',answer:'Часы работы пока не указаны. Уточните их в торговом центре перед поездкой.'},
  {question:'О чём можно спросить помощника?',answer:'Об адресе магазина, общих обозначениях на упаковке и рисках никотина. Помощник не подбирает товары или крепость и не оформляет покупки.'}
];

function BrandWordmark(){return <img className="brand-wordmark" src="/assets/brand/escoshop-wordmark.webp" width={210} height={39} alt="ESCOSHOP"/>;}

function Avatar({user}:{user:TelegramUser|null}){
  const [failed,setFailed]=useState(false);
  return <span className="avatar">{user?.photo_url&&!failed?<img src={user.photo_url} alt="" onError={()=>setFailed(true)}/>:user?`${user.first_name[0]||''}${user.last_name?.[0]||''}`:<UserRound size={20}/>}</span>;
}
function Sheet({title,children,onClose}:{title:string;children:ReactNode;onClose:()=>void}){
  const ref=useRef<HTMLDialogElement>(null),start=useRef<number|null>(null),outside=useRef(false);
  useEffect(()=>{const dialog=ref.current!;dialog.showModal();return ()=>dialog.close();},[]);
  const isOutside=(x:number,y:number)=>{const r=ref.current!.getBoundingClientRect();return x<r.left||x>r.right||y<r.top||y>r.bottom;};
  return <dialog ref={ref} className="sheet" aria-labelledby="sheet-title" onClose={onClose} onPointerDown={e=>{outside.current=isOutside(e.clientX,e.clientY);}} onPointerUp={e=>{if(outside.current&&isOutside(e.clientX,e.clientY))ref.current?.close();outside.current=false;}}>
    <div className="sheet-handle" onPointerDown={e=>{start.current=e.clientY;e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(start.current!==null&&e.clientY-start.current>65)ref.current?.close();start.current=null;}}><span/></div>
    <header className="sheet-heading"><h1 id="sheet-title" tabIndex={-1} autoFocus>{title}</h1><button className="icon-button" aria-label="Закрыть" onClick={()=>ref.current?.close()}><X size={21}/></button></header>
    <div className="sheet-content">{children}</div><footer className="sheet-footer"><button className="button button-secondary" onClick={()=>ref.current?.close()}>Понятно</button></footer>
  </dialog>;
}

function App(){
  const [screen,setScreen]=useState<Screen>('home');
  const [history,setHistory]=useState<Screen[]>(['home']);
  const [sheet,setSheet]=useState<SheetName>(null);
  const [product,setProduct]=useState<Product|null>(null);
  const [user,setUser]=useState<TelegramUser|null>(null);
  const [admin,setAdmin]=useState(false);
  const [catalog,setCatalog]=useState<Product[]>(local?initialProducts:[]);
  const [catalogLoading,setCatalogLoading]=useState(!local),[catalogError,setCatalogError]=useState('');
  const [auth,setAuth]=useState<'loading'|'ready'|'guest'|'error'>('loading');
  const [error,setError]=useState(''),[notice,setNotice]=useState(''),[retry,setRetry]=useState(0);
  const [question,setQuestion]=useState<number|null>(null);
  const scroller=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>setupTelegram(),[]);
  async function refreshCatalog(){
    const response=await fetch('/api/products');
    if(!response.ok)throw new Error('Не удалось загрузить каталог');
    const data=await response.json() as {products:Product[]};setCatalog(data.products);setCatalogError('');
  }
  const loadCatalog=()=>{setCatalogLoading(true);void refreshCatalog().catch(()=>setCatalogError('Не удалось загрузить товары. Проверь соединение.')).finally(()=>setCatalogLoading(false));};
  useEffect(()=>{if(!local||telegram()?.initData)loadCatalog();},[]);
  useEffect(()=>{if(!notice)return;const timer=setTimeout(()=>setNotice(''),3000);return ()=>clearTimeout(timer);},[notice]);
  useEffect(()=>{
    const controller=new AbortController();let active=true;
    async function init(){
      setAuth('loading');setError('');const initData=telegram()?.initData;
      if(!initData){if(local){setUser({id:0,first_name:'Александр',last_name:'Миронов'});setAuth('ready');}else setAuth('guest');return;}
      try{
        const response=await fetch('/api/session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData}),signal:controller.signal});
        const data=await response.json() as {user:TelegramUser;error:string;isAdmin?:boolean};if(!response.ok)throw new Error(data.error);
        if(active){setUser(data.user);setAdmin(data.isAdmin===true);setAuth('ready');}
      }catch(e){if(active){setAuth('error');setError(e instanceof Error?e.message:'Не удалось загрузить профиль');}}
    }void init();return ()=>{active=false;controller.abort();};
  },[retry]);
  function navigate(next:Screen){if(next===screen)return;haptic('selection');setScreen(next);setHistory(h=>next==='home'?['home']:[...h,next]);setQuestion(null);setNotice('');}
  function back(){if(product){setProduct(null);return;}if(sheet){setSheet(null);return;}const previous=history.at(-2)||'home';setScreen(previous);setHistory(h=>h.length>1?h.slice(0,-1):h);}
  useEffect(()=>{scroller.current?.scrollTo({top:0});heading.current?.focus({preventScroll:true});},[screen]);
  useEffect(()=>{if(!supports('6.1'))return;const button=telegram()?.BackButton;if(!button)return;if(screen!=='home'||sheet||product)button.show();else button.hide();button.onClick(back);return ()=>button.offClick(back);},[screen,sheet,product,history]);
  const openBot=(assistant=false)=>{
    const url=BOT+(assistant?'?start=assistant':'');
    const tg=telegram();if(tg?.initData&&supports('6.1')&&tg.openTelegramLink){tg.openTelegramLink(url);}else window.open(url,'_blank','noopener,noreferrer');
  };
  const copy=()=>void navigator.clipboard.writeText(ADDRESS).then(()=>{setNotice('Адрес скопирован');haptic('success');}).catch(()=>setNotice('Не удалось скопировать. Адрес указан на экране.'));
  const title={home:'Главная',catalog:'Каталог',store:'Магазин',assistant:'Помощник',profile:'Профиль',admin:'Управление каталогом'}[screen];
  return <div className="app-shell">
    <header className="app-header"><div className="header-leading">{screen==='home'?<BrandWordmark/>:<><button className="icon-button back-button" onClick={back} aria-label="Назад"><ArrowLeft size={22}/></button><h1 ref={heading} tabIndex={-1}>{title}</h1></>}</div><button className="avatar-button" onClick={()=>navigate('profile')} aria-label="Мой профиль"><Avatar user={user}/></button></header>
    <main className="screen-scroll" ref={scroller}>
      <div className="screen-content" key={screen}>
      {auth==='error'&&<div className="error-banner" role="alert"><span>{error}</span><button onClick={()=>setRetry(r=>r+1)}>Повторить вход</button></div>}
      {screen==='home'&&<>
        <div className="greeting"><h1 ref={heading} tabIndex={-1}>{user?`Привет, ${user.first_name}.`:'Привет. Это Esco.'}</h1><span className="greeting-city">Нижнекамск</span></div>
        <button className="brand-poster" onClick={()=>navigate('catalog')} aria-label="Открыть каталог"><span className="poster-kicker">Новое направление ESCOSHOP</span><span className="poster-title">Техника<br/><span className="marker-circle">для своих.</span></span><img className="poster-heart" src="/assets/brand/heart-violet.webp" width={100} height={100} alt=""/><span className="poster-bottom"><span>iPhone и не только</span><span className="poster-action">В каталог <ArrowUpRight size={19}/></span></span></button>
        <div className="store-glass-stage"><Glass className="store-glass"><button className="store-summary" onClick={()=>navigate('store')}><span className="store-monogram"><MapPin size={24}/></span><span><strong>Esco · Рамус Молл</strong><small>Нижнекамск · первый этаж</small></span><ChevronRight size={19}/></button></Glass></div>
        <div className="home-information"><button className="assistant-row" onClick={()=>navigate('assistant')}><span><MessageCircle size={20}/> Есть вопрос?</span><span>Мы на связи <ArrowUpRight size={18}/></span></button><div className="home-small-links"><button onClick={()=>setSheet('hours')}>Часы работы <ChevronRight size={13}/></button><button onClick={()=>setSheet('about')}>О приложении <ChevronRight size={13}/></button></div></div>
        <div className="home-footer">ESCOSHOP <span/> Свои люди. Новые вещи.</div>
      </>}
      {screen==='catalog'&&<CatalogScreen products={catalog} loading={catalogLoading} error={catalogError} onRetry={loadCatalog} onStore={()=>navigate('store')} onProduct={setProduct}/>}
      {screen==='admin'&&admin&&<AdminCatalog products={catalog} onRefresh={refreshCatalog} onNotice={setNotice}/>}
      {screen==='store'&&<>
        <div className="screen-intro"><span className="section-label">ESCO HOUSE / НИЖНЕКАМСК</span><h2>Рамус Молл</h2><p>ул. Сююмбике, 7</p></div>
        <div className="location-panel"><MapPin size={29}/><div><strong>Первый этаж</strong><span>Магазин Esco</span></div><span className="floor-number" aria-hidden="true">01</span></div>
        <div className="grouped-list"><button onClick={copy}><Copy size={18}/><span>Скопировать адрес</span><ChevronRight size={17}/></button><button onClick={()=>setSheet('hours')}><Clock size={19}/><span>Часы работы</span><ChevronRight size={17}/></button></div>
        <a className="button button-primary route-button" href={MAP} target="_blank" rel="noreferrer"><Navigation size={18}/> Открыть маршрут <ArrowUpRight size={18}/></a>
        <p className="screen-note">Маршрут откроется в Яндекс Картах.</p>
      </>}
      {screen==='assistant'&&<>
        <div className="assistant-intro"><img className="assistant-brand-motif" src="/assets/brand/flame-violet.webp" width={100} height={100} alt=""/><h2>На связи.</h2><p>Выбери вопрос или продолжи<br/>в Telegram-боте.</p></div>
        <div className="faq-list">{faq.map((item,index)=><div className="faq-item" key={item.question}><button aria-expanded={question===index} aria-controls={`answer-${index}`} onClick={()=>setQuestion(question===index?null:index)}><span>{item.question}</span>{question===index?<Minus size={17}/>:<Plus size={17}/>}</button>{question===index&&<p id={`answer-${index}`}>{item.answer}</p>}</div>)}</div>
        <button className="button button-primary assistant-button" onClick={()=>openBot(true)}><MessageCircle size={18}/> Задать свой вопрос <ArrowUpRight size={18}/></button>
        <p className="screen-note">Ответы ИИ могут содержать ошибки.<br/>Не отправляй личные данные.</p>
      </>}
      {screen==='profile'&&<>
        <div className="profile-identity"><Avatar user={user}/><div><h2>{auth==='loading'?'Подключаем профиль…':user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Гость'}</h2><p>{user?.username?'@'+user.username:user?'Профиль Telegram':'Открой приложение из Telegram'}</p></div></div>
        <div className="wallet-stage"><Glass className="wallet-glass"><button className="wallet-card" onClick={()=>setSheet('wallet')} aria-label="Открыть кошелёк"><span className="wallet-card-top"><strong>ESCOSHOP<span>CLUB</span></strong><Info size={18}/></span><span className="wallet-caption">Кошелёк впечатлений</span><span className="wallet-balance">1 280<small>ед.</small></span><span className="wallet-card-bottom">Без денежной стоимости</span></button></Glass></div>
        <div className="grouped-list profile-links">{admin&&<button onClick={()=>navigate('admin')}><Settings2 size={19}/><span>Управление каталогом</span><ChevronRight size={17}/></button>}<button onClick={()=>setSheet('history')}><Clock size={19}/><span>История кошелька</span><ChevronRight size={17}/></button><button onClick={()=>navigate('assistant')}><MessageCircle size={19}/><span>Помощь</span><ChevronRight size={17}/></button><button onClick={()=>setSheet('about')}><Info size={19}/><span>О приложении</span><ChevronRight size={17}/></button></div>
      </>}
      </div>
    </main>
    <div className="nav-dock"><Glass className="nav-glass" navigation><nav aria-label="Основная навигация">{tabs.map(tab=><button key={tab.id} className={screen===tab.id?'active':''} aria-current={screen===tab.id?'page':undefined} onClick={()=>navigate(tab.id)}><tab.icon size={22} strokeWidth={screen===tab.id?'2':'1.6'}/><span>{tab.label}</span></button>)}</nav></Glass></div>
    {notice&&<div className="toast" role="status"><Check size={16}/>{notice}</div>}
    {product&&<Sheet title={product.name} onClose={()=>setProduct(null)}><div className="sheet-copy product-detail"><img src={product.image} alt={product.name} width={600} height={600}/><p>{product.description}</p><dl>{product.specs.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div></Sheet>}
    {sheet&&<Sheet title={{wallet:'Кошелёк',history:'История',hours:'Часы работы',about:'О приложении'}[sheet]} onClose={()=>setSheet(null)}>
      {sheet==='wallet'&&<div className="sheet-copy"><span className="info-number">1 280<small>ед.</small></span><h2>Не деньги.<br/>Просто впечатления.</h2><p>Заранее заполненный пример кошелька. Единицы не начисляются за покупки. Их нельзя купить, потратить, обменять или вывести.</p></div>}
      {sheet==='history'&&<div className="sheet-copy"><p className="history-note">Пример наполнения. Не реальные начисления.</p><div className="history-list">{[{name:'Первое знакомство',value:'+1 000'},{name:'Новые открытия',value:'+400'},{name:'Маленький ритуал',value:'−120'}].map(item=><div key={item.name}><span>{item.name}</span><strong>{item.value}</strong></div>)}</div></div>}
      {sheet==='hours'&&<div className="sheet-copy"><Clock size={28}/><h2>Уточни перед визитом.</h2><p>Подтверждённые часы работы пока не указаны. Уточните расписание в торговом центре «Рамус Молл».</p></div>}
      {sheet==='about'&&<div className="sheet-copy"><BrandWordmark/><h2>Esco в Telegram</h2><p>Информация о магазине, маршрут, личный профиль и информационный помощник. Без отдельной регистрации.</p><p>Вопросы ИИ-помощнику передаются Google Gemini. Не отправляйте личные данные. В приложении нет оформления заказов и оплаты.</p></div>}
    </Sheet>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
