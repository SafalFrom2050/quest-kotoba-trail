// npm run smoke (run npm start first). All state is in a disposable QA profile.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
const base = process.env.TRAIL_URL || 'http://127.0.0.1:4280/';
const output='test-results/smoke';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
const issues=[];
async function open(options={},suffix=''){
  const page=await browser.newPage(options);
  page.on('pageerror',error=>{console.error(error);issues.push(error.message);});
  page.on('console',msg=>{if(msg.type()==='error')issues.push(msg.text().slice(0,580));});
  page.on('response',r=>{if(r.status()>=400)issues.push(r.url()+' '+r.status());});
  page.setDefaultTimeout(12000);
  await page.goto(base+'?qa=1'+suffix);
  await page.evaluate(async()=>{window.game=(await import('./src/main.mjs')).app;});
  return page;
}
try {
  const page=await open({viewport:{width:1440,height:900}});
  const shot=async name=>page.screenshot({path:output+'/'+name+'.jpg',quality:93});
  const key=key=>page.keyboard.press(key);
  const click=id=>page.locator('#'+id).click();
  const cross=async(correct=true)=>{
    await page.waitForSelector('#gate-course[data-mode="aim"]:visible');
    const target=await page.evaluate(correct=>{
      const q=game.question;
      return game.scroll.gates.run.order.indexOf((q.answer+(correct?0:1))%3);
    },correct);
    if(target!==1)await key(target===0?'a':'d');
    await key('Space');
    await page.waitForSelector('#gate-course[data-mode="'+(correct?'correct':'wrong')+'"]');
    assert.equal(await page.evaluate(()=>game.scroll.gates.run.crossed),target);
  };
  await shot('title');
  await click('settings-button');await click('fx-button');
  assert.equal(await page.evaluate(()=>game.engine.effects),false);
  await click('fx-button');await key('Escape');
  await click('mute-button');
  assert.equal(await page.evaluate(()=>game.audio.sound||game.audio.music),false);
  await click('mute-button');
  await click('start-button');
  await page.waitForTimeout(700);
  console.log(await page.evaluate(()=>({route:game.phase,render:game.engine.renderer?.gpu.info.render})),issues.slice(0,1));
  await page.waitForFunction(()=>game.engine.renderer?.gpu.info.render.frame>10);
  assert.equal(await page.evaluate(()=>game.audio.context?.state),'running');
  await key('f');
  assert.ok(await page.evaluate(()=>game.lastPet>0));
  await key('Escape');await page.waitForSelector('#pause-screen');await key('Escape');
  await key('d');await key('Space');
  await page.waitForFunction(()=>game.engine.player.y<530);
  await page.waitForFunction(()=>game.engine.player.grounded);
  await page.keyboard.down('d');await page.waitForFunction(()=>game.engine.player.lane>1);
  await page.keyboard.up('d');await key('Escape');await click('restart-button');
  let fired=false;
  for(const [index,world] of ['wordwood','workshop','sky','frost','coast','festival'].entries()){
    await page.waitForFunction(id=>game.engine.world.id===id&&game.phase==='playing',world);
    if(index>0)assert.equal(await page.evaluate(()=>game.engine.magic.selected),['wordwood','workshop','sky','frost','coast'][index-1]);
    await page.waitForTimeout(2820);
    await shot(world);
    console.log(world,await page.evaluate(()=>({...game.engine.renderer.gpu.info.render,beats:game.audio.scheduledBeats})));
    // A keyboard-only run. No world position, progress or quiz state is set by the test.
    await page.evaluate(()=>{
      const e=game.engine;
      window.rush=false;
      let last=-1;
      function press(key){
        document.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
        document.dispatchEvent(new KeyboardEvent('keyup',{key,bubbles:true,cancelable:true}));
      }
      function assist(){
        if(game.phase==='win')return;
        if (game.phase==='playing') {
          const p=e.player;
          if(e.foxfire)window.rush=true;
          const marker=e.task?.markers.find(m=>!m.done);
          const ahead=marker?.x-p.x-p.w/2;
          if(e.nearby()?.type==='dig')press('e');
          if(e.world.id==='frost'){
            for(const [key,held] of [['a',marker?.lane<0],['d',marker?.lane>0]]){
              document.dispatchEvent(new KeyboardEvent(held?'keydown':'keyup',{key,bubbles:true,cancelable:true}));
            }
          }
          if(e.world.id==='festival'&&ahead<66&&ahead>0)press('Shift');
          const wave=e.world.id==='coast'&&ahead<20&&ahead>-8;
          const gap=e.world.platforms.find(g=>g.type==='ground'&&g.x+g.w>p.x&&g.x+g.w<p.x+64&&!e.activePlatforms().some(b=>b.x===g.x+g.w));
          const hazards=e.world.hazards.some(h=>h.x-p.x>45&&h.x-p.x<90);
          if(p.grounded&&e.elapsed-last>.45&&(gap||hazards||wave)){
            press(' ');last=e.elapsed;
          }
          if(!e.task&&!gap&&e.enemies.some(s=>s.alive&&s.x-p.x>30&&s.x-p.x<81))press('Shift');
        }
        requestAnimationFrame(assist);
      }
      assist();
    });
    for(let shrine=0;shrine<3;shrine++){
      await page.keyboard.down('w');
      await page.waitForFunction(i=>{
        const e=game.engine;
        return e.player.x>=e.world.shrines[i].x-73&&e.nearby()?.type==='shrine';
      },shrine,{timeout:20000});
      await page.keyboard.up('w');
      if(!shrine)await shot(world+'-gate');
      await key('e');
      await page.waitForSelector('#lesson-dialog[open]');
      if(!index&&!shrine){
        await page.waitForSelector('#fox-stage:visible');
        await page.waitForFunction(()=>document.querySelector('#fox-stage').width!==300);
        await shot('scroll');
        await click('pet-fox');
        await click('next-example');
        assert.equal(await page.locator('#example-count').textContent(),'2 / 2');
        await click('previous-example');
        await click('build-button');
        await page.waitForSelector('#lantern-course:visible');
        await page.waitForTimeout(660);
        await shot('puzzle');
        const wrong=await page.evaluate(()=>(game.hunt.run.next+1)%3);
        await key(String(wrong+1));
        await page.waitForFunction(i=>game.hunt.run.x===game.hunt.run.nodes[i].x,wrong);
        await key('Space');
        await page.waitForFunction(()=>game.hunt.run.missed&&game.hunt.run.y===0);
        assert.equal(await page.evaluate(()=>game.scroll.matched),0);
        await key('h');
        assert.equal(await page.locator('#lanterns .revealed').innerText(),'会議で');
        for(let n=0;n<3;n++){
          const next=await page.evaluate(()=>game.hunt.run.next);
          await key(String(next+1));
          await key('Space');
          await page.waitForFunction(n=>game.hunt.run.taken.length===n&&game.hunt.run.y===0,n+1);
          if(!n)await shot('first-phrase');
        }
        await page.waitForSelector('#leap-done:visible');
        await page.waitForTimeout(1160);
        await shot('sentence-complete');
        assert.equal(await page.locator('#leap-line').innerText(),'会議で安全について議論します。');
        assert.ok(await page.evaluate(()=>game.scroll.fire&&game.scroll.solved));
        await click('leap-back');
        await page.locator('#lesson-dialog .scroll-layout [data-language-toggle]').click();
        assert.equal(await page.locator('#lesson-hook').getAttribute('lang'),'ne-Latn');
        await page.locator('#lesson-dialog .scroll-layout [data-language-toggle]').click();
      }
      await click('ready-button');
      if(!index&&!shrine){
        assert.equal(await page.locator('#lesson-title').textContent(),'');
        assert.ok(await page.locator('#lesson-romaji').isHidden());
        await page.waitForTimeout(700);
        await shot('gates');
        await click('gate-hint');
        await page.locator('#gate-help [data-language-toggle]').click();
        assert.equal(await page.locator('#gate-memory').getAttribute('lang'),'ne-Latn');
        await page.locator('#gate-help [data-language-toggle]').click();
        await key('Escape');
        await page.keyboard.down('w');
        await page.waitForFunction(()=>game.scroll.gates.run.z<=3.15);
        await page.keyboard.up('w');
        assert.equal(await page.evaluate(()=>game.store.value.attempts.length),0);
        await cross(false);
        assert.equal(await page.evaluate(()=>game.quizState),'wrong');
        assert.equal(await page.evaluate(()=>game.engine.learned.size),0);
        await click('gate-continue');
      }
      await cross();
      assert.equal(await page.evaluate(()=>game.quizState),'correct');
      if(!index&&!shrine){
        const score=await page.evaluate(()=>game.engine.score);
        for(let i=0;i<2;i++){
          await click('gate-more');
          await cross();
        }
        assert.equal(await page.evaluate(()=>game.engine.score),score);
        assert.equal(await page.locator('#lesson-stars .lit').count(),3);
        assert.equal(await page.locator('#gate-unlock:visible').count(),1);
        assert.equal(await page.locator('#gate-more').isHidden(),true);
        await page.waitForTimeout(700);
        await shot('three-stars');
      }
      await click('gate-continue');
      if(!index&&!shrine)assert.ok(await page.evaluate(()=>game.engine.foxfire>0));
      assert.equal(await page.evaluate(()=>game.engine.learned.size),shrine+1);
    }
    await page.keyboard.down('w');await page.waitForSelector('#duel:visible');await page.keyboard.up('w');
    assert.equal(await page.evaluate(()=>game.battle.run.id),world);
    await page.waitForTimeout(900);
    await shot(world+'-duel');
    if(!index){
      await key('Escape');await click('duel-exit');
      assert.equal(await page.evaluate(()=>game.engine.learned.size),3);
      await page.keyboard.down('w');await page.waitForSelector('#duel:visible');await page.keyboard.up('w');
      const wrong=await page.evaluate(()=>game.battle.run.pad.indexOf(1));
      await key(String(wrong+1));await key('Space');
      await page.waitForSelector('#duel[data-mode=retry]');
      assert.equal(await page.evaluate(()=>game.battle.run.health),2);
      await key('Space');
    }
    if(await page.locator('#duel-assist').isVisible())await click('duel-assist');
    for(let turn=0;turn<16;turn++){
      await page.waitForFunction(()=>!game.battle.run.casting);
      const [state,lane]=await page.evaluate(()=>{
        const r=game.battle.run;
        return [r.state,r.pad.indexOf(r.expected)];
      });
      if(state==='aim')await key(String(lane+1));
      else assert.ok(['success','cleared'].includes(state),world+' unexpected state '+state);
      await key('Space');
      if(state==='cleared')break;
    }
    await page.waitForSelector('#win-screen');
    assert.equal(await page.evaluate(()=>game.store.value.preferences.charm),world);
    assert.equal(await page.evaluate(()=>game.store.value.preferences.power),world);
    assert.ok(await page.locator('#win-power').isVisible());
    fired ||= await page.evaluate(()=>window.rush);
    console.log(world+' cleared',await page.evaluate(()=>game.engine.snapshot()));
    const missed=await page.evaluate(()=>game.engine.task?.markers.filter(m=>!m.done).map(m=>m.x)||[]);
    assert.deepEqual(missed,[],world+' stamp, missed markers '+missed.join(', '));
    await shot(world+'-win');
    if(index<5)await click('next-button');
  }
  console.log('Foxfire on campaign route',fired);
  await click('win-home-button');
  await click('title-guide-button');
  assert.equal(await page.locator('.guide-entry').count(),22);
  assert.equal(await page.locator('#stamp-book .collected').count(),4);
  assert.equal(await page.evaluate(()=>game.store.value.guardians.length),6);
  await page.locator('#trophy-list [data-charm="frost"]').click();
  assert.equal(await page.evaluate(()=>game.engine.renderer.charm),'frost');
  await click('spell-guide');
  await page.locator('#spell-list [data-power=sky]').click();
  assert.equal(await page.evaluate(()=>game.store.value.preferences.power),'sky');
  assert.equal(await page.evaluate(()=>game.engine.renderer.charm),'frost');
  await page.locator('[data-stamp=frost]').click();
  assert.equal(await page.locator('.guide-entry').count(),3);
  assert.match(await page.locator('#stamp-goal').textContent(),/Frostbell Pass/);
  await page.locator('[data-filter=all]').click();
  await page.waitForSelector('#outfit-preview #fox-stage:visible');
  await page.locator('[data-scarf="1"]').click();
  assert.equal(await page.locator('#scarf-name').textContent(),'Quest’s scarf · Jade');
  await page.locator('[data-coat="ember"]').click();
  assert.equal(await page.evaluate(()=>game.engine.renderer.coat),'ember');
  await shot('wardrobe');
  await click('guide-library-button');await click('pack-tab-import');await click('pack-example-button');await click('pack-save-button');
  await page.locator('[data-pack-action=play]').click();
  await page.waitForFunction(()=>game.customRun && game.phase==='playing');
  assert.equal(await page.evaluate(()=>game.engine.world.shrines.length),3);
  await page.keyboard.down('w');await page.waitForSelector('#interact-button');
  await page.keyboard.up('w');await key('e');
  await click('build-button');
  await page.waitForSelector('#lantern-course:visible');
  await key('Escape');
  await page.waitForSelector('#lesson-teach:visible');
  await click('ready-button');
  await cross();
  assert.equal(await page.evaluate(()=>game.lessonStore.value.stars.length),1);
  assert.equal(await page.evaluate(()=>game.store.value.stars.length),20);
  await click('gate-continue');
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#trail-picker button'));
  assert.equal(await page.evaluate(async()=>(await import('./src/main.mjs')).app.engine.renderer.scarf.name),'Jade');
  assert.equal(await page.evaluate(async()=>(await import('./src/main.mjs')).app.engine.renderer.coat),'ember');
  assert.equal(await page.evaluate(async()=>(await import('./src/main.mjs')).app.engine.renderer.charm),'frost');
  assert.equal(await page.evaluate(async()=>(await import('./src/main.mjs')).app.store.value.preferences.power),'sky');
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('quest-kotoba-trail.qa.v1')).discovered.length),18);
  assert.equal(await page.evaluate(()=>localStorage.getItem('quest-kotoba-trail.v1')),null);
  await page.close();
  const mobile=await open({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await mobile.screenshot({path:output+'/phone-title.jpg',quality:93});
  await mobile.locator('#trails-button').tap();
  await mobile.locator('[data-world=workshop]').tap();
  await mobile.waitForFunction(()=>game.engine.renderer?.gpu.info.render.frame>3);
  const stick = await mobile.locator('#stick').boundingBox();
  const cdp=await mobile.context().newCDPSession(mobile);
  const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  const point={x:stick.x+stick.width/2,y:stick.y+6,id:0};
  await touch('touchStart',[point]);
  await mobile.waitForFunction(()=>game.engine.player.x>200);
  await touch('touchEnd',[]);
  await mobile.locator('[data-control=jump]').tap();
  await mobile.waitForFunction(()=>game.engine.player.y<500);
  await mobile.locator('[data-control=dash]').tap();
  await mobile.waitForFunction(()=>game.engine.player.dashCooldown>0);
  await mobile.waitForTimeout(1100);
  await mobile.screenshot({path:output+'/phone-playing.jpg',quality:93});
  await mobile.locator('#guide-button').tap();
  await mobile.locator('[data-lesson="motozuite"]').tap();
  await mobile.waitForSelector('#fox-stage:visible');
  await mobile.waitForTimeout(600);
  await mobile.screenshot({path:output+'/phone-lesson.jpg',quality:93});
  await mobile.locator('#build-button').tap();
  await mobile.waitForTimeout(600);
  await mobile.screenshot({path:output+'/phone-lanterns.jpg',quality:93});
  await mobile.locator('#leap-hint').tap();
  await mobile.locator('#lanterns .revealed').tap();
  await mobile.locator('#leap-jump').tap();
  await mobile.waitForFunction(()=>game.hunt.run.taken.length===1);
  await mobile.locator('#leap-tiles').tap();
  assert.equal(await mobile.locator('.placed').count(),1);
  await mobile.locator('#back-to-scroll').tap();
  await mobile.locator('#ready-button').tap();
  await mobile.waitForSelector('#gate-course:visible');
  await mobile.waitForTimeout(740);
  await mobile.screenshot({path:output+'/phone-course.jpg',quality:93});
  const answer=await mobile.evaluate(()=>game.scroll.gates.run.order.indexOf(game.question.answer));
  await mobile.locator('[data-lane="'+answer+'"]').tap();
  await mobile.locator('#gate-jump').tap();
  await mobile.locator('#gate-continue').tap();
  await mobile.waitForSelector('#guide-dialog[open]');
  await mobile.locator('[data-lesson="gi"]').tap();
  await mobile.locator('#ready-button').tap();
  await mobile.locator('#gate-cards').tap();
  await mobile.locator('.answer-choice').first().tap();
  await mobile.locator('#continue-button').tap();
  await mobile.waitForSelector('#guide-dialog[open]');
  await mobile.close();
  const classic=await open({reducedMotion:'reduce'},'&classic=1');
  await classic.locator('#start-button').click();
  assert.equal(await classic.evaluate(()=>!game.engine.effects && !game.engine.renderer),true);
  await classic.locator('#guide-button').click();
  await classic.locator('[data-lesson="gi"]').click();
  assert.ok(await classic.locator('#fox-fallback').isVisible());
  await classic.locator('#build-button').click();
  await classic.locator('#puzzle-hint').click();
  await classic.locator('#puzzle-tiles .revealed').click();
  await classic.locator('#back-to-scroll').click();
  await classic.locator('#ready-button').click();
  await classic.keyboard.press('1');
  await classic.locator('#continue-button').click();
  await classic.locator('#close-guide-button').click();
  await classic.keyboard.down('ArrowRight');
  await classic.waitForFunction(()=>game.engine.player.x>165);
  assert.deepEqual(issues,[]);
  console.log('Passed six trails, six guardians, charm unlocks, four marker challenges, lantern jumps, tile transfer, airborne answers, hints, retries, wardrobe, cards, saves, custom pack, touch controls, reduced motion and classic fallback.');
} finally{
  await browser.close();
}
