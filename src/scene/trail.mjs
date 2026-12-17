import * as T from '../../assets/vendor/three.mjs';
import { DEPTH, altitude, centre, inLane } from '../traverse.mjs';
import { Models, group, disposeScene, randomStream } from './models.mjs';
import { THEMES, valley } from './valley.mjs';
import { seasonalValley } from './seasons.mjs';
import { taskMarkers } from './markers.mjs';
import { canopy } from './canopy.mjs';
import { lightVeil, ground, atmosphere, meadow, driftingPetals } from './shaders.mjs';
import { glow, glowMap, shrines, at } from './shrines.mjs';
import { GateStage } from './crossing.mjs';
import { LanternStage } from './lanterns.mjs';
import { makeFox } from './fox.mjs';
import { Arena } from './arena.mjs';
import { trailsMagic, groveGates } from './spells.mjs';
import { SPELLS } from '../powers.mjs';

function effects(model,map) {
  // One reusable buffer for jump dust, spiral sparks and dash echoes.
  const material=new T.MeshBasicMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  const stars=new T.InstancedMesh(model.geometry.gem,material,430);
  stars.frustumCulled=false;
  stars.instanceMatrix.setUsage(T.DynamicDrawUsage);
  model.scene.add(stars);
  const tmp=new T.Object3D(), tint=new T.Color();
  const halo=glow(model.scene,map,'#5cffee',0,0,0,4);
  const tails=[];
  for(let i=0;i<3;i++) {
    const flame=group(model.scene);
    const color=i===1?'#82fcff':'#17fbca';
    model.part(flame,'gem','!#f4ffff',0,0,0,.16,.38,.16);
    glow(flame,map,color,0,.03,.09,1.31,.91);
    tails.push(flame);
  }
  const shadow=new T.Mesh(new T.PlaneGeometry(2.1,3.38),new T.MeshBasicMaterial({
    transparent:true,map,depthWrite:false,color:'#20152c',opacity:.82,
  }));
  shadow.rotation.x=-Math.PI/2;model.scene.add(shadow);
  function spark(x,y,z,w,h,d,c,a) {
    if (stars.count>=430)return;
    tmp.position.set(x,y,z);
    tmp.scale.set(w,h,d);
    tmp.rotation.set(0,a*.45,a);
    tmp.updateMatrix();
    stars.setMatrixAt(stars.count,tmp.matrix);
    stars.setColorAt(stars.count++,tint.set(c));
  }
  return (engine,fox,t)=>{
    const p=engine.player;
    const top=engine.activePlatforms().filter(item=>inLane(p,item)&&p.x+17>=item.x&&p.x+17<=item.x+item.w&&item.y>=p.y+p.h-4)
      .sort((a,b)=>a.y-b.y)[0];
    shadow.visible=!!top;
    if(top)shadow.position.set(fox.x,altitude(top.y)+.058,fox.z);
    stars.count=0;
    for (let i=0;i<tails.length;i++){
      const orb=tails[i];
      orb.visible=engine.foxfire>0&&engine.effects;
      if(!orb.visible)continue;
      const a=t*4+i*Math.PI*2/3;
      const ay=fox.y+1+.68*Math.cos(t*3.71+i);
      orb.position.set(fox.x+1.19*Math.cos(a),ay,fox.z+Math.sin(a)*1.31);
      orb.rotation.z=Math.sin(a*3)*.36;
      for(let j=0;j<16;j++){
        const angle=a-j*.056, r=.084*(1-j/16);
        spark(fox.x+1.19*Math.cos(angle),ay-.01*j,fox.z+1.31*Math.sin(angle),r,r,r,'#36fce8',angle);
      }
    }
    halo.position.copy(fox);halo.position.y+=.7;
    halo.visible=engine.effects&&(engine.boost>0||p.dashTimer>0);
    if(!engine.effects)return;
    halo.material.opacity=p.dashTimer>0?.93:.4;
    for(const part of engine.particles){
      const age=part.max-part.life,rad=part.size*.061*part.life;
      const [x,y,z]=at(part.x,part.y,part.lane);
      spark(x+age*part.vx*.023,y,z,rad,rad*2.3,rad,part.color,part.life*4);
    }
    for(const ghost of engine.ghosts){
      const [x,y,z]=at(ghost.x+17,ghost.y+25,ghost.lane);
      for(const side of [-1,1])spark(x+side*.33,y+.26*Math.sin(z*2),z,ghost.life*1.4,ghost.life,1.72,'#92fbff',0);
    }
    if(engine.boost>0)for(let i=0;i<24;i++) {
      const a=t*3+i*2.4;
      spark(fox.x+Math.sin(a),fox.y+.98+Math.sin(a*2)*.56,fox.z+Math.cos(a),.064,.17,.066,'#7bffed',a);
    }
    stars.instanceMatrix.needsUpdate=true;
    if(stars.instanceColor) stars.instanceColor.needsUpdate=true;
  };
}

