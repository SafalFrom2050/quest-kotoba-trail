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
  await page.waitForFunction(()=>document.querySelector('#interact-button span').textContent.startsWith('Explore'));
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
  assert.equal(await page.locator('.guide-entry').count(),22);
  await page.click('[data-scarf="1"]');
  assert.match(await page.locator('#scarf-name').innerText(),/Jade/);
  await page.click('[data-coat="dusk"]');
  await page.waitForSelector('#outfit-preview #fox-stage:visible');
  await page.click('[data-stamp="coast"]');
  assert.equal(await page.locator('.guide-entry').count(),3);
  await page.click('[data-lesson="umi"]');
  await page.waitForSelector('#pet-fox #fox-stage:visible');
  await page.click('#ready-button');
  await page.waitForSelector('#gate-course[data-mode="aim"]:visible');
  await page.keyboard.press('Escape');
  await page.waitForSelector('#lesson-teach:visible');
  await page.keyboard.press('Escape');
  await page.click('#close-guide-button');
  for(const id of ['frost','coast','festival']){
    await page.click('#trails-button');
    assert.equal(await page.locator('#trail-picker button').count(),6);
    const card=page.locator('[data-world="'+id+'"]');
    assert.ok(await card.evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('data:image/webp')));
    await card.click();
    await page.waitForSelector('#trail-canvas:visible');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>document.querySelector('#interact-button span').textContent.startsWith('Explore')&&!document.querySelector('#interact-button').hidden);
    await page.keyboard.up('w');
    await page.keyboard.press('Escape');
    await page.click('#pause-home-button');
  }
  await page.click('#trails-button');
  await page.click('#boss-mode');
  const sky=page.locator('[data-boss="sky"]');
  assert.ok(await sky.evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('data:image/webp')));
  await sky.click();
  await page.waitForSelector('#duel[data-rival="sky"]:visible');
  await page.locator('#duel-options').getByText('データ',{exact:true}).click();
  await page.keyboard.press('Space');
  await page.waitForSelector('#duel-options button:disabled:visible');
  await page.waitForFunction(()=>document.querySelector('#duel-steps').textContent.includes('データ'));
  await page.keyboard.press('Escape');
  await page.click('#duel-exit');
  await page.waitForSelector('#trail-dialog[open]');
  await page.click('#magic-mode');
  await page.click('#spell-list [data-power=sky]');
  await page.keyboard.press('r');
  await page.waitForFunction(()=>document.querySelector('#shrines-count').textContent==='1 / 6 powers');
  await page.keyboard.press('q');
  await page.click('#spell-list [data-power=frost]');
  await page.waitForSelector('#cast-power[aria-disabled=false]');
  await page.click('#cast-power');
  await page.waitForFunction(()=>document.querySelector('#shrines-count').textContent==='2 / 6 powers');
  await page.goto(location.href+'?classic=1&qa=1');
  await page.click('#trails-button');
  await page.click('#boss-mode');
  await page.click('[data-boss="festival"]');
  await page.waitForSelector('#duel .duel-flat:visible');
  await page.waitForFunction(()=>{
    const sprite=document.querySelector('#duel-sprite');
    const {data}=sprite.getContext('2d').getImageData(sprite.width/2-80,sprite.height*.7,160,30);
    return data.some((v,i)=>i%4===3&&v>200);
  });
  await page.click('#duel-pause');
  await page.click('#duel-exit');
  await page.keyboard.press('Escape');
  await page.click('#start-button');
  await page.waitForSelector('#game-canvas:visible');
  assert.deepEqual(errors,[]);
  console.log('Offline file passed shrines, lanterns, gates, wardrobe, three new trails, crane duel, two spells and classic fallback with zero external requests.');
} finally {
  await browser.close();
}
