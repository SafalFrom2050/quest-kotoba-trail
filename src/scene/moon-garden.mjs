import * as T from '../../assets/vendor/three.mjs';
import { floweringTree, lantern, pagoda } from './valley.mjs';
import { glow } from './shrines.mjs';
import { canopy } from './canopy.mjs';

const noise=`
  float hash(vec2 p){
    vec3 h=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
    h+=dot(h,h.yzx+33.33);
    return fract((h.x+h.y)*h.z);
  }
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
`;

// The clouds, crater shadows and glints have independent drift rates. The
// sky is drawn at infinity while the mountains and shoreline move in parallax.
function night(scene,clock){
  const aspect={value:1};
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{time:clock,aspect},depthWrite:false,
    vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:noise+`
      varying vec2 v;
      uniform float time,aspect;
      void main(){
        vec2 pos=(v-.5)*vec2(aspect,1.);
        vec3 dusk=mix(vec3(.66,.26,.39),vec3(.106,.111,.42),smoothstep(.39,.68,v.y));
        vec3 col=mix(dusk,vec3(.006,.013,.086),smoothstep(.6,1.,v.y));
        vec2 star=pos*87.;
        float twinkle=hash(floor(star));
        col+=smoothstep(.888,1.,twinkle)*(1.-smoothstep(.02,.128,length(fract(star)-.5)))*
          (.6+.39*sin(time*1.6+twinkle*381.));
        vec2 p=pos-vec2(aspect*mix(.22,.176,smoothstep(.6,1.4,aspect)),.287);
        float r=length(p);
        float mist=noise(vec2(pos.x*6.+time*.031,pos.y*29.))*.62+
          noise(vec2(pos.x*13.+time*.039,pos.y*68.))*.38;
        float crater=noise(p*38.)*.6+noise(p*81.)*.4;
        col+=vec3(.45,.38,.31)*exp(-r*9.);
        col+=vec3(.26,.176,.12)*exp(-abs(r-.082)*54.);
        col=mix(col,vec3(1.,.876,.587)+.32*crater,1.-smoothstep(.080,.082,r));
        col+=vec3(.66,.31,.29)*smoothstep(.45,.89,mist)*exp(-9.*abs(pos.y-.15));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.frustumCulled=false;sky.renderOrder=-5;
  scene.add(sky);
  return aspect;
}

function lagoon(scene,clock){
  const water=new T.Mesh(new T.PlaneGeometry(170,125),new T.ShaderMaterial({
    uniforms:{time:clock},
    vertexShader:`
      varying vec3 world;
      void main(){world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}
    `,
    fragmentShader:noise+`
      varying vec3 world;uniform float time;
      void main(){
        vec2 p=world.xz;
        float swell=noise(p*vec2(.55,3.)+vec2(.2,.36)*time);
        float w=noise(p*vec2(.96,11.)+vec2(.36,-.74)*time+swell*1.65);
        float d=clamp(-p.y*.032,0.,1.);
        vec3 deep=mix(vec3(.006,.029,.104),vec3(.157,.256,.59),d);
        float shine=pow(w,6.)*(.55+swell);
        float lit=exp(-.47*abs(p.x+.29*p.y-4.+swell*2.));
        vec3 col=deep+vec3(.015,.13,.22)*w*w+vec3(1.,.61,.4)*(lit*(shine*2.+.11)+.11*shine);
        col+=vec3(.13,.58,.67)*shine;
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2;
  water.position.set(0,-1.12,-23);
  scene.add(water);
}

export function garden(m,rng,map,clock){
  const aspect=night(m.scene,clock);
  lagoon(m.scene,clock);
  const put=m.put.bind(m);
  const palette=['#fda3c5','#d465a5','#b13c88','#79356c'];
  // A warm village at the foot of overlapping blue ridges.
  for(let j=0;j<33;j++){
    const x=j*3.48-56,z=-44-rng()*12;
    const h=8+rng()*10;
    put('rock','#36548a',x,-2,z,18,h,16,.18,rng());
    put('cone','#192955',x,-1,z+8,13,h*.68,9,.04,rng());
  }
  for(const s of [-1,1]){
    const x=s*(s<0?10:14);
    put('rock','#1b3051',x,-1.6,-21,17,4.4,12);
    pagoda(m,x,.27,-21,s<0?1.06:.72,s<0?5:4);
    for(let i=0;i<17;i++){
      const u=s*(i*1.65+.47),z=-29+rng()*3;
      put('rock','#142445',u,-1.1,z,5,2,5);
      put('box','#321e46',u,.61,z,2.8,1.52,2.2);
      put('roof','#171937',u,1.57,z,3.29,1.08,3.79);
      for(let j=-2;j<=2;j++)put('box','!#ffd481',u+j*.5,.76,z+1.13,.32,.66,.05);
      if(i%3===2)floweringTree(m,u,-.5,z+4,.7,palette,rng);
    }
    for(const [u,z,h] of [[12,-5,1.26],[16,-8,1.27],[23,-13,1.72],[7,-18,.64]]){
      put('rock','#1d3a57',s*u,-1.23,z,6,2.94,5);
      floweringTree(m,s*u,0,z,h,palette,rng);
      lantern(m,s*(u-1.54),-.33,z+.9,.72);
      glow(m.scene,map,'#ffae47',s*(u-1.54),.66,z+1,2.1);
    }
    // Lotus leaves and luminous petals in front of the bridge.
    for(let i=0;i<49;i++){
      const x=s*(rng()*15+.78),z=2.4+rng()*6;
      const a=rng()*.55+.53;
      put('bud','#207569',x,-1.066,z,a,.066,a,0,rng()*6);
      if(i%4)continue;
      for(let j=0;j<7;j++){
        const angle=j*6.28/7;
        put('bud',j%2?'!#ff96be':'!#ffdaec',x+.135*Math.sin(angle),-.986,z+.135*Math.cos(angle),.169,.254,.115,.74,angle);
      }
      glow(m.scene,map,'#ff93cc',x,-.96,z,.81);
    }
  }
  for(let i=0;i<80;i++){
    const x=(rng()-.5)*53,y=rng()*13+1.28,z=-27+22*rng();
    const a=rng()*.22+.11;
    put('box',i%4?'!#ffb557':'!#ff7561',x,y,z,a,1.31*a,a,.1,rng(),-.16);
    put('box','#881e38',x,y-.67*a,z,a,.16*a,a,0,0,-.16);
    glow(m.scene,map,'#ff9133',x,y,z,a*6.51,.68);
  }
  canopy(m,rng,clock);
  return aspect;
}

// The same bend is sampled by the deck, the feet and the landing markers.
export const pathZ=x=>-.018*x*x;
export function walkway(m,map){
  const put=m.put.bind(m);
  const scarlet='#b32e24',wood='#572439',ink='#241b3c',brass='#f29940';
  for(let j=-32;j<=32;j++){
    const x=.53*j,z=pathZ(x),rot=Math.atan(.036*x);
    const rail=z-1.26;
    put('box',['#b36d52','#d18a5c','#c27657','#dc955d'][(j+32)%4],x,-.086,z,.524*Math.sqrt(1+.036*.036*x*x),.165,2.72,0,rot);
    for(const s of [-1,1]){
      put('box',wood,x,-.32,z+s*1.28,.68,.42,.24,0,rot);
      put('box',brass,x,-.157,z+s*1.38,.68,.045,.11,0,rot);
      put('pillar',brass,x,.007,z+s*1.08,.063,.018,.063);
    }
    for(const h of [.29,.81,.92])put('box',h===.92?ink:scarlet,x,h,rail,.69,.113,.175,0,rot);
    if(j%3===0){
      put('pillar',scarlet,x,-.17,rail,.183,2.43,.183);
      put('pillar',brass,x,1.01,rail,.24,.13,.24);
      put('orb',brass,x,1.144,rail,.216,.242,.216);
      put('box',scarlet,x,-.718,z+1.205,.22,1.24,.22);
      put('pillar',ink,x,-.13,z+1.21,.298,.48,.298);
      put('pillar',brass,x,.104,z+1.21,.312,.071,.312);
      if(j%6===0){
        put('orb','!#ffcc61',x,.23,z+1.21,.198,.22,.198);
        glow(m.scene,map,'#ffa343',x,.303,z+1.28,1.22,.68);
      }
    }
  }
}
