import { approach, clamp } from './physics.mjs';
import { deal } from './lessons.mjs';

export const GAP=5.45;
const pace=10.8,acceleration=55,gravity=25,impulse=10.8;

// Movement is in bridge units. Only one airborne touch can consume a
// lantern per jump, even when two consecutive phrases have the same text.
export class LanternRun {
  constructor(pieces,random=Math.random){
    this.pieces=pieces;
    this.nodes=deal(pieces,random).map((text,i)=>({
      text,x:(i-(pieces.length-1)/2)*GAP,height:4.05+.32*(i%2),caught:null
    }));
    this.taken=[];
    this.age=this.x=this.vx=this.y=this.vy=this.landed=0;
    this.facing=1;
    this.target=null;
    this.missed=null;
    this.queued=this.hit=false;
  }
  get complete(){return this.taken.length===this.nodes.length;}
  get next(){return this.nodes.findIndex(n=>n.caught===null&&n.text===this.pieces[this.taken.length]);}
  get nearest(){
    return clamp(Math.round(this.x/GAP+(this.nodes.length-1)/2),0,this.nodes.length-1);
  }
  aim(i){
    if(!this.complete&&this.nodes[i])this.target=i;
  }
  steer(dir){
    if(this.complete)return;
    // A short press visits the next lantern. Holding a direction puts the
    // player in continuous control, including horizontal movement in the air.
    const start=this.target===null?this.x:this.nodes[this.target].x;
    const i=dir===1?this.nodes.findIndex(n=>n.x>start+.2):this.nodes.findLastIndex(n=>n.x<start-.2);
    this.aim(i<0?(dir>0?this.nodes.length-1:0):i);
  }
  jump(){
    if(this.complete)return;
    // Buffer a second jump after a catch. A key pressed during the first
    // ascent cannot impart an extra impulse or collect two words at once.
    if((!this.y&&!this.vy)||this.hit)this.queued=true;
  }
  step(dt,dir=0){
    this.age+=dt;
    if(this.complete){
      dir=0;this.target=null;this.queued=false;
      if(this.landed)return;
    }
    if(dir)this.target=null;
    const goal=this.nodes[this.target];
    const dx=goal?goal.x-this.x:0;
    const velocity=goal?Math.sign(dx)*Math.min(pace,Math.sqrt(2*acceleration*Math.abs(dx))):dir*pace;
    this.vx=approach(this.vx,velocity,acceleration*dt);
    const edge=this.nodes.at(-1).x+.65;
    const x=this.x+this.vx*dt;
    if(goal&&dx*(goal.x-x)<=0){
      this.x=goal.x;this.vx=0;
    }else{
      this.x=clamp(x,-edge,edge);
      if(x!==this.x)this.vx=0;
    }
    if(Math.abs(this.vx)>.15)this.facing=Math.sign(this.vx);
    // A targeted pounce takes off near the requested lantern, even if the
    // player tapped Jump while Quest was still crossing the bridge.
    if(this.queued&&!this.y&&!this.vy&&Math.abs(dx)<2.07){
      this.queued=false;this.vy=impulse;this.hit=false;this.missed=null;
      return {kind:'launch'};
    }
    if(!this.vy&&!this.y)return;
    this.y+=this.vy*dt-gravity*dt*dt*.5;
    this.vy-=gravity*dt;
    if(this.y<=0){
      this.y=this.vy=0;
      if(this.complete){this.landed=this.age;return {kind:'finish'};}
      return {kind:'land',empty:!this.hit};
    }
    const index=this.nearest,node=this.nodes[index];
    if(this.hit||node.caught!==null||Math.abs(this.x-node.x)>1.18||this.y+2.56<node.height)return;
    this.hit=true;
    if(node.text!==this.pieces[this.taken.length]){
      this.missed={index,time:this.age};
      return {kind:'wrong',index};
    }
    node.caught=this.age;
    this.taken.push(index);
    return {kind:'catch',index};
  }
}
