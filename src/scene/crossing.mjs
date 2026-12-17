import * as T from '../../assets/vendor/three.mjs';
import { Models, disposeScene, group, randomStream } from './models.mjs';
import { THEMES, floweringTree, lantern, pagoda } from './valley.mjs';
import { atmosphere, driftingPetals, lightVeil } from './shaders.mjs';
import { glow, glowMap } from './shrines.mjs';
import { canopy } from './canopy.mjs';
import { makeFox } from './fox.mjs';
import { positionOf, START, TAKEOFF } from '../gate-run.mjs';

const tau=Math.PI*2;
const lanes=[
  ['#d5391d','#ff693f','#ffad61'],
  ['#087c7c','#08cdc3','#4fffe0'],
  ['#7338ad','#b872f6','#df9aff']
];
const slate='#152540', gold='#ffbe48',shimmer='!#ffe493';
const clamp=x=>Math.max(0,Math.min(1,x));

// A rotating pair of brushstroke rings around a translucent swirl of light.
function threshold(clock,tint){
  const selected={value:0},pop={value:0};
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:clock,tint:{value:new T.Color(tint)},selected,pop},
    vertexShader:`
      varying vec2 xy;
      void main(){
        xy=(uv-.5)*2.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 xy;
      uniform float time,selected,pop;
      uniform vec3 tint;
      void main(){
        float a=atan(xy.y,xy.x),r=length(xy);
        float swirls=sin(10.*a+12.*r+time*3.)*.008+sin(a*3.-time*3.)*.014;
        float d=r-.743-swirls;
        float inside=1.-smoothstep(.71,.76,r);
        float current=pow(.5+.5*cos(a*3.+time*3.-r*9.),3.);
        float marks=.5+.5*sin((a+time*.27)*38.);
        float arc=1.-smoothstep(.005,.019,abs(d));
        arc+=smoothstep(.35,.56,marks)*(1.-smoothstep(.007,.017,abs(d-.071)));
        arc+=.52*(1.-smoothstep(.004,.012,abs(d+.073)));
        float shine=exp(-abs(d)*18.)*(.8+current);
        vec3 color=mix(tint*.24,tint,.6*r+current*.48)+vec3(.55,.63,.47)*shine;
        color+=arc*vec3(1.,.92,.47)+.16*selected;
        float alpha=inside*(.38+.27*current+.15*selected)+arc*.95+shine;
        gl_FragColor=vec4(color,clamp(alpha,0.,1.)*(1.-pop));
        #include <colorspace_fragment>
      }`
  });
  return mat;
}

function arch(model,i,clock,map){
  const x=positionOf(i),[paint,light,halo]=lanes[i];
  const put=(shape,col,dx,y,z,...rest)=>model.put(shape,col,x+dx,y,z,...rest);
  for(const s of [-1,1]){
    const u=s*2.29;
    put('pillar',paint,u,2.83,0,.41,5.66,.41);
    put('box',slate,u,.22,0,.84,.44,.9);
    put('pillar',slate,u,.59,0,.52,.9,.52);
    for(const h of [.34,1.08,4.6,5.24])put('pillar',gold,u,h,0,.51,.095,.51);
    put('box',paint,u,5.4,0,.78,.28,.78);
    put('pillar',gold,s*1.88,4.36,.18,.035,.86,.035);
    put('orb','!#ffdb72',s*1.88,3.83,.18,.4,.58,.4);
    for(const y of [3.55,4.11])put('pillar',slate,s*1.88,y,.18,.25,.075,.25);
    put('cone',paint,s*1.88,3.38,.18,.13,.27,.13);
    glow(model.scene,map,'#ffb42f',x+s*1.88,3.86,.31,1.55,.76);
    put('box',slate,s*2.54,5.86,0,1.18,.31,1.29,0,0,s*.16);
    put('box',gold,s*2.54,5.715,0,1.18,.081,1.33,0,0,s*.16);
    put('gem',shimmer,s*2.86,6.06,0,.14,.47,.14);
  }
  put('box',paint,0,4.72,0,5.71,.28,.27);
  put('box',paint,0,5.51,0,5.55,.27,.83);
  put('box',slate,0,5.78,0,4.2,.32,1.31);
  put('box',gold,0,5.64,0,4.2,.071,1.32);
  put('box',paint,0,5.01,0,.64,1,.51);
  put('gem',gold,0,5.97,0,.42,.92,.42);
  put('gem','!'+halo,0,6.04,.11,.17,.54,.17);
  // Suspended nameplate. Its text is projected into CSS pixels for legibility.
  put('box',gold,0,4.92,.38,4.78,1.09,.23);
  put('box',slate,0,4.92,.52,4.67,.96,.1);
  const portal=threshold(clock,light);
  const seal=model.part(model.scene,new T.PlaneGeometry(4.68,4.68),portal,x,2.34,.08,1,1,1);
  seal.castShadow=false;
  const orbit=group(model.scene,x,2.34,.13);
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    model.part(orbit,'gem',j%2===0?shimmer:'!'+halo,1.9*Math.cos(a),1.9*Math.sin(a),0,.113,.293,.11,0,0,a+Math.PI/2);
  }
  const path=group(model.scene,x,.06,0);
  const tint=new T.MeshBasicMaterial({color:halo,transparent:true,opacity:.82,depthWrite:false});
  for(const s of [-1,1]){
    model.part(path,'box',tint,s*2.06,0,5.1,.056,.012,10.3);
    for(let j=0;j<4;j++){
      model.part(path,'box',tint,s*.384,.021,2.18+j*1.64,.86,.021,.138,0,-s*.46);
    }
  }
  const highlight=glow(model.scene,map,halo,x,1.48,.92,5.3,.63);
  return {x,draw(t,aim,pop){
    seal.visible=orbit.visible=pop<1;
    seal.scale.setScalar(1+pop*.53);
    portal.uniforms.selected.value=aim?1:0;
    portal.uniforms.pop.value=pop;
    orbit.rotation.z=.48*t;
    orbit.scale.setScalar(1+pop*.57);
    highlight.material.opacity=(aim?.36:.09)*(1-pop);
    path.visible=aim;
    tint.opacity=.77+.23*Math.sin(t*6);
    path.position.z=-.32*Math.sin(t*3.4);
  }};
}

