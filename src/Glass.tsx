import {useEffect,useState,type ReactNode} from 'react';
import {TactileGlassFx} from 'tactile-glass-ui';
import 'tactile-glass-ui/styles.css';

export function Glass({children,className=''}:{children:ReactNode;className?:string}){
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    const canvas=document.createElement('canvas');const context=canvas.getContext('webgl2');
    const available=!!context;context?.getExtension('WEBGL_lose_context')?.loseContext();
    const update=()=>setEnabled(available&&!motion.matches);update();
    motion.addEventListener('change',update);return ()=>motion.removeEventListener('change',update);
  },[]);
  const content=<div className="glass-content">{children}</div>;
  return enabled?<TactileGlassFx className={`esco-glass ${className}`} refraction={24} thickness={24} bevelWidth={3} frost={8} dispersion={6} rim={30} sheen={20} fluidBrightness={16} fluidSpeed={24} shockwaveStrength={25} hoverBrightness={65}>{content}</TactileGlassFx>:<div className={`esco-glass glass-static ${className}`}>{content}</div>;
}
