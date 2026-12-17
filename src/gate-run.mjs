import { approach, clamp } from './physics.mjs';

export const SPACING=6.4, START=9.6, TAKEOFF=3.15;
export const positionOf=lane=>(lane-1)*SPACING;
const speed=8.4;
const gravity=24;
const impulse=9.0;

// Integrate at the same rate as the trail. Gate numbers only steer the
// runner. A midair intersection is the sole way to submit a choice here.
export class GateRun {
  constructor(order){
    this.order=order;
    this.lane=1;
    this.x=0;this.z=START;this.y=0;
    this.vx=this.vy=this.speed=0;
    this.queued=false;
    this.state='aim';
    this.crossed=null;
    this.after=0;
    this.age=0;
  }
  aim(lane){
    if(this.state!=='aim')return;
    this.lane=clamp(lane,0,2);
  }
  jump(){
    if(this.state==='aim')this.queued=true;
  }
  step(dt,move){
    this.age+=dt;
    if(this.state==='settled')return;
    if(this.state==='aim'){
      if(move<0)this.queued=false;
      const dx=positionOf(this.lane)-this.x;
      const lateral=Math.sign(dx)*Math.min(10,Math.sqrt(84*Math.abs(dx)));
      this.vx=approach(this.vx,lateral,48*dt);
      const next=this.x+this.vx*dt;
      if((positionOf(this.lane)-next)*dx<=0){
        this.x=positionOf(this.lane);this.vx=0;
      }else this.x=next;
      this.speed=approach(this.speed,(this.queued?1:move)*speed,34*dt);
      this.z=clamp(this.z-this.speed*dt,TAKEOFF,START);
      if(this.z===START&&this.speed<0)this.speed=0;
      if(this.z===TAKEOFF){
        // A late lane change is allowed up to the jump line. The launch
        // boost gives the same arc from a standstill or a running start.
        if(!this.queued||Math.abs(dx)>.14){this.speed=0;return;}
        this.state='air';this.queued=false;
        this.speed=speed;this.vy=impulse;this.vx=0;
        return {kind:'launch'};
      }
      return;
    }
    if(this.state==='air'){
      const before=this.z;
      this.z-=this.speed*dt;
      this.y+=this.vy*dt-gravity*dt*dt*.5;
      this.vy-=gravity*dt;
      if(before>0&&this.z<=0&&this.crossed===null){
        const gate=this.order.findIndex((_,i)=>Math.hypot(this.x-positionOf(i),this.y+1-2.65)<1.68);
        if(gate>=0){
          this.crossed=gate;
          return {kind:'cross',answer:this.order[gate]};
        }
      }
      if(this.y<=0&&this.vy<0){
        this.state='landed';this.y=0;this.vy=0;
        return {kind:'land'};
      }
    }else{
      this.speed=approach(this.speed,0,26*dt);
      this.z-=this.speed*dt;
      this.after+=dt;
      if(this.after>=.44){
        this.state='settled';
        return {kind:this.crossed===null?'miss':'finish'};
      }
    }
  }
}

// Only shuffle the presentation. Logging always uses the original pack index.
export function gateOrder(random=Math.random){
  const a=[0,1,2];
  for(let i=2;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
