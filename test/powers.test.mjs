import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/engine.mjs';
import { getWorld } from '../src/worlds.mjs';
import { GUARDIANS } from '../src/guardians.mjs';
import { Magic, POWER_IDS, SPELLS, availablePowers, equippedPower, trainingGrove, RECHARGE } from '../src/powers.mjs';
import { ProgressStore, freshProgress, normalizeProgress } from '../src/progress.mjs';

function trail(world,spell,spatial=true,onEvent){
  const e=new GameEngine({getContext:()=>({})},{},{effects:false,onEvent});
  if(spatial)e.renderer={};
  e.start(world,POWER_IDS,spell);
  return e;
}
function tick(e,frames){
  for(let i=0;i<frames;i++)e.update(1/120);
}

test('one distinct spell for each guardian, including earlier save files',()=>{
  assert.deepEqual(POWER_IDS,Object.keys(GUARDIANS));
  assert.equal(new Set(Object.values(SPELLS).map(s=>s.glyph)).size,6);
  const old=normalizeProgress({...freshProgress(),guardians:['frost','unknown','frost','sky'],preferences:{charm:'frost',power:'coast'}});
  assert.deepEqual(availablePowers(old),['sky','frost']);
  assert.equal(equippedPower(old),'sky');
  assert.equal(old.preferences.power,undefined);
  assert.equal(old.preferences.charm,'frost');
  const magic=new Magic([],'frost');
  assert.equal(magic.ready,false);
  assert.equal(magic.select('sky'),false);
  assert.equal(magic.cast({phase:'playing'}),false);
});

test('new victories equip a spell once and the charm and power can change independently',()=>{
  const store=new ProgressStore();
  store.unlockCharm('coast');store.unlockCharm('sky');
  assert.equal(equippedPower(store.value),'sky');
  store.setPreference('power','coast');
  store.setPreference('power','frost');
  store.unlockCharm('sky');
  const saved=normalizeProgress(store.value);
  assert.equal(equippedPower(saved),'coast');
  assert.equal(saved.preferences.charm,'sky');
  assert.equal(saved.guardians.length,2);
});

test('one shared recharge, frozen by pause, refreshed only on new shrine clears',()=>{
  const e=trail('festival','coast'),m=e.magic;
  assert.equal(m.cast(e),true);
  assert.equal(m.cooldown,RECHARGE);
  m.select('frost');
  assert.equal(m.cast(e),false);
  e.setPhase('powers');tick(e,181);
  assert.equal(m.remaining,SPELLS.coast.duration);
  e.setPhase('playing');
  const lesson=e.world.shrines[0].lessonId;
  e.learn(lesson);
  assert.equal(m.cast(e),true);
  assert.equal(m.active,'frost');
  e.learn(lesson);
  assert.equal(m.ready,false);
  tick(e,RECHARGE*120+2);
  assert.equal(m.ready,true);
  assert.equal(m.active,undefined);
  e.setPhase('duel');
  assert.equal(m.cast(e),false);
});

test('Leaf Vortex reaches high out-of-lane sparks without taking distant ones or double scoring',()=>{
  const e=trail('coast','wordwood');
  e.world.coins=[{id:'high',x:260,y:320,lane:-2.6,radius:.8},{id:'far',x:700,y:555,lane:0,radius:1}];
  tick(e,5);
  assert.equal(e.collected.size,0);
  e.magic.cast(e);tick(e,1);
  assert.deepEqual([...e.collected],['high']);
  const score=e.score;tick(e,45);
  assert.equal(e.score,score);
});

test('Time Lock freezes a moving slime and the combo while allowing repeated dashes',()=>{
  const e=trail('sky','workshop'),enemy=e.enemies[0];
  e.world.coins=[];
  tick(e,17);e.combo=3;e.comboTime=2;
  const before={...enemy};
  e.player.dashCooldown=.5;
  e.magic.cast(e);
  for(let i=0;i<2;i++){
    e.input.dashPressed=true;tick(e,1);
    assert.ok(e.player.dashTimer>0);
    tick(e,21);
  }
  assert.deepEqual(enemy,before);
  assert.equal(e.comboTime,2);
  tick(e,565);
  assert.ok(e.comboTime<2);
  assert.notEqual(enemy.x,before.x);
});

