// Browser coverage for practice, touch controls and the two live timing windows.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { GUARDIANS } from '../src/guardians.mjs';

const base=process.env.TRAIL_URL||'http://127.0.0.1:4280/';
const out='test-results/guardians';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
const issues=[];
try{
  for(const classic of [false,true]){
    const page=await browser.newPage({
      viewport:classic?{width:320,height:568}:{width:390,height:844},isMobile:true,hasTouch:true
    });
    page.setDefaultTimeout(12000);
    page.on('pageerror',e=>issues.push(e.message));
    page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,370));});
    await page.goto(base+'?qa=1'+(classic?'&classic=1':''));
    await page.evaluate(async()=>{window.game=(await import('./src/main.mjs')).app;});
    const tap=id=>page.locator('#'+id).tap();
    const shot=key=>page.screenshot({path:out+'/'+(classic?'classic-':'phone-')+key+'.jpg',quality:92});
    const save=()=>page.evaluate(()=>JSON.stringify(game.store.value));
    const before=await save();
    await tap('trails-button');await tap('boss-mode');
    assert.equal(await page.locator('[data-boss]').count(),6);
    await shot('practice');
    for(const id of Object.keys(GUARDIANS)){
      await page.locator('[data-boss="'+id+'"]').tap();
      await page.waitForSelector('#duel[data-mode=aim]:visible');
      assert.equal(await page.evaluate(()=>Boolean(game.battle.stage)),!classic);
      if(classic)await page.waitForFunction(()=>game.battle.sprites.naturalWidth>0);
      if(id==='wordwood'){
        await page.touchscreen.tap(classic?160:195,classic?417:615);
        await page.waitForSelector('#duel-hint[aria-pressed=true]');
        await tap('duel-hint');
        await tap('duel-pause');
        const time=await page.evaluate(()=>game.battle.run.time);
        await page.waitForTimeout(270);
        assert.equal(await page.evaluate(()=>game.battle.run.time),time);
        await tap('duel-resume');
      }
      await page.waitForTimeout(730);
      await shot(id);
      for(let count=0;count<16;count++){
        await page.waitForFunction(()=>!game.battle.run.casting&&game.battle.prior===game.battle.run.version);
        const [state,lane,timed,step]=await page.evaluate(()=>{
          const r=game.battle.run;
          return [r.state,r.pad.indexOf(r.expected),r.timed,r.step];
        });
        if(state==='cleared'){
          await page.waitForTimeout(700);await shot(id+'-won');
          await tap('duel-go');break;
        }
        if(state==='success'){await tap('duel-go');continue;}
        assert.equal(state,'aim',id);
        if(!step||id!=='festival')await page.locator('#duel-options button').nth(lane).tap();
        if(timed){
          await page.waitForFunction(()=>{
            const r=game.battle.run;
            return r.meter>.88&&Math.round(r.time)!==r.lastBeat&&r.ready&&!r.assist;
          });
          // Press the on-screen button with the current visual pulse.
          const b=await page.locator('#duel-go').boundingBox();
          await page.touchscreen.tap(b.x+b.width*.5,b.y+b.height*.5);
        }else await tap('duel-go');
      }
      await page.waitForSelector('#trail-dialog[open]');
      assert.equal(await save(),before,'practice cannot change the campaign');
      console.log(classic?'classic':'3D',id,'cleared');
    }
    await page.close();
  }
  assert.deepEqual(issues,[]);
}finally{await browser.close();}
