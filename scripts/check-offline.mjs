import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const browser = await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  args: ['--enable-unsafe-swiftshader']
});
try {
  const page = await browser.newPage({offline:true,viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',error=>{console.error(error);errors.push(error.message);});
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,320));});
  page.on('request',request=>{
    if(!/^(file:|data:|blob:)/.test(request.url()))errors.push(request.url().slice(0,300));
  });
  page.setDefaultTimeout(10000);
  const location=pathToFileURL(resolve('release/Kotoba-Trail.html'));
  await page.goto(location.href+'?qa=1');
  await page.waitForSelector('#trail-picker button',{state:'attached'});
  assert.equal(await page.evaluate(()=>[...document.images].every(i=>i.naturalWidth>0)),true);
  await page.click('#start-button');
  await page.waitForSelector('#trail-canvas:visible');
  await page.keyboard.down('w');
  await page.waitForSelector('#interact-button');
  await page.keyboard.up('w');
  await page.keyboard.press('e');
  await page.waitForSelector('#fox-stage:visible');
  await page.click('#pet-fox');
  await page.click('#build-button');
  for(let i=0;i<3;i++){
    await page.click('#leap-hint');
    await page.click('#lanterns .revealed:visible');
    await page.click('#leap-jump');
    await page.waitForFunction(n=>document.querySelectorAll('#lanterns button[hidden]').length===n,i+1);
  }
  await page.waitForSelector('#leap-next:visible');
  assert.match(await page.locator('#leap-status').innerText(),/Foxfire charged/);
  await page.click('#leap-next');
  for(const [i,answer] of ['gi','会議 — kaigi','Discussing safety at a meeting'].entries()){
    if(i)await page.click('#gate-more');
    await page.locator('#gate-labels').getByText(answer,{exact:true}).click();
    await page.keyboard.press('Space');
    await page.waitForSelector('#gate-course[data-mode="correct"]');
  }
  assert.equal(await page.locator('#lesson-stars .lit').count(),3);
  await page.click('#gate-continue');
  await page.waitForFunction(()=>document.querySelector('#shrines-count').textContent.startsWith('1 / 3'));
  await page.keyboard.press('Escape');
  await page.click('#pause-home-button');
  await page.click('#title-guide-button');
  assert.equal(await page.locator('.guide-entry').count(),13);
  await page.click('[data-scarf="1"]');
  assert.match(await page.locator('#scarf-name').innerText(),/Jade/);
  await page.goto(location.href+'?classic=1&qa=1');
  await page.click('#start-button');
  await page.waitForSelector('#game-canvas:visible');
  assert.deepEqual(errors,[]);
  console.log('Offline file passed 3D start, movement, fox, puzzle, 3D answer gates, stars, wardrobe and classic fallback with zero external requests.');
} finally {
  await browser.close();
}
