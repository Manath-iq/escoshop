import {test,expect} from '@playwright/test';
import {products} from '../src/catalog';

for(const width of [360,390,430]){
  test(`native shell and screens / ${width}`,async({page},testInfo)=>{
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    const nav=page.getByRole('navigation');
    await expect(nav).toBeVisible();
    await expect(page.getByRole('heading',{name:'Привет, Александр.'})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(844);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    expect(await page.locator('.screen-scroll').evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);
    await page.screenshot({path:testInfo.outputPath('home.png')});
    const navBefore=await nav.boundingBox();
    await page.getByRole('button',{name:/Esco · Рамус Молл/}).click();
    await expect(page.getByRole('heading',{name:'Рамус Молл'})).toBeVisible();
    await expect(page.getByRole('link',{name:'Открыть маршрут'})).toHaveAttribute('href',/yandex/);
    await page.screenshot({path:testInfo.outputPath('store.png')});
    await nav.getByRole('button',{name:'Каталог',exact:true}).click();
    await expect(page.locator('.catalog-card')).toHaveCount(0);
    await expect(page.getByRole('heading',{name:'Пока нет товаров'})).toBeVisible();
    await expect(page.locator('.screen-content')).not.toContainText(/iPhone|Apple|AirPods|Техника/i);
    await page.getByRole('searchbox').fill('что-нибудь');
    await expect(page.getByRole('heading',{name:'Ничего не найдено'})).toBeVisible();
    await page.getByRole('button',{name:'Очистить поиск',exact:true}).first().click();
    await expect(page.getByRole('heading',{name:'Пока нет товаров'})).toBeVisible();
    await page.screenshot({path:testInfo.outputPath('catalog.png')});
    for(const button of await nav.getByRole('button').all()){
      await expect(button.locator('svg')).toHaveCount(1);
      expect((await button.locator('svg').boundingBox())!.width).toBe(22);
      expect(await button.innerText()).not.toMatch(/\p{Extended_Pictographic}/u);
    }
    await nav.getByRole('button',{name:'Помощник',exact:true}).click();
    await page.getByRole('button',{name:'Где находится магазин?',exact:true}).click();
    await expect(page.locator('#answer-0')).toContainText('Сююмбике, 7');
    await page.screenshot({path:testInfo.outputPath('assistant.png')});
    await page.keyboard.press('Escape');
    await nav.getByRole('button',{name:'Профиль',exact:true}).click();
    await expect(page.locator('.wallet-card')).toBeVisible();
    await expect.poll(async()=>{const box=await page.locator('.wallet-card').boundingBox();return box?.width??Infinity;}).toBeLessThanOrEqual(width-32);
    expect((await page.locator('.wallet-balance').boundingBox())!.height).toBeLessThan(80);
    await page.screenshot({path:testInfo.outputPath('profile.png')});
    await page.getByRole('button',{name:'История кошелька'}).click();
    const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
    await expect(dialog.locator('#sheet-title')).toBeFocused();
    await expect(dialog).toContainText('+1 000');
    await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
    const navAfter=await nav.boundingBox();expect(navAfter!.y).toBe(navBefore!.y);
    expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(844);
  });
}
test('Telegram fullscreen and safe areas with fixed chrome',async({page},testInfo)=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    const callbacks:Record<string,()=>void>={};
    const calls:string[]=[];
    const tg={initData:'test-signed-fixture',version:'8.0',platform:'ios',colorScheme:'dark',viewportStableHeight:844,isFullscreen:false,safeAreaInset:{top:47,bottom:34,left:0,right:0},contentSafeAreaInset:{top:46,bottom:0,left:0,right:0},isVersionAtLeast:()=>true,ready:()=>{},expand:()=>{},setHeaderColor:()=>{},setBackgroundColor:()=>{},setBottomBarColor:()=>{},onEvent:(e:string,cb:()=>void)=>{callbacks[e]=cb;},offEvent:()=>{},requestFullscreen:()=>{tg.isFullscreen=true;callbacks.fullscreenChanged?.();},openTelegramLink:(url:string)=>calls.push(url),BackButton:{show:()=>{},hide:()=>{},onClick:(cb:()=>void)=>{callbacks.back=cb;},offClick:()=>{}},HapticFeedback:{selectionChanged:()=>{},impactOccurred:()=>{},notificationOccurred:()=>{}}};
    Object.assign(window,{Telegram:{WebApp:tg},__tgCalls:calls,__tgEvents:callbacks});
  });
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.route('**/api/session',r=>r.fulfill({json:{user:{id:42,first_name:'Анна'}}}));
  await page.route('**/api/products',r=>r.fulfill({json:{products}}));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-fullscreen','true');
  expect((await page.locator('.app-header').boundingBox())!.y).toBe(93);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(844);
  const nav=page.getByRole('navigation');
  const navBox=await nav.boundingBox();expect(navBox!.y+navBox!.height).toBeLessThanOrEqual(844-34);
  await page.screenshot({path:testInfo.outputPath('telegram-home.png')});
  await nav.getByRole('button',{name:'Помощник',exact:true}).click();
  await page.getByRole('button',{name:'Задать свой вопрос'}).click();
  expect(await page.evaluate(()=>(window as unknown as {__tgCalls:string[]}).__tgCalls)).toContain('https://t.me/esco_shop_robot?start=assistant');
  await page.evaluate(()=>(window as unknown as {__tgEvents:{back:()=>void}}).__tgEvents.back());
  await expect(page.getByRole('heading',{name:'Привет, Анна.'})).toBeVisible();
  await page.getByRole('button',{name:/Esco · Рамус Молл/}).click();
  await page.getByRole('button',{name:'Часы работы',exact:true}).click();
  await expect.poll(async()=>{const r=await page.getByRole('dialog').boundingBox();return r!.y;}).toBeGreaterThanOrEqual(93);
  await page.evaluate(()=>(window as unknown as {__tgEvents:{back:()=>void}}).__tgEvents.back());
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('compact main screens fit the visible app without unnecessary scroll',async({page})=>{
  await page.setViewportSize({width:390,height:740});
  await page.goto('/');
  const nav=page.getByRole('navigation');
  for(const name of ['Главная','Профиль','Помощник']){
    await nav.getByRole('button',{name,exact:true}).click();
    await expect.poll(()=>page.locator('.screen-scroll').evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);
  }
});
test('short viewport keeps controls reachable; reduced motion and keyboard',async({page})=>{
  await page.setViewportSize({width:360,height:640});await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await page.getByRole('button',{name:'О приложении',exact:true}).focus();await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Tab');expect(await page.evaluate(()=>!!document.activeElement?.closest('dialog'))).toBe(true);
  await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'О приложении',exact:true})).toBeFocused();
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await page.locator('.screen-scroll').evaluate(e=>e.scrollTo({top:e.scrollHeight}));
  await expect(page.getByRole('button',{name:'О приложении',exact:true})).toBeInViewport();
  expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBe(640);
});

