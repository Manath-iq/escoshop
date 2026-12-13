type Insets={top:number;bottom:number;left:number;right:number};
type WebApp={initData:string;version:string;platform?:string;colorScheme:string;viewportStableHeight:number;isFullscreen?:boolean;requestFullscreen?:()=>void;openTelegramLink?:(url:string)=>void;safeAreaInset?:Insets;contentSafeAreaInset?:Insets;ready?:()=>void;expand?:()=>void;isVersionAtLeast?:(v:string)=>boolean;setHeaderColor?:(c:string)=>void;setBackgroundColor?:(c:string)=>void;setBottomBarColor?:(c:string)=>void;onEvent?:(event:string,cb:()=>void)=>void;offEvent?:(event:string,cb:()=>void)=>void;BackButton?:{show:()=>void;hide:()=>void;onClick:(cb:()=>void)=>void;offClick:(cb:()=>void)=>void};HapticFeedback?:{selectionChanged:()=>void;impactOccurred:(style:'light')=>void;notificationOccurred:(type:'success')=>void}};
declare global { interface Window {Telegram?:{WebApp?:WebApp}} }
export const telegram=()=>window.Telegram?.WebApp;
export const supports=(version:string)=>telegram()?.isVersionAtLeast?.(version)===true;
export function haptic(kind:'selection'|'light'|'success') {
  if(!supports('6.1')||!telegram()?.initData) return;
  const h=telegram()?.HapticFeedback;
  if(kind==='selection') h?.selectionChanged?.();
  else if(kind==='light') h?.impactOccurred?.('light');
  else h?.notificationOccurred?.('success');
}
export function setupTelegram() {
  const tg=telegram();
  const systemTheme=window.matchMedia('(prefers-color-scheme: dark)');
  const inTelegram=Boolean(tg?.initData);
  const update=()=>{
    const theme=inTelegram&&tg?tg.colorScheme:(systemTheme.matches?'dark':'light');
    document.documentElement.dataset.telegramTheme=theme;
    document.documentElement.dataset.appearance=theme;
    document.documentElement.style.colorScheme=theme;
    const background=theme==='dark'?'#101010':'#f5f5f5';
    document.documentElement.style.backgroundColor=background;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content',background);
    if(tg?.viewportStableHeight) document.documentElement.style.setProperty('--app-height',`${tg.viewportStableHeight}px`);
    for(const side of ['top','bottom','left','right'] as const) {
      // Device insets and Telegram overlay controls occupy separate regions.
      const inset=supports('8.0')?(tg?.safeAreaInset?.[side]||0)+(tg?.contentSafeAreaInset?.[side]||0):0;
      document.documentElement.style.setProperty(`--safe-${side}`,`${inset}px`);
    }
    document.documentElement.dataset.fullscreen=String(!!tg?.isFullscreen);
    if(supports('6.9')) tg?.setHeaderColor?.(background);
    if(supports('6.1')) tg?.setBackgroundColor?.(background);
    if(supports('7.10')) tg?.setBottomBarColor?.(background);
  };
  const mobile=tg?.platform==='ios'||tg?.platform==='android';
  update(); tg?.ready?.(); if(mobile)tg?.expand?.();
  const events=['themeChanged','viewportChanged',...(supports('8.0')?['safeAreaChanged','contentSafeAreaChanged','fullscreenChanged','fullscreenFailed']:[])];
  events.forEach(e=>tg?.onEvent?.(e,update));
  systemTheme.addEventListener('change',update);
  if(mobile&&tg?.initData&&supports('8.0')&&!tg.isFullscreen){
    try {tg.requestFullscreen?.();} catch { /* Expanded view remains usable on unsupported clients. */ }
  }
  const viewport=window.visualViewport;
  const keyboard=()=>{document.documentElement.dataset.keyboard=String(!!viewport&&window.innerHeight-viewport.height>150&&(document.activeElement instanceof HTMLInputElement||document.activeElement instanceof HTMLTextAreaElement));};
  viewport?.addEventListener('resize',keyboard);
  document.addEventListener('focusout',keyboard);
  return ()=>{events.forEach(e=>tg?.offEvent?.(e,update));systemTheme.removeEventListener('change',update);viewport?.removeEventListener('resize',keyboard);document.removeEventListener('focusout',keyboard);};
}
