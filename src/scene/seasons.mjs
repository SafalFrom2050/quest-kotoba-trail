import { centre, DEPTH } from '../traverse.mjs';
import { pagoda, floweringTree } from './valley.mjs';

function fir(m,x,z,h){
  m.put('pillar','#524263',x,.22*h,z,.09*h,.47*h,.09*h);
  for(let j=0;j<4;j++){
    const w=(.59-j*.106)*h, y=(.33+j*.16)*h;
    m.put('cone','#225570',x,y,z,w,h*.419,w,0,j*.76);
    m.put('cone','#e5faff',x,y+.063*h,z,w*.97,h*.391,w*.97,0,j*.76);
  }
}
function snowman(m,x,z){
  const ball=(c,x0,y,z0,w,h=w,d=w)=>m.put('orb',c,x+x0,y,z+z0,w,h,d);
  ball('#fffcff',0,.4,0,1.06);
  ball('#fffcff',0,1.16,0,.78);
  m.put('pillar','#e43231',x,.861,z,.81,.182,.8);
  m.put('box','#f6372d',x+.203,.687,z+.435,.19,.524,.1,0,0,.2);
  m.put('branch','#bd2b48',x,1.619,z,.684,.33,.656,0,0,-.19);
  for(const side of [-1,1]){
    ball('#2c193e',side*.157,1.23,.34,.077);
    m.branch('#572d3b',[x,.54,z],[x+side*.82,1,z],.066);
  }
  m.put('cone','#ff7417',x,1.124,z+.51,.143,.38,.143,Math.PI/2);
}
function palm(m,x,z,h,side){
  let p=[x,-.28,z];
  for(let j=1;j<=10;j++){
    const q=[x+side*Math.sin(j*.37)*.74,h*j/10,z-.076*j];
    m.branch(j%2?'#a35c36':'#bd7644',p,q,.47-j*.018);
    p=q;
  }
  for(let j=0;j<9;j++){
    const angle=j*2.4, dx=Math.sin(angle),dz=Math.cos(angle);
    const size=(j%2?.5:.38)*h;
    let vein=p;
    for(let k=0;k<6;k++){
      const f=(k+.48)/6, bend=j%2?1.03:.58;
      const y=size*(.79*f-bend*f*f);
      const q=[p[0]+dx*f*size,h+y,p[2]+dz*f*size];
      m.branch('#267345',vein,q,.067);
      vein=q;
      const slope=2*bend*f-.79;
      // Align the frond in its radial plane as it droops toward the sand.
      m.put('bud',j%2?'#12995c':'#6bc246',...q,
        (.34-.251*f)*size,.179,size*.36*Math.hypot(1,slope),Math.atan(slope),angle,0,'YXZ');
    }
    if(j<3)m.put('rock','#89542b',p[0]+dx*.34,h-.37,p[2]+dz*.34,.53,.6,.53);
  }
}

function sail(m,x,z,side){
  m.put('bud','#6a3731',x,-.51,z,4.3,1.2,1.57);
  m.put('bud','#ffae40',x,-.28,z,4.44,.99,1.63);
  m.put('pillar','#693035',x,2.28,z,.12,5.11,.12);
  for(let j=0;j<15;j++){
    const w=(15-j)*.118;
    m.put('box',j<3||j>10?'#e84c40':'#fffce4',x+w*.5*side,.63+j*.273,z+Math.sin(j*.21)*.39,w,.296,.086);
    m.put('box','#ffda8c',x-w*.44*side,.63+j*.242,z-.15,w*.8,.25,.091);
  }
}
function paperLantern(m,x,y,z,c,s){
  m.put('orb',c,x,y,z,.81*s,1.09*s,.81*s);
  for(const side of [-1,1]){
    m.put('pillar','#3d1932',x,y+side*.494*s,z,.412*s,.166*s,.415*s);
    m.put('pillar','!#ffca72',x,y+side*.295*s,z,.696*s,.047*s,.69*s);
  }
  m.put('box','#ee2738',x,y-.663*s,z,.082*s,.23*s,.1*s);
}

