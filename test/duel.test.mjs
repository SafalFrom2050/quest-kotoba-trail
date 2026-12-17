import test from 'node:test';
import assert from 'node:assert/strict';
import { Duel } from '../src/duel.mjs';
import { GUARDIANS } from '../src/guardians.mjs';
import { WORLD_LESSONS } from '../src/content.mjs';
import { GameEngine } from '../src/engine.mjs';
import { ProgressStore, normalizeProgress } from '../src/progress.mjs';
import { defeatGuardian } from '../test-support/duel.mjs';

const select=(r,token=r.expected)=>assert.ok(r.aim(r.pad.indexOf(token)));
function cast(r){
  select(r);
  assert.equal(r.act(),'cast');
  assert.equal(r.act(),undefined);
  assert.equal(r.steer(-1),false);
  return r.tick(1.1);
}

for(const [id,lessons] of Object.entries(WORLD_LESSONS))test(id+' tests every shrine and awards exactly three seals',()=>{
  const g=GUARDIANS[id];
  assert.deepEqual(g.rounds.map(r=>r.lesson),lessons);
  for(const n of [0,.27,.51,.82,.999]){
    const r=new Duel(id,{random:()=>n});
    for(const [i,c] of g.rounds.entries()){
      assert.equal(r.round,i);
      assert.equal(r.remaining,3-i);
      assert.equal(new Set(c.choices).size,3);
      assert.deepEqual(r.pad.slice().sort(),[0,1,2]);
      assert.ok(c.prompt&&c.explain&&c.hint);
      if(id==='sky')assert.notDeepEqual(r.pad,c.order);
      const count=id==='festival'?i+1:c.order.length;
      for(let j=0;j<count;j++){
        if(r.timed)r.tick(id==='festival'?Math.ceil(r.time+.5)-r.time:Math.ceil((r.time+.5)/2.2)*2.2-r.time);
        const goal=c.order[id==='festival'?0:j];
        select(r,goal);
        assert.equal(r.pad[r.index],goal);
        const isBeat=id==='festival'&&j<count-1;
        assert.equal(r.act(),isBeat?'drum':'cast');
        if(isBeat){
          assert.equal(r.act(),undefined,'same beat cannot be doubled');
        }else{
          assert.equal(r.tick(1.05),j<count-1?'link':i===2?'defeat':'break');
        }
      }
      assert.equal(r.score,(i+1)*250);
      assert.equal(r.remaining,2-i);
      assert.equal(r.feedback,c.explain);
      if(i<2)assert.equal(r.act(),'next');
    }
    assert.ok(r.sealed);
    assert.equal(r.act(),undefined);
    assert.equal(r.score,750);
  }
});

test('ink, hints and mistakes offer help without extra points or a reading deadline',()=>{
  const r=new Duel('wordwood');
  r.tick(247);
  assert.equal(r.health,3);
  assert.ok(r.hidden(0)&&!r.hidden(1)&&r.hidden(2));
  r.steer(1);
  assert.ok(!r.hidden(2)&&r.hidden(1));
  r.reveal();
  assert.ok(r.pad.every((_,i)=>!r.hidden(i)));
  r.reveal();
  assert.equal(cast(r),'break');
  assert.equal(r.score,150);
  r.act();
  assert.equal(cast(r),'break');
  assert.equal(r.score,400);
});

test('a counter and a revive preserve completed seals and the good part of a sentence',()=>{
  const r=new Duel('sky');
  for(let i=0;i<3;i++)cast(r);
  r.act();
  cast(r);
  assert.equal(r.aim(r.pad.indexOf(0)),false);
  assert.equal(r.act(),undefined);
  for(let j=2;j>=0;j--){
    select(r,2);
    assert.equal(r.act(),'counter');
    assert.equal(r.tick(1.1),'hurt');
    assert.equal(r.health,j);
    assert.equal(r.state,j?'retry':'fallen');
    assert.equal(r.act(),'retry');
    assert.deepEqual(r.chosen,[0]);
    assert.equal(r.round,1);
    assert.equal(r.hinted,true);
  }
  assert.equal(r.health,3);
  assert.equal(r.revives,1);
  assert.equal(r.errors,3);
  assert.equal(cast(r),'link');
  assert.equal(cast(r),'break');
  assert.equal(r.score,400);
});

test('waves and drums accept timing assist and missed beats do no damage',()=>{
  for(const id of ['coast','festival']){
    const r=new Duel(id);
    select(r);
    r.tick(id==='coast'?1.1:.5);
    assert.equal(r.act(),'miss');
    assert.equal(r.tick(.35),'missed');
    assert.equal(r.health,3);
    assert.equal(r.errors,0);
    r.assist=true;
    assert.equal(r.act(),'cast');
    assert.equal(r.tick(1),'break');
    assert.equal(r.score,250);
  }
});

test('a guardian can be resumed at the portal, with one reward and no early exit',()=>{
  const engine=new GameEngine({getContext:()=>({})},{});
  engine.start('wordwood');
  engine.win();engine.finish();
  assert.equal(engine.phase,'playing');
  WORLD_LESSONS.wordwood.forEach(id=>engine.learn(id));
  engine.win();
  const r=engine.duel;
  cast(r);
  engine.finish();
  assert.equal(engine.phase,'duel');
  engine.retreat();
  engine.update(1/120);
  assert.equal(engine.phase,'playing');
  assert.equal(engine.learned.size,3);
  const points=engine.score;
  engine.win();
  assert.equal(engine.duel,r);
  assert.equal(r.remaining,2);
  defeatGuardian(engine);
  engine.finish();engine.win();
  assert.equal(engine.phase,'win');
  assert.equal(engine.score,points+750);
});

test('older saves retain progress, and only earned charms can be equipped or restored',()=>{
  let json=JSON.stringify({version:1,discovered:['gi'],worlds:{wordwood:{completed:true}},preferences:{charm:'sky'}});
  const storage={getItem:()=>json,setItem:(_,s)=>json=s};
  const store=new ProgressStore(storage);
  assert.deepEqual(store.value.discovered,['gi']);
  assert.equal(store.value.preferences.charm,undefined);
  store.unlockCharm('constructor');
  store.unlockCharm('sky');
  store.unlockCharm('frost');
  store.unlockCharm('sky');
  store.setPreference('charm','workshop');
  assert.equal(store.value.preferences.charm,'frost');
  store.setPreference('charm','sky');
  const saved=new ProgressStore(storage);
  assert.deepEqual(saved.value.guardians,['sky','frost']);
  assert.equal(saved.value.preferences.charm,'sky');
  saved.setPreference('charm','');
  assert.equal(saved.value.preferences.charm,undefined);
  assert.deepEqual(normalizeProgress({version:1,guardians:['coast','coast','constructor','unknown']}).guardians,['coast']);
  assert.throws(()=>new Duel('__proto__'),/Unknown guardian/);
});
