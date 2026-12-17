// Run against the local server. The campaign and grove each use an isolated QA save.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { POWER_IDS, SPELLS } from '../src/powers.mjs';

const base=process.env.TRAIL_URL||'http://127.0.0.1:4280/';
const output='test-results/spells';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
const errors=[];
async function open(options={},suffix=''){
  const page=await browser.newPage(options);
  page.setDefaultTimeout(20000);
  page.on('pageerror',err=>errors.push(err.message));
  page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,360));});
  await page.goto(base+'?qa=1'+suffix);
  await page.evaluate(async()=>{window.game=(await import('./src/main.mjs')).app;});
  await page.waitForSelector('#trail-picker button',{state:'attached'});
  return page;
}
const saved=page=>page.evaluate(()=>localStorage.getItem('quest-kotoba-trail.qa.v1'));
const shot=(page,name)=>page.screenshot({path:output+'/'+name+'.jpg',quality:95});

try{
  const phone=await open({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const before=await saved(phone);
  await phone.tap('#trails-button');await phone.tap('#magic-mode');
  await shot(phone,'book');
  for(const [index,id] of POWER_IDS.entries()){
    if(index)await phone.tap('#swap-power');
    await phone.tap('#spell-list [data-power='+id+']');
    await phone.waitForFunction(()=>game.phase==='playing'&&game.engine.magic.ready);
    assert.equal(await phone.locator('#spell-dock strong').textContent(),SPELLS[id].name);
    await phone.tap('#cast-power');
    await phone.waitForFunction(id=>game.engine.magic.active===id&&game.engine.magic.age>.35,id);
    assert.equal(await phone.locator('.route b.lit').count(),index+1);
    await shot(phone,id);
    assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    assert.equal(await saved(phone),before);
  }
  await phone.tap('#guide-button');
  await phone.tap('#spell-guide');
  await phone.tap('#spell-list [data-power=coast]');
  await phone.tap('#close-guide-button');
  assert.equal(await phone.evaluate(()=>game.engine.magic.selected),'coast');
  await phone.tap('#pause-button');await phone.tap('#pause-home-button');
  assert.equal(await saved(phone),before);
  await phone.close();
  console.log('Touch controls passed for all six spells. Grove left the save untouched.');

  const page=await open({viewport:{width:1366,height:768}});
  await page.click('#start-button');
  await page.keyboard.press('q');
  assert.equal(await page.locator('#spell-list button:disabled').count(),6);
  await page.keyboard.press('Escape');
  await page.waitForFunction(()=>game.phase==='playing');
  await page.evaluate(()=>{
    localStorage.setItem('quest-kotoba-trail.qa.v1',JSON.stringify({
      ...game.store.value,guardians:['sky','coast','festival'],preferences:{...game.store.value.preferences,charm:'festival'}
    }));
  });
  await page.reload();
  await page.evaluate(async()=>{window.game=(await import('./src/main.mjs')).app;});
  await page.click('#start-button');
  await page.waitForSelector('#spell-dock:visible');
  assert.equal(await page.evaluate(()=>game.engine.magic.selected),'sky');
  await page.keyboard.press('r');
  await page.waitForFunction(()=>game.engine.magic.active==='sky'&&game.engine.player.y<450);
  await page.keyboard.press('q');
  await page.waitForFunction(()=>game.phase==='powers');
  const t=await page.evaluate(()=>game.engine.magic.cooldown);
  await page.waitForTimeout(330);
  assert.equal(await page.evaluate(()=>game.engine.magic.cooldown),t);
  assert.equal(await page.locator('#spell-list button:disabled').count(),3);
  await page.keyboard.press('5');
  assert.match(await page.locator('#cast-power').innerText(),/Ready in/i);
  await page.keyboard.press('r');
  assert.equal(await page.evaluate(()=>game.engine.magic.active),'sky');
  await page.keyboard.press('1');
  assert.equal(await page.evaluate(()=>game.engine.magic.selected),'coast');
  const prior=JSON.parse(await saved(page));
  assert.equal(prior.preferences.charm,'festival');
  assert.equal(prior.preferences.power,'coast');
  assert.equal(await page.evaluate(()=>localStorage.getItem('quest-kotoba-trail.v1')),null);
  await page.close();
  console.log('Locked cards, previous wins, shared recharge, keyboard switching and charm independence passed.');

  const classic=await open({viewport:{width:1152,height:720},reducedMotion:'reduce'},'&classic=1');
  await classic.click('#trails-button');await classic.click('#magic-mode');
  await classic.click('#spell-list [data-power=frost]');
  await classic.waitForSelector('#game-canvas:visible');
  assert.equal(await classic.evaluate(()=>game.engine.effects),false);
  const classicSave=await saved(classic);
  await classic.keyboard.press('r');
  await classic.keyboard.down('d');
  await classic.waitForFunction(()=>game.engine.player.x>550);
  await classic.keyboard.up('d');
  assert.equal(await classic.evaluate(()=>game.engine.player.support?.id),'magic-ice');
  await shot(classic,'classic-ice');
  await classic.keyboard.down('d');
  for(const x of [620,1560,2500,3440]){
    await classic.waitForFunction(x=>game.engine.player.x>x,x);
    await classic.keyboard.press('r');
  }
  await classic.waitForSelector('#magic-dialog[open]');
  await classic.keyboard.up('d');
  assert.equal(await classic.evaluate(()=>game.phase),'title');
  assert.equal(await saved(classic),classicSave);
  assert.deepEqual(errors,[]);
  console.log('Classic reduced-motion ice crossing and grove exit passed. No page or console errors.');
}finally{await browser.close();}