function island(m,x,z,s,theme,rng){
  m.put('rock','#577198',x,-2.26,z,s*1.7,4.84,s*1.68,0,rng());
  m.put('bud',theme.grass,x,-.09,z,s*1.46,.83,s*1.54);
}
function court(m,theme,rng,map){
  const put=m.put.bind(m);
  // The three coloured paths share one solid takeoff deck, so switching
  // lanes right up to the line never puts the fox on thin air.
  put('box','#643040',0,-.48,7.3,19.4,.73,10.4);
  for(let i=0;i<3;i++){
    const x=positionOf(i),[paint,light]=lanes[i];
    put('box',slate,x,-.42,-4,5.36,.64,12.7);
    for(let j=-6;j<32;j++){
      const z=12.22-j*.665;
      put('box',['#c88550','#da9d67','#daa36a','#e4aa70'][(j+8)%4],x,-.078,z,z>2.08?6.37:5.32,.154,.64);
      for(const s of [-1,1]){
        put('pillar',gold,x+s*2.33,.009,z,.077,.018,.077);
      }
    }
    for(const s of [-1,1]){
      put('box',paint,x+2.63*s,0,1.87,.173,.17,20.98);
      put('box',gold,x+2.50*s,.016,1.87,.034,.031,20.98);
    }
    put('box',light,x,.022,TAKEOFF,5.1,.041,.19);
    put('box',shimmer,x,.026,TAKEOFF+.17,5.1,.044,.036);
    for(let j=0;j<4;j++){
      const z=-2.5-j*2.15;
      for(const s of [-1,1])put('pillar',paint,x+2.41*s,.52,z,.16,1.02,.16);
    }
    for(const s of [-1,1])put('box',paint,x+2.41*s,.94,-5.6,.21,.15,6.95);
    island(m,x,-13.7,6.72,theme,rng);
    floweringTree(m,x+(i-1)*1.3,0,-14.9,.94,theme.leaf,rng);
  }
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const z=2+i*2.42;
      lantern(m,s*9.47,0,z,.82);
      glow(m.scene,map,'#ffcf6a',s*9.47,1.17,z,2,.59);
    }
    for(let j=0;j<9;j++){
      const x=s*(11+3.5*rng()+j*.95),z=5-j*4.7;
      island(m,x,z,4.31+j*.36,theme,rng);
      if(j===4)pagoda(m,x,.14,z,1,4);
      else floweringTree(m,x,.12,z,1.18+rng()*.39,theme.leaf,rng);
    }
    for(let n=0;n<16;n++){
      const z=-29-17*rng();
      m.put('rock',n%2?'#7296ba':'#518a99',s*(rng()*39+2),-4,z,10+rng()*7,15+rng()*17,14,0,rng());
    }
    island(m,s*8.34,-23,9.1,theme,rng);
    pagoda(m,s*8.34,0,-23,1.28,s>0?4:3);
  }
  // Floating lanterns drift in perspective against the far mountain range.
  for(let i=0;i<61;i++){
    const x=(rng()-.5)*49,z=-6-rng()*27,y=2+rng()*14;
    put('box','!#ffbd55',x,y,z,.23,.37,.23,0,rng(),-.12);
    put('box','#b62426',x,y-.17,z,.25,.041,.25);
    glow(m.scene,map,'#ffb442',x,y,z,1.28,.8);
  }
}

