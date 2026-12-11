type Insets={top:number;bottom:number;left:number;right:number};
type WebApp={initData:string;version:string;colorScheme:string;viewportStableHeight:number;safeAreaInset?:Insets;contentSafeAreaInset?:Insets;ready?:()=>void;expand?:()=>void;isVersionAtLeast?:(v:string)=>boolean;setHeaderColor?:(c:string)=>void;setBackgroundColor?:(c:string)=>void;setBottomBarColor?:(c:string)=>void;onEvent?:(event:string,cb:()=>void)=>void;offEvent?:(event:string,cb:()=>void)=>void;BackButton?:{show:()=>void;hide:()=>void;onClick:(cb:()=>void)=>void;offClick:(cb:()=>void)=>void};HapticFeedback?:{selectionChanged:()=>void;impactOccurred:(style:'light')=>void;notificationOccurred:(type:'success')=>void}};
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
  const tg=telegram(); if(!tg) return ()=>{};
  const update=()=>{
    document.documentElement.dataset.telegramTheme=tg.colorScheme;
    if(tg.viewportStableHeight) document.documentElement.style.setProperty('--app-height',`${tg.viewportStableHeight}px`);
    for(const side of ['top','bottom','left','right'] as const) {
      const inset=supports('8.0')?Math.max(tg.safeAreaInset?.[side]||0,tg.contentSafeAreaInset?.[side]||0):0;
      document.documentElement.style.setProperty(`--safe-${side}`,`${inset}px`);
    }
    if(supports('6.9')) tg.setHeaderColor?.('#141615');
    if(supports('6.1')) tg.setBackgroundColor?.('#141615');
    if(supports('7.10')) tg.setBottomBarColor?.('#141615');
  };
  update(); tg.ready?.(); tg.expand?.();
  const events=['themeChanged','viewportChanged',...(supports('8.0')?['safeAreaChanged','contentSafeAreaChanged']:[])];
  events.forEach(e=>tg.onEvent?.(e,update));
  return ()=>events.forEach(e=>tg.offEvent?.(e,update));
}
