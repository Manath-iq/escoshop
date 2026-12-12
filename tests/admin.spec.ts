import {test,expect} from '@playwright/test';
import {products,type Product} from '../src/catalog';

test('admin creates, edits and deletes a phone with a photo',async({page},testInfo)=>{
  await page.setViewportSize({width:390,height:844});
  await page.route('**/telegram-web-app.js',r=>r.fulfill({body:''}));
  await page.addInitScript(()=>Object.assign(window,{Telegram:{WebApp:{initData:'test-fixture',isVersionAtLeast:()=>false,ready:()=>{},expand:()=>{},onEvent:()=>{},offEvent:()=>{},colorScheme:'dark'}}}));
  await page.route('**/api/session',r=>r.fulfill({json:{user:{id:726186585,first_name:'Администратор'},isAdmin:true}}));
  let items:Product[]=products.map(p=>({...p,revision:0}));
  await page.route('**/api/products',r=>r.fulfill({json:{products:items}}));
  await page.route('**/api/admin/products',async route=>{
    const body=route.request().postDataJSON();
    if(route.request().method()==='DELETE'){items=items.filter(p=>p.id!==body.id);}
    else {
      if(route.request().method()==='POST')expect(body.imageData).toMatch(/^data:image\/(webp|png);base64,/);
      const item={...body,id:body.id||'test-phone',image:body.imageData||body.image,revision:(body.revision||0)+1};
      items=[item,...items.filter(p=>p.id!==item.id)];
    }
    await route.fulfill({json:{ok:true}});
  });
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await page.getByRole('button',{name:'Управление каталогом',exact:true}).click();
  await page.getByRole('button',{name:'Добавить товар',exact:true}).click();
  await page.getByLabel('Фото товара',{exact:true}).setInputFiles('public/assets/products/magsafe-case.webp');
  await page.getByLabel('Название',{exact:true}).fill('iPhone 16 Pro');
  await page.getByLabel('Категория',{exact:true}).fill('Смартфоны');
  await page.getByLabel('Краткое описание',{exact:true}).fill('256 ГБ');
  await page.getByLabel('Описание',{exact:true}).fill('Новый смартфон');
  await expect(page.getByRole('button',{name:'Сохранить товар'})).toBeEnabled();
  await page.screenshot({path:testInfo.outputPath('admin-form.png')});
  await page.getByRole('button',{name:'Сохранить товар'}).click();
  await expect(page.locator('.admin-product').filter({hasText:'iPhone 16 Pro'})).toBeVisible();
  await page.getByRole('button',{name:'Изменить iPhone 16 Pro'}).click();
  await page.getByLabel('Название',{exact:true}).fill('iPhone 16 Pro Max');
  await page.getByRole('button',{name:'Сохранить товар'}).click();
  await expect(page.getByRole('button',{name:'Изменить iPhone 16 Pro Max'})).toBeVisible();
  await page.getByRole('navigation').getByRole('button',{name:'Каталог',exact:true}).click();
  await expect(page.getByRole('button',{name:'Подробнее: iPhone 16 Pro Max'})).toBeVisible();
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await page.getByRole('button',{name:'Управление каталогом',exact:true}).click();
  await page.getByRole('button',{name:'Удалить iPhone 16 Pro Max',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Удалить товар',exact:true}).click();
  await expect(page.getByRole('button',{name:'Изменить iPhone 16 Pro Max'})).toHaveCount(0);
});

test('regular user has no administration controls',async({page})=>{
  await page.goto('/');
  await page.getByRole('navigation').getByRole('button',{name:'Профиль',exact:true}).click();
  await expect(page.getByRole('button',{name:'Управление каталогом'})).toHaveCount(0);
});
