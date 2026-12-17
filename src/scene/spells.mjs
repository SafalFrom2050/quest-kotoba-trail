import * as T from '../../assets/vendor/three.mjs';
import { group } from './models.mjs';
import { at,glow,torii,glyphMap,sign } from './shrines.mjs';
import { centre, DEPTH, altitude } from '../traverse.mjs';
import { SPELLS,POWER_IDS } from '../powers.mjs';
import { coat } from './coat.mjs';

const tau=Math.PI*2;
const limit=x=>Math.min(1,Math.max(0,x));
const sides=[-1,1];

export function groveGates(model,world,map){
  const signs=world.platforms.map((island,i)=>{
    const info=SPELLS[POWER_IDS[i]];
    const [x,,z]=at(island.x+351,600);
    torii(model,x,z,1.04);
    const token=sign(model.scene,glyphMap(info.glyph),x,5.8,z+.96,1.67);
    for(const side of sides){
      glow(model.scene,map,info.color,x+side*3.11,3.93,z+.42,3.4,.76);
      for(let j=0;j<6;j++){
        const [bx,,bz]=at(island.x+30+j*89,600,side*4.48);
        model.put('pillar','#302752',bx,.37,bz,.26,.74,.26);
        model.put('gem','!'+info.color,bx,.86,bz,.27,.54,.27);
      }
    }
    return token;
  });
  // The overhead plaques face the camera. Fade them before the fox
  // jumps through so the next landing stays visible.
  return pos=>{
    for(const token of signs){
      token.material.opacity=limit((pos.z-token.position.z+.75)/2.5);
      token.visible=token.material.opacity>0;
    }
  };
}

// A rotating line drawing on the plane of the trail, with a different
// number of rays for each school. It also marks the last second of a cast.
function seal(parent){
  const mat=new T.ShaderMaterial({
    depthWrite:false,transparent:true,
    uniforms:{color:{value:new T.Color()},spin:{value:0},rays:{value:6},power:{value:0}},
    vertexShader:`
      varying vec2 point;
      void main(){point=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 point;
      uniform vec3 color;
      uniform float spin,rays,power;
      float line(float d,float w){return 1.-smoothstep(w,w+.007,abs(d));}
      void main(){
        float a=atan(point.y,point.x)+spin,r=length(point);
        float glyph=.47+.155*cos(a*rays);
        float star=line(r-glyph,.007)+line(r-.68,.009)+line(r-.78,.004);
        float teeth=line(r-.747,.016)*step(.52,cos(a*48.));
        float beads=length(vec2(fract(a*rays/6.283185+.5)-.5,r-.806));
        float edge=line(beads-.037,.009)+.43*exp(-19.*abs(r-.72));
        gl_FragColor=vec4(mix(color,vec3(1.),star*.36),min(1.,star+edge+teeth)*power);
        #include <colorspace_fragment>
      }`
  });
  const ring=new T.Mesh(new T.PlaneGeometry(5.24,5.24),mat);
  ring.rotation.x=-Math.PI/2;
  parent.add(ring);return ring;
}

function bubble(parent){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`varying vec3 n; varying vec3 sight; varying vec3 p;
      void main(){
        p=position;
        n=normalMatrix*normal;
        vec4 eye=modelViewMatrix*vec4(p,1.);
        sight=-eye.xyz;gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec3 n; varying vec3 sight; varying vec3 p; uniform float time;
      void main(){
        vec3 normal=normalize(n);
        float rim=pow(1.-clamp(dot(normal,normalize(sight)),0.,1.),1.64);
        float band=sin(p.y*12.+p.x*3.+sin(time*2.3+p.z*8.)+time);
        float shine=smoothstep(.955,.998,dot(normal,normalize(vec3(-.6,.72,.41))));
        vec3 col=mix(vec3(.045,.56,1.),vec3(.13,1.,.86),.5+.5*band);
        col=mix(col,vec3(1.),smoothstep(.44,.94,rim)+shine);
        gl_FragColor=vec4(col,min(.98,.055+rim*1.306+shine*.78));
        #include <colorspace_fragment>
      }`
  });
  const film=new T.Mesh(new T.SphereGeometry(1,48,32),material);
  film.renderOrder=3;parent.add(film);return film;
}

