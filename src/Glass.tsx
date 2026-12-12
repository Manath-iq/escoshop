import {useEffect,useState,type ReactNode} from 'react';
import {TactileGlassFx} from 'tactile-glass-ui';
import 'tactile-glass-ui/styles.css';

export function Glass({children,className='',navigation=false}:{children:ReactNode;className?:string;navigation?:boolean}){
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2');
    const available=!!context;context?.getExtension('WEBGL_lose_context')?.loseContext();
    const update=()=>setEnabled(available&&!motion.matches);update();
    motion.addEventListener('change',update);return ()=>motion.removeEventListener('change',update);
  },[]);
  const content=<div className="glass-content">{children}</div>;
  return enabled?<TactileGlassFx className={`esco-glass ${className}`} refraction={navigation?56:38} thickness={navigation?52:40} bevelWidth={navigation?5:3} frost={navigation?18:8} dispersion={3} rim={navigation?48:32} sheen={32} darkness={navigation?28:10} fluidBrightness={18} fluidSpeed={20} fluidCenter={0} shockwaveStrength={36} hoverBrightness={85}>{content}</TactileGlassFx>:<div className={`esco-glass glass-static ${className}`}>{content}</div>;
}
