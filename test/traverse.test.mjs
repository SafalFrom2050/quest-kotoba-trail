import test from 'node:test';
import { defeatGuardian } from '../test-support/duel.mjs';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/engine.mjs';
import { spatialRoute, EDGE } from '../src/traverse.mjs';
import { getWorld, WORLDS } from '../src/worlds.mjs';
import { examplePacket, newPack, makePracticeWorld } from '../src/packs.mjs';
import { pitch } from '../src/audio.mjs';

function run(world){
  const events=[];
  const e = new GameEngine({getContext:()=>({})},{},{onEvent:(type,data)=>events.push({type,data})});
  e.renderer={};
  e.start(world);
  function step(count,input={}){
    e.clearInput();Object.assign(e.input,input);
    for(let i=0;i<count;i++)e.update(1/120);
  }
  return {e,step,events};
}

test('3D layout never changes templates or personal lesson IDs',()=>{
  const pack=newPack(examplePacket());
  const source=makePracticeWorld(pack,'sky');
  const route=spatialRoute(source);
  assert.deepEqual(route.shrines,source.shrines);
  assert.equal(route.sentenceBridge,undefined);
  assert.deepEqual(route.platforms.filter(p=>p.gate).map(p=>p.gate),route.shrines.map(s=>s.lessonId));
  assert.equal(source.coins[0].lane,undefined);
  assert.equal(getWorld('sky').sentenceBridge.tiles[0].lane,undefined);
});

test('steering changes pickups, respects edges and clears on respawn',()=>{
  const {e,step}=run('wordwood');
  step(90,{west:true});assert.equal(e.player.lane,-EDGE);
  step(47,{right:true});assert.equal(e.collected.size,0);
  e.damage('fall');assert.equal(e.player.lane,0);
  step(47,{right:true});assert.ok(e.collected.size>0);
  step(120,{east:true});assert.equal(e.player.lane,EDGE);
  e.setPhase('pause');const p={...e.player};step(40);assert.deepEqual(e.player,p);
});

for(const w of WORLDS)test('movement from spawn to finish through all three seals on '+w.name,()=>{
  const {e,step,events}=run(w.id);
  // Play continuously. Clear gaps with a running jump, dash through enemies.
  let previousJump=-1;
  for(let frame=0;frame<120*38 && e.phase==='playing';frame++){
    const p=e.player;
    const edge=w.platforms.find(pf=>pf.type==='ground'&&pf.x+pf.w>p.x&&pf.x+pf.w<p.x+67&&
      !e.activePlatforms().some(other=>other.x===pf.x+pf.w));
    const target=e.nearby();
    if(target?.type==='shrine'&&!target.solved&&p.x>=target.x-72){
      assert.equal(p.vx,0);
      e.interact();
      assert.equal(events.at(-1).type,'lesson');
      e.learn(target.lessonId);
    }
    const enemy=e.enemies.find(other=>other.alive&&other.x-p.x>30&&other.x-p.x<82);
    const hazard=w.hazards.find(other=>other.x-p.x>45&&other.x-p.x<94);
    const jump=!!(edge||hazard)&&p.grounded&&frame-previousJump>40;
    if(jump)previousJump=frame;
    step(1,{right:true,jumpPressed:jump,dashPressed:!!enemy&&!edge});
  }
  defeatGuardian(e);
  assert.equal(e.phase,'win',JSON.stringify(e.snapshot())+' at '+e.player.x);
  assert.equal(e.learned.size,3);
  assert.equal(events.filter(a=>a.type==='win').length,1);
});

test('all paper tiles can be gathered on a central run and the bridge stamp earned',()=>{
  const {e,step}=run('sky');
  const until=(x,limit=180)=>{
    for(let i=0;i<limit&&e.player.x<x;i++)step(1,{right:true});
    assert.ok(e.player.x>=x,'reached '+x+' from '+e.player.x);
  };
  until(292);
  step(1,{right:true,jumpPressed:true});
  until(578,200);
  assert.equal(e.sentenceBridge.found.size,3);
  e.learn(e.nearby().lessonId);
  until(657);
  step(1,{right:true,jumpPressed:true});
  until(785);
  step(90);
  assert.equal(e.sentenceBridge.found.size,4);
  assert.equal(e.nearby()?.type,'sentence-bridge');
  e.setPhase('bridge-puzzle');
  assert.equal(e.submitSentenceBridge(e.sentenceBridge.site.order),'built');
  e.setPhase('playing');
  until(1020);
  assert.ok(e.sentenceBridge.collected);
});

test('mill lift and loft stamp are reachable on the right after the repair',()=>{
  const {e,step}=run('workshop');
  step(255,{right:true});step(70,{right:true});
  e.learn('naosu');
  step(115,{right:true});step(26);
  assert.equal(e.nearby()?.type,'waterwheel');
  e.setPhase('side-quest');
  assert.equal(e.chooseWaterwheelTool('wrench'),'repaired');e.setPhase('playing');
  step(42,{left:true,east:true,jumpPressed:true});step(15,{left:true});step(345);
  assert.equal(e.player.support?.id,'mill-lift');
  step(81,{right:true,jumpPressed:true});step(45);
  assert.ok(e.waterwheel.collected);
});
test('pentatonic lines extend in both directions and repeat at octaves',()=>{
  for(const {id} of WORLDS)for(let i=-12;i<10;i++){
    assert.ok(pitch(id,i+1)>pitch(id,i));
    assert.ok(Math.abs(pitch(id,i+5)/pitch(id,i)-2)<1e-6);
  }
})

test('a five-spark chain grants four seconds of Foxfire and resets on damage',()=>{
  const {e,step,events}=run('wordwood');
  e.world.coins=Array.from({length:5},(_,id)=>({id,x:107,y:558,lane:0,radius:1,glyph:'言'}));
  step(1);
  assert.equal(e.foxfire,4);
  assert.ok(events.find(({type})=>type==='foxfire'));
  e.world.coins.push({id:6,x:107,y:558,lane:2,radius:1,glyph:'葉'});
  Object.assign(e.enemies[0],{x:91,min:0,max:490,y:570});
  step(1);
  assert.ok(e.collected.has(6));
  assert.ok(!e.enemies[0].alive);
  assert.equal(e.health,3);
  e.damage('fall');
  assert.equal(e.foxfire,0);
  assert.equal(e.combo,0);
});