function wake(m,map){
  const shadow=new T.Mesh(new T.PlaneGeometry(2.43,3.61),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,map,color:'#220f29',opacity:.87
  }));
  shadow.rotation.x=-Math.PI/2;m.scene.add(shadow);
  const sparks=new T.InstancedMesh(m.geometry.gem,new T.MeshBasicMaterial(),192);
  sparks.frustumCulled=false;m.scene.add(sparks);
  const v=new T.Object3D(),col=new T.Color();
  return (run,pop,t,correct,enabled)=>{
    shadow.position.set(run.x,.051,run.z);
    shadow.material.opacity=.88-run.y*.29;
    sparks.count=0;
    if(!enabled)return;
    const dot=(x,y,z,r,color,a)=>{
      v.position.set(x,y,z);v.rotation.set(0,a*.55,a);v.scale.set(r,r*2,r);v.updateMatrix();
      sparks.setMatrixAt(sparks.count,v.matrix);sparks.setColorAt(sparks.count++,col.set(color));
    };
    if(run.speed>1||Math.abs(run.vx)>1)for(let i=0;i<31;i++){
      const f=(i*.733+t*1.91)%1;
      dot(run.x+Math.sin(i*4)*.33-run.vx*f*.18,.17+run.y*(1-f)+Math.sin(f*3)*.37,run.z+.31+run.speed*f*.24,
        (1-f)*.111,i%3?'#ffef99':'#fffbe8',i);
    }
    if(pop>0&&pop<1)for(let j=0;j<134;j++){
      const a=j*2.39,r=pop*(2+4*Math.abs(Math.cos(j)));
      dot(run.x+Math.cos(a)*r,2.35+Math.sin(a)*r-2*pop*pop,r*Math.sin(j*3.1)*.65,
        .151*(1-pop),j%3?'#fff2a6':correct?'#63ffdc':'#ff8073',a+pop*7);
    }
    sparks.instanceMatrix.needsUpdate=true;
    if(sparks.instanceColor)sparks.instanceColor.needsUpdate=true;
  };
}