test('Crane Wings launch, allow a single midair jump and limit falling speed',()=>{
  const e=trail('festival','sky'),p=e.player;
  tick(e,1);e.magic.cast(e);tick(e,60);
  assert.ok(p.y<400);
  e.input.jumpPressed=true;tick(e,1);
  assert.equal(p.jumps,2);
  assert.ok(p.vy<-560);
  tick(e,56);
  e.input.jumpPressed=true;tick(e,1);
  assert.ok(p.vy>0&&p.vy<=109);
  tick(e,420);
  assert.equal(e.magic.active,undefined);
  assert.equal(p.grounded,true);
});

test('Ice Bridge creates real support over two gaps and a spike patch on another trail',()=>{
  const e=trail('wordwood','frost'),p=e.player;
  e.learn(e.world.shrines[0].lessonId);
  p.x=770;e.input.right=true;e.magic.cast(e);tick(e,72);
  assert.ok(p.x>840&&p.x<960);
  assert.equal(p.support,e.magic.ice);
  e.input.jumpPressed=true;tick(e,1);
  assert.ok(p.vy<0);
  tick(e,228);
  assert.ok(p.x>1330);
  assert.equal(p.y+p.h,552);
  assert.equal(e.health,3);
  e.input.right=false;tick(e,370);
  assert.equal(p.y+p.h,600);
  assert.ok(!e.activePlatforms().includes(e.magic.ice));
});

test('Tide Guard restores one heart and rescues falls only during its active time',()=>{
  const e=trail('sky','coast'),p=e.player;
  e.health=1;e.magic.cast(e);e.damage('hazard');
  assert.equal(e.health,2);
  p.y=675;tick(e,1);
  assert.ok(p.vy<0&&p.y<544);
  tick(e,725);e.damage('slime');
  assert.equal(e.health,1);
});

test('Thunder Rush zaps a slime once, blocks spikes and stops before an unsolved lesson',()=>{
  const e=trail('wordwood','festival'),p=e.player;
  p.x=333;
  e.world.coins=[];
  e.enemies[1].x=705;
  e.magic.cast(e);e.damage('hazard');tick(e,80);
  assert.equal(e.enemies[0].alive,false);
  assert.equal(e.enemies[1].alive,true);
  assert.equal(e.score,100);
  assert.equal(e.health,3);
  assert.equal(p.x+p.w/2,e.world.shrines[0].x-55);
  assert.equal(e.learned.size,0);
  assert.equal(e.phase,'playing');
});

test('a classic player casting after an optional shrine is not pulled backwards',()=>{
  const e=trail('wordwood','festival',false);
  e.player.x=700;e.magic.cast(e);tick(e,12);
  assert.ok(e.player.x>755);
});

test('practice offers bounded flight and all six spells without awarding a victory',()=>{
  const template=getWorld('wordwood'),events=[];
  const e=trail(trainingGrove(template),'sky',true,type=>events.push(type));
  assert.equal(template.shrines.length,3);
  assert.equal(e.world.shrines.length,0);
  assert.equal(e.world.platforms.length,6);
  for(let i=0;i<6;i++){
    e.magic.cast(e);tick(e,86);
    assert.ok(e.player.y>=116);
  }
  for(const id of POWER_IDS){
    e.magic.select(id);
    assert.equal(e.magic.cast(e),true);
    tick(e,85);
  }
  assert.equal(e.magic.tried.size,6);
  e.win();
  assert.ok(events.includes('training-finish'));
  assert.ok(!events.includes('win'));
  assert.equal(e.duel,null);
});
