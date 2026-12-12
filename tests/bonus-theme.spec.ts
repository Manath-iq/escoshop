import {test,expect} from '@playwright/test';

test('credit card responds without opening a sheet; OS theme switches live',async({page},testInfo)=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({colorScheme:'light',reducedMotion:'no-preference'});
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
  const card=page.locator('.esco-credit-card');await expect(card).toBeVisible();
  const bounds=await card.boundingBox();expect(bounds!.width/bounds!.height).toBeCloseTo(1.5857,1);
  const footer=await page.locator('.bonus-card-bottom').boundingBox();expect(footer!.y+footer!.height).toBeLessThan(bounds!.y+bounds!.height-10);
  await card.click({position:{x:40,y:45}});
  await expect(page.locator('.bonus-card-stage')).toHaveAttribute('data-pressed','true');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(card).toContainText('Александр Миронов');
  await page.mouse.move(5,5);
  await expect(page.locator('.bonus-card-stage')).toHaveAttribute('data-pressed','false');
  await page.screenshot({path:testInfo.outputPath('credit-light.png')});
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('html')).toHaveAttribute('data-appearance','dark');
  await expect(page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true})).toHaveAttribute('aria-current','page');
  await page.screenshot({path:testInfo.outputPath('credit-dark.png')});
  await page.getByRole('button',{name:'О кошельке',exact:true}).click();
  await expect(page.getByRole('dialog')).toContainText('Нельзя купить'.toLowerCase());
  await page.keyboard.press('Escape');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.credit-card-fallback')).toBeVisible();
  await expect(page.locator('.bonus-card-stage canvas')).toHaveCount(0);
  await page.locator('.credit-card-fallback').focus();await page.keyboard.press('Enter');
  await expect(page.locator('.bonus-card-stage')).toHaveAttribute('data-pressed','true');
});

test('Telegram theme takes priority over OS and reacts to themeChanged',async({page})=>{
  await page.emulateMedia({colorScheme:'dark'});
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.route('**/api/session',r=>r.fulfill({json:{user:{id:42,first_name:'Анна'}}}));
  await page.route('**/api/products',r=>r.fulfill({json:{products:[]}}));
  await page.addInitScript(()=>{
    const callbacks:Record<string,()=>void>={};
    const tg={initData:'fixture',platform:'macos',version:'8.0',colorScheme:'light',isVersionAtLeast:()=>true,ready:()=>{},onEvent:(event:string,callback:()=>void)=>{callbacks[event]=callback;},offEvent:()=>{}};
    Object.assign(window,{Telegram:{WebApp:tg},__changeTheme:()=>{tg.colorScheme='dark';callbacks.themeChanged();}});
  });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-appearance','light');
  await page.evaluate(()=>(window as unknown as {__changeTheme:()=>void}).__changeTheme());
  await expect(page.locator('html')).toHaveAttribute('data-appearance','dark');
  expect(await page.locator('meta[name="theme-color"]').getAttribute('content')).toBe('#101010');
});
