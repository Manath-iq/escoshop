import {useEffect,useLayoutEffect,useRef} from 'react';
import {flushSync} from 'react-dom';
import {supports,telegram} from './telegram';

/** One native subscription; visibility and action follow the current UI layer. */
export function useTelegramBack(visible:boolean,onBack:()=>void){
  const action=useRef(onBack);
  useLayoutEffect(()=>{action.current=onBack;});
  useEffect(()=>{
    if(!supports('6.1'))return;
    const button=telegram()?.BackButton;if(!button)return;
    // Telegram callbacks are outside React's event system. Commit the closed
    // layer before another native Back press can reuse its stale handler.
    const invoke=()=>flushSync(()=>action.current());
    button.onClick(invoke);
    return ()=>{button.offClick(invoke);button.hide();};
  },[]);
  useEffect(()=>{
    if(!supports('6.1'))return;
    const button=telegram()?.BackButton;
    if(visible)button?.show();else button?.hide();
  },[visible]);
}
