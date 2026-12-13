import {test,expect} from '@playwright/test';

test('orbit clips at app edges, pauses, respects reduced motion and unmounts',async({page},info)=>{
  await page.setViewportSize({width:390,height:740});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  await expect(page.locator('.home-orbit')).toHaveAttribute('data-running','true');
  await expect(page.locator('.orbit-panel')).toHaveCount(6);
  await expect(page.getByRole('button',{name:'Часы работы',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'О приложении',exact:true})).toHaveCount(0);
  expect(await page.locator('.home-orbit').evaluate(e=>getComputedStyle(e).overflow)).toBe('hidden');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  expect(await page.locator('.screen-scroll').evaluate(e=>e.scrollHeight-e.clientHeight)).toBeLessThanOrEqual(1);
  await page.getByRole('button',{name:'Приостановить анимацию'}).click();
  await expect(page.locator('.home-orbit')).toHaveAttribute('data-running','false');
  expect(await page.locator('.orbit-ring').evaluate(e=>getComputedStyle(e).animationPlayState)).toBe('paused');
  // WebKit/macOS API screenshots flatten CSS 3D; use the native capture script
  // in scripts/capture-home-orbit.mjs to judge backfaces and perspective.
  await page.screenshot({path:info.outputPath('home-orbit-light.png')});
  await page.emulateMedia({colorScheme:'dark'});
  await page.screenshot({path:info.outputPath('home-orbit-dark.png')});
  await page.getByRole('button',{name:'Продолжить анимацию'}).click();
  await expect(page.locator('.home-orbit')).toHaveAttribute('data-running','true');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(page.locator('.home-orbit')).toHaveAttribute('data-reduced','true');
  expect(await page.locator('.orbit-ring').evaluate(e=>getComputedStyle(e).animationName)).toBe('none');
  await page.getByRole('button',{name:'Открыть каталог',exact:true}).click();
  await expect(page.locator('.home-orbit')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button',{name:'Главная',exact:true}).click();
  await expect(page.locator('.home-orbit')).toHaveCount(1);
});
