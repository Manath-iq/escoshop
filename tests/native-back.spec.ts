import {test,expect} from '@playwright/test';

test('Telegram owns back: sheets, editor, delete confirmation, screens and home',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.route('**/api/session',r=>r.fulfill({json:{user:{id:726186585,first_name:'Анна'},isAdmin:true}}));
  await page.route('**/api/products',r=>r.fulfill({json:{products:[{id:'fixture',name:'Тестовый товар',brand:'Test',category:'Аксессуары',color:'Белый',caption:'Тест',description:'Описание',image:'/assets/brand/heart-lime.webp',specs:[],revision:1}]}}));
  await page.addInitScript(()=>{
    const handlers=new Set<()=>void>();let visible=false;
    const button={show:()=>{visible=true;},hide:()=>{visible=false;},onClick:(handler:()=>void)=>handlers.add(handler),offClick:(handler:()=>void)=>handlers.delete(handler)};
    Object.assign(window,{__backTest:{click:()=>handlers.forEach(h=>h()),state:()=>({visible,handlers:handlers.size})},Telegram:{WebApp:{initData:'fixture',platform:'macos',colorScheme:'light',version:'8.0',isVersionAtLeast:()=>true,ready:()=>{},onEvent:()=>{},offEvent:()=>{},BackButton:button}}});
  });
  const nativeBack=()=>page.evaluate(()=>(window as unknown as {__backTest:{click:()=>void}}).__backTest.click());
  const state=()=>page.evaluate(()=>(window as unknown as {__backTest:{state:()=>{visible:boolean;handlers:number}}}).__backTest.state());
  await page.goto('/');await expect(page.getByRole('navigation')).toBeVisible();
  await expect.poll(state).toEqual({visible:false,handlers:1});
  await page.getByRole('button',{name:'Часы работы',exact:true}).click();
  await expect.poll(state).toEqual({visible:true,handlers:1});
  await nativeBack();await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect.poll(state).toEqual({visible:false,handlers:1});
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).click();
  await page.getByRole('button',{name:'Подробнее: Тестовый товар'}).click();
  await nativeBack();await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('searchbox')).toBeVisible();
  await nativeBack();await expect(page.getByRole('heading',{name:'Привет, Анна.'})).toBeVisible();
  await expect.poll(state).toEqual({visible:false,handlers:1});
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await page.getByRole('button',{name:'Управление каталогом',exact:true}).click();
  await page.getByRole('button',{name:'Добавить товар',exact:true}).click();
  await page.getByLabel('Название',{exact:true}).fill('Новый товар');
  await expect(page.getByRole('button',{name:'Назад',exact:true})).toHaveCount(0);
  await expect(page.locator('.lucide-arrow-left')).toHaveCount(0);
  await nativeBack();await expect(page.getByRole('button',{name:'Добавить товар',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Удалить Тестовый товар',exact:true}).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await nativeBack();await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Добавить товар',exact:true})).toBeVisible();
  await nativeBack();await expect(page.getByRole('button',{name:'Управление каталогом',exact:true})).toBeVisible();
  await nativeBack();await expect(page.getByRole('heading',{name:'Привет, Анна.'})).toBeVisible();
  await expect.poll(state).toEqual({visible:false,handlers:1});
  // Revisiting a tab truncates the route stack instead of cycling indefinitely.
  const nav=page.getByRole('navigation');
  await nav.getByRole('button',{name:'Каталог',exact:true}).click();
  await nav.getByRole('button',{name:'Профиль',exact:true}).click();
  await nav.getByRole('button',{name:'Каталог',exact:true}).click();
  await nativeBack();await expect(page.getByRole('heading',{name:'Привет, Анна.'})).toBeVisible();
  await expect.poll(state).toEqual({visible:false,handlers:1});
});
