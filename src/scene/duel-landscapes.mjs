import { group } from './models.mjs';
import { glow } from './shrines.mjs';
import { pagoda } from './valley.mjs';

const tau=2*Math.PI;
const sides=[-1,1];

// Layer silhouettes behind the seal. Keep the centre clear so that each
// guardian's shape and its reactions are legible on a narrow screen too.
export function landscape(m,boss,rng,map){
  const id=boss.id,anim=[];
  for(const side of sides){
    if(id==='wordwood'){
      for(let i=0;i<20;i++){
        const x=side*(4.72+rng()*15),z=-6-rng()*4;
        const c=['#164542','#215a4c','#123441'][i%3];
        const slope=(rng()-.5)*.46,w=.19+.22*rng();
        m.branch(c,[x,-4,z],[x+slope*14,10,z],w,'pillar');
        for(let j=0;j<5;j++){
          const h=j*1.83-rng(),u=x+slope*(h+4);
          m.put('pillar','#326c51',u,h,z,w*1.13,.098,w*1.13,0,0,-slope);
          if(j%2!==0)continue;
          const sign=i%2===0?-1:1;
          m.branch('#214c48',[u,h,z],[u+sign*.81,h+.52,z],.044);
          for(let k=-1;k<=1;k++)m.put('bud',i%3?'#308067':'#76ac5a',u+sign*(1+.18*k),h+.43+k*.267,z,.98,.207,.24,0,0,sign*(k*.67-.26));
        }
      }
      for(let i=0;i<15;i++)m.put('bud',i%2?'#245a42':'#418147',side*(4+rng()*12),-.6+rng(),-4-rng(),3,1.68,2);
    }else if(id==='workshop'){
      for(let j=0;j<3;j++){
        const g=group(m.scene,side*(6.66+3.2*j),.65+(j%2)*3.39,-8.57-j);
        const brass=j===1?'#9a673b':'#794657';
        g.scale.setScalar(j===1?1.7:2.6);
        m.part(g,'torus',brass,0,0,0,1,1,2.6);
        m.part(g,'torus','#efab6a',0,0,-.05,.84,.84,1);
        m.part(g,'pillar','#6d3954',0,0,0,.61,.45,.61,Math.PI/2);
        m.part(g,'pillar','#f9b052',0,0,.211,.42,.13,.42,Math.PI/2);
        for(let k=0;k<20;k++){
          const a=k*tau/20;
          m.part(g,'box',brass,Math.cos(a)*1.043,Math.sin(a)*1.043,0,.14,.132,.23,0,0,a);
          if(k<4)m.part(g,'box',brass,0,0,-.105,1.981,.053,.19,0,0,k*Math.PI/4);
        }
        anim.push(t=>g.rotation.z=(j%2?-1:1)*side*t*.133);
      }
    }else if(id==='sky'){
      for(let i=0;i<7;i++){
        const x=side*(4.89+rng()*11),h=rng()*4,z=-8-rng()*2.4;
        for(let j=-2;j<=2;j++){
          m.put('orb',i%2?'#ffb7a1':'#ef9ba4',x+j*.81,h-Math.abs(j)*.25,z,2.64,1.24-.2*Math.abs(j),1.09);
        }
      }
      for(let j=0;j<4;j++){
        const x=side*(5+j*3.21),y=3.22+Math.sin(j*3.4+side)*1.42,z=-6;
        const bird=group(m.scene,x,y,z);
        for(const dir of sides)m.part(bird,'gem','#fff3cb',dir*.34,.1,0,.13,.86,.43,0,0,-dir*1.23);
        m.part(bird,'gem','#df6672',0,-.076,0,.182,.123,.82);
        anim.push(t=>{
          bird.position.set(x+Math.sin(t*.47+j)*1.45,y+Math.sin(t+j)*.37,z);
          bird.rotation.z=Math.sin(t*1.4+j)*.21;
        });
      }
    }else if(id==='frost'){
      for(let i=0;i<19;i++){
        const x=side*(4.58+rng()*13),z=-7-rng()*2.6,h=1.618+rng()*4.27;
        m.put('cone','#456a96',x,h*.32-1,z,h*.71,h*1.52,h*.683,0,0,side*.17);
        m.put('cone','#c4eeee',x,h*.688-1,z,h*.41,h*.92,h*.396,0,0,side*.17);
      }
      for(let i=0;i<34;i++){
        const x=side*(4.38+rng()*13),z=-3-rng()*2,h=rng()*3.89;
        m.put('gem',i%3?'#519dda':'#91e3ff',x,.31,z,.7,h*1.89,.8,0,0,rng()-.48);
      }
    }else if(id==='coast'){
      for(let i=0;i<12;i++){
        const x=side*(4.6+rng()*11),z=-8-rng()*2;
        m.put('rock','#14557d',x,-.7,z,3.226,2+rng()*2.76,2.54);
      }
      for(let i=0;i<5;i++){
        const x=side*(4.74+3.6*i),z=-4.28,h=rng()*2;
        const crest=group(m.scene,x,h,z);
        for(let j=0;j<13;j++){
          const a=j*.28-1.53,r=2.04-j*.094;
          const u=side*Math.cos(a)*r,v=Math.sin(a)*r;
          m.part(crest,'orb',j<5?'#0e71a9':'#31aaca',u,v-.285,0,1.224-j*.059,1.32-j*.083,.967);
          m.part(crest,'orb','#b1ffff',u*1.22,v*1.26,.362,.7-j*.03,.47-j*.018,.46);
        }
        anim.push((t,meter)=>crest.position.y=.032+h*.61+.84*meter+.13*Math.sin(t*2+i));
      }
    }else{
      for(let i=0;i<4;i++){
        pagoda(m,side*(5.878+i*3.2),-2.2,-7-.43*i,.43+.033*i,i%2?4:3);
      }
      for(let row=0;row<2;row++){
        for(let i=0;i<14;i++){
          const x=side*(3.69+i*.938),y=5.19+row*1.4+.88*Math.sin(i*.452+2.061),z=-5.8;
          m.put('orb',i%2?'!#ff6534':'!#ffde85',x,y,z,.538,.68,.53);
          for(const s of sides)m.put('pillar','#311f48',x,y+.317*s,z,.39,.083,.389);
          glow(m.scene,map,'#ff6126',x,y,z+.36,1.487,.45);
          if(i>0)m.branch('#351e4a',[x-side*.938,5.537+row*1.4+.88*Math.sin((i-1)*.452+2.061),z],[x,y+.347,z],.036);
        }
      }
    }
    for(let j=0;j<18;j++){
      const x=side*(4.394+rng()*12.2),y=.7+rng()*5.18,z=-5.64-rng()*2.2;
      const c=j%3?'#ffce72':boss.color;
      m.put('orb','!'+c,x,y,z,.121,.149,.12);
      glow(m.scene,map,c,x,y,z+.084,.948,.62);
    }
  }
  return (t,meter)=>{for(const move of anim)move(t,meter);};
}
