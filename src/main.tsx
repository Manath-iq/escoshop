import {useEffect,useRef,useState,type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {ArrowUpRight,Check,ChevronRight,House,LayoutGrid,MapPin,UserRound,X,Navigation,Copy,MessageCircle,Info,Clock,Settings2,Heart,Bell,BellRing} from 'lucide-react';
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
import {BonusCard} from './BonusCard';
import './themes.css';
import {setupAppViewport} from './viewport';
import './viewport.css';
import {useTelegramBack} from './useTelegramBack';
import './controls.css';
import './app-polish.css';
import {HomeVideo} from './HomeVideo';
import {StockReminders} from './StockReminders';
import './stock.css';
import './monochrome.css';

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

function BrandWordmark(){return <img className="brand-wordmark" src="/assets/brand/escoshop-wordmark.svg" width={201} height={27} alt="ESCOSHOP"/>;}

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
  const [favorites,setFavorites]=useState<Set<string>>(new Set()),[alerts,setAlerts]=useState<Set<string>>(new Set());
  const scroller=useRef<HTMLElement>(null),heading=useRef<HTMLHeadingElement>(null);
  const adminBack=useRef<(()=>boolean)|null>(null);
  const scrollPositions=useRef<Partial<Record<Screen,number>>>({});
  useEffect(()=>setupTelegram(),[]);
  useEffect(()=>setupAppViewport(),[]);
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
  useEffect(()=>{
    if(auth!=='ready'||!telegram()?.initData)return;
    const ids=(path:string)=>fetch(path).then(r=>r.ok?r.json() as Promise<{ids:string[]}>:{ids:[]}).then(d=>new Set(d.ids)).catch(()=>new Set<string>());
    void ids('/api/favorites').then(setFavorites);void ids('/api/stock-alerts').then(setAlerts);
  },[auth]);
  async function toggle(kind:'favorite'|'alert',item:Product){
    if(!telegram()?.initData&&!local){setNotice('Открой приложение из Telegram');return;}
    const set=kind==='favorite'?favorites:alerts,setSet=kind==='favorite'?setFavorites:setAlerts,on=!set.has(item.id);
    const apply=(value:boolean)=>setSet(prev=>{const next=new Set(prev);value?next.add(item.id):next.delete(item.id);return next;});
    apply(on);haptic(on?'success':'selection');
    if(local&&!telegram()?.initData){setNotice(on?(kind==='alert'?'Напомним, когда появится':'Добавлено в избранное'):'Убрано');return;}
    try{
      const response=await fetch(kind==='favorite'?'/api/favorites':'/api/stock-alerts',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(kind==='favorite'?{id:item.id,saved:on}:{id:item.id,on})});
      if(!response.ok)throw new Error();
      setNotice(on?(kind==='alert'?'Бот напишет, когда товар появится':'Добавлено в избранное'):(kind==='alert'?'Напоминание выключено':'Убрано из избранного'));
    }catch{apply(!on);setNotice('Не удалось сохранить. Попробуй ещё раз.');}
  }
  function rememberScroll(){scrollPositions.current[screen]=scroller.current?.scrollTop||0;}
  function navigate(next:Screen){if(next===screen)return;rememberScroll();haptic('selection');setScreen(next);setHistory(h=>{const index=h.lastIndexOf(next);return index>=0?h.slice(0,index+1):[...h,next];});setQuestion(null);setNotice('');}
  function back(){
    if(question!==null){setQuestion(null);return;}
    if(product){setProduct(null);return;}
    if(sheet){setSheet(null);return;}
    if(screen==='admin'&&adminBack.current?.())return;
    rememberScroll();const previous=history.at(-2)||'home';setScreen(previous);setHistory(h=>h.length>1?h.slice(0,-1):h);setNotice('');
  }
  useEffect(()=>{scroller.current?.scrollTo({top:scrollPositions.current[screen]||0});heading.current?.focus({preventScroll:true});},[screen]);
  useTelegramBack(screen!=='home'||!!sheet||!!product||question!==null,back);
  const openBot=(assistant=false)=>{
    const url=BOT+(assistant?'?start=assistant':'');
    const tg=telegram();if(tg?.initData&&supports('6.1')&&tg.openTelegramLink){tg.openTelegramLink(url);}else window.open(url,'_blank','noopener,noreferrer');
  };
  const copy=()=>void navigator.clipboard.writeText(ADDRESS).then(()=>{setNotice('Адрес скопирован');haptic('success');}).catch(()=>setNotice('Не удалось скопировать. Адрес указан на экране.'));
  const title={home:'Главная',catalog:'Каталог',store:'Магазин',assistant:'Помощник',profile:'Профиль',admin:'Управление каталогом'}[screen];
  return <div className="app-shell" data-screen={screen}>
    <header className="app-header"><div className="header-leading">{screen==='home'?<BrandWordmark/>:<h1 ref={heading} tabIndex={-1}>{title}</h1>}</div><button className="avatar-button" onClick={()=>navigate('profile')} aria-label="Мой профиль"><Avatar user={user}/></button></header>
    <main className="screen-scroll" ref={scroller}>
      <div className="screen-content" key={screen}>
      {auth==='error'&&<div className="error-banner" role="alert"><span>{error}</span><button onClick={()=>setRetry(r=>r+1)}>Повторить вход</button></div>}
      {screen==='home'&&<>
        <div className="greeting"><h1 ref={heading} tabIndex={-1}>{user?`Привет, ${user.first_name}.`:'Привет. Это Esco.'}</h1></div>
        <HomeVideo/>
        <div className="home-launchers"><div className="launcher-stage launcher-red"><Glass className="launcher-glass"><button onClick={()=>navigate('catalog')} aria-label="Открыть каталог"><LayoutGrid size={27}/><strong>Каталог</strong><ArrowUpRight size={20}/></button></Glass></div><div className="launcher-stage launcher-black"><Glass className="launcher-glass"><button onClick={()=>navigate('assistant')} aria-label="Задать вопрос"><MessageCircle size={27}/><strong>Помощник</strong><ArrowUpRight size={20}/></button></Glass></div></div>
        <div className="store-glass-stage"><Glass className="store-glass"><button className="store-summary" onClick={()=>navigate('store')}><span className="store-monogram"><MapPin size={24}/></span><span><strong>Esco · Рамус Молл</strong><small>Нижнекамск · первый этаж</small></span><ChevronRight size={19}/></button></Glass></div>
      </>}
      {screen==='catalog'&&<CatalogScreen products={catalog} loading={catalogLoading} error={catalogError} onRetry={loadCatalog} onStore={()=>navigate('store')} onProduct={setProduct}/>}
      {screen==='admin'&&admin&&<AdminCatalog products={catalog} onRefresh={refreshCatalog} onNotice={setNotice} backHandlerRef={adminBack}/>}
      {screen==='store'&&<>
        <div className="screen-intro"><h2>Рамус Молл</h2><p>Нижнекамск, ул. Сююмбике, 7</p></div>
        <div className="location-panel"><MapPin size={29}/><div><strong>Первый этаж</strong><span>Магазин Esco</span></div><span className="floor-number" aria-hidden="true">01</span></div>
        <div className="list-stage"><Glass className="grouped-list"><button onClick={copy}><Copy size={18}/><span>Скопировать адрес</span><ChevronRight size={17}/></button><button onClick={()=>setSheet('hours')}><Clock size={19}/><span>Часы работы</span><ChevronRight size={17}/></button></Glass></div>
        <a className="button button-primary route-button" href={MAP} target="_blank" rel="noreferrer"><Navigation size={18}/> Открыть маршрут <ArrowUpRight size={18}/></a>
      </>}
      {screen==='assistant'&&<>
        <div className="assistant-launch-stage"><Glass className="assistant-launch-glass"><button className="assistant-launch" onClick={()=>openBot(true)} aria-label="Задать свой вопрос"><MessageCircle size={30}/><span><strong>Написать помощнику</strong><small>Откроется чат Telegram</small></span><ArrowUpRight size={21}/></button></Glass></div>
        <StockReminders products={catalog} favorites={favorites} alerts={alerts} onToggle={toggle} onOpen={setProduct} onCatalog={()=>navigate('catalog')}/>
        <div className="list-stage"><Glass className="faq-list">{faq.map((item,index)=><div className="faq-item" key={item.question}><button aria-haspopup="dialog" onClick={()=>setQuestion(index)}><span>{item.question}</span><ChevronRight size={17}/></button></div>)}</Glass></div>
      </>}
      {screen==='profile'&&<>
        <div className="profile-identity"><Avatar user={user}/><div><h2>{auth==='loading'?'Подключаем профиль…':user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Гость'}</h2>{user?.username?<p>@{user.username}</p>:!user&&auth!=='loading'?<p>Открой приложение из Telegram</p>:null}</div></div>
        <BonusCard user={user} onInfo={()=>setSheet('wallet')}/>
        <div className="list-stage profile-links"><Glass className="grouped-list">{admin&&<button onClick={()=>navigate('admin')}><Settings2 size={19}/><span>Управление каталогом</span><ChevronRight size={17}/></button>}<button onClick={()=>setSheet('history')}><Clock size={19}/><span>История кошелька</span><ChevronRight size={17}/></button><button onClick={()=>setSheet('about')}><Info size={19}/><span>О приложении</span><ChevronRight size={17}/></button></Glass></div>
      </>}
      </div>
    </main>
    <div className="nav-dock"><Glass className="nav-glass" navigation><nav aria-label="Основная навигация">{tabs.map(tab=><button key={tab.id} className={screen===tab.id?'active':''} aria-current={screen===tab.id?'page':undefined} onClick={()=>navigate(tab.id)}><tab.icon size={22} strokeWidth={screen===tab.id?'2':'1.6'}/><span>{tab.label}</span></button>)}</nav></Glass></div>
    {notice&&<div className="toast" role="status"><Check size={16}/>{notice}</div>}
    {question!==null&&<Sheet title={faq[question].question} onClose={()=>setQuestion(null)}><div className="sheet-copy"><p id={`answer-${question}`}>{faq[question].answer}</p></div></Sheet>}
    {product&&<Sheet title={product.name} onClose={()=>setProduct(null)}><div className="sheet-copy product-detail"><img src={product.image} alt={product.name} width={600} height={600}/>
      <div className="product-stock"><span className={product.inStock===false?'out':'in'}>{product.inStock===false?'Нет в наличии':'В наличии'}</span></div>
      <div className="product-actions"><button className="button button-secondary" aria-pressed={favorites.has(product.id)} onClick={()=>void toggle('favorite',product)}><Heart size={18} fill={favorites.has(product.id)?'currentColor':'none'}/>{favorites.has(product.id)?'В избранном':'В избранное'}</button>
      {product.inStock===false&&<button className="button button-primary" aria-pressed={alerts.has(product.id)} onClick={()=>void toggle('alert',product)}>{alerts.has(product.id)?<BellRing size={18}/>:<Bell size={18}/>}{alerts.has(product.id)?'Напомним':'Сообщить о наличии'}</button>}</div><p>{product.description}</p><dl>{product.specs.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></div></Sheet>}
    {sheet&&<Sheet title={{wallet:'Кошелёк',history:'История',hours:'Часы работы',about:'О приложении'}[sheet]} onClose={()=>setSheet(null)}>
      {sheet==='wallet'&&<div className="sheet-copy"><span className="info-number">1 280<small>ед.</small></span><h2>Не деньги.<br/>Просто впечатления.</h2><p>Заранее заполненный пример кошелька. Единицы не начисляются за покупки. Их нельзя купить, потратить, обменять или вывести.</p></div>}
      {sheet==='history'&&<div className="sheet-copy"><p className="history-note">Пример наполнения. Не реальные начисления.</p><div className="history-list">{[{name:'Первое знакомство',value:'+1 000'},{name:'Новые открытия',value:'+400'},{name:'Маленький ритуал',value:'−120'}].map(item=><div key={item.name}><span>{item.name}</span><strong>{item.value}</strong></div>)}</div></div>}
      {sheet==='hours'&&<div className="sheet-copy"><Clock size={28}/><h2>Уточни перед визитом.</h2><p>Подтверждённые часы работы пока не указаны. Уточните расписание в торговом центре «Рамус Молл».</p></div>}
      {sheet==='about'&&<div className="sheet-copy"><BrandWordmark/><h2>Esco в Telegram</h2><p>Информация о магазине, маршрут, личный профиль и информационный помощник. Без отдельной регистрации.</p><p>Вопросы ИИ-помощнику передаются Google Gemini. Не отправляйте личные данные. В приложении нет оформления заказов и оплаты.</p></div>}
    </Sheet>}
  </div>;
}
createRoot(document.getElementById('root')!).render(<App/>);