for(const platform of ['macos','tdesktop','webk','android']){
  test(`fullscreen policy / ${platform}`,async({page})=>{
    await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
    await page.route('**/api/session',r=>r.fulfill({json:{user:{id:42,first_name:'Test'}}}));
    await page.route('**/api/products',r=>r.fulfill({json:{products:[]}}));
    await page.addInitScript(platform=>{
      const calls:string[]=[];
      Object.assign(window,{__windowCalls:calls,Telegram:{WebApp:{platform,initData:'fixture',version:'8.0',colorScheme:'light',viewportStableHeight:720,isFullscreen:false,isVersionAtLeast:()=>true,ready:()=>calls.push('ready'),expand:()=>calls.push('expand'),requestFullscreen:()=>calls.push('fullscreen'),onEvent:()=>{},offEvent:()=>{}}}});
    },platform);
    await page.goto('/');
    await expect(page.getByRole('navigation')).toBeVisible();
    const calls=await page.evaluate(()=>(window as unknown as {__windowCalls:string[]}).__windowCalls);
    expect(calls).toContain('ready');
    if(platform==='android'){expect(calls).toContain('fullscreen');expect(calls).toContain('expand');}
    else {expect(calls).not.toContain('fullscreen');expect(calls).not.toContain('expand');}
  });
}