export class GateStage {
  constructor(renderer,themeId){
    this.renderer=renderer;
    this.themeId=themeId;
    const scene=this.scene=new T.Scene();
    const layer=this.layer=group(scene);
    const m=new Models(layer);
    this.cam=new T.PerspectiveCamera(48,1,.09,110);
    const theme=THEMES[themeId],rng=randomStream(593),map=glowMap();
    this.clock={value:0};
    this.sky=atmosphere(scene,renderer.sky,theme,this.clock);
    this.sky.tilt.value=.104;
    scene.fog=new T.FogExp2(theme.haze,.021);
    const sun=new T.DirectionalLight(theme.sun,2.13);
    sun.position.set(-11,21,6);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-15,right:15,top:19,bottom:-17,near:.6,far:61});
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.035;sun.shadow.bias=-.0003;
    const rim=new T.DirectionalLight('#ffe1c0',1.17);rim.position.set(4,5,-6);
    scene.add(sun,rim,new T.HemisphereLight(theme.sky,theme.shadow,1.78));
    court(m,theme,rng,map);
    this.gates=[0,1,2].map(i=>arch(m,i,this.clock,map));
    this.actor=makeFox(m);
    this.wake=wake(m,map);
    this.petals=driftingPetals(scene,theme,rng,this.clock);
    this.veil=lightVeil(scene,this.clock,theme);
    canopy(m,rng,this.clock);
    m.commit();
    this.sign=new T.Vector3();
  }
  reset(){
    this.dirty=true;
    this.labelHeight=[];
    this.approach=0;this.flight=0;this.pop=0;
    this.actor.dress(this.renderer.scarf);
    this.actor.setCoat(this.renderer.coat);
    this.actor.adorn(this.renderer.charm);
  }
  dispose(){disposeScene(this.scene);}
  draw(run,dt,labels,correct,enabled){
    const {canvas,gpu,quality}=this.renderer;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(w!==this.width||h!==this.height){
      this.dirty=true;
      this.width=w;this.height=h;
      const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(1950000*quality/(w*h)));
      gpu.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      this.renderer.width=0; // restore the trail viewport when the trial closes
    }
    const camera=this.cam,a=w/h,mobile=a<.96;
    const t=this.clock.value=enabled?run.age:1.2;
    const pass=run.crossed!==null;
    this.pop=pass?Math.min(1,this.pop+dt*1.53):0;
    const motion=enabled?1:0;
    const mix=1-Math.exp(-11*dt);
    const progress=clamp((START-run.z)/(START-TAKEOFF));
    this.approach+=(progress-this.approach)*mix;
    this.flight+=(clamp((TAKEOFF-run.z)/7)-this.flight)*mix;
    const finish=clamp(run.after*2.1);
    const compact=clamp((630-h)/235);
    const flight=this.flight*motion,pan=1-(flight*flight*(3-2*flight));
    const sx=this.layer.scale.x=mobile?Math.max(.52,Math.min(1,a*1.54)):1;
    const base=18.65-2.4*this.approach*motion;
    const distance=base-14.25*flight;
    const cx=sx*run.x;
    // Shift the optical centre as we strafe. This keeps every nameplate
    // visible on the back plane without losing the near fox off the edge.
    camera.position.set(cx,3.84-1.12*flight-.50*compact*pan,distance);
    camera.aspect=a;
    const framing=Math.min(96,2*Math.atan(10.58*sx/(a*(base-.6)))*180/Math.PI);
    camera.fov=Math.max(48,framing)-Math.max(0,framing-57)*flight;
    camera.rotation.set(-.14-.066*flight+.053*compact*pan,0,0);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8]=-cx*camera.projectionMatrix.elements[0]*pan/(base-.64);
    camera.projectionMatrix.elements[9]=(mobile?.051:.047)*pan;
    // Tall phones have less horizontal room for the three lanes. Keep
    // the tail inside the edges while preserving a readable leap.
    if(mobile)camera.projectionMatrix.elements[8]*=.96;
    camera.updateMatrixWorld();
    this.sky.aspect.value=a;
    this.sky.pan.value=.006*cx;
    const actor=this.actor;
    if(this.dirty){
      const board=labels[0].closest('#gate-course').querySelector('.gate-question');
      this.floor=board.getBoundingClientRect().bottom+6;
    }
    actor.fox.position.set(run.x,run.y,run.z);
    const drive={vx:run.speed*29,vy:-run.vy*54,strafe:run.vx*.67,grounded:run.state!=='air'};
    const heading=Math.abs(run.vx)>.5||Math.abs(run.speed)>.3?-Math.atan2(run.vx,run.speed):0;
    const celebrate=run.after>0;
    actor.pose(drive,t,dt,heading,enabled,{
      race:true,look:run.lane-1,joy:celebrate&&correct?.94*Math.min(1,finish*2):0,puzzled:celebrate&&!correct?1:0,
      crouch:run.queued?clamp((4.4-run.z)/1.23):0,finish:celebrate
    });
    actor.fox.scale.x=1/sx;
    for(const [i,g] of this.gates.entries()){
      const label=labels[i];
      this.sign.set(g.x*sx,4.93,.57).project(camera);
      const screenX=(1+this.sign.x)*w*.5;
      const screenY=(1-this.sign.y)*h*.5;
      const scale=(camera.projectionMatrix.elements[0]*w*.5*sx)/(distance-.57);
      if(run.state==='aim'||(run.state==='air'&&!pass)){
        label.style.left=screenX+'px';
        label.style.width=Math.min(w*.312,scale*(mobile?5.84:5.49))+'px';
        label.style.top=Math.max(this.floor+(this.dirty?label.offsetHeight:this.labelHeight[i])/2,screenY)+'px';
        if(this.dirty)this.labelHeight[i]=label.offsetHeight;
        label.classList.toggle('aimed',run.lane===i);
      }
      g.draw(t,run.lane===i,i===run.crossed?this.pop:0);
    }
    this.dirty=false;
    this.wake(run,this.pop,t,correct,enabled);
    this.petals.visible=enabled;
    this.veil({effects:enabled,flash:.098*Math.sin(this.pop*Math.PI),foxfire:0,player:{invulnerable:0}},enabled&&run.state==='air'?.74:0);
    gpu.render(this.scene,camera);
  }
}
