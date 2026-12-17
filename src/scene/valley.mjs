import { centre, DEPTH } from '../traverse.mjs';
import { group } from './models.mjs';

export const THEMES = {
  grove:{haze:'#4c488a',sun:'#cbdfff',sky:'#aaaaff',shadow:'#7773b1',sea:'#193162',grass:'#23616e',blade:'#152e51',tip:'#67ffc1',petal:'#ffe39c',leaf:['#704fa4','#ab60b9','#2f3978','#da78da'],evening:.6},
  frost:{climate:'frost',haze:'#779ac8',sun:'#cdeaff',sky:'#c2e3ff',shadow:'#8784be',sea:'#245aaa',grass:'#d5f7ff',blade:'#9fe1fc',tip:'#fff9ec',petal:'#ffffff',leaf:['#d6faff','#97ebfe','#8db5ff','#596ed0'],evening:.45},
  coast:{climate:'coast',haze:'#aceaf7',sun:'#fff1cc',sky:'#e8feff',shadow:'#a4bed8',sea:'#008fac',grass:'#ffdc9a',blade:'#d99955',tip:'#fff4ba',petal:'#fffecd',leaf:['#aeef64','#5ec77e','#209577','#307d61'],evening:0},
  festival:{climate:'festival',haze:'#62528e',sun:'#ffaf80',sky:'#bdb4ff',shadow:'#75599c',sea:'#341d59',grass:'#58507d',blade:'#382e55',tip:'#ffab7e',petal:'#ffc06c',leaf:['#ff8c75','#f04164','#9d3575','#6c2866'],evening:1},
  wordwood:{haze:'#c1e5f2',sun:'#fff1cc',sky:'#fff7ff',shadow:'#bdcdea',sea:'#1499be',grass:'#91c94a',blade:'#457926',tip:'#e1f876',petal:'#ffb6d6',leaf:['#ffe1e7','#ffafca','#ff93ba','#ea6897'],evening:0},
  workshop:{haze:'#ffe7bc',sun:'#ffdb91',sky:'#ffeed8',shadow:'#cec2dc',sea:'#217a85',grass:'#c8ab3b',blade:'#97672c',tip:'#ffeb7f',petal:'#ffe393',leaf:['#ffe87c','#ffc64c','#ff922e','#d15524'],evening:.38},
  sky:{haze:'#ffc7bc',sun:'#ffac80',sky:'#ffd5f7',shadow:'#9597d3',sea:'#5750a5',grass:'#757bb3',blade:'#42488c',tip:'#ffc4e9',petal:'#fff1bc',leaf:['#ffd4e1','#f686be','#d0436a','#93376e'],evening:.91}
};
const bark='#5a3738',scarlet='#e13717',night='#242540',gilt='#ffc859';

function pine(m,x,y,z,h){
  m.put('pillar',bark,x,y+h*.4,z,h*.09,h*.8,h*.09);
  for(let i=0;i<3;i++){
    const w=h*(.61-i*.112);
    m.put('cone',['#195953','#257557','#41965c'][i],x,y+h*(.39+i*.19),z,w,h*(.6-i*.07),w,0,i,0);
  }
}

export function floweringTree(m,x,y,z,size,palette,rand){
  const d=Math.sign(x-centre(-z)) || 1;
  const root=[x,y,z],b=[x+.32*d*size,y+1.6*size,z-.3],fork=[x-.1*d*size,y+2.9*size,z];
  m.branch(bark,root,b,size*.91);
  m.branch(bark,b,fork,size*.66);
  for(let i=0;i<7;i++){
    const angle=i*2.4, spread=i===6?.35:1.7+rand();
    const dx=Math.cos(angle)*spread*size,dz=Math.sin(angle)*spread*size;
    const X=x+dx, Y=y+((i===6?6.1:4.1)+rand()*1.2)*size,Z=z+dz;
    const joint=[x+dx*.66,Y-size*1.48,z+dz*.6];
    m.branch(bark,i%2?fork:b,joint,.35*size);
    m.branch('#734043',joint,[X,Y,Z],.24*size);
    m.branch(bark,joint,[X+size*rand(),Y-.44*size,Z+size*.44],.14*size);
    // Dark cores, sunlit outer clumps and flecks on the silhouette.
    m.put('bud',palette[2],X,Y-.28*size,Z,size*2.96,size*1.38,size*2.63,0,angle);
    for(let j=0;j<12;j++){
      const a=j*2.4,r=(.5+rand())*size;
      const yy=(rand()-.39)*size*1.45;
      const rad=(.86+rand()*.83)*size;
      m.put('bud',palette[yy<0?2:yy>.58*size?0:1],X+Math.cos(a)*r,Y+yy,Z+Math.sin(a)*r,rad,rad*.78,rad,rad*.2,a);
    }
    const key=Math.floor(-Z/30);
    if(!m.canopies.has(key))m.canopies.set(key,[]);
    for(let j=0;j<94;j++){
      const a=rand()*Math.PI*2;
      const v=rand()*2-1,r=Math.sqrt(1-v*v)*size*(1.53+rand()*.53);
      const sign=rand()<.22?1:-1;
      const c=v>.66?0:v>.12?(sign>0?0:1):v>-.6?2:3;
      m.canopies.get(key).push([X+r*Math.cos(a),Y+v*size*1.24,Z+r*Math.sin(a),(.79+rand()*.72)*size,palette[c]]);
    }
  }
}

