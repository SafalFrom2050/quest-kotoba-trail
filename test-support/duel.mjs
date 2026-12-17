import assert from 'node:assert/strict';

export function defeatGuardian(engine){
  assert.equal(engine.phase,'duel',JSON.stringify(engine.snapshot()));
  const r=engine.duel;
  r.assist=true;
  for(let i=0;i<16&&!r.sealed;i++){
    if(r.state==='aim')r.aim(r.pad.indexOf(r.expected));
    else assert.equal(r.state,'success');
    r.act();
    r.tick(1.15);
  }
  assert.equal(r.sealed,true);
  engine.finish();
}
