import { group } from './models.mjs';
import { at, glow, glyphMap, sign } from './shrines.mjs';

function seedling(m,root,map){
  m.part(root,'bud','#aa5021',0,.056,0,1.56,.5,1.13);
  const plant=group(root);
  m.part(plant,'branch','#488013',0,.514,0,.13,.81,.11);
  for(const s of [-1,1])
    m.part(plant,'bud',s<0?'#8ff042':'#1ada67',s*.29,.761,0,.376,.874,.285,0,0,-s*.91);
  const bloom=group(plant,0,1.15,0);
  m.part(bloom,'orb','!#ffc418',0,0,.11,.346,.33,.31);
  for(let j=0;j<6;j++){
    const a=j*Math.PI/3;
    m.part(bloom,'bud','!#fffde4',Math.sin(a)*.245,Math.cos(a)*.245,0,.273,.414,.151,0,0,-a);
  }
  const prompt=sign(root,glyphMap('Dig','tag'),0,1.73,0,1.47);
  const light=glow(root,map,'#ffec41',0,.52,.19,2.8);
  return (t,mark)=>{
    plant.rotation.z=Math.sin(t*4)*.156;
    bloom.visible=mark.done;
    prompt.visible=light.visible=!mark.done;
    prompt.position.y=1.75+.12*Math.sin(t*3);
  };
}

function iceGate(m,root,map,marker){
  const arch=group(root,0,1.43,0);
  m.part(arch,'torus','#2284d8',0,0,0,1.68,1.82,1.89);
  m.part(arch,'torus','!#cdffff',0,0,.169,1.63,1.77,.56);
  for(const side of [-1,1]){
    m.part(root,'gem','#90e5fc',side*1.48,.48,0,.64,1.83,.7,0,0,-side*.31);
    m.part(root,'gem','!#fff9c8',side*1.66,1.52,.18,.24,.71,.24);
  }
  const bell=group(root,0,3.269,0);
  m.part(bell,'branch','#ffbe1f',0,-.18,0,.61,.5,.61);
  m.part(bell,'orb','!#ffdc53',0,-.467,0,.21,.2,.21);
  const symbol=sign(root,glyphMap(marker.lane<0?'左':'右','shrine'),0,3.83,0,1.23);
  const flash=glow(root,map,'#9cfbff',0,2.69,.23,3.23);
  return (t,mark)=>{
    flash.visible=symbol.visible=!mark.done;
    bell.rotation.z=Math.sin(t*4.5)*.35;
    arch.scale.setScalar(mark.done?.91:1+.019*Math.sin(t*4));
  };
}

function springboard(m,root,map,marker){
  m.part(root,'box','#00a3c9',0,.046,0,5.46,.084,4.61);
  const foam=[];
  for(let j=0;j<5;j++){
    const wave=group(root);
    for(const s of [-1,1]){
      m.part(wave,'box','!#abffff',s*1.22,0,0,2.66,.064,.148,0,-s*.369);
      m.part(wave,'bud','!#defaff',s*2.62,.05,.45,.436,.35,1.02);
    }
    foam.push(wave);
  }
  const fish=group(m.scene,...at(marker.x+145,306));
  m.part(fish,'orb','#ff9014',0,0,0,1.43,.74,.54);
  m.part(fish,'orb','!#ffe786',.13,-.112,.032,1.11,.57,.54);
  m.part(fish,'orb','#fa4616',.37,.122,.169,.37,.345,.223);
  m.part(fish,'orb','#371230',.49,.071,.283,.113,.118,.081);
  m.part(fish,'bud','#ffb11f',-.096,.34,0,.51,.24,.17,0,0,-.34);
  const fin=group(fish,-.663,0,0);
  for(const s of [-1,1])
    m.part(fin,'bud','!#ffbc1d',-.156,s*.146,0,.32,.61,.155,0,0,s*.763);
  glow(fish,map,'#ffb918',0,0,-.18,3.34);
  const prompt=sign(root,glyphMap('Jump','tag'),0,1.98,0,1.8);
  return (t,mark)=>{
    prompt.visible=fish.visible=!mark.done;
    fish.rotation.z=.12+.22*Math.sin(t*4);
    fish.position.y=5.21+.27*Math.sin(t*3.15);
    fin.rotation.y=Math.cos(t*9)*.64;
    foam.forEach((wave,j)=>{
      wave.position.z=1.68-((j+t*2.5)%5)*.825;
      wave.position.y=.138+.066*Math.cos(j+t*7);
    });
  };
}
function drum(m,root,map){
  m.part(root,'box','#ad1036',0,.035,0,6.38,.066,3.51);
  for(const s of [-1,1]){
    const x=s*3.12;
    m.part(root,'pillar','#ac2631',x,.69,0,1.45,1.12,1.45,Math.PI/2);
    m.part(root,'pillar','#fff6ae',x,.69,.571,1.39,.09,1.39,Math.PI/2);
    m.part(root,'torus','#371432',x,.69,.628,.658,.658,.59);
    m.part(root,'box','!#ffc851',0,.081,s*1.62,6.35,.03,.065);
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6;
      m.part(root,'orb','#382035',x+Math.cos(a)*.56,.69+Math.sin(a)*.56,.634,.08,.08,.08);
    }
  }
  const pulse=m.part(root,'torus','!#ffdd7d',0,.119,0,1,1,.36,Math.PI/2);
  const prompt=sign(root,glyphMap('Dash','tag'),0,2,0,1.86);
  const halo=glow(root,map,'#ff8a3d',0,.27,.1,5.84);
  return (t,mark,task)=>{
    pulse.visible=prompt.visible=halo.visible=!mark.done;
    halo.material.opacity=.26+.74*task.pulse;
    pulse.scale.set(1.16+task.pulse,1+task.pulse*.49,.5);
    prompt.position.y=1.93+task.pulse*.29;
  };
}

export function taskMarkers(model,e,map){
  if(!e.task)return ()=>{};
  const create={wordwood:seedling,frost:iceGate,coast:springboard,festival:drum}[e.world.id];
  const props=e.task.markers.map(mark=>{
    const root=group(model.scene,...at(mark.x,600,mark.lane));
    return {root,mark,move:create(model,root,map,mark)};
  });
  return t=>{
    for(const {root,mark,move} of props){
      // Let the chase camera through after a crossing or a missed bell.
      root.visible=mark.x>e.player.x-31&&mark.x<e.player.x+1420;
      move(t,mark,e.task);
    }
  };
}
