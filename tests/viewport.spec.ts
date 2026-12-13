import {test,expect} from '@playwright/test';

test('fixed viewport cancels zoom gestures but preserves ordinary scrolling',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');await expect(page.getByRole('navigation')).toBeVisible();
  const viewport=await page.locator('meta[name="viewport"]').getAttribute('content');
  expect(viewport).toContain('maximum-scale=1');expect(viewport).toContain('user-scalable=no');
  const gestures=await page.evaluate(()=>{
    const target=document.querySelector('.screen-scroll')!;
    function touch(count:number,type:string){
      const event=new Event(type,{bubbles:true,cancelable:true});
      Object.defineProperty(event,'touches',{value:Array.from({length:count},(_,identifier)=>({identifier}))});
      target.dispatchEvent(event);return event.defaultPrevented;
    }
    const gesture=new Event('gesturechange',{bubbles:true,cancelable:true});target.dispatchEvent(gesture);
    const pinchWheel=new WheelEvent('wheel',{bubbles:true,cancelable:true,ctrlKey:true,deltaY:-100});target.dispatchEvent(pinchWheel);
    const scrollWheel=new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:100});target.dispatchEvent(scrollWheel);
    return {single:touch(1,'touchmove'),pinch:touch(2,'touchmove'),pinchStart:touch(2,'touchstart'),gesture:gesture.defaultPrevented,pinchWheel:pinchWheel.defaultPrevented,scrollWheel:scrollWheel.defaultPrevented,touchAction:getComputedStyle(document.documentElement).touchAction};
  });
  expect(gestures).toEqual({single:false,pinch:true,pinchStart:true,gesture:true,pinchWheel:true,scrollWheel:false,touchAction:'pan-x pan-y'});
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).click();
  const input=page.getByRole('searchbox');await input.focus();await input.fill('запрос');
  expect(await input.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  await expect(input).toHaveValue('запрос');
  expect(await page.evaluate(()=>window.visualViewport?.scale)).toBe(1);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.getByRole('navigation').getByRole('button',{name:'Главная',exact:true}).click();
  await page.getByRole('button',{name:/Esco · Рамус Молл/}).click();
  await page.getByRole('button',{name:'Часы работы',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(await page.getByRole('dialog').evaluate(el=>getComputedStyle(el).touchAction)).toBe('pan-x pan-y');
});

test('mobile double tap does not change visual viewport scale',async({browser})=>{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await context.newPage();await page.goto('/');
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.locator('.greeting').tap();await page.locator('.greeting').tap();
  expect(await page.evaluate(()=>window.visualViewport?.scale)).toBe(1);
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).tap();
  await page.getByRole('searchbox').tap();
  expect(await page.evaluate(()=>window.visualViewport?.scale)).toBe(1);
  await context.close();
});
