import { group } from './models.mjs';

// Shared geometry, one small joint on the head. Hidden charms stay out of
// the draw list and only the styles the player has tried are constructed.
export function charms(model,head){
  const cache=new Map(),base=group(head,0,.35,.018);
  const part=model.part.bind(model);
  function build(id){
    const g=group(base);
    const gold='#ffb723',red='#e42924';
    const pin=(x,y,z,c)=>part(g,'gem',c,x,y,z,.111,.176,.108);
    if(id==='wordwood'){
      const leaf=group(g,.024,.13,-.027);
      part(leaf,'branch','#578738',0,.089,0,.047,.289,.038,0,0,.215);
      for(const s of [-1,1]){
        part(leaf,'bud',s<0?'#85df42':'#1abe60',s*.149,.214,.034,.214,.406,.139,0,0,-s*1.06);
        part(leaf,'bud','#caf95d',s*.125,.216,-.026,.028,.303,.032,0,0,-s*1.06);
      }
      part(leaf,'orb',red,.095,.127,-.09,.144,.144,.144);
    }else if(id==='workshop'){
      for(const s of [-1,1]){
        const x=s*.187;
        part(g,'pillar','#5c3429',x,.02,-.294,.319,.17,.319,Math.PI/2);
        part(g,'pillar',gold,x,.02,-.378,.292,.04,.292,Math.PI/2);
        part(g,'orb','#13868f',x,.02,-.394,.241,.241,.084);
        part(g,'orb','!#ffffde',x+.024,.067,-.437,.099,.027,.015,0,0,-.62);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          part(g,'box',gold,x+.161*Math.sin(a),.02+.161*Math.cos(a),-.369,.052,.053,.053,0,0,-a);
        }
      }
      part(g,'box',gold,0,.027,-.366,.185,.067,.053);
    }else if(id==='sky'){
      for(let i=-2;i<=2;i++){
        const a=i*1.257;
        part(g,'bud',i%2?'#ff9ab6':'#f03563',.399+.114*Math.sin(a),-.146+.118*Math.cos(a),-.29,.181,.219,.124,0,0,-a);
      }
      part(g,'orb',gold,.399,-.146,-.354,.137,.137,.118);
      for(let i=0;i<3;i++)part(g,'gem',i===1?'#ef4978':'#fffade',.57+.057*i,.035-i*.092,-.131,.123,.725,.125,.375,.26,-.648-.23*i);
    }else if(id==='frost'||id==='coast'){
      for(const s of [-1,1]){
        const c=id==='frost'?'#6be8ff':'#fe6c53';
        part(g,'branch',c,s*.198,.305,.227,.125,.702,.122,-.187,0,-.395*s);
        for(let i=0;i<3;i++){
          const y=.291+i*.139,x=.313+.103*i;
          part(g,'branch',c,s*(x-.045),y,.216,.078,.337,.078,0,0,-.916*s);
          part(g,'cone',c,s*(x+.087),y+.154,.211,.101,.312,.116,0,0,-.18*s);
          part(g,'orb',id==='frost'?'!#ecffff':'#ffd270',s*(x+.111),y+.3,.211,.078,.09,.078);
        }
      }
      pin(0,.101,-.204,id==='frost'?'!#89ffff':gold);
    }else if(id==='festival'){
      part(g,'orb',red,0,-.053,0,1.01,.201,.786);
      part(g,'orb',gold,0,-.066,0,1.027,.073,.804);
      for(const s of [-1,1])part(g,'bud',red,.407+s*.039,.086,.1,.142,.407,.186,0,0,s*.783);
      pin(0,-.038,-.411,gold);
    }
    return g;
  }
  return {
    wear(id){
      if(id&&!cache.has(id))cache.set(id,build(id));
      for(const [key,g] of cache)g.visible=key===id;
    },
    pose(t,lag,landing){
      base.rotation.z=lag*.111+landing*.151;
      base.rotation.x=landing*-.16+.021*Math.sin(t*3.95);
    }
  };
}
