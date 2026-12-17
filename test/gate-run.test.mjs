import test from 'node:test';
import assert from 'node:assert/strict';
import { GateRun, gateOrder, positionOf, START, TAKEOFF } from '../src/gate-run.mjs';

const dt=1/120;
function drive(run,steps,direction=0){
  const events=[];
  for(let i=0;i<steps;i++){
    const event=run.step(dt,direction);
    if(event)events.push({...event,x:run.x,y:run.y,z:run.z});
  }
  return events;
}

test('steering, running into the line and going back never submit an answer',()=>{
  const run=new GateRun([0,1,2]);
  run.aim(0);
  assert.deepEqual(drive(run,420,1),[]);
  assert.equal(run.x,positionOf(0));
  assert.equal(run.z,TAKEOFF);
  run.aim(2);
  assert.deepEqual(drive(run,400,-1),[]);
  assert.equal(run.z,START);
  assert.equal(run.x,positionOf(2));
  assert.equal(run.crossed,null);
});

test('each physical gate submits its original choice once during flight, for all six shuffles',()=>{
  for(const order of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
    for(let i=0;i<3;i++){
      const run=new GateRun(order);
      run.aim(i);
      run.jump();
      const events=drive(run,500);
      assert.deepEqual(events.map(e=>e.kind),['launch','cross','land','finish']);
      const [,hit,land]=events;
      assert.equal(hit.answer,order[i]);
      assert.ok(Math.abs(hit.x-positionOf(i))<=.14);
      assert.ok(hit.z<=0&&hit.z>=-.08&&hit.y>1.55);
      assert.ok(land.z<0&&land.y===0);
      run.jump();run.aim(1);
      assert.deepEqual(drive(run,500),[]);
      assert.equal(run.crossed,i);
    }
  }
});

test('a last-second change covers the full deck before launch, and steering locks in midair',()=>{
  const run=new GateRun([1,2,0]);
  run.aim(0);drive(run,180,1);
  run.aim(2);run.jump();
  assert.deepEqual(drive(run,70),[]);
  assert.equal(run.z,TAKEOFF);
  while(run.state==='aim'&&run.age<6)run.step(dt,0);
  assert.equal(run.state,'air');
  run.aim(1);
  const [hit]=drive(run,180);
  assert.equal(hit.answer,0);
});

test('a missed aperture does not grade, even when a jump has been launched',()=>{
  const run=new GateRun([0,1,2]);
  run.jump();
  drive(run,120);
  assert.equal(run.state,'air');
  run.x=3;
  assert.deepEqual(drive(run,320).map(e=>e.kind),['land','miss']);
  assert.equal(run.crossed,null);
});

test('run-up can be cancelled, gate order always keeps each answer once',()=>{
  for(const seed of [0,.245,.6,.99]){
    const order=gateOrder(()=>seed);
    assert.deepEqual([...order].sort(),[0,1,2]);
    const run=new GateRun(order);
    run.jump();
    drive(run,30);
    assert.deepEqual(drive(run,250,-1),[]);
    assert.equal(run.z,START);
    assert.equal(run.queued,false);
  }
});
