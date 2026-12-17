import * as T from '../../assets/vendor/three.mjs';
import { Models, group, disposeScene, randomStream } from './models.mjs';
import { makeGuardian } from './guardians.mjs';
import { glowMap, glow } from './shrines.mjs';
import { makeFox } from './fox.mjs';
import { landscape } from './duel-landscapes.mjs';

const tau=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x));
const arc=x=>Math.sin(Math.PI*clamp(x));
const ink='#192139',rim='#ecab4c';
const uniforms=(boss,clock)=>({
  night:{value:new T.Color(boss.dark)},dawn:{value:new T.Color(boss.light)},
  aura:{value:new T.Color(boss.color)},time:clock
});

function backdrop(scene,boss,clock){
  const mat=new T.ShaderMaterial({
    depthWrite:false,depthTest:false,uniforms:{...uniforms(boss,clock),aspect:{value:1}},
    vertexShader:`
      varying vec2 point;
      void main(){point=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
    fragmentShader:`
      varying vec2 point;
      uniform float time,aspect;
      uniform vec3 night,dawn,aura;
      float hash(vec2 p){return fract(sin(dot(p,vec2(13.153,161.9)))*7134.517);}
      void main(){
        vec2 p=vec2((point.x-.5)*aspect,point.y-.61);
        float r=length(p),a=atan(p.y,p.x);
        float cloud=sin(7.*p.x+sin(16.*p.y+.28*time))*.044;
        vec3 col=mix(night,dawn,1.-smoothstep(.02,.57,abs(p.y+.214+cloud)));
        float rays=pow(.5+.5*cos(a*38.+sin(7.*a+time*.46)),6.);
        col+=aura*(.48+.107*rays)*exp(-3.4*r);
        for(int j=0;j<4;j++){
          float u=float(j);
          float x=p.x*8.+u*3.82;
          float horizon=-.132-u*.055+.042*sin(x)+.025*sin(x*2.026)+.012*sin(x*4.46);
          col=mix(col,mix(night,dawn,.42-u*.108),1.-smoothstep(horizon-.005,horizon,p.y));
        }
        vec2 star=p*102.;
        float n=hash(floor(star));
        col+=smoothstep(-.18,.01,p.y)*step(.954,n)*(.64+.35*sin(time*2.+n*373.))*
            (1.-smoothstep(.01,.222,length(fract(star)-.5)));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  const veil=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  veil.frustumCulled=false;veil.renderOrder=-5;scene.add(veil);
  return mat.uniforms.aspect;
}

// Animated protective ring behind the guardian. The inner rays react to a
// seal breaking, while the outer ring unwinds as the encounter ends.
function sigil(scene,boss,clock){
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{...uniforms(boss,clock),charge:{value:0}},
    vertexShader:`varying vec2 v; void main(){v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform vec3 aura,dawn; uniform float time,charge;
      float band(float r,float w){return 1.-smoothstep(w,w+.004,abs(r));}
      void main(){
        float r=length(v);
        float a=atan(v.y,v.x)+time*.116;
        float spin=a-time*.275;
        float ring=band(r-.744,.004)+.6*band(r-.78,.002)+.65*band(r-.674,.009);
        float petals=band(r-.7-.183*sin(6.*spin),.0015);
        float glyph=band(r-.721,.018)*step(.763,sin(64.*a));
        float beads=length(vec2(fract(a*1.909859+.5)-.5,(r-.819)*2.4));
        float spikes=band(r-.835,.113)*smoothstep(.84,.997,cos(12.*a));
        float glow=.147*exp(-7.*abs(r-.721))+.28*exp(-43.*abs(r-.739));
        float value=ring+petals*.48+glyph+spikes*.65+band(beads-.083,.012)+glow;
        gl_FragColor=vec4(mix(aura,vec3(1.,.83,.46),.41),value*(.78+charge*.42));
        #include <colorspace_fragment>
      }`
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(9.72,9.72),mat);
  mesh.rotation.x=-.298;scene.add(mesh);return mesh;
}
function terrace(m,boss,map,clock){
  const deck=new T.Mesh(new T.PlaneGeometry(49,17),new T.ShaderMaterial({
    uniforms:{...uniforms(boss,clock),surf:{value:boss.id==='coast'?1:0},ice:{value:boss.id==='frost'?1:0}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec2 p; uniform vec3 night,dawn,aura; uniform float surf,time,ice;
      void main(){
        vec2 uv=p-vec2(0.,-.33);
        float r=length(uv);
        float a=atan(uv.y,uv.x);
        float n=sin(uv.y*57.+sin(uv.x*1.28+cos(uv.y*12.))*1.436);
        float boards=smoothstep(0.,.054,fract(uv.y*1.19));
        float lines=1.-smoothstep(.0,.038,abs(fract(r*.415)-.81));
        float silk=.46+.32*cos(a*18.+2.*sin(6.*a+r));
        vec3 ink=mix(night,vec3(.071,.046,.109),.41);
        vec3 col=(ink+.043*dawn*(1.+n))*(.65+.35*boards);
        float tide=.56*sin(uv.x*1.48+time)+.37*cos(uv.y*1.79-time*2.)+.23*sin(uv.x*2.9+uv.y*7.);
        float foam=.38+.24*cos(uv.y*18.+tide*8.-3.*time)+.35*sin(tide*6.+uv.x*1.59);
        col=mix(col,night*.72+dawn*(.095+foam*foam*.413)+.34*smoothstep(.9,1.,foam),surf);
        float frost=abs(sin(.24*uv.x*uv.x+uv.y*.62)+cos(uv.x*.58-uv.y*1.79));
        col=mix(col,mix(night,aura,.075+.17*pow(sin(uv.x*.85+uv.y)*.5+.5,4.))+.3*(1.-smoothstep(.0,.045,frost)),ice);
        col+=aura*(.37*exp(-.7*abs(r-3.12))+.063)*(.78+silk*.23);
        col+=mix(dawn,vec3(.92,.41,.036),.54)*lines*(.4+.6*silk);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  deck.position.set(0,-.052,4.24);deck.rotation.x=-Math.PI/2;
  m.scene.add(deck);
  for(let i=-14;i<=14;i++){
    const x=i*1.16;
    m.put('box',i%2?'#593047':'#71374b',x,.025,-.54,1.148,.265,.522);
    m.put('box','!#ffc262',x,.184,-.357,1.162,.034,.048);
    if(Math.abs(i)<4)continue;
    m.put('pillar',ink,x,.592,-.55,.229,1.239,.229);
    m.put('pillar',rim,x,1.154,-.55,.293,.116,.293);
    m.put('box','#c64636',x,1,-.55,1.198,.113,.155);
    if(i%3===0){
      m.put('orb','!#ffd478',x,1.544,-.55,.57,.741,.576);
      m.put('roof',ink,x,1.986,-.55,.741,.247,.741);
      glow(m.scene,map,'#ffaa4c',x,1.57,-.23,2.33);
    }
  }
}

function makePad(m,map,boss){
  const base=group(m.scene),top=group(base);
  const part=m.part.bind(m);
  part(top,'pillar',ink,0,.048,0,3.772,.208,3.772);
  const drum=boss.id==='festival';
  part(top,'pillar',drum?'#f04121':'#934238',0,.166,0,3.588,drum?.245:.137,3.588);
  const surfaces={festival:'#fec465',frost:'#7eeaff',wordwood:'#543c43',coast:'#1c9db7',sky:'#8e4062'};
  part(top,'pillar',surfaces[boss.id]||boss.dark,0,.256,0,3.326,.084,3.326);
  if(drum){
    part(top,'torus',ink,0,.28,0,1.747,1.747,1.79,Math.PI/2);
    for(let i=0;i<22;i++)part(top,'orb',ink,Math.cos(i*tau/22)*1.776,.208,Math.sin(i*tau/22)*1.776,.11,.128,.115);
  }
  const ring=new T.MeshBasicMaterial({color:boss.color});
  const wheel=part(top,'torus',ring,0,.315,0,1.569,1.569,1.8,Math.PI/2);
  const aura=new T.Color(boss.color),gold=new T.Color('#ffe46d');
  const flash=glow(top,map,boss.color,0,.35,-.815,4.85);
  const mark=group(top,0,.305,0);
  for(let i=0;i<12;i++){
    const a=i*tau/12;
    if(boss.id==='workshop')part(mark,'box',rim,Math.cos(a)*1.842,.066,Math.sin(a)*1.842,.458,.26,.537,0,-a);
    if(!drum||i%4===0)part(mark,drum?'bud':'gem',drum?'#992920':i%3?rim:'!#fff0ae',Math.cos(a)*1.256,.052,Math.sin(a)*1.256,drum?.41:.217,.113,drum?.61:.417,0,-a+Math.PI/2);
    if(boss.id==='frost')part(mark,'box','#c9feff',Math.cos(a)*.65,.031,Math.sin(a)*.65,1.37,.041,.04,0,-a);
  }
  return {base,draw(t,active,spent,meter){
    wheel.visible=flash.visible=active;
    top.position.y=spent?-.318:0;
    flash.material.opacity=.42+meter*.369;
    ring.color.copy(meter>=.7?gold:aura);
    mark.rotation.y=t*.34;
    wheel.scale.set(1.598+meter*.128,1.598+meter*.128,1.2);
  }};
}
function magic(m,map,boss){
  const spell=group(m.scene);
  const bright='!'+boss.color,warm='!'+boss.accent;
  // Each guardian's spell is also the power Quest sends back on a hit.
  for(let i=0;i<8;i++){
    const pivot=group(spell);
    pivot.rotation.z=i*tau/8;
    if(boss.id==='wordwood'){
      m.part(pivot,'bud',i%2?bright:'#48b449',0,.43,0,.247,.52,.19,0,0,.48);
      m.part(pivot,'orb','#23203a',0,.736,0,.196,.244,.16);
    }else if(boss.id==='workshop'){
      m.part(pivot,'box',warm,0,.534,0,.194,.251,.21);
      if(i===0)m.part(pivot,'torus',bright,0,0,0,.448,.448,2);
    }else if(boss.id==='sky'){
      m.part(pivot,'gem',i%2?'!#fff4e7':bright,0,.567,0,.113,.987,.187,0,0,.498);
    }else if(boss.id==='frost'){
      m.part(pivot,'gem',bright,0,.44,0,.092,.95,.093);
      for(const s of [-1,1])m.part(pivot,'gem','!#ffffff',s*.1,.568,0,.064,.36,.07,0,0,-s*.77);
    }else if(boss.id==='coast'){
      m.part(pivot,'torus',bright,0,.51,0,.11+i*.015,.11+i*.015,1.6);
      m.part(pivot,'orb','!#faffff',-.068,.58,.09,.094,.063,.045);
    }else{
      m.part(pivot,'gem',warm,.152,.464,0,.165,.776,.13,0,0,-.62);
      m.part(pivot,'gem',bright,.348,.865,0,.12,.655,.12,0,0,.16);
    }
  }
  const motes=new T.InstancedMesh(m.geometry.gem,new T.MeshBasicMaterial(),338);
  motes.frustumCulled=false;m.scene.add(motes);
  const tmp=new T.Object3D(),color=new T.Color(),a=new T.Vector3(),b=new T.Vector3();
  const flare=glow(m.scene,map,boss.color,0,0,0,4.3,.93);
  return (run,fox,heart,impact,t,enabled)=>{
    const counter=run.state==='counter',casting=counter||run.state==='cast';
    const tint=counter?'#ff4756':boss.color;
    motes.count=0;
    function point(x,y,z,r,c,stretch=1){
      const i=motes.count++;
      tmp.position.set(x,y,z);tmp.scale.set(r,r*stretch,r);
      tmp.rotation.z=t*2+i;tmp.updateMatrix();
      motes.setMatrixAt(i,tmp.matrix);
      motes.setColorAt(i,color.set(c));
    }
    if(enabled)for(let i=0;i<108;i++){
      const phase=t*.52+i*7.423;
      const x=Math.sin(i*23.35)*13+Math.sin(phase)*.615;
      point(x,(i*2.236+t*(.24+i%3*.27))%8.52,-5+Math.cos(i)*7.35,.035+.07*Math.abs(Math.sin(phase)),i%3?tint:'#ffda6e',1.63);
    }
    const f=clamp((run.progress-.279)*1.79);
    flare.visible=enabled&&casting&&f>0&&f<1;
    spell.visible=flare.visible;
    if(flare.visible){
      a.copy(counter?heart:fox);b.copy(counter?fox:heart);
      for(let i=0;i<72;i++){
        const k=clamp(f-i*.0043),energy=1-i/72,angle=42*k+i*2.399;
        const r=.337*energy;
        const x=a.x+(b.x-a.x)*k+Math.sin(angle)*r,y=a.y+(b.y-a.y)*k+arc(k)*1.687+Math.cos(angle)*r;
        const z=a.z+(b.z-a.z)*k;
        point(x,y,z,.123*energy+.029,i%3?tint:'#fffae2',2.35);
        if(!i)flare.position.set(x,y,z);
      }
      flare.material.color.set(tint);
      spell.position.copy(flare.position);
      spell.rotation.z=counter?-t*5:t*5;
      spell.rotation.x=-.298;
      spell.scale.setScalar(arc(f)*1.22);
    }
    if(enabled&&run.beatAt!=null&&run.time-run.beatAt<.38){
      const d=(run.time-run.beatAt)/.38;
      for(let i=0;i<36;i++){
        const a=i*tau/36;
        point(fox.x+Math.cos(a)*2.3*d,.41+arc(d)*.41,fox.z+Math.sin(a)*2.3*d,(1-d)*.196,'#ffce54',2.53);
      }
    }
    if(enabled&&impact>0){
      const p=run.state==='retry'||run.state==='fallen'?fox:heart;
      for(let i=0;i<115;i++){
        const angle=i*2.4,rad=(1-impact)*(2.33+Math.sin(i*1.15)*1.72);
        point(p.x+rad*Math.cos(angle),p.y+rad*Math.sin(angle),p.z+rad*Math.cos(i*2.18),.163*impact,i%3?boss.color:'#fff4b3',2.7);
      }
    }
    motes.instanceMatrix.needsUpdate=true;
    if(motes.instanceColor)motes.instanceColor.needsUpdate=true;
  };
}

export class Arena {
  constructor(renderer,boss){
    this.renderer=renderer;
    const scene=this.scene=new T.Scene(),m=new Models(scene);
    m.geometry.torus=new T.TorusGeometry(1,.029,8,80);
    const map=glowMap();
    this.clock={value:0};
    this.cam=new T.OrthographicCamera(-10,10,6,-6,.1,90);
    this.aspect=backdrop(scene,boss,this.clock);
    scene.fog=new T.FogExp2(boss.dark,.014);
    const sun=new T.DirectionalLight('#fff0df',2.02);
    sun.position.set(-6,9,8);
    const edge=new T.DirectionalLight(boss.color,2.44);edge.position.set(3,5,-4);
    scene.add(sun,edge,new T.HemisphereLight('#fff9f6','#c199a4',1.55));
    terrace(m,boss,map,this.clock);
    this.landscape=landscape(m,boss,randomStream(91),map);
    this.halo=sigil(scene,boss,this.clock);
    this.pads=[0,1,2].map(()=>makePad(m,map,boss));
    this.guardian=makeGuardian(m,map,boss);
    this.actor=makeFox(m);
    this.actor.setCoat(renderer.coat);this.actor.dress(renderer.scarf);
    this.actor.adorn(renderer.charm);
    this.shadow=new T.Mesh(new T.PlaneGeometry(3.02,3.196),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,color:'#06051c',opacity:.937
    }));
    this.shadow.rotation.x=-Math.PI/2;scene.add(this.shadow);
    this.fx=magic(m,map,boss);
    this.muzzle=new T.Vector3();this.core=new T.Vector3();this.previous=0;
    m.commit();
  }
  dispose(){disposeScene(this.scene);this.renderer.width=0;}
  draw(run,dt,enabled){
    const {canvas,gpu,quality}=this.renderer,w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(w!==this.width||h!==this.height){
      const density=Math.min(1.65,devicePixelRatio,Math.sqrt(1830000*quality/(w*h)));
      gpu.setSize(Math.round(w*density),Math.round(h*density),false);
      this.renderer.width=0;this.width=w;this.height=h;
    }
    const cam=this.cam,a=w/h,t=this.clock.value=enabled?run.time:1.2;
    const gap=Math.min(5.16,3.6*a);
    const short=h<470,small=a<.88;
    this.aspect.value=a;cam.left=-6*a;cam.right=6*a;cam.updateProjectionMatrix();
    const victory=run.sealed, hit=run.state==='retry'||run.state==='fallen';
    const impact=clamp(1-run.stateTime*1.88)*Number(['success','cleared','retry','fallen'].includes(run.state));
    const cast=run.state==='cast'?arc(run.progress):0;
    const counter=run.state==='counter'?arc(run.progress):0;
    const shake=enabled?impact*.105:0;
    cam.position.set(Math.cos(88*t)*shake,2.59+Math.sin(.298)*26+Math.sin(t*68)*shake,Math.cos(.298)*26);
    cam.rotation.x=-.298;
    const scale=Math.min(1.012,Math.max(.605,a*1.17))*(short?.87:1);
    const settle=enabled?clamp(1-run.time*1.58)**2:0;
    const root=this.guardian.root;
    root.position.set(0,3.776-(small?.338:0)-(short?.256:0)-1.76*settle,-3.08);
    root.scale.setScalar(scale);
    root.rotation.set(-.242,0,0);
    this.guardian.pose(t,run.x,enabled?counter:0,enabled&&!hit?impact:0,victory?clamp(run.stateTime*2):0);
    this.halo.position.set(0,root.position.y-.987,-6.93);
    this.halo.scale.setScalar(scale*(1+impact*.19));
    this.halo.material.uniforms.charge.value=cast+counter+impact;
    const meter=run.timed&&!run.assist?run.meter:.4;
    this.landscape(t,meter);
    this.pads.forEach(({base,draw},i)=>{
      base.scale.set(Math.min(1,gap*.245),1,Math.min(1,gap*.31));
      base.position.set((i-1)*gap,0,4.67);
      draw(t,i===run.index,run.spent(i),meter);
    });
    const moving=Math.abs(this.previous-run.x)>.0001;
    const direction=Math.sign(this.previous-run.x);
    this.previous=run.x;
    const fox=this.actor.fox;
    const retreat=run.state==='miss'?arc(run.progress)*.38:0;
    const leap=run.id==='wordwood'?0:run.id==='coast'?1.53:run.id==='sky'?1.164:.591;
    const jump=enabled?cast*leap+retreat+impact*(hit?.325:.12):0;
    const stride=enabled&&run.id==='frost'?cast*2:cast*.768;
    fox.position.set(run.x*gap,.328+jump,4.67-stride+(hit?impact*.483:0));
    const reveal=enabled?clamp(run.stateTime*1.56):1;
    if(victory){
      fox.position.x*=1-reveal;
      fox.position.z+=reveal*1.25;
    }
    const size=Math.min(1.04,Math.max(.677,a*1.29))*(short?.85:1)*(victory?1+.18*reveal:1);
    const yaw=moving?direction*1.571:cast?run.x*.47:run.x>0?2.04:-2.04;
    const beat=run.beatAt!=null?arc((run.time-run.beatAt)*3.3):0;
    this.actor.pose({vx:moving?242:0,strafe:0,vy:cast?-320*Math.cos(Math.PI*run.progress):0,
      grounded:jump<.09,dashTimer:0},t,dt,yaw,enabled,{
        race:true,finish:victory,joy:victory?.88:beat*.57,puzzled:hit?.76:0,
        sniff:run.id==='wordwood'?run.sniff:0,
        dig:run.id==='wordwood'&&cast?run.progress*.78:0,
        foxfire:cast||victory&&1,look:-run.x,guard:counter,power:cast,recoil:hit?impact:0
      });
    fox.scale.setScalar(size);
    this.shadow.position.set(fox.position.x,.318,fox.position.z);
    this.shadow.scale.setScalar(size*(1-jump*.33));
    this.core.copy(root.position);this.core.z+=1.6;
    this.muzzle.copy(fox.position);this.muzzle.y+=size*1.356;
    this.fx(run,this.muzzle,this.core,impact,t,enabled);
    gpu.render(this.scene,cam);
  }
}
