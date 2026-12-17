import * as T from '../../assets/vendor/three.mjs';
import { Models, group, randomStream } from './models.mjs';
import { makeFox } from './fox.mjs';
import { garden, walkway, pathZ } from './moon-garden.mjs';
import { glow, glowMap } from './shrines.mjs';
import { driftingPetals } from './shaders.mjs';
import { GAP } from '../lantern-run.mjs';
import { clamp } from '../physics.mjs';

const colors=['#ff703e','#45eddc','#ff89bb','#ffb12d','#aa8bff'];
const smooth=x=>x*x*(3-2*x);

function paperLamp(m,map,i){
  const root=group(m.scene),shade=group(root);
  const brass='!#ffbf50',ink='#3a192b';
  const shape=[];
  for(let j=0;j<=48;j++){
    const v=j/24-1;
    shape.push(new T.Vector2(.5-.192*Math.pow(v,4)+.006*Math.cos(j*Math.PI*.5),v*.5));
  }
  // Warm paper diffuses the light. Its ribs cast fine bands across the sides.
  const silk=new T.ShaderMaterial({
    uniforms:{tint:{value:new T.Color(colors[i])},flare:{value:0}},
    vertexShader:`varying vec3 p;void main(){
      p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
      varying vec3 p;uniform vec3 tint;uniform float flare;
      void main(){
        float side=pow(abs(p.x)*2.,3.);
        float rim=smoothstep(.14,.51,abs(p.y));
        float rib=pow(.5+.5*cos(p.y*75.3982),9.);
        vec3 col=mix(vec3(1.,.915,.684),tint,clamp(.13+side*1.06+rim*.91,0.,1.));
        col*=1.-(side+rim)*.23-rib*(.034+rim*.16+side*.125);
        col+=vec3(.27,.21,.055)*flare;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  m.part(shade,new T.LatheGeometry(shape,42),silk,0,0,0,1,1,1);
  for(const s of [-1,1]){
    m.part(shade,'pillar',ink,0,s*.512,0,.687,.083,.74);
    m.part(shade,'pillar',brass,0,s*.478,0,.735,.024,.782);
    m.part(shade,'pillar',brass,0,s*.563,0,.33,.031,.415);
  }
  const halo=glow(root,map,colors[i],0,0,-.6,7,.61);
  const loop=m.part(root,new T.TorusGeometry(.205,.034,6,18),brass,0,1.09,0,1,1,1);
  const knot=group(root);
  m.part(knot,'gem',brass,0,-.146,0,.311,.4,.3);
  m.part(knot,'cone','!#ff6641',0,-.373,0,.189,.346,.201);
  m.part(knot,'orb','!#fffbc2',0,-.165,.106,.104,.101,.09);
  const pad=group(m.scene);
  const ring=m.part(pad,new T.TorusGeometry(.87,.027,6,56),brass,0,.045,0,1,1,1,-Math.PI/2);
  const ray=glow(pad,map,colors[i],0,.15,0,2.4,.56);
  for(let j=0;j<8;j++)m.part(pad,'gem','!#fff9c6',Math.cos(.7854*j)*.69,.055,Math.sin(.7854*j)*.69,.09,.08,.135,0,-.7854*j);
  return {root,pad,draw(width,height,t,focus,clue){
    shade.scale.set(width,height,1.32);
    loop.position.y=.59*height;
    knot.position.y=-.565*height;
    knot.rotation.z=.24*Math.sin(2.9*t+i);
    silk.uniforms.flare.value=clue?1:focus?.56:0;
    halo.scale.setScalar(width*1.94);
    halo.material.opacity=(clue?1:focus?.84:.56)+.075*Math.sin(3*t+i);
    pad.rotation.y=.74*t;
    ring.visible=!!(clue||focus);
    ray.material.opacity=focus?.87:.28;
  }};
}

function sparks(model){
  const stars=new T.InstancedMesh(model.geometry.gem,new T.MeshBasicMaterial(),480);
  model.scene.add(stars);stars.frustumCulled=false;
  const v=new T.Object3D(),col=new T.Color();
  const dot=(x,y,z,s,a,color)=>{
    v.position.set(x,y,z);v.scale.set(s,s*2.4,s);v.rotation.set(.24,0,a);
    v.updateMatrix();stars.setMatrixAt(stars.count,v.matrix);
    stars.setColorAt(stars.count++,col.set(color));
  };
  return (run,lamps,t,fx,actor)=>{
    stars.count=0;
    if(!fx)return;
    for(const [i,node] of run.nodes.entries()){
      const {x,y,z}=lamps[i].root.position;
      if(node.caught===null){
        for(let k=0;k<9;k++){
          const u=(t*.53+k*.226)%1;
          const a=k*2.4+t*.92;
          dot(x+Math.cos(a)*1.03,y*(.13+.68*u),z+.87*Math.sin(a),
            .046*Math.sin(u*Math.PI),0,k%2?colors[i]:'#fff8ac');
        }
      }else{
        const p=(run.age-node.caught)*1.31;
        if(p>=1)continue;
        for(let k=0;k<70;k++){
          const a=2.4*k,d=3.8*(1-(1-p)**2)*(.67+.32*Math.cos(k*4));
          dot(x+Math.cos(a)*d,node.height+Math.sin(a)*d-p*p*2,z+d*Math.sin(k*2)*.67,
            .104*(1-p),a+p*4,k%3?colors[i]:'#ffff93');
        }
      }
    }
    if(run.y||Math.abs(run.vx)>.4)for(let i=0;i<32;i++){
      const f=(t*2.4+i*.618)%1;
      dot(actor.x-run.vx*f*.18,.162+actor.y*(1-f)+Math.sin(f*3.1)*.4,actor.z+.31*Math.sin(i*2.38),
        (1-f)*.086,i,i%3?'#fff68c':'#5afee6');
    }
    if(run.landed)for(let i=0;i<68;i++){
      const f=(t*.52+i*.243)%1,a=t*3.54+i*2.4;
      dot(actor.x+Math.cos(a)*1.55,f*2.64,actor.z+Math.sin(a)*1.28,.052*Math.sin(f*3.14),a,i%2?'#89ffea':'#ffe99c');
    }
    stars.instanceMatrix.needsUpdate=true;
    if(stars.instanceColor)stars.instanceColor.needsUpdate=true;
  };
}

export class LanternStage {
  constructor(renderer){
    this.renderer=renderer;
    const scene=this.scene=new T.Scene();
    const m=new Models(scene),map=glowMap(),rng=randomStream(927);
    this.clock={value:0};
    scene.fog=new T.FogExp2('#5755a3',.017);
    this.cam=new T.PerspectiveCamera(34,1,.1,115);
    const key=new T.DirectionalLight('#ffe0b0',2.24);
    key.position.set(-4,8,8);key.castShadow=true;
    Object.assign(key.shadow.camera,{left:-17,right:17,top:13,bottom:-10,near:.2,far:39});
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.mapSize.set(1536,1024);key.shadow.normalBias=.029;key.shadow.bias=-.0003;
    const edge=new T.DirectionalLight('#78ceff',2.5);
    edge.position.set(5,5,-7);
    scene.add(key,edge,new T.HemisphereLight('#ebd6ff','#9b7498',1.21));
    this.aspect=garden(m,rng,map,this.clock);
    walkway(m,map);
    this.lamps=colors.map((_,i)=>paperLamp(m,map,i));
    this.fox=makeFox(m);
    this.petals=driftingPetals(scene,{petal:'#ffade8'},rng,this.clock);
    this.sparks=sparks(m);
    this.shadow=new T.Mesh(new T.PlaneGeometry(3.61,1.82),new T.MeshBasicMaterial({
      map,transparent:true,depthWrite:false,color:'#180c24'
    }));
    this.shadow.rotation.x=-Math.PI/2;scene.add(this.shadow);
    this.sign=new T.Vector3();
    m.commit();
  }
  reset(){
    this.fox.dress(this.renderer.scarf);
    this.fox.setCoat(this.renderer.coat);
    this.fox.adorn(this.renderer.charm);
    this.follow=0;
    this.dirty=true;
  }
  draw(run,dt,labels,clue,enabled){
    const {canvas,gpu,quality}=this.renderer;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(this.width!==w||this.height!==h){
      this.width=w;this.height=h;this.dirty=true;
      const ratio=Math.min(devicePixelRatio,1.65,Math.sqrt(1950000*quality/(w*h)));
      gpu.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
      this.renderer.width=0;
    }
    const t=this.clock.value=enabled?run.age:1.07;
    const a=this.aspect.value=w/h,cam=this.cam;
    const count=run.nodes.length;
    const narrow=clamp((1.25-a)/.8,0,1);
    const span=10.95+4.7*narrow;
    const sx=Math.min(1.19,span*a/(Math.max(count,2.6)*GAP));
    const x=run.x*sx,z=pathZ(x);
    const moving=Math.abs(run.vx)/10.8;
    const after=run.landed?run.age-run.landed:0;
    const zoom=enabled?smooth(clamp(after*1.02,0,1)):0;
    this.follow+=(x-this.follow)*(1-Math.exp(-dt*6));
    const cx=enabled?this.follow*(.061+.939*zoom):0;
    cam.aspect=a;
    const close=10.75+narrow;
    const height=close*Math.tan(.118+Math.atan(.232*span/20));
    cam.position.set(cx,(span*.225+3.61)*(1-zoom)+height*zoom,20+zoom*(z+close-20));
    cam.rotation.set(-.174+.056*zoom,0,0);
    cam.fov=2*Math.atan(span/40)*180/Math.PI;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const finish=!!run.landed;
    const light=run.taken.length?run.age-run.nodes[run.taken.at(-1)].caught:10;
    const happy=finish?.73+.16*Math.sin(t*6.12):clamp(1-light*1.7,0,1);
    const miss=run.missed?clamp(1-(run.age-run.missed.time)*.89,0,1):0;
    const scale=1.03-.12*narrow;
    const actor=this.fox.fox;
    actor.position.set(x,run.y,z);
    const dir=run.facing;
    this.fox.pose({vx:run.vx*22.41,vy:-run.vy*47,strafe:0,grounded:run.y===0},t,dt,
      -dir*(1.97-.36*moving),enabled,{
        race:true,hunt:true,finish,joy:happy,puzzled:miss,look:dir,crouch:run.queued?.71:0,
        toss:enabled&&finish?clamp(after*1.16,0,1):0
      });
    actor.scale.setScalar(scale);
    this.shadow.position.set(x,.031,z);
    this.shadow.material.opacity=.85-run.y*.26;
    this.petals.visible=enabled;
    const aim=run.target??(Math.abs(run.x-run.nodes[run.nearest].x)<1.18?run.nearest:-1);
    for(const [i,lamp] of this.lamps.entries()){
      const n=run.nodes[i];
      if(!n){lamp.pad.visible=lamp.root.visible=false;continue;}
      const label=labels[i],collected=n.caught!==null;
      const lift=collected?clamp((run.age-n.caught)*1.52,0,1):0;
      const u=n.x*sx,depth=pathZ(u);
      lamp.root.visible=!collected||enabled&&lift<1;
      lamp.pad.visible=!collected;
      lamp.pad.position.set(u,0,depth);
      lamp.pad.scale.setScalar(Math.min(1,sx*1.84));
      lamp.root.position.set(u,n.height+.088*Math.sin(t*2+i*2)+lift*4.4,depth-.084);
      lamp.root.scale.setScalar(1-lift);
      const hit=run.missed?.index===i?miss:0;
      lamp.root.rotation.z=enabled?.022*Math.sin(t*2+i)+hit*.18*Math.sin(t*15):0;
      const width=GAP*sx*.76,height=1.59+.57*narrow;
      lamp.draw(width,height,t,i===aim,i===clue);
      if(collected)continue;
      // Keep the hit area steady as the paper and its lettering bob.
      // Each tap still projects onto the same physical lantern.
      this.sign.set(u,n.height,depth-.084).project(cam);
      const y=Math.round((1-this.sign.y)*h/2);
      label.style.left=Math.round((1+this.sign.x)*w/2)+'px';
      label.style.top=y+'px';
      this.sign.copy(lamp.root.position).project(cam);
      label.style.setProperty('--bob',((1-this.sign.y)*h/2-y)+'px');
      label.classList.toggle('targeted',aim===i);
      if(this.dirty){
        const px=width*w*cam.projectionMatrix.elements[0]*.5/(20-depth);
        const len=Array.from(label.textContent).length;
        const rows=len>8?3:len>3&&px/len<24?2:1;
        label.style.width=px+'px';
        label.style.height=Math.max(44,height*h/span)+'px';
        label.style.fontSize=Math.max(11,Math.min(38,px*.843/Math.ceil(len/rows),height*h/span*.685/rows))+'px';
      }
    }
    this.dirty=false;
    this.sparks(run,this.lamps,t,enabled,actor.position);
    gpu.render(this.scene,cam);
  }
}
