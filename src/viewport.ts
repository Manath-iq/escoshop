/** Fixed-scale Mini App gestures. Single-finger scroll and pointer controls stay native. */
export function setupAppViewport(){
  const preventGesture=(event:Event)=>{if(event.cancelable)event.preventDefault();};
  const preventPinch=(event:TouchEvent)=>{if(event.touches.length>1&&event.cancelable)event.preventDefault();};
  const preventTrackpadZoom=(event:WheelEvent)=>{if(event.ctrlKey&&event.cancelable)event.preventDefault();};
  const options={passive:false,capture:true} as const;
  // WebKit gesture events cover iOS WKWebView and macOS trackpad magnification.
  for(const name of ['gesturestart','gesturechange','gestureend'])document.addEventListener(name,preventGesture,options);
  document.addEventListener('touchstart',preventPinch,options);
  document.addEventListener('touchmove',preventPinch,options);
  document.addEventListener('wheel',preventTrackpadZoom,options);
  return ()=>{
    for(const name of ['gesturestart','gesturechange','gestureend'])document.removeEventListener(name,preventGesture,options);
    document.removeEventListener('touchstart',preventPinch,options);
    document.removeEventListener('touchmove',preventPinch,options);
    document.removeEventListener('wheel',preventTrackpadZoom,options);
  };
}