// Each primary feather follows a curved shaft. The wrist follows the
// shoulder with a phase delay so the wing folds from the inside out.
function flight(model,body,map){
  const rig=group(body,0,1.044,-.16),joints=[];
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const ivory=new T.Color('#ffe5de'),pink=new T.Color('#f0297d'),tip=new T.Color('#ffbc50');
  const plume=coat([[0,0,0,.028],[.22,.106,0,.092,.045],[.65,.135,0,.155,.066],
    [1.05,.085,0,.154,.062],[1.462,.04,0,.102,.045],[1.83,.14,0,.005]],
    {sections:10,tint:(_,u)=>ivory.clone().lerp(pink,limit((u-.55)*2.45)).lerp(tip,limit((u-.84)*6))});
  for(const side of sides){
    const arm=group(rig,side*.172,0,0);
    arm.scale.x=side;
    const wrist=group(arm,.811,.37,.026);
    model.part(arm,'bud','#e7616b',.397,.188,0,1.176,.242,.406,0,0,.46);
    for(let i=0;i<9;i++){
      const primary=i<5;
      const length=primary?1.02-i*.052:1.085-(i-5)*.104;
      model.part(primary?wrist:arm,plume,material,primary?0:.658-(i-5)*.143,primary?0:.28-i*.018,.026*i,
        length,1.34,1.73,0,-.15-i*.131,.367-i*.104);
    }
    for(let i=0;i<6;i++){
      model.part(arm,'bud',i%2?'#ffe5b1':'#fffaf0',.431+i*.116,.149+i*.06,.215,.28,.27,1.08,0,i*.116,.22);
    }
    glow(wrist,map,'#ff97a6',.382,.18,.437,1.72,.32);
    joints.push({arm,wrist,side});
  }
  return (t,power,spread)=>{
    rig.visible=power>0;
    if(!power)return;
    rig.scale.setScalar(power*(.57+.43*spread));
    for(const {arm,wrist,side} of joints){
      arm.rotation.y=-side*(1-spread)*.86;
      arm.rotation.z=.19+spread*Math.sin(t*6.4)*.339;
      wrist.rotation.z=-.098+spread*Math.sin(t*6.4-.95)*.358;
      wrist.rotation.y=.128*Math.cos(t*6.4)-.35*(1-spread);
    }
  };
}

function clockwork(m,root){
  const dial=group(root);
  const hoop=new T.TorusGeometry(1.58,.044,8,56);
  m.part(dial,hoop,'!#ffe98b',0,0,0,1,1,1);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    m.part(dial,'box',i%2?'#c87128':'!#fff5ac',Math.sin(a)*1.53,Math.cos(a)*1.53,0,.111,i%2?.151:.348,.127,0,0,-a);
  }
  const hand=group(dial);
  m.part(hand,'gem','!#ffdd77',0,.67,.026,.164,1.32,.098);
  m.part(hand,'gem','!#fff0ae',.368,.32,.024,.153,1.054,.094,0,0,-.867);
  return (t,age)=>{
    dial.rotation.z=t*.175;
    hand.rotation.z=-t*.175-Math.min(age,.48)*12;
  };
}

function icePath(m){
  const road=group(m.scene);
  const tiles=[];
  for(let i=0;i<19;i++){
    const tile=group(road);
    m.part(tile,'box',i%2?'#89e7f8':'#63cdea',0,-.122,0,7.475,.238,1.008);
    m.part(tile,'box','!#c2ffff',0,-.006,.446,7.41,.017,.032);
    for(const s of sides){
      m.part(tile,'gem','!#efffff',s*3.65,.071,0,.183,.243,1.04);
      if(i%2===0)m.part(tile,'gem','#37adfc',s*3.665,.328,.083,.296,1.12,.39,0,0,-s*.32);
    }
    tiles.push(tile);
  }
  return (m,t)=>{
    road.visible=m.active==='frost';
    if(!road.visible)return;
    const start=Math.floor(m.ice.x/DEPTH);
    tiles.forEach((tile,i)=>{
      const d=start+i+.5;
      tile.position.set(centre(d),altitude(m.ice.y),-d);
      tile.scale.y=m.remaining<1?.82+.18*Math.cos(t*15):1;
    });
  };
}

