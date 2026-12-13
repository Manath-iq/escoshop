// macOS compositor captures: WebKit's page.screenshot() flattens CSS 3D.
// Start the local Vite server, then: node scripts/capture-home-orbit.mjs
import {execFileSync} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {webkit,chromium} from '@playwright/test';

if(process.platform!=='darwin') throw new Error('Native WebKit capture requires macOS.');
const output=resolve(process.argv[2]||'test-results/orbit-native');
await mkdir(output,{recursive:true});
const windowScript=`
import AppKit
import CoreGraphics
guard CGPreflightScreenCaptureAccess() else { fatalError("Screen Recording permission required") }
for app in NSWorkspace.shared.runningApplications where app.localizedName == "Playwright" {
  app.activate(options: [])
}
for window in CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements], kCGNullWindowID) as! [[String:Any]] {
  if window[kCGWindowOwnerName as String] as? String == "Playwright" {
    print(window[kCGWindowNumber as String]!)
  }
}
`;

for(const [name,engine] of Object.entries({webkit,chromium})){
  const browser=await engine.launch({headless:name!=='webkit'});
  try{
    const page=await browser.newPage({viewport:{width:390,height:740},reducedMotion:'no-preference'});
    await page.goto('http://127.0.0.1:5173');
    await page.locator('.home-orbit[data-running=true]').waitFor();
    await page.getByRole('button',{name:'Приостановить анимацию'}).click();
    await page.evaluate(async()=>{
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.home-orbit img')].map(img=>img.decode()));
    });
    const windowIds=name==='webkit'?execFileSync('swift',['-e',windowScript],{encoding:'utf8'}).trim().split(/\s+/):[];
    if(name==='webkit'&&(windowIds.length!==1||!/^\d+$/.test(windowIds[0]))) {
      throw new Error('Expected exactly one Playwright window. Close other headed WebKit runs.');
    }
    for(const theme of ['light','dark']){
      await page.emulateMedia({colorScheme:theme});
      for(const time of [0,3250,6500,9750,13000,16250,19500,22750]){
        await page.locator('.orbit-ring').evaluate((element,time)=>{
          const animation=element.getAnimations()[0];
          animation.pause();animation.currentTime=time;
        },time);
        // Let styles and the OS compositor present the fixed animation frame.
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        await page.waitForTimeout(150);
        const path=resolve(output,`${name}-${theme}-${time}.png`);
        if(name==='webkit') execFileSync('screencapture',['-x','-o','-l',windowIds[0],path]);
        else await page.screenshot({path});
        console.log(path);
      }
    }
  }finally{await browser.close();}
}
