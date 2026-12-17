import test from 'node:test';
import { defeatGuardian } from '../test-support/duel.mjs';
import assert from 'node:assert/strict';
import { GameEngine } from '../src/engine.mjs';
import { STAMPS, taskLabel } from '../src/trail-tasks.mjs';
import { WORLDS } from '../src/worlds.mjs';
import { examplePacket, newPack, makePracticeWorld } from '../src/packs.mjs';
import { ProgressStore, normalizeProgress } from '../src/progress.mjs';
import { equipped, starCount } from '../src/scarves.mjs';
import { LESSONS } from '../src/content.mjs';

function play(id,options={},classic=false){
  const log=[];
  const e=new GameEngine({getContext:()=>({})},{},{...options,onEvent:(type,data)=>log.push({type,data})});
  if(!classic)e.renderer={};
  e.start(id);
  const step=(input={},count=1)=>{
    e.clearInput();Object.assign(e.input,input);
    for(let i=0;i<count;i++)e.update(1/120);
  };
  const events=type=>log.filter(event=>event.type===type).map(ev=>ev.data);
  return {e,step,events};
}

// Traverse the whole route with ordinary inputs. Resolve the language part
// on arrival at each gate without moving the player or the optional markers.
for(const classic of [false,true])
for(const id of ['wordwood','frost','coast','festival'])test(id+' challenge is reachable in one continuous '+(classic?'classic':'3D')+' run',()=>{
  const {e,step,events}=play(id,{},classic);
  const task=e.task;
  for(let i=0;i<120*38&&e.phase==='playing';i++){
    const p=e.player,target=e.nearby(),mark=task.markers.find(m=>!m.done);
    const ahead=mark?.x-p.x-17;
    if(target?.type==='dig')e.interact();
    if(target?.type==='shrine'&&!target.solved&&(classic||p.x>=target.x-72))e.learn(target.lessonId);
    const gap=e.world.platforms.some(g=>g.type==='ground'&&g.x+g.w>p.x&&g.x+g.w<p.x+62&&
      !e.activePlatforms().some(b=>b.x===g.x+g.w));
    const spikes=e.world.hazards.some(h=>h.x-p.x>52&&h.x-p.x<91);
    const wave=id==='coast'&&ahead>=0&&ahead<10;
    const bell=classic&&id==='frost'&&ahead>=0&&ahead<85;
    const drum=id==='festival'&&ahead>0&&ahead<56;
    step({right:true,west:mark?.lane<0,east:mark?.lane>0,
      jumpPressed:p.grounded&&(wave||bell||spikes||gap),dashPressed:drum});
  }
  defeatGuardian(e);
  assert.equal(e.phase,'win');
  assert.deepEqual(task.markers.filter(m=>!m.done).map(m=>m.x),[]);
  assert.equal(events('task').length,task.markers.length);
  assert.equal(events('stamp').length,1);
  assert.equal(events('stamp')[0].id,STAMPS[id].id);
  assert.match(taskLabel(e),/Stamp/);
  if(id==='coast')assert.equal(events('surf').length,3);
  e.start(id);
  assert.equal(e.task.count,0);
});

test('misses do not award free stamps, even at the right depth',()=>{
  for(const id of ['wordwood','frost','coast','festival']){
    const {e,step,events}=play(id);
    step({right:true},219);
    assert.ok(e.player.x>410);
    assert.equal(e.task.count,0);
    assert.deepEqual(events('task'),[]);
  }
});
test('digging once heals one heart and locks the paws for the dig animation',()=>{
  const {e,step}=play('wordwood');
  step({right:true},110);
  assert.equal(e.nearby().type,'dig');
  e.health=1;
  e.interact();const {score}=e, {x}=e.player;
  e.interact();step({right:true,jumpPressed:true},45);
  assert.equal(e.task.count,1);assert.equal(e.health,2);
  assert.equal(e.score,score);assert.equal(e.player.x,x);
  step({right:true},90);assert.ok(e.player.x>x);
});
test('ice slides longer and a classic jump can ring the bell',()=>{
  const {e,step}=play('frost');
  step({right:true,west:true},46);step({},12);
  assert.ok(e.player.strafe<-4&&e.player.vx>170);
  const classic=play('frost',{},true);
  classic.step({right:true},56);classic.step({right:true,jumpPressed:true},58);
  assert.equal(classic.e.task.count,1);
});
test('on-beat drum hits grant a bonus and cannot be farmed on the same mat',()=>{
  for(const [pulse,reward] of [[1,180],[.1,100]]){
    const {e,step,events}=play('festival',{pulse:()=>pulse});
    step({right:true},94);step({right:true,dashPressed:true},38);
    assert.equal(e.task.perfect,Number(pulse===1));
    assert.equal(events('task')[0].reward,reward);
    step({left:true},108);step({right:true,dashPressed:true},25);
    assert.equal(events('task').length,1);
  }
});
test('all six scenery choices support custom practice independently of campaign stamps',()=>{
  const pack=newPack(examplePacket());
  for(const world of WORLDS){
    const {e}=play(makePracticeWorld(pack,world.id));
    assert.equal(e.world.id,world.id);assert.equal(e.task,null);
    assert.equal(e.sentenceBridge,null);assert.equal(e.waterwheel,null);
    assert.deepEqual(e.world.platforms.filter(p=>p.gate).map(p=>p.gate),e.world.shrines.map(s=>s.lessonId));
    for(const shrine of e.world.shrines)e.learn(shrine.lessonId);
    e.win();
    assert.equal(e.phase,'win');
    assert.equal(e.duel,null);
  }
});
test('existing saves can add every stamp, a coat and both new scarf colours',()=>{
  let raw=JSON.stringify({version:1,stamps:[STAMPS.workshop.id],stars:['gi-1'],preferences:{scarf:1}});
  const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};
  const store=new ProgressStore(storage);
  assert.ok(store.value.stars.includes('gi-1'));
  store.value.lastWorld='festival';
  store.setPreference('coat','dusk');
  for(const stamp of Object.values(STAMPS)){store.awardStamp(stamp.id);store.awardStamp(stamp.id);}
  const progress=new ProgressStore(storage).value;
  assert.equal(progress.stamps.length,6);
  assert.equal(progress.lastWorld,'festival');
  assert.equal(progress.preferences.coat,'dusk');
  assert.equal(normalizeProgress({...progress,lastWorld:'toString'}).lastWorld,'wordwood');
  const stars=LESSONS.flatMap(lesson=>lesson.questions.map(q=>q.id));
  assert.equal(new Set(stars).size,66);
  progress.stars=stars.slice(0,51);progress.preferences.scarf=5;
  assert.equal(equipped(progress).name,'Glacier');
  progress.stars=stars;progress.preferences.scarf=6;
  assert.equal(starCount(progress),66);assert.equal(equipped(progress).name,'Fireworks');
});