export function lantern(m,x,y,z,s=1) {
  const stone='#435063';
  m.put('box',stone,x,y+.11*s,z,.7*s,.22*s,.7*s);
  m.put('pillar','#6b736e',x,y+.6*s,z,.34*s,s,.34*s);
  for(const h of [1.04,1.62])m.put('box',night,x,y+h*s,z,.67*s,.12*s,.67*s);
  m.put('box','!#ffdf83',x,y+1.32*s,z,.466*s,.48*s,.466*s);
  for(const side of [-1,1])for(const sign of [-1,1]){
    m.put('box',stone,x+side*s*.245,y+1.35*s,z+sign*s*.245,.07*s,.58*s,.07*s);
  }
  m.put('roof','#3e4855',x,y+1.8*s,z,.92*s,.32*s,.92*s);
  m.put('gem',gilt,x,y+2.07*s,z,.25*s,.36*s,.25*s);
}

export function pagoda(m,x,y,z,s,tiers){
  const put=(shape,color,dx,dy,dz,w,h,d)=>m.put(shape,color,x+dx*s,y+dy*s,z+dz*s,w*s,h*s,d*s);
  put('box','#51545d',0,.3,0,5.3,.65,5.3);
  for(let i=0;i<tiers;i++) {
    const w=4.6-.52*i, h=.68+i*2.35;
    put('box','#bc2917',0,h+.94,0,w,2,w);
    for(const sign of [-1,1]){
      put('box','#ffde99',0,h+1,sign*w*.505,w*.94,1.28,.08);
      put('box','#ffdf9c',sign*w*.505,h+1,0,.08,1.28,w*.94);
      for(let b=-3;b<=3;b++){
        put('box',scarlet,b*w/7,h+.87,sign*w*.52,.127,1.82,.125);
        put('box',scarlet,sign*w*.52,h+.87,b*w/7,.125,1.82,.127);
      }
    }
    put('box',gilt,0,h+1.7,0,w+1.5,.14,w+1.5);
    put('roof',night,0,h+2.17,0,w+1.98,.94,w+1.98);
    for(const sign of [-1,1]) for(const side of [-1,1]){
      put('gem',gilt,side*(w+1.98)*.47,h+1.61,sign*(w+1.98)*.47,.21,.57,.21);
    }
  }
  put('cone',gilt,0,tiers*2.35+2.13,0,.45,2,.45);
  for(let i=0;i<5;i++)put('orb',gilt,0,tiers*2.35+1.37+i*.255,0,.6-i*.07,.22,.6-i*.07);
}

function windmill(m,x,y,z,s){
  m.put('branch','#fff0c5',x,y+3*s,z,3.7*s,6*s,3.7*s);
  m.put('cone','#764036',x,y+6.5*s,z,4*s,2.6*s,4*s);
  const rotor=group(m.scene,x,y+5.32*s,z+1.59*s);
  rotor.scale.setScalar(s);
  for(let i=0;i<4;i++){
    const blade=group(rotor);
    blade.rotation.z=i*Math.PI*.5;
    m.part(blade,'box',bark,0,2,0,.135,4,.16);
    m.part(blade,'box','#ffecb9',.45,2.65,0,.81,2.62,.1);
    for(let j=0;j<6;j++)m.part(blade,'box',bark,.45,1.35+j*.5,.05,.86,.055,.065);
  }
  m.part(rotor,'pillar','#d75328',0,0,.11,.65,.47,.65,Math.PI/2);
  return rotor;
}