// Batch the wind, collected sparks, bubbles, clock fragments and bolts.
function fragments(model){
  const batch=new T.InstancedMesh(model.geometry.gem,new T.MeshBasicMaterial(),292);
  batch.frustumCulled=false;
  model.scene.add(batch);
  const tmp=new T.Object3D(),tint=new T.Color();
  const point=(x,y,z,w,h,d,c,a=0)=>{
    if(batch.count>=292)return;
    tmp.position.set(x,y,z);tmp.scale.set(w,h,d);
    tmp.rotation.set(0,a*.53,a);tmp.updateMatrix();
    batch.setMatrixAt(batch.count,tmp.matrix);batch.setColorAt(batch.count++,tint.set(c));
  };
  function bolt(x,y,z,t,kind){
    for(let i=0;i<60;i++){
      const a=i*.13;
      const u=Math.sin(i*.79+t*25)*.23+Math.cos(i*.31-t*9)*.29;
      point(x+u,y+a,z,.135,.297,.178,i%3?kind:'#fffce5',Math.cos(i*.8+t*25)*-.79);
    }
  }
  return (magic,pos,t,enabled)=>{
    batch.count=0;
    const id=magic.active;
    if(!enabled||!id)return;
    const color=SPELLS[id].color;
    if(id==='festival'){
      bolt(pos.x,pos.y+.9,pos.z,t,'#fff057');
      for(const b of magic.bolts)bolt(...at(b.x,b.y,b.lane),t,'#ffbc27');
    }
    for(const pull of magic.pulls){
      const u=pull.life/.43;
      const [x,y,z]=at(pull.x,pull.y,pull.lane);
      point(pos.x+(x-pos.x)*u,pos.y+.81+(y-pos.y)*u+Math.sin(u*Math.PI),pos.z+(z-pos.z)*u,.257,.396,.205,'#ffdd52',u*8);
    }
    const wind=id==='wordwood';
    const count=wind?94:40;
    for(let i=0;i<count;i++){
      const k=(i*.618+t*(wind?.455:.326))%1;
      const a=i*2.399+t*(wind?5.7:1.77);
      const r=wind?1.07+k*k*2.78:1.153+.403*Math.cos(a+i);
      const size=(wind?.162:.108)*Math.sin(k*Math.PI);
      const x=pos.x+Math.cos(a)*r,y=pos.y+k*(wind?3.94:2.74),z=pos.z+Math.sin(a)*r;
      point(x,y,z,size,size*(wind?2.59:1.73),size*.728,i%4?color:'#fff7bd',a+t*2);
    }
    batch.instanceMatrix.needsUpdate=true;
    if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
  };
}

export function trailsMagic(model,actor,map){
  const root=group(model.scene);
  const circle=seal(root),cloud=glow(root,map,'#ffffff',0,1.1,0,4.5,.6);
  const dust=fragments(model);
  let wings,film,road,dial;
  return (engine,t)=>{
    const m=engine.magic,id=m.active,pos=actor.fox.position;
    const enabled=engine.effects;
    root.visible=!!id;
    if(id==='sky'&&!wings)wings=flight(model,actor.body,map);
    if(id==='frost'&&!road)road=icePath(model);
    if(id==='coast'&&!film)film=bubble(root);
    if(id==='workshop'&&!dial){
      const groupFace=group(root,0,1.172,-.495);
      dial={groupFace,turn:clockwork(model,groupFace)};
    }
    const bloom=enabled?Math.min(limit(m.age*4.6),limit(m.remaining*3.5)):1;
    wings?.(t,id==='sky'?bloom:0,enabled?actor.wingSpread:1);
    road?.(m,t);
    dust(m,pos,t,enabled);
    if(!id)return;
    const info=SPELLS[id];
    root.position.copy(pos);root.position.y+=.06;
    const uniforms=circle.material.uniforms;
    uniforms.color.value.set(info.color);
    uniforms.spin.value=t*(id==='festival'?2.6:.65);
    uniforms.rays.value={wordwood:5,workshop:12,sky:4,frost:6,coast:7,festival:8}[id];
    uniforms.power.value=enabled?bloom*(.78+.2*Math.sin(t*(m.remaining<1?21:3))):.85;
    cloud.visible=enabled;
    cloud.material.color.set(info.color);
    cloud.material.opacity=.115+.094*bloom;
    if(film){
      film.visible=id==='coast';
      film.position.y=1.055;
      film.scale.setScalar(1.847*bloom*(1+.015*Math.cos(t*4.77)));
      film.material.uniforms.time.value=t;
    }
    if(dial){
      dial.groupFace.visible=id==='workshop';
      dial.groupFace.scale.setScalar(bloom);
      dial.turn(t,enabled?m.age:1);
    }
  };
}