// Grounded steps leave alternating prints. Life is measured in simulation
// time, so opening a lesson pauses the footprints along with the run.
function footfalls(model,map,actor,climate){
  const frost=climate==='frost';
  const natural=frost||climate==='coast';
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=96;
  const ink=canvas.getContext('2d');
  ink.fillStyle='#fff';
  function pad(x,y,w,h,angle=0){
    ink.beginPath();ink.ellipse(x,y,w,h,angle,0,Math.PI*2);ink.fill();
  }
  pad(48,64,24,17);
  for(const s of [-1,1]){
    pad(48+s*11,23,8,13,s*.07);
    pad(48+s*30,39,7,11,s*.4);
  }
  const shape=new T.PlaneGeometry(.39,.46),texture=new T.CanvasTexture(canvas);
  const prints=Array.from({length:12},()=>{
    const material=new T.MeshBasicMaterial({
      transparent:true,map:texture,depthWrite:false,color:frost?'#174965':'#863a1a'
    });
    const step=new T.Mesh(shape,material);step.visible=false;
    model.scene.add(step);
    return step;
  });
  const clouds=frost?[0,1,2].map(()=>glow(actor.head,map,'#e3faff',0,-.12,-.8,.7)):null;
  let cursor=0,last;
  return (engine,t)=>{
    if(clouds)clouds.forEach((cloud,i)=>{
      const age=(t*1.19+i*.137)%2;
      cloud.visible=engine.effects&&age<1;
      cloud.material.opacity=.5*Math.sin(Math.PI*age);
      cloud.scale.setScalar(.16+age*.92);
      cloud.position.set(.065*Math.sin(i+age*4),-.1+age*age*.45,-.8-.44*age);
    });
    const p=engine.player,pos=actor.fox.position;
    const power=SPELLS[engine.magic.active];
    const ice=p.support?.id==='magic-ice';
    if(engine.effects&&(power||natural)&&p.grounded&&(p.support?.type==='ground'||ice)&&
       (!last||last.distanceTo(pos)>.69)&&Math.hypot(p.vx,p.strafe*DEPTH)>48){
      const step=prints[cursor++%prints.length],yaw=actor.fox.rotation.y;
      const side=cursor%2?.156:-.156;
      step.position.set(pos.x+Math.cos(yaw)*side,pos.y+.022,pos.z-Math.sin(yaw)*side);
      step.rotation.set(-Math.PI/2,yaw,0,'YXZ');
      step.material.color.set(power?.color??(frost?'#174965':'#863a1a'));
      step.scale.setScalar(power?1.63:1);
      step.userData.magic=!!power;
      step.userData.ice=ice;
      step.userData.born=t;
      last=pos.clone();
    }
    for(const step of prints){
      const age=t-step.userData.born;
      const lifetime=step.userData.magic?1.24:2.8;
      step.visible=engine.effects&&age>=0&&age<lifetime&&(!step.userData.ice||engine.magic.active==='frost');
      if(step.visible)step.material.opacity=(step.userData.magic?.98:.5)*(1-age/lifetime);
    }
  };
}

