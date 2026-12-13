import {useEffect,useRef,useState} from 'react';
import {Pause,Play} from 'lucide-react';
import {supports,telegram} from './telegram';
import './home-orbit.css';
import './home-video.css';

/** 2.5D parallax loop of the Ramus Mall store front. Fills the former orbit block exactly (object-fit: cover). */
export function HomeVideo(){
  const root=useRef<HTMLDivElement>(null),video=useRef<HTMLVideoElement>(null);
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
  useEffect(()=>{const v=video.current;if(!v)return;if(running)void v.play().catch(()=>undefined);else v.pause();},[running]);
  return <div ref={root} className="home-orbit home-video" data-running={running} data-reduced={reduced}>
    {reduced
      ?<img className="home-video-media" src="/assets/esco/esco-home-poster.jpg" alt=""/>
      :<video ref={video} className="home-video-media" src="/assets/esco/esco-home.mp4" poster="/assets/esco/esco-home-poster.jpg" muted loop playsInline autoPlay preload="auto" aria-hidden="true" disablePictureInPicture/>}
    {!reduced&&<button className="orbit-toggle home-video-toggle" aria-label={paused?'Продолжить видео':'Приостановить видео'} aria-pressed={paused} onClick={()=>setPaused(value=>!value)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
  </div>;
}
