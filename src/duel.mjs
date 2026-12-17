import { guardianFor } from './guardians.mjs';

const shuffle=(list,random)=>{
  const a=list.slice();
  for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
};

// Both renderers play the same duel. No DOM, audio or storage in this clock.
// The reading phase never expires. Only waves and drum hits have timing.
export class Duel {
  constructor(id,{random=Math.random,assist=false}={}){
    this.boss=guardianFor(id);
    if(!this.boss)throw new Error('Unknown guardian');
    this.id=id;
    this.random=random;
    this.assist=assist;
    this.round=0;this.health=3;this.errors=0;this.revives=0;
    this.score=0;this.time=0;this.x=0;this.index=1;
    this.stateTime=0;this.state='aim';this.slide=0;
    this.version=0;this.feedback='';this.earned=0;
    this.deal();
  }
  get challenge(){return this.boss.rounds[this.round];}
  get sniff(){
    const t=this.time-this.movedAt;
    return t>.14&&t<.74?Math.sin((t-.14)*Math.PI/.6):0;
  }
  get required(){return this.id==='festival'?this.round+1:this.challenge.order.length;}
  get expected(){return this.challenge.order[this.id==='festival'?0:this.step];}
  get remaining(){return 3-this.round-Number(this.state==='success'||this.state==='cleared');}
  get timed(){return this.id==='coast'||this.id==='festival';}
  get meter(){
    // The large beat coincides with the crest. The tiger plays one beat
    // per second, against the festival's 120 BPM accompaniment.
    const seconds=this.id==='festival'?1:2.2;
    return .5+.5*Math.cos(this.time*Math.PI*2/seconds);
  }
  get ready(){return this.assist||!this.timed||this.meter>=.7;}
  get sealed(){return this.state==='cleared';}
  get casting(){return ['cast','counter','miss'].includes(this.state);}
  get progress(){return Math.min(1,this.stateTime/this.duration);}
  get duration(){return this.state==='miss'?.34:this.state==='counter'?1.02:.91;}
  get action(){
    return ({success:'Next seal',retry:'Try again',fallen:'Revive Quest',cleared:'Claim victory'})[this.state]||this.boss.action;
  }
  enter(state){
    this.state=state;this.stateTime=0;this.version++;
  }
  deal(){
    this.pad=this.id==='frost'?[0,1,2]:shuffle([0,1,2],this.random);
    if(this.id==='sky'&&this.pad.every((token,i)=>token===i))this.pad.push(this.pad.shift());
    this.index=1;this.step=0;this.chosen=[];this.hinted=false;this.hurt=false;
    this.movedAt=this.time;
    this.slide=0;this.feedback='';this.lastBeat=-1;this.usedHint=false;
    this.enter('aim');
  }
  reveal(){
    if(this.state!=='aim')return;
    this.feedback='';
    this.hinted=!this.hinted;
    if(this.hinted)this.usedHint=true;
    this.version++;
  }
  hidden(lane){
    return this.id==='wordwood'&&!this.hinted&&this.state==='aim'&&lane!==this.index;
  }
  spent(lane){
    return this.id==='sky'&&this.chosen.includes(this.pad[lane]);
  }
  aim(lane){
    if(this.state!=='aim'||!Number.isInteger(lane)||lane<0||lane>2||this.spent(lane))return false;
    if(this.id==='workshop'){
      // The outer cogs rotate to bring the indicated word under the lock.
      this.slide=lane-1;
      this.pad=this.pad.map((_,i,a)=>a[(i+lane+2)%3]);
    }else if(this.index!==lane){
      this.index=lane;
      this.movedAt=this.time;
      if(this.id==='festival'){this.step=0;this.lastBeat=-1;}
    }
    this.feedback='';this.version++;
    return true;
  }
  steer(dir){
    if(this.id==='workshop')return this.aim(1+dir);
    for(let i=1;i<=3;i++){
      const lane=(this.index+dir*i+3)%3;
      if(!this.spent(lane))return this.aim(lane);
    }
    return false;
  }
  act(){
    if(this.state==='success'){
      this.round++;this.deal();return 'next';
    }
    if(this.state==='fallen'||this.state==='retry'){
      if(!this.health){this.health=3;this.revives++;}
      this.feedback='';this.hinted=true;this.enter('aim');return 'retry';
    }
    if(this.state!=='aim'||this.spent(this.index))return;
    const beat=Math.round(this.time);
    if(this.id==='festival'&&!this.assist&&beat===this.lastBeat)return;
    this.feedback='';
    if(!this.ready){
      this.feedback=this.id==='coast'?'Too low! Jump in the gold zone.':'Between beats! Try the next pulse.';
      this.enter('miss');return 'miss';
    }
    const token=this.pad[this.index];
    this.token=token;
    if(this.expected!==token){
      this.enter('counter');return 'counter';
    }
    this.lastBeat=beat;
    if(this.id==='festival'&&this.step+1<this.required){
      this.step++;this.feedback='Good beat! Keep the same drum.';
      this.beatAt=this.time;this.version++;return 'drum';
    }
    this.enter('cast');return 'cast';
  }
  tick(dt){
    this.time+=dt;this.stateTime+=dt;
    const to=this.index-1;
    const delta=dt*(this.id==='frost'?3.2:4.65);
    this.x+=Math.sign(to-this.x)*Math.min(Math.abs(to-this.x),delta);
    this.slide-=Math.sign(this.slide)*Math.min(Math.abs(this.slide),dt*3.15);
    if(!this.casting||this.stateTime<this.duration)return;
    if(this.state==='miss'){this.enter('aim');return 'missed';}
    if(this.state==='counter'){
      this.health--;this.errors++;this.hurt=true;
      this.feedback=this.challenge.hint;
      this.enter(this.health?'retry':'fallen');
      return 'hurt';
    }
    this.chosen.push(this.token);this.step++;
    if(this.step<this.required){
      this.feedback=this.id==='sky'?'Phrase caught! Find what comes next.':'Keep going! Read the next turn.';
      this.enter('aim');return 'link';
    }
    this.earned=this.hurt||this.usedHint?150:250;
    this.score+=this.earned;
    this.feedback=this.challenge.explain;
    this.enter(this.round===2?'cleared':'success');
    return this.sealed?'defeat':'break';
  }
}
