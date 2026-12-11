import {test,expect} from '@playwright/test';

for(const width of [360,390,430]){
  test(`mobile layout, sheet and favorites / ${width}`,async({page})=>{
    await page.setViewportSize({width,height:844});
    await page.goto('/');
    await expect(page.getByRole('navigation')).toBeVisible();
    const dock=await page.locator('.nav-dock').boundingBox();
    expect(dock!.x).toBeGreaterThanOrEqual(0);expect(dock!.x+dock!.width).toBeLessThanOrEqual(width);
    const nav=page.getByRole('navigation');
    for(const button of await nav.getByRole('button').all())expect((await button.boundingBox())!.width).toBeGreaterThan(60);
    await page.screenshot({path:`test-results/home-${width}.png`});
    await nav.getByRole('button',{name:'Каталог',exact:true}).click();
    await page.getByRole('button',{name:'Подробнее: Loop Pocket',exact:true}).click();
    const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();
    const save=dialog.getByRole('button',{name:'Сохранить в избранное',exact:true});
    await expect.poll(async()=>{const box=await save.boundingBox();return box!.y+box!.height;}).toBeLessThan(844-15);
    await expect(dialog.locator('#sheet-title')).toBeFocused();
    await save.click();await expect(dialog.getByRole('button',{name:'В избранном',exact:true})).toBeVisible();
    await dialog.getByRole('button',{name:'В избранном',exact:true}).evaluate(async e=>{await Promise.all(e.getAnimations().map(a=>a.finished));});
    await page.screenshot({path:`test-results/product-${width}.png`});
    await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
    await nav.getByRole('button',{name:'Избранное',exact:true}).click();
    await expect(page.getByRole('button',{name:'Подробнее: Loop Pocket',exact:true})).toBeVisible();
    await nav.getByRole('button',{name:'Профиль',exact:true}).click();
    await expect(page.locator('.wallet-balance')).toBeVisible();
    const balance=await page.locator('.wallet-balance').boundingBox();
    expect(balance!.height).toBeLessThan(80);
    expect((await page.locator('.wallet-card').boundingBox())!.width).toBeLessThanOrEqual(width-32);
    await nav.evaluate(async e=>{await Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished));});
    await page.screenshot({path:`test-results/profile-${width}.png`});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    await nav.getByRole('button',{name:'Каталог',exact:true}).click();
    await page.getByRole('button',{name:'Фильтры',exact:true}).click();
    await page.getByRole('button',{name:'Ледяной синий',exact:true}).click();
    await page.getByRole('button',{name:'Показать предметы'}).click();
    await expect(page.locator('.product-card')).toHaveCount(3);
    await page.getByRole('searchbox').fill('несуществующий предмет');
    await expect(page.getByRole('heading',{name:'Пока ничего'})).toBeVisible();
  });
}

test('Telegram fullscreen, additive insets and back',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.addInitScript(()=>{
    const callbacks:Record<string,()=>void>={};
    const calls:string[]=[];
    const tg={initData:'signed-by-test-fixture',version:'8.0',colorScheme:'dark',viewportStableHeight:844,isFullscreen:false,safeAreaInset:{top:47,bottom:34,left:0,right:0},contentSafeAreaInset:{top:46,bottom:0,left:0,right:0},isVersionAtLeast:()=>true,ready:()=>calls.push('ready'),expand:()=>calls.push('expand'),setHeaderColor:()=>{},setBackgroundColor:()=>{},setBottomBarColor:()=>{},onEvent:(e:string,cb:()=>void)=>{callbacks[e]=cb;},offEvent:()=>{},requestFullscreen:()=>{calls.push('fullscreen');tg.isFullscreen=true;callbacks.fullscreenChanged?.();},BackButton:{show:()=>calls.push('back-show'),hide:()=>calls.push('back-hide'),onClick:(cb:()=>void)=>{callbacks.back=cb;},offClick:()=>{}},HapticFeedback:{selectionChanged:()=>calls.push('selection'),impactOccurred:()=>{},notificationOccurred:()=>{}}};
    Object.assign(window,{Telegram:{WebApp:tg},__tgCalls:calls,__tgEvents:callbacks});
  });
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.route('**/api/session',r=>r.fulfill({json:{user:{id:42,first_name:'Анна'}}}));
  await page.route('**/api/favorites',r=>r.fulfill({json:{ids:[]}}));
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-fullscreen','true');
  expect(await page.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--safe-top'))).toBe('93px');
  expect((await page.locator('.topbar').boundingBox())!.y).toBeGreaterThanOrEqual(93);
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).click();
  await page.getByRole('button',{name:'Подробнее: Loop Pocket',exact:true}).click();
  expect((await page.getByRole('dialog').boundingBox())!.y).toBeGreaterThanOrEqual(93);
  await expect.poll(async()=>{const button=await page.getByRole('dialog').getByRole('button',{name:'Сохранить в избранное',exact:true}).boundingBox();return button!.y+button!.height;}).toBeLessThan(844-34);
  await page.screenshot({path:'test-results/telegram-fullscreen-390.png'});
  await page.evaluate(()=>{(window as unknown as {__tgEvents:{back:()=>void}}).__tgEvents.back();});
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('older Telegram, keyboard navigation and reduced motion',async({page})=>{
  await page.setViewportSize({width:360,height:740});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.addInitScript(()=>{Object.assign(window,{Telegram:{WebApp:{initData:'',version:'6.0',isVersionAtLeast:()=>false,ready:()=>{},expand:()=>{},onEvent:()=>{},offEvent:()=>{},colorScheme:'light'}}});});
  await page.goto('/');
  await expect(page.locator('.bottom-glass')).toHaveClass(/glass-fallback/);
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).click();
  await page.getByRole('button',{name:'Фильтры',exact:true}).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Tab');
  expect(await page.evaluate(()=>!!document.activeElement?.closest('dialog'))).toBe(true);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button',{name:'Фильтры',exact:true})).toBeFocused();
  await page.getByRole('searchbox').fill('Loop');
  await expect(page.locator('.product-card')).toHaveCount(3);
});
