// The save already records defeated guardians. Derive access from those IDs,
// so existing players immediately get their spells and outfits stay independent.
export const SPELLS={
  wordwood:{name:'Leaf Vortex',glyph:'葉',reading:'は',meaning:'leaf',duration:5,
    color:'#81ff94',dark:'#0e5845',effect:'Pull in sparks from every lane, even high above you.'},
  workshop:{name:'Time Lock',glyph:'時',reading:'とき',meaning:'time',duration:5,
    color:'#ffcd58',dark:'#73331e',effect:'Freeze slimes and your combo timer. Dash without waiting.'},
  sky:{name:'Crane Wings',glyph:'翼',reading:'つばさ',meaning:'wings',duration:4,
    color:'#ffbbe8',dark:'#803762',effect:'Launch skyward, glide down and jump once more in the air.'},
  frost:{name:'Ice Bridge',glyph:'氷',reading:'こおり',meaning:'ice',duration:5,
    color:'#8deeff',dark:'#2348a0',effect:'Freeze a path under your paws above gaps and spikes.'},
  coast:{name:'Tide Guard',glyph:'波',reading:'なみ',meaning:'wave',duration:6,
    color:'#53ffe9',dark:'#00657b',effect:'Heal one heart. A bubble blocks hits and lifts you out of falls.'},
  festival:{name:'Thunder Rush',glyph:'雷',reading:'かみなり',meaning:'thunder',duration:1.1,
    color:'#ff9472',dark:'#901d3b',effect:'Bolt forward, strike nearby slimes and race over spikes.'}
};
export const POWER_IDS=Object.keys(SPELLS);
export const RECHARGE=9;

export function availablePowers(progress){
  return POWER_IDS.filter(id=>progress.guardians?.includes(id));
}
export function equippedPower(progress){
  const ids=availablePowers(progress);
  return ids.includes(progress.preferences.power)?progress.preferences.power:ids[0];
}

export class Magic {
  constructor(owned=[],selected,training=false){
    this.training=training;
    this.owned=POWER_IDS.filter(id=>training||owned.includes(id));
    this.selected=this.owned.includes(selected)?selected:this.owned[0];
    this.tried=new Set();
    this.ice={id:'magic-ice',type:'ice',x:0,y:552,w:570,h:16};
    this.pulls=[];this.bolts=[];
    this.remaining=0;this.cooldown=0;this.age=0;this.enemyTime=0;
  }
  select(id){
    if(!this.owned.includes(id))return false;
    this.selected=id;
    return true;
  }
  get ready(){return Boolean(this.selected)&&this.cooldown<=0;}
  // Ice is a real one-way platform. Keep it centred on the moving fox.
  floor(p){
    this.ice.x=p.x+17-154;
    return this.ice;
  }
  cast(e){
    if(!this.ready||e.phase!=='playing'||e.task?.dig>0)return false;
    const id=this.selected,p=e.player;
    this.active=id;this.age=0;
    this.remaining=SPELLS[id].duration;
    this.cooldown=this.training?.65:RECHARGE;
    this.tried.add(id);
    this.pulls=[];this.bolts=[];
    if(id==='sky'){
      Object.assign(p,{vy:-755,grounded:false,support:null,jumps:1,coyote:0,jumpBuffer:0,dashTimer:0});
    }else if(id==='frost'){
      if(p.y+p.h>=this.ice.y){
        Object.assign(p,{y:this.ice.y-p.h,vy:0,grounded:true,support:this.floor(p),jumps:0});
      }
    }else if(id==='workshop'){
      p.dashCooldown=0;
    }else if(id==='coast'){
      e.health=Math.min(3,e.health+1);
      this.rescue(p);
    }else if(id==='festival'){
      this.direction=p.direction;
      p.dashTimer=.51;p.vy=0;
      this.strike(e);
    }
    e.onEvent('spell',{id});
    return true;
  }
  recharge(){this.cooldown=0;}
  rescue(p){
    if(p.y<622)return;
    Object.assign(p,{y:535,vy:-624,grounded:false,support:null,jumps:1,coyote:0,dashTimer:0});
  }
  strike(e){
    const p=e.player;
    for(const enemy of e.enemies){
      if(!enemy.alive||Math.abs(enemy.x-p.x)>320)continue;
      if(e.world.shrines.some(g=>!e.learned.has(g.lessonId)&&g.x>p.x+17&&g.x<=enemy.x))continue;
      enemy.alive=false;e.score+=100;
      if(e.effects)this.bolts.push({x:enemy.x+19,y:enemy.y,lane:enemy.lane??0,life:.47});
      e.burst(enemy.x+19,enemy.y,18,['#ffe35e','#fff7da','#ff5627']);
      e.float(enemy.x+19,enemy.y-18,'+100','#ffbd44');
      e.onEvent('stomp',e.snapshot());
    }
  }
  tick(p,dt){
    this.cooldown=Math.max(0,this.cooldown-dt);
    this.remaining=Math.max(0,this.remaining-dt);
    this.age+=dt;
    if(!this.remaining)this.active=undefined;
    if(this.active!=='workshop')this.enemyTime+=dt;
    else p.dashCooldown=0;
    if(this.active==='coast')this.rescue(p);
    if(this.active==='festival'&&this.age<.51&&p.dashTimer>0){
      p.direction=this.direction;
      p.vy=0;
    }
    for(const list of [this.pulls,this.bolts]){
      for(let i=list.length-1;i>=0;i--){
        list[i].life-=dt;
        if(list[i].life<=0)list.splice(i,1);
      }
    }
  }
  attracts(p,coin){
    return this.active==='wordwood'&&Math.hypot(coin.x-p.x-17,(coin.y-p.y-20)*.7)<335;
  }
}

// A separate, repeatable training course. Its spell selection and score
// are local to this run and it has no shrines, stamps or guardian rewards.
export function trainingGrove(template){
  const world=structuredClone(template);
  world.name='Spirit Grove';
  world.practice=true;world.training=true;
  world.shrines=[];world.coins=[];world.hazards=[];world.enemies=[];
  world.platforms=[];
  for(let i=0;i<6;i++){
    const x=i*660,id=POWER_IDS[i];
    world.platforms.push({id:'isle-'+i,type:'ground',x,y:600,w:i===5?900:526,h:180});
    world.enemies.push({id:'spirit-'+i,x:x+305,y:570,min:x+264,max:x+358});
    world.hazards.push({id:'spikes-'+i,x:x+407,y:576,w:66,h:24});
    for(let j=0;j<9;j++){
      const y=552-((j+1)%3===0?135:0)-Math.sin(j*.66)*32;
      world.coins.push({id:i+'-'+j,x:x+154+53*j,y,glyph:SPELLS[id].glyph});
    }
  }
  return world;
}
