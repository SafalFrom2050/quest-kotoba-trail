import test from 'node:test';
import assert from 'node:assert/strict';
import { LanternRun } from '../src/lantern-run.mjs';
import { phrases } from '../src/lessons.mjs';
import { SENTENCE_BRIDGE_SITE, checkSentenceBridge, createSentenceBridge } from '../src/sentence-bridge.mjs';

const dt=1/120;
function advance(run,frames=440,dir=0){
  const events=[];
  for(let i=0;i<frames;i++){
    const e=run.step(dt,dir);
    if(e)events.push({...e,y:run.y,x:run.x});
  }
  return events;
}
function collect(run,index){
  run.aim(index);
  run.jump();
  return advance(run);
}
const kinds=events=>events.map(e=>e.kind);

test('all 33 examples can be built with physical jumps across shuffled lanterns',()=>{
  assert.equal(phrases.size,33);
  for(const [sentence,pieces] of phrases)for(const seed of [0,.45,.99]){
    const run=new LanternRun(pieces,()=>seed);
    for(let count=1;count<=pieces.length;count++){
      const i=run.next;
      const events=collect(run,i);
      assert.deepEqual(kinds(events),['launch','catch',count===pieces.length?'finish':'land']);
      assert.ok(Math.abs(events[1].x-run.nodes[i].x)<=1.18&&events[1].y>1.47);
      assert.equal(run.taken.length,count);
    }
    assert.equal(run.taken.map(i=>run.nodes[i].text).join(''),sentence);
    assert.deepEqual(collect(run,0),[]);
    assert.equal(run.next,-1);
  }
});

test('walking under a phrase or jumping between two lanterns never collects one',()=>{
  const run=new LanternRun(['米国の','会社']);
  run.jump();
  assert.deepEqual(kinds(advance(run)),['launch','land']);
  run.steer(1);
  advance(run);
  assert.equal(run.x,run.nodes[1].x);
  advance(run,300,-1);
  assert.ok(run.x<run.nodes[0].x);
  assert.equal(run.taken.length,0);
});

test('missing the order preserves earlier words and the wrong phrase is still available',()=>{
  const run=new LanternRun(['この','論文を','読みました。']);
  collect(run,run.next);
  const last=run.nodes.findIndex(n=>n.text==='読みました。');
  assert.deepEqual(kinds(collect(run,last)),['launch','wrong','land']);
  assert.equal(run.nodes[last].caught,null);
  assert.equal(run.taken.length,1);
  collect(run,run.next);
  assert.equal(run.next,last);
  collect(run,last);
  assert.ok(run.complete);
});

test('a buffered jump waits for landing and repeated text needs two different pickups',()=>{
  const run=new LanternRun(['早く','早く','来て','くだ','さい！']);
  const first=run.next;
  run.aim(first);run.jump();
  for(let i=0;i<360&&!run.hit;i++)run.step(dt);
  assert.ok(run.y>0);
  assert.notEqual(run.next,first);
  run.aim(run.next);run.jump();
  assert.deepEqual(kinds(advance(run)),['land','launch','catch','land']);
  assert.equal(run.taken.length,2);
  assert.deepEqual(kinds(collect(run,first)),['launch','land']);
  for(let i=0;i<3;i++)collect(run,run.next);
  assert.ok(run.complete);
});

test('Sunset Shrine still requires collecting the four paper tiles before building',()=>{
  const state=createSentenceBridge(SENTENCE_BRIDGE_SITE);
  const {order,tiles}=state.site;
  const run=new LanternRun(order.map(id=>tiles.find(t=>t.id===id).text));
  for(let i=0;i<4;i++)collect(run,run.next);
  const picked=run.taken.map(i=>tiles.find(t=>t.text===run.nodes[i].text).id);
  assert.equal(checkSentenceBridge(state,picked),null);
  for(const tile of tiles)state.found.add(tile.id);
  assert.equal(checkSentenceBridge(state,picked),'built');
  assert.equal(checkSentenceBridge(state,picked),null);
});
