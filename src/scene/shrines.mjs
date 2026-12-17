import * as T from '../../assets/vendor/three.mjs';
import { centre, DEPTH, altitude } from '../traverse.mjs';
import { group } from './models.mjs';
import { sealMaterial } from './shaders.mjs';

const vermilion='#e23112', shadow='#661823', tile='#192a40', gold='#ffb52c', cedar='#8b4834';
export const at = (x,y,lane=0) => [centre(x/DEPTH)+lane,altitude(y),-x/DEPTH];

function texture(size,draw){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
  draw(canvas.getContext('2d'),size);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function glowMap(){
  return texture(64,(ctx,n)=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#fff'); g.addColorStop(.18,'#ffffff8c');g.addColorStop(.48,'#ffffff2e');g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g;ctx.fillRect(0,0,n,n);
  });
}
export function glow(parent,map,colour,x,y,z,size,opacity=.68) {
  const sprite=new T.Sprite(new T.SpriteMaterial({
    map,color:colour,blending:T.AdditiveBlending,depthWrite:false,opacity,fog:false,
  }));
  sprite.scale.setScalar(size);sprite.position.set(x,y,z);
  parent.add(sprite);return sprite;
}

export function glyphMap(text,kind) {
  const coin=kind==='coin', tag=kind==='tag';
  return texture(coin?128:256,(ctx,size)=>{
    const n=size/2;
    ctx.translate(n,n);
    const grad=ctx.createLinearGradient(0,-n,0,n);
    grad.addColorStop(0,coin?'#fffaba':tag?'#fff8da':'#183f58');
    grad.addColorStop(1,coin?'#ffae18':tag?'#ffc86e':'#0b1b36');
    ctx.fillStyle=grad;ctx.strokeStyle=tag?'#b63b26':'#ffca47';ctx.lineWidth=n*.063;
    ctx.beginPath();
    if(tag)ctx.roundRect(-n*.963,-n*.5,n*1.93,n,10);
    else ctx.arc(0,0,n*.928,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    if (!tag) {
      ctx.lineWidth=n*.034;ctx.strokeStyle='#fffcba';
      ctx.beginPath();ctx.arc(0,0,n*.84,0,Math.PI*2);ctx.stroke();
    }
    ctx.fillStyle=coin||tag?'#833814':'#fff2ae';
    ctx.font='bold '+n*(tag?.46:coin?1.21:1.12)+'px "Yu Mincho","Noto Serif JP",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,0,n*.09,n*(tag?1.76:1.36));
  });
}
export function sign(parent,map,x,y,z,w) {
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
  sprite.scale.set(w,w,1);
  sprite.position.set(x,y,z);parent.add(sprite);
  return sprite;
}

export function torii(m,x,z,s){
  const put=(shape,c,dx,y,dz,w,h,d,rx=0,ry=0,rz=0)=>m.put(shape,c,x+dx*s,y*s,z+dz*s,w*s,h*s,d*s,rx,ry,rz);
  for(const side of [-1,1]){
    const X=side*3.66;
    put('pillar',vermilion,X,3.09,0,.57,6.21,.57);
    put('pillar',tile,X,.47,0,.675,.95,.675);
    put('box','#525467',X,.16,0,.94,.32,.94);
    for(const h of [.99,4.83,5.71])put('pillar',gold,X,h,0,.62,.104,.62);
    put('box',shadow,X,5.94,0,.82,.28,.71);
    // Paper lanterns with caps, ribs and dangling cords.
    const lx=side*2.99;
    put('pillar',tile,lx,4.27,.25,.046,1.23,.046);
    put('orb','!#ffac2b',lx,3.79,.25,.57,.92,.57);
    for(const y of [3.34,4.24])put('pillar',tile,lx,y,.25,.34,.13,.34);
    for(let r=-3;r<4;r++) {
      const w=Math.sqrt(1-r*r*.065)*.593;
      put('pillar',vermilion,lx,3.79+r*.11,.25,w,.023,w);
    }
    put('cone',vermilion,lx,3.12,.25,.11,.32,.11);
  }
  put('box',vermilion,0,5.08,0,9.82,.38,.43);
  put('box',vermilion,0,6.13,0,10.02,.45,.68);
  put('box',tile,0,5.58,.33,1.12,1.28,.27);
  put('box',gold,0,5.58,.48,.94,1.13,.045);
  put('box',shadow,0,5.58,.52,.81,1.03,.05);
  put('gem',gold,0,5.58,.61,.49,.75,.28);
  for(let i=-7;i<=7;i++){
    const dx=i*.733, up=dx*dx*.018;
    put('box',tile,dx,6.48+up,0,.8,.32,1.14,0,0,.036*dx);
    put('box',vermilion,dx,6.27+up,0,.8,.16,.95,0,0,.036*dx);
    put('box',gold,dx,6.64+up,0,.8,.057,1.1,0,0,.036*dx);
  }
  for(let i=-14;i<=14;i++){
    const dx=i*.24, up=dx*dx*.069;
    put('pillar',i%2?'#c28335':'#ffcf6b',dx,4.23+up,.325,.154,.305,.154,0,0,Math.PI*.5+.135*dx);
    if(i%4===0)for(let j=0;j<4;j++){
      put('box','#fffbde',dx+(j%2)*.072,4.1+up-j*.136,.339,.136,.206,.034,0,0,j%2?-.5:.45);
    }
  }
}

function makeSlime(model,enemy) {
  const body=group(model.scene);
  const part=(...args)=>model.part(body,...args);
  part('orb','#452363',0,.36,0,1.17,.86,1.06);
  part('orb','#9867c7',-.18,.647,.08,.67,.34,.72);
  for(const s of [-1,1]){
    part('orb','!#ffeca4',s*.214,.399,.49,.177,.237,.081,0,0,s*.31);
    part('cone','#66358e',s*.37,.768,0,.33,.48,.29,.05,0,-s*.42);
    part('orb','#40265d',s*.365,.152,.19,.59,.3,.641);
  }
  return {body,enemy};
}

function bridge(m,p){
  const n=8, boards=[];
  for(let i=0;i<n;i++){
    const length=p.w/DEPTH/n;
    const x=p.x+p.w*(i+.5)/n;
    const board=group(m.scene,...at(x,p.y));
    m.part(board,'box',i%2?'#ac5135':'#ba6745',0,-.126,0,7.4,.252,length*.97);
    for(const side of [-1,1]) {
      m.part(board,'box',gold,side*3.32,.001,0,.064,.02,length);
      m.part(board,'box',vermilion,side*3.61,.43,0,.14,.86,.14);
      m.part(board,'box',vermilion,side*3.61,.83,0,.21,.139,length+.16);
    }
    boards.push(board);
  }
  return {boards,gate:p.gate,t:0};
}

function sideQuests(m,e,bridges) {
  const wheel=e.waterwheel, sentence=e.sentenceBridge, floating=[];
  let lift,loft,rotor,clue,prize;
  if (wheel) {
    const site=wheel.site;
    const deck=(base)=>{
      const root=group(m.scene,...at(base.x+base.w/2,base.y,base.lane));
      m.part(root,'box',cedar,0,-.175,0,2.63,.35,base.w/DEPTH);
      m.part(root,'box',gold,0,-.052,0,2.7,.11,base.w/DEPTH+.02);
      return root;
    };
    lift=deck(wheel.lift);loft=deck(site.loft);
    rotor=group(m.scene,...at(site.wheelX,507,4.3));
    m.part(rotor,'torus',cedar,0,0,0,2,2,2);
    for(let i=0;i<12;i++){
      const blade=group(rotor);
      blade.rotation.z=i*Math.PI/6;
      m.part(blade,'box',cedar,0,1,0,.13,2,.16);
      m.part(blade,'box',gold,0,2,0,.39,.17,.62);
    }
    clue=sign(m.scene,glyphMap('直す？','tag'),...at(site.x,500,2.18),2.4);
  }
  if(sentence){
    bridges.push(bridge(m,sentence.site.deck));
    clue=sign(m.scene,glyphMap('ように','tag'),...at(sentence.site.x,496,2.27),2.24);
    for(const tile of sentence.site.tiles) {
      const item=sign(m.scene,glyphMap(tile.text,'tag'),...at(tile.x+tile.w/2,tile.y+14,tile.lane),1.72);
      floating.push({item,id:tile.id});
    }
  }
  if (wheel||sentence) {
    const {x,y,w,lane}=(wheel||sentence).site.prize;
    prize=sign(m.scene,glyphMap('印','stamp'),...at(x+w/2,y-10,lane),1.14);
  }
  return t=>{
    if(wheel){
      lift.visible=loft.visible=wheel.repaired;
      lift.position.y=altitude(wheel.lift.y);
      rotor.rotation.z=wheel.spin;
      clue.visible=!wheel.repaired&&e.player.x>485;
      prize.visible=wheel.repaired&&!wheel.collected;
    }
    if(sentence){
      for(const {item,id} of floating)item.visible=!sentence.found.has(id)&&(-item.position.z*DEPTH-e.player.x)<310;
      clue.visible=!sentence.built&&e.player.x>492;
      prize.visible=sentence.built&&!sentence.collected;
    }
    if(prize)prize.material.rotation=Math.sin(t*2)*.25;
  };
}

export function shrines(m,e,clock,map) {
  const world=e.world, gates=[], bridges=[], coins=[], textures=new Map();
  m.geometry.torus=new T.TorusGeometry(1,.097,7,28);
  const portal=world.portal.x+46;
  for(const s of [...world.shrines,{x:portal}]){
    const exit=s.x===portal, [x,,z]=at(s.x,600);
    torii(m,x,z,exit?1.16:1);
    const seal=group(m.scene,x,exit?2.8:2.43,z);
    const plane=new T.Mesh(new T.PlaneGeometry(5.23,5.23),sealMaterial(clock,exit?'#76fff9':'#ffca4c'));
    seal.add(plane);
    const lesson=e.lessonLookup(s.lessonId);
    const letter=exit?'旅':[...(lesson?.title||'言').replace(/^[～~\s]+/u,'')][0]||'言';
    const token=sign(seal,glyphMap(letter,'shrine'),0,0,.19,1.67);
    const lights=[-1,1].map(side=>glow(m.scene,map,'#ff9b23',x+side*2.99,3.78,z+.55,2.5));
    gates.push({seal,plane,token,lights,s,exit,open:0});
  }
  for(const p of world.platforms){
    const [x,y,z]=at(p.x+p.w/2,p.y,p.lane);
    if(p.type==='bridge') bridges.push(bridge(m,p));
    if(p.type==='stone') {
      const n=Math.ceil(p.w/28),len=p.w/DEPTH/n;
      for(let j=0;j<n;j++){
        const dz=z+(j+.5-n*.5)*len;
        m.put('box',j%2?'#504858':'#484658',x,y-.222,dz,2.22,.32,len-.026);
        m.put('box',j%2?'#85a89b':'#73928f',x,y-.065,dz,2.29,.135,len-.026);
        m.put('box','!#ffdb70',x,y-.148,dz,2.28,.035,len-.021);
        for(const side of [-1,1]){
          m.put('box','#f0c059',x+side*.996,y-.015,dz,.057,.04,len);
          m.put('rock','#659043',x+side*1.09,y-.051,dz,.19,.167,len);
          m.put('gem','#ffb751',x+side*.88,y-.367,dz,.267,.29,.33);
        }
      }
    }
    if(p.type==='bounce'){
      m.put('pillar','#f7326c',x,y-.15,z,1.84,.3,1.84);
      m.put('torus','!#ffa8b0',x,y,z,.84,.84,.84,Math.PI/2);
      for(let i=0;i<3;i++)m.put('torus','!#fff2cd',x,y+.05+.21*i,z,.59-.11*i,.59-.11*i,.59-.11*i,Math.PI/2);
    }
  }
  for(const h of world.hazards){
    const [x,,z]=at(h.x+h.w/2,600,h.lane);
    m.put('box','#4c2f51',x,.07,z,2.21,.139,h.w/DEPTH);
    for(let i=0;i<5;i++)for(let j=-1;j<=1;j++) {
      m.put('cone','#d82b5f',x+(i-2)*.433,.29,z+j*.55,.46,.61,.42);
      m.put('cone','!#ffcca2',x+(i-2)*.433,.55,z+j*.55,.123,.17,.123);
    }
  }
  for(const c of world.coins) {
    if(!textures.has(c.glyph))textures.set(c.glyph,glyphMap(c.glyph,'coin'));
    const root=group(m.scene,...at(c.x,c.y,c.lane));
    const icon=sign(root,textures.get(c.glyph),0,0,.12,.81);
    glow(root,map,'#ffb322',0,0,.08,1.88,.51);
    m.part(root,'orb','!#ffbe19',0,0,0,.716,.716,.18);
    coins.push({root,c,icon});
  }
  const enemies=e.enemies.map(enemy=>makeSlime(m,enemy));
  const side=sideQuests(m,e,bridges);
  return (t,dt)=>{
    side(t);
    for(const {body,enemy} of enemies){
      body.visible=enemy.alive;
      body.position.set(...at(enemy.x+19,600,enemy.lane));
      body.scale.y=1+.11*Math.sin(t*5.53+enemy.min);
    }
    for(const {c,root,icon} of coins){
      root.visible=!e.collected.has(c.id) && c.x>e.player.x-48 && c.x<e.player.x+1180;
      if(!root.visible)continue;
      root.position.y=altitude(c.y)+.096*Math.sin(t*3.4+c.x);
      icon.material.rotation=.12*Math.sin(t*2+c.y);
    }
    for(const gate of gates){
      const solved=gate.exit?false:e.learned.has(gate.s.lessonId);
      gate.open=solved?Math.min(1,gate.open+(e.effects?dt*1.3:1)):0;
      gate.seal.visible=gate.open<1 && e.player.x<gate.s.x+8;
      gate.plane.scale.setScalar(1+gate.open*1.91);
      gate.token.scale.setScalar(1.67*(1-gate.open));
      gate.plane.material.uniforms.energy.value.set(solved||gate.exit?'#43ffdc':'#ffb72d');
      gate.lights.forEach(sprite=>sprite.material.color.set(solved?'#54ffbc':'#ff9b23'));
    }
    for(const b of bridges){
      const active=b.gate?e.learned.has(b.gate):e.sentenceBridge?.built;
      b.t=active?Math.min(1,b.t+(e.effects?dt*1.49:1)):0;
      b.boards.forEach((mesh,i)=>{
        mesh.visible=active;
        mesh.position.y=-3.1*Math.max(0,1-b.t*2+i*.12)**2;
      });
    }
  };
}
