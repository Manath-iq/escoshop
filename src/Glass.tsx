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
  return enabled?<TactileGlassFx className={`esco-glass ${className}`} refraction={navigation?24:18} thickness={navigation?30:24} bevelWidth={2} frost={navigation?16:10} dispersion={0} rim={navigation?28:20} sheen={16} darkness={navigation?20:4} fluidBrightness={8} fluidSpeed={12} fluidCenter={0} shockwaveStrength={14} hoverBrightness={44}>{content}</TactileGlassFx>:<div className={`esco-glass glass-static ${className}`}>{content}</div>;
}
