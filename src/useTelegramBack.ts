import {useEffect,useLayoutEffect,useRef} from 'react';
import {supports,telegram} from './telegram';

/** One native subscription; visibility and action follow the current UI layer. */
export function useTelegramBack(visible:boolean,onBack:()=>void){
  const action=useRef(onBack);
  useLayoutEffect(()=>{action.current=onBack;});
  useEffect(()=>{
    if(!supports('6.1'))return;
    const button=telegram()?.BackButton;if(!button)return;
    const invoke=()=>action.current();
    button.onClick(invoke);
    return ()=>{button.offClick(invoke);button.hide();};
  },[]);
  useEffect(()=>{
    if(!supports('6.1'))return;
    const button=telegram()?.BackButton;
    if(visible)button?.show();else button?.hide();
  },[visible]);
}
