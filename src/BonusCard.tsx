import {useEffect,useRef,useState,type KeyboardEvent} from 'react';
import {TactileCreditCard} from 'tactile-glass-ui';
import {Info,MoveUpRight} from 'lucide-react';
import type {TelegramUser} from '../worker/auth';
import './bonus-card.css';

export function BonusCard({user,onInfo}:{user:TelegramUser|null;onInfo:()=>void}){
  const [interactive,setInteractive]=useState(false);
  const stage=useRef<HTMLDivElement>(null),animation=useRef<Animation|null>(null);
  const [pressed,setPressed]=useState(false);
  const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2');
    const supported=!!context;context?.getExtension('WEBGL_lose_context')?.loseContext();
    const sync=()=>{setInteractive(supported&&!media.matches);if(media.matches)animation.current?.cancel();};
    sync();media.addEventListener('change',sync);
    return ()=>{media.removeEventListener('change',sync);animation.current?.cancel();if(timer.current)clearTimeout(timer.current);};
  },[]);
  const reactToPress=()=>{
    setPressed(true);if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>setPressed(false),700);
    if(!interactive||!stage.current)return;
    animation.current?.cancel();
    animation.current=stage.current.animate([
      {transform:'perspective(900px) rotateX(0deg) scale(1)'},
      {transform:'perspective(900px) rotateX(3deg) scale(.985)',offset:.3},
      {transform:'perspective(900px) rotateX(0deg) scale(1)'}
    ],{duration:280,easing:'cubic-bezier(.22,.7,.3,1)'});
  };
  const keyboard=(event:KeyboardEvent<HTMLElement>)=>{
    if(event.key==='Enter'||event.key===' '){event.preventDefault();if(!event.repeat)reactToPress();}
  };
  const holder=user?[user.first_name,user.last_name].filter(Boolean).join(' '):'Твоя карта Esco';
  const content=<div className="bonus-card-content">
    <div className="bonus-card-top"><span className="bonus-brand">ESCOSHOP<small>CLUB</small></span><span className="bonus-membership">Карта участника</span></div>
    <div className="bonus-card-middle"><span>Кошелёк впечатлений</span><strong className="wallet-balance">1 280<small>ед.</small></strong></div>
    <div className="bonus-card-bottom"><span className="bonus-holder">{holder}</span><span className="bonus-seal" aria-hidden="true"><MoveUpRight size={23}/></span></div>
  </div>;
  return <section className="bonus-card-section" aria-label="Карта Esco">
    <div className="bonus-card-stage" ref={stage} data-pressed={pressed}>
      <div className="bonus-card-art" aria-hidden="true"><span>ESCO</span><i/></div>
      {interactive?<TactileCreditCard className="esco-credit-card wallet-card" role="button" tabIndex={0} aria-label="Карта Esco: нажми для стеклянного отклика" onClick={reactToPress} onKeyDown={keyboard}
        bankName="ESCOSHOP" cardNumber="" cardHolder={holder} validThru="" showContactless={false}
        tilt3d maxTilt={8} radius={22} refraction={88} thickness={88} bevelWidth={8} frost={14} dispersion={52} sheen={24} darkness={8} rim={24}
        fluidBrightness={26} fluidSpeed={70} fluidScale={56} fluidAuraWidth={28} fluidCenter={8} auroraFlow={100} hoverBrightness={160} lightTrackingStrength={85} shockwaveStrength={90}>
        {content}
      </TactileCreditCard>:<button className="esco-credit-card wallet-card credit-card-fallback" aria-label="Карта Esco: нажми для отклика" onClick={reactToPress}>{content}</button>}
    </div>
    <div className="bonus-card-meta"><span>Без денежной стоимости</span><button onClick={onInfo} aria-label="О кошельке"><Info size={15}/><span>О карте</span></button></div>
    <p className="bonus-interaction-hint" aria-live="polite">{pressed?'Твоя карта Esco':interactive?'Коснись карты — почувствуй стекло':'Личная карта участника'}</p>
  </section>;
}