export class TrailRenderer {
  constructor(canvas,context){
    this.canvas=canvas;
    this.gpu=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
    this.gpu.shadowMap.enabled=true;
    this.gpu.shadowMap.type=T.PCFSoftShadowMap;
    this.camera=new T.PerspectiveCamera(54,1,.075,80);
    this.sky=new T.TextureLoader().load(new URL('../../assets/sky.webp',import.meta.url).href);
    this.sky.colorSpace=T.SRGBColorSpace;
    this.quality=1;
    this.slow=0;
    this.clock={value:0};
  }
  build(engine) {
    if(this.scene)disposeScene(this.scene);
    const scene=this.scene=new T.Scene(), model=new Models(scene);
    this.world=engine.world;
    const grove=this.world.training;
    const theme=grove?THEMES.grove:THEMES[this.world.id],rand=randomStream(2817+this.world.coins.length);
    const fill=new T.HemisphereLight(theme.sky,theme.shadow,grove?1.46:1.92);
    const sun=this.sun=new T.DirectionalLight(theme.sun,grove?1.66:2.23);
    sun.castShadow=true;
    sun.shadow.mapSize.set(1536,1536);
    Object.assign(sun.shadow.camera,{left:-18,right:18,bottom:-18,top:18,near:.4,far:80});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.bias=-.00032;sun.shadow.normalBias=.045;
    const bounceLight = new T.DirectionalLight('#fff0d9',.62);
    bounceLight.position.set(4,3,7);
    scene.add(fill,sun,sun.target,bounceLight);
    scene.fog=new T.FogExp2(theme.haze,.024);
    scene.background=new T.Color(theme.haze);
    this.skyInputs=atmosphere(scene,this.sky,grove?{...theme,climate:'frost'}:theme,this.clock);
    ground(scene,this.world,grove?{...theme,climate:'festival'}:theme);
    if(!theme.climate)meadow(scene,this.world,theme,rand,this.clock);
    this.mills=(theme.climate?seasonalValley:valley)(model,this.world,theme,rand);
    const map=glowMap();
    this.groveSigns=grove?groveGates(model,this.world,map):null;
    this.shrines=shrines(model,engine,this.clock,map);
    this.taskDraw=taskMarkers(model,engine,map);
    this.fox=makeFox(model);
    this.fox.setCoat(this.coat);
    this.fox.adorn(this.charm);
    this.footfalls=footfalls(model,map,this.fox,theme.climate);
    if(this.scarf)this.fox.dress(this.scarf);
    this.fx=effects(model,map);
    this.spells=trailsMagic(model,this.fox,map);
    this.lightVeil=lightVeil(scene,this.clock,theme);
    this.petals=driftingPetals(scene,theme,rand,this.clock);
    if(!theme.climate)canopy(model,rand,this.clock);
    model.commit();
    this.lastTime=engine.time;
    this.follow=0;
    this.look=0;
    this.yaw=.5;
    this.zoom=0;
    this.width=0;
  }
  battleStage(boss){return new Arena(this,boss);}
  lanternStage(){
    this.garden??=new LanternStage(this);
    this.garden.reset();
    return this.garden;
  }
  gateStage(themeId){
    if(this.court?.themeId!==themeId){
      this.court?.dispose();
      this.court=new GateStage(this,themeId);
    }
    this.court.reset();
    return this.court;
  }
  adorn(id){
    this.charm=id;this.fox?.adorn(id);
  }
  setCoat(id){
    this.coat=id;
    this.fox?.setCoat(id);
  }
  dress(scarf){
    this.scarf=scarf;
    this.fox?.dress(scarf);
  }
  hitFox(x,y){
    if(!this.fox)return false;
    const rect=this.canvas.getBoundingClientRect();
    const center=this.fox.fox.position.clone();
    center.y+=1;
    center.project(this.camera);
    const dx=(x-rect.left)-(center.x+1)*rect.width*.5;
    const dy=(y-rect.top)-(1-center.y)*rect.height*.5;
    const radius=rect.height*(this.camera.aspect<1?.118:.186);
    return Math.hypot(dx,dy)<radius;
  }
  resize(quality){
    const width=this.canvas.clientWidth, height=this.canvas.clientHeight;
    if(this.width===width && this.height===height && this.scale===quality) return;
    this.scale=quality;this.width=width;this.height=height;
    const budget=quality*1_950_000;
    const density=Math.min(devicePixelRatio,1.65,Math.sqrt(budget/Math.max(1,width*height)));
    this.gpu.setSize(Math.round(width*density),Math.round(height*density),false);
    this.camera.aspect=width/Math.max(1,height);
    this.skyInputs.aspect.value=this.camera.aspect;
  }
  draw(engine){
    if(this.world!==engine.world)this.build(engine);
    const dt=Math.min(.1,engine.time-this.lastTime);
    this.lastTime=engine.time;
    const t=this.clock.value=engine.effects?engine.time:1.4;
    const p=engine.player, camera=this.camera, fox=this.fox.fox;
    const d=(p.x+p.w/2)/DEPTH, y=Math.max(-3,altitude(p.y+p.h));
    const slope=(centre(d+2)-centre(d-2))*.25;
    if(Math.abs(p.vx)>20||Math.abs(p.strafe)>.5) this.yaw=-Math.atan2(p.strafe+slope*p.vx/DEPTH,p.vx/DEPTH);
    else if (p.grounded) this.yaw=.79-Math.atan(slope);
    fox.position.set(centre(d)+p.lane,y,-d);
    this.groveSigns?.(fox.position);
    const spell=engine.magic.active;
    if(spell==='sky'&&!p.grounded&&Math.abs(p.vx)<20)this.yaw=-Math.atan(slope);
    this.fox.pose(p,t,dt,this.yaw,engine.effects,{foxfire:engine.foxfire,dig:engine.task?.dig,
      spell,age:engine.magic.age,tint:SPELLS[spell]?.color});
    this.spells(engine,t);
    this.footfalls(engine,t);
    this.taskDraw(t);
    this.shrines(t,dt);
    this.mills.forEach((mill,i)=>mill.rotation.z=i+t*.69);
    this.petals.visible=engine.effects;
    this.fx(engine,fox.position,t);
    this.resize(this.quality);
    const portrait=camera.aspect<1;
    const blend=1-Math.exp(-dt*9);
    this.follow+=(Math.max(0,y)-this.follow)*blend;
    this.look+=(p.lane-this.look)*blend;
    this.zoom+=((engine.effects&&p.dashTimer>0?1:0)-this.zoom)*blend;
    const sway=engine.effects?Math.sin(engine.time*.69)*.042:0;
    const shake=engine.effects?engine.shake*.47:0;
    const distance=portrait?8.65:7.04;
    const camX=centre(d)-slope*distance*.79+this.look*(portrait?.89:.62);
    const height=(portrait?4.30:3.46)+this.follow*.74+sway;
    camera.position.set(camX+shake*Math.cos(t*68),height+shake*Math.sin(t*71),-d+distance);
    const heading=Math.atan(slope*.83);
    const tilt=(portrait?.137:.173)+this.follow*.046;
    camera.rotation.set(-tilt,-heading,0,'YXZ');
    camera.fov=(portrait?67:54)+this.zoom*13;
    camera.updateProjectionMatrix();
    this.skyInputs.pan.value=heading*.105;
    this.skyInputs.tilt.value=-this.follow*.047;
    this.sun.target.position.set(centre(d),0,-d-6);
    this.sun.position.copy(this.sun.target.position).add(new T.Vector3(-12,19,-8));
    this.lightVeil(engine,this.zoom);
    this.gpu.render(this.scene,camera);
    // Step down pixel cost only after sustained slow frames. Keep the simulation
    // fixed-step and leave the native-resolution DOM and glyphs alone.
    this.slow=Math.max(0,this.slow+(dt>.032?1:-1));
    if(this.slow>28 && this.quality>.42){
      this.quality*=.68;
      this.width=0;
      this.slow=0;
    }
  }
}