function matsuri(m,x,z,side,index){
  const red=index%2?'#c32137':'#30357c';
  m.put('box','#673247',x,1.24,z,2.45,2.49,3.78);
  m.put('box','!#ffbe66',x-side*1.24,1.48,z,.05,1.67,3.6);
  m.put('box','#842549',x-side*1.63,.496,z,1.27,.987,3.92);
  m.put('box','#ffbd62',x-side*1.64,.996,z,1.4,.128,4.01);
  for(let j=0;j<9;j++){
    const dz=(j-4)*.491;
    m.put('box',j%2?'#ffe6c2':red,x-side*.43,2.71,z+dz,3.56,.14,.49,0,0,side*.244);
    m.put('box',red,x-side*2.11,2.11,z+dz,.098,.476,.442);
    m.put('gem','!#ffd884',x-side*2.18,2.09,z+dz,.09,.227,.208);
    m.put('bud',j%2?'#eb3751':'#ffe17f',x-side*1.76,1.19,z+dz*.78,.31,.33,.31);
  }
  for(const d of [-1,1]){
    m.put('pillar','#422033',x-side*1.95,1.2,z+d*1.8,.14,2.4,.14);
    paperLantern(m,x-side*2.29,1.62,z+d*1.77,'!#ff5424',.69);
  }
}
function garland(m,x,z){
  let p;
  for(let i=-6;i<=6;i++){
    const y=5.69+.036*i*i;
    const q=[x+i,y,z];
    if(p)m.branch('#301e3b',p,q,.054);
    if(Math.abs(i)===6)m.put('pillar','#672f36',x+i,y*.5,z,.21,y,.21);
    paperLantern(m,x+i,y-.39,z,['!#ff5142','!#ffad36','!#ffe89b'][(i+6)%3],.67);
    p=q;
  }
}

export function seasonalValley(m,world,theme,rand){
  const snow=theme.climate==='frost',beach=theme.climate==='coast';
  const length=world.width/DEPTH;
  for(let d=7,i=0;d<length+65;d+=10,i++){
    for(const side of [-1,1]){
      const x=centre(d)+side*(15+rand()*14);
      if(snow){
        const h=11+rand()*15;
        m.put('cone','#49649c',x,h*.5-7,-d,22,h,20);
        m.put('cone','#d9f9ff',x,h*.79-7,-d,9.7,h*.44,8.85);
      }else if(beach){
        if(i%3===1)sail(m,x*.77,-d,side);
        else{
          m.put('rock','#398485',x,-3,-d,11,10,12);
          m.put('bud','#70c66c',x,1.46,-d,7.9,1.7,8.7);
          palm(m,x,-d,5,side);
        }
      }else{
        m.put('rock','#312b49',x,-3.8,-d,15,8.12,17);
        if(i%3===1)pagoda(m,x,0,-d,1.06,4);
        else floweringTree(m,x,0,-d,.97,theme.leaf,rand);
      }
    }
  }
  for(const platform of world.platforms.filter(p=>p.type==='ground')){
    const start=platform.x?platform.x/DEPTH:-10,end=(platform.x+platform.w)/DEPTH;
    for(let d=start;d<end;d+=1.2){
      const len=Math.min(end-d,1.2),z=-d-len*.5,x=centre(-z);
      m.put('box',theme.blade,x,-2.63,z,10.28,5.22,len+.031);
      for(const side of [-1,1]){
        const rim=x+side*(5.03+.3*rand());
        m.put('rock',theme.grass,rim,-.34,z,2,.92,2.61,0,rand());
        for(let i=0;i<4;i++){
          const size=.11+rand()*.44;
          m.put('rock',snow?'#f2ffff':beach?i%2?'#ff9761':'#fffde5':'#8663ae',
            x+side*(2.26+rand()*2.62),.03,z+rand(),size,size*.43,size*.79,0,rand()*5);
        }
        if(snow&&rand()<.32){
          for(let i=-1;i<=1;i++){
            const height=.67+rand()*1.84;
            m.put('gem',i?'#61e0ff':'!#aeffff',rim+side*i*.39,height*.33,z,.67,height,.7,.07,0,-.32*i*side);
          }
        }else if(beach&&rand()<.38){
          m.put('rock','#468987',rim+side*.63,-.51,z,1.8,2.12,1.39,.12);
        }
      }
    }
    for(const side of [-1,1]){
      for(let d=start+(side<0?.5:4.4),i=0;d<end;d+=snow?4.25:8.7,i++){
        const x=centre(d);
        if(snow){
          fir(m,x+side*(5.8+rand()),-d,4+rand()*5);
          if(i%4===0)snowman(m,x+side*3.74,-d);
        }else if(beach)palm(m,x+side*4.96,-d,4+rand()*2,side);
        else matsuri(m,x+side*6.53,-d,side,i);
      }
    }
    if(!snow&&!beach)for(let d=start+2;d<end;d+=14)garland(m,centre(d),-d);
    if(end<length)for(const side of [-1,1])
      m.branch('!#ffce60',[centre(end),.033,-end+.53],[centre(end)+side*1.17,.033,-end+1.23],.098,'box');
  }
  return [];
}