export function valley(m,world,theme,rand){
  const mills=[];
  // Mountain shoulders and terraced rice islands around the playable ridge.
  for(let i=0;i<49;i++){
    const side=i%2?-1:1, d=i*4-5;
    const x=centre(d)+side*(20+rand()*29), z=-d, s=5+rand()*11, y=rand()*6-4;
    m.put('rock','#507b82',x,y-7,z,s*1.64,15,s*1.6,0,i*.6);
    m.put('bud','#508c50',x,y-2,z,s*1.6,6,s*1.53,0,i);
    for(let j=0;j<6;j++)pine(m,x+(rand()-.5)*s,y-.3,z+(rand()-.5)*s,2+rand()*6);
  }
  for(let i=0;i<9;i++){
    const side=i%2?-1:1, d=22+i*18;
    const x=centre(d)+side*(13.8+rand()*4);
    for(let t=0;t<4;t++){
      const width=17-t*1.81;
      m.put('pillar','#4e725b',x,t-4.3,-d,width,1.18,width);
      m.put('pillar',t%2===0?theme.tip:theme.grass,x,t-3.76,-d,width+.05,.24,width+.05);
    }
    if(world.id==='workshop'&&i%3!==2) mills.push(windmill(m,x,-.55,-d,1.35));
    else pagoda(m,x,-.55,-d,1.05,i%3===1?1:4);
  }
  for(const p of world.platforms.filter(p=>p.type==='ground')){
    const start=p.x ? p.x/DEPTH : -10, end=(p.x+p.w)/DEPTH;
    for(let d=start;d<end;d+=1.25){
      const len=Math.min(1.25,end-d),z=-(d+len*.5), x=centre(-z);
      m.put('box','#4d5562',x,-2.69,z,9.9,5.2,len+.03);
      m.put('box',theme.blade,x,-.16,z,10.08,.31,len+.04);
      for(const sign of [-1,1]){
        m.put('rock','#5f6872',x+sign*4.92,-2.63,z,2+rand(),5.51,2.5,0,rand());
        m.put('rock',theme.grass,x+sign*4.82,-.21,z,2,.73,2.73,0,rand());
        if(rand()<.51) m.put('bud',rand()>.5?'#438547':'#69a833',x+sign*(3.91+rand()),.32,z,1.83,1.4,1.54);
        // Broken-up paving, small stones and daisy patches.
        for(let j=0;j<3;j++){
          const width=.13+rand()*.46;
          m.put('rock',rand()<.5?'#b3a886':'#d1b883',x+sign*(1.36+rand()*2.23),.01,z+rand()*.4,width,width*.35,width,0,rand()*5);
        }
        for(let j=0;j<10;j++){
          const fx=x+sign*(1.98+rand()*2.76),fz=z+(rand()-.5)*1.26;
          const height=rand()*.37+.21,v=.079+rand()*.15;
          const flower=rand()>.3?'#fffcdb':rand()>.5?'#ffae24':'#ff5b70';
          m.put('chip','#519137',fx,height*.48,fz,.04,height,.04);
          m.put('chip',flower,fx,height,fz,v*1.13,v*.57,v,-.62,rand()*.38);
          m.put('chip','!#ffce40',fx,height+.032,fz+.037,v*.52,v*.54,v*.52);
        }
      }
      const pathX=x+.17*Math.sin(z*2.2);
      for (let i=0;i<2;i++){
        const size=.61+rand()*.82;
        m.put('rock',['#d5c29b','#c5b088','#e8d5aa'][Math.floor(rand()*3)],pathX+(i?1:-1)*rand()*.91,.007,z+rand()*.5,size,.044,size*.74,0,rand()*3);
      }
    }
    for(let d=start+.6;d<end-.5;d+=3.14){
      for(const sign of [-1,1]){
        const x=centre(d)+sign*3.84;
        if(d<start+1||d+3.7>end ||rand()<.18) lantern(m,x,0,-d,.96);
        if(d+3.6>end||rand()<.38)continue;
        const nx=centre(d+3.14)+sign*3.84;
        for(const [px,pz] of [[x,-d],[nx,-d-3.14]]){
          m.put('box',scarlet,px,.55,pz,.18,1.1,.18);
          m.put('box',night,px,1.12,pz,.24,.11,.24);
          m.put('gem',gilt,px,1.25,pz,.166,.25,.166);
        }
        for(const h of [.34,.89])m.branch(scarlet,[x,h,-d],[nx,h,-d-3.14],.116,'box');
      }
    }
    // Gold markings at take-off edges signal the jump even at speed.
    if(end < 139)for(let i=-3;i<=3;i++){
      for(const s of [-1,1])m.put('box','!#ffda50',centre(end)+i*.79+s*.13,.041,-end+.45,.36,.028,.113,0,-s*.61);
    }
  }
  const positions=[[-1,5.2],[1,8.5],[-1,26.4],[1,36],[-1,47],[1,54],[-1,67],[1,72],[-1,85],[1,96],[-1,110],[1,122],[-1,132],[1,138]];
  for(const [side,d] of positions){
    const x=centre(d)+side*(d<10?6.64:6.28);
    m.put('rock','#396372',x,-2.8,-d,5,5.66,5,0,d);
    m.put('bud',theme.grass,x,-.46,-d,4.7,1.53,5.2,0,d);
    floweringTree(m,x,-.25,-d,.83+rand()*.14,theme.leaf,rand);
  }
  for(let i=0;i<35;i++){
    const d=13+rand()*155, side=rand()>.5?1:-1;
    m.put('rock','#396372',centre(d)+side*8,-3.4,-d,4.2,4,4,0,d);
    pine(m,centre(d)+side*8,-1.6,-d,4+rand()*4);
  }
  return mills;
}
