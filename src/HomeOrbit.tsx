import {useEffect,useRef,useState,type CSSProperties} from 'react';
import {Pause,Play} from 'lucide-react';
import {supports,telegram} from './telegram';
import './home-orbit.css';

const panels=['wordmark','heart','flame','wordmark','heart','flame'] as const;

/** A CSS 3D orbit inspired by the supplied motion reference, with Esco artwork. */
export function HomeOrbit(){
  const root=useRef<HTMLDivElement>(null);
  const [paused,setPaused]=useState(false),[reduced,setReduced]=useState(false),[visible,setVisible]=useState(true);
  useEffect(()=>{
    const element=root.current!;
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    let inView=true,active=true;
    const sync=()=>{setReduced(motion.matches);setVisible(inView&&active&&!document.hidden);};
    const observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;sync();});
    observer.observe(element);
    const activate=()=>{active=true;sync();},deactivate=()=>{active=false;sync();};
    const tg=telegram();
    if(supports('8.0')){tg?.onEvent?.('activated',activate);tg?.onEvent?.('deactivated',deactivate);}
    motion.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
    return ()=>{observer.disconnect();motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync);tg?.offEvent?.('activated',activate);tg?.offEvent?.('deactivated',deactivate);};
  },[]);
  const running=visible&&!paused&&!reduced;
  return <div ref={root} className="home-orbit" data-running={running} data-reduced={reduced}>
    <div className="orbit-scene" aria-hidden="true">
      <div className="orbit-shadow"/>
      <div className="orbit-camera"><div className="orbit-ring">
        {panels.map((kind,index)=><div className={`orbit-panel orbit-panel-${kind}`} key={index} style={{'--angle':`${index*60}deg`} as CSSProperties}>
          {kind==='wordmark'?<><img className="orbit-wordmark" src="/assets/brand/escoshop-wordmark.webp" width={210} height={39} alt=""/><span className="orbit-rule"/></>:<img className="orbit-motif" src={`/assets/brand/${kind==='heart'?'heart':'flame'}-lime.webp`} width={84} height={90} alt=""/>}
          <div className="orbit-panel-sheen"/>
        </div>)}
      </div></div>
    </div>
    {!reduced&&<button className="orbit-toggle" aria-label={paused?'Продолжить анимацию':'Приостановить анимацию'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
  </div>;
}
