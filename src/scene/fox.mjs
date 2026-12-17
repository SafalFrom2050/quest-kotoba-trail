import * as T from '../../assets/vendor/three.mjs';
import { group } from './models.mjs';
import { coat, brushGeometry, plumeMaterial, furMaterial } from './coat.mjs';
import { butterfly } from './butterfly.mjs';
import { SCARVES } from '../scarves.mjs';
import { face } from './face.mjs';
import { charms } from './charms.mjs';

const TAU=Math.PI*2;
const clamp=t=>Math.min(1,Math.max(0,t));
const pulse=(t,start,width)=>Math.max(0,1-Math.abs(t-start)/width);
const ease=t=>t*t*(3-2*t);

function silk(model,parent,length,width,offset) {
  const geometry=new T.BufferGeometry();
  const position=new T.BufferAttribute(new Float32Array(21*2*3),3).setUsage(T.DynamicDrawUsage);
  const index=[];
  for (let i=0;i<=20;i++) {
    const n=2*i;
    if(i) index.push(n-2,n-1,n,n,n-1,n+1);
  }
  geometry.setAttribute('position',position);
  const colors=new T.Float32BufferAttribute(new Float32Array(42*3),3);
  geometry.setAttribute('color',colors);
  geometry.setIndex(index);
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const strip=model.part(parent,geometry,mat,-.24,.93,-.31,1,1,1);
  strip.frustumCulled=false;strip.castShadow=false;
  const wave=(t,speed,air,turn,fall)=>{
    for(let i=0;i<=20;i++){
      const u=i/20, bend=u*u, a=8*u-t*6+offset*8;
      const x=-(.74+offset)*u+.144*bend*Math.sin(a*.68)-turn*.36*bend;
      const y=.2-.43*u + u*(.134*Math.sin(a)+speed*.19)+bend*air*(.18+fall*.36);
      const z=u*(length+.54*speed+air*.21)+.19*Math.sin(a)*u;
      for(let j=0;j<2;j++){
        const w=(j-.5)*width*(1+.28*u);
        position.setXYZ(2*i+j,x+w*.5,y+w*(.65+.3*Math.sin(a)),z+w*Math.cos(a));
      }
    }
    position.needsUpdate=true;
    geometry.computeVertexNormals();
  };
  wave.dye=({base,light})=>{
    for(let i=0;i<=20;i++){
      const color=new T.Color(i===17||i===19?'#ffc65a':i%3?base:light);
      for(let j=0;j<2;j++)colors.setXYZ(i*2+j,color.r,color.g,color.b);
    }
    colors.needsUpdate=true;
  };
  return wave;
}


function leg(body,s,front,{oval,locks}){
  const rear=front<0;
  const root=group(body,s*.195,rear?.754:.791,rear?.422:-.425);
  const upper=group(root), lower=group(upper,0,-.388), ankle=group(lower,0,-.28);
  const foot=group(ankle,0,-.123);
  oval(upper,'ivory',0,-.115,0,rear?.34:.282,.587,rear?.477:.361);
  oval(upper,'cream',0,-.305,0,.225,.31,.242);
  locks(lower,[[0,.085,0,.083],[0,-.006,0,.102],[0,-.114,0,.089],
    [0,-.214,0,.072],[0,-.268,0,.073],[0,-.33,0,.055]],
  {dye:'leg',sections:14,hairs:71,length:.048,tint:(v,u)=>u>.52?'#b85438':'#ffe9ce'});
  oval(ankle,'#9d452c',0,-.049,0,.145,.208,.162);
  oval(foot,'#704038',0,.019,-.025,.167,.159,.237);
  for(let toe=-1;toe<=1;toe++)oval(foot,'ivory',.056*toe,-.017,-.097+.016*Math.abs(toe),.09,.113,.147);
  // Distal joint stays level on contact. Project the shoulder-to-ankle
  // vector onto a two-link chain, with elbows back and stifles forward.
  return (gait,run,air,dash,dy,pitch,bow,lift,fall,swat,dig,t)=>{
    const a=gait+(rear?Math.PI:0)+s*.41;
    // Keep the paw moving backwards at trail speed during its short
    // contact phase. Fold the paw under the chest during recovery.
    const u=Math.atan2(Math.sin(a-Math.PI),Math.cos(a-Math.PI));
    const swing=clamp((Math.abs(u)-.74)/(Math.PI-.74));
    const high=Math.sin(swing*Math.PI*.5);
    const step=Math.sign(u)*(Math.min(.74,Math.abs(u))*.476)*(1-ease(swing));
    // Reach at launch, tuck during the float, then extend the front
    // paws first for landing. The hind legs follow through underneath.
    const reach=front*(air*(.32-.056*front+.11*Math.abs(fall))+dash*.29)+air*fall*.105;
    const paw=rear?0:Math.max(swat*(s===1?1:.55),dig*(.47+s*.46*Math.sin(25*t)));
    const z=.067*s*(1-run)+step*run-reach-(rear?-.081:.043)-(!rear?bow*.17:0)-paw*.17;
    const up=high*.243*run+(.202-.111*Math.abs(fall)-.065*front*fall)*air+.1*dash+(s===1&&!rear?lift*.18:0)+paw*.31;
    const y=root.position.y-.196+dy+Math.sin(pitch)*-root.position.z-up;
    const r=Math.min(.6679, Math.max(.111,Math.hypot(y,z)));
    const shoulder=Math.atan2(-z,y)-front*Math.acos((.388**2+r*r-.28**2)/(2*.388*r));
    const knee=front*Math.acos((r*r-.388**2-.28**2)/(2*.388*.28));
    upper.rotation.x=shoulder-pitch;
    lower.rotation.x=knee;
    ankle.rotation.x=-shoulder-knee+.15*front+.32*up;
    foot.rotation.x=-.15*front+.9*up-.4*air*fall-paw*.89;
    root.rotation.z=s*(bow*.14+paw*.3);
  };
}

export function makeFox(model,{portrait=false}={}) {
  const fox=group(model.scene);
  const roll=group(fox,0,.916,0),body=group(group(roll,0,-.916,0));
  const part=model.part.bind(model);
  const materials={ivory:furMaterial('#fff9ec'),cream:furMaterial('#ffe8cf')};
  const fleece=furMaterial();
  const oval=(root,col,...args)=>part(root,'orb',materials[col]||col,...args);
  const line=(root,col,points)=>part(root,coat(points,{sections:9}),materials[col]||col,0,0,0,1,1,1);
  const patches=[];
  const keepTint=(geometry,zone)=>patches.push({zone,attributes:geometry.attributes,snow:geometry.attributes.color.array.slice()});
  const locks=(root,points,options)=>{
    const mesh=part(root,coat(points,options),fleece,0,0,0,1,1,1);
    if(options?.dye)keepTint(mesh.geometry,options.dye);
    return mesh;
  };
  const tools={oval,line,locks};
  const legs=[];
  locks(body,[[0,.843,-.754,.064,.081],[0,.839,-.646,.252,.344],
    [0,.852,-.443,.341,.402],[0,.841,-.246,.328,.374],[0,.81,.012,.286,.311],
    [0,.816,.216,.259,.289],[0,.796,.396,.317,.337],[0,.766,.574,.312,.298],
    [0,.75,.693,.219,.212],[0,.745,.786,.012]],
  {dye:'back',hairs:1500,length:.107,tint:(v,u)=>v.y<.68?'#ffead0':u>.55?'#fff2dd':'#fffaf0'});
  const chest=group(body,0,.993,-.493);
  chest.rotation.x=-.28;
  locks(chest,[[0,-.467,-.034,.029],[0,-.342,0,.254,.305],[0,-.214,0,.355,.399],
    [0,-.069,0,.374,.406],[0,.101,0,.356,.371],[0,.292,0,.292,.321],[0,.473,0,.201,.237]],
    {hairs:1310,length:.103,flow:-1});
  const {head,animate}=face(body,tools);
  const ornaments=charms(model,head);
  const flutter=butterfly(model,head);
  for(const side of [-1,1]){
    for(const front of [-1,1])legs.push(leg(body,side,front,tools));
    for(let i=0;i<3;i++)line(chest,'ivory',[
      [side*(.25-.06*i),0,-.142-i*.036,.097],
      [side*(.288-.067*i),-.131,-.136-i*.069,.102],
      [side*(.332-.082*i),-.26-i*.052,-.113-i*.091,.003]]);
  }
  const tail=group(body,0,.738,.577);
  const sway=new T.Vector3();
  const brush=part(tail,brushGeometry(),plumeMaterial(sway),0,0,0,1,1,1);
  brush.frustumCulled=false;
  keepTint(brush.geometry,'tail');
  const wisps=portrait?[]:[-1,1].map(side=>{
    const plume=part(body,brush.geometry,brush.material,0,.755,.562,.8,.8,.8);
    plume.visible=false;
    plume.frustumCulled=false;
    return {plume,side};
  });
  let current='snow';
  function setCoat(id='snow'){
    if(!id)id='snow';
    if(id===current)return;
    current=id;
    const dusk=id==='dusk';
    const copper=new T.Color(dusk?'#524d82':'#db5819'), honey=new T.Color(dusk?'#9a98d0':'#fe9a32');
    const dark=new T.Color(dusk?'#231d45':'#43222a'),tip=new T.Color(dusk?'#9fffff':'#fffaed');
    const tone=new T.Color(), dye=new T.Color();
    // Work from the original colour buffer each time. This preserves the
    // variation across individual guard hairs, even after many outfit swaps.
    for(const {attributes:{position,color,along},snow,zone} of patches){
      color.array.set(snow);
      if(id!=='snow')for(let i=0;i<color.count;i++){
        const y=position.getY(i), u=along.getX(i), x=position.getX(i);
        tone.fromBufferAttribute(color,i);
        const shade=.78+.22*tone.r;
        dye.copy(copper).lerp(honey,clamp(.39-.35*y+.11*Math.sin(51*x)));
        let mix=1;
        if(zone==='back')mix=ease(clamp((y-.535)*5.9));
        if(zone==='head')mix=ease(clamp((y+.148+Math.abs(x)*.109)*8));
        if(zone==='ear')dye.lerp(dark,ease(clamp((u-.46)*2.8)));
        if(zone==='leg')dye.lerp(dark,ease(clamp(u*1.97)));
        if(zone==='tail')dye.lerp(tip,ease(clamp((u+.027*Math.sin(36*x)-.579)*9)));
        tone.lerp(dye.multiplyScalar(shade),mix);
        color.setXYZ(i,tone.r,tone.g,tone.b);
      }
      color.needsUpdate=true;
    }
  }
  // Folds in the scarf meet at the knot behind the left shoulder.
  const red=new T.MeshLambertMaterial(),coral=red.clone(),fold=red.clone();
  oval(chest,fold,0,.013,.008,.858,.279,.839,-.05);
  oval(chest,red,0,.053,0,.891,.218,.847,.07,0,.052);
  oval(chest,coral,0,.11,.009,.853,.114,.832,-.035,0,-.085);
  oval(chest,red,-.303,.037,.272,.275,.262,.268);
  const bell=group(chest,0,.019,-.401);
  const gold=new T.MeshStandardMaterial({color:'#ffb123',roughness:.28,metalness:.12});
  oval(bell,gold,0,-.116,-.033,.177,.18,.159);
  oval(bell,'#834129',0,-.137,-.112,.031,.036,.012);
  oval(bell,'!#fffacc',-.025,-.085,-.109,.033,.025,.013);
  part(bell,new T.TorusGeometry(.086,.009,6,16),gold,0,-.121,-.033,1,1,1,Math.PI/2);
  const ribbons=[silk(model,body,1.21,.212,.32),silk(model,body,.83,.146,.47)];
  function dress(scarf){
    red.color.set(scarf.base);
    coral.color.set(scarf.light);
    fold.color.set(scarf.dark);
    for(const ribbon of ribbons)ribbon.dye(scarf);
  }
  dress(SCARVES[0]);
  if(portrait)tail.scale.setScalar(.91);
  let gait=0,yaw=portrait?-2.53:1.28, rest=1.1,run=0,air=0,landing=0,grounded=true,happy=0;
  let lag=0,swing=0,interest=0,lastJumps=0,flip=1;
  const tint=new T.Color(0),aura=new T.Color(0);
  fleece.userData.aura=brush.material.userData.aura=aura;
  return {fox,head,body,dress,setCoat,adorn:ornaments.wear,
    get wingSpread(){return air*(1-.73*Math.sin(flip*Math.PI));},
    cheer(){happy=1;},pose(p,t,dt,angle,effects,mood={}){
    const moving=clamp(Math.hypot(p.vx/242,p.strafe/6.3));
    const blend=1-Math.exp(-dt*14),dash=Number(p.dashTimer>0);
    run+=(moving*Number(p.grounded)-run)*blend;
    air+=(Number(!p.grounded)-air)*blend;
    if(!grounded&&p.grounded)landing=1;
    grounded=p.grounded;
    landing=Math.max(0,landing-dt*6);
    rest=moving>.055||!grounded?0:rest+dt;
    happy=Math.max(0,happy-dt*1.22);
    const idle=ease(clamp(rest*1.92)), loop=effects?rest%12:0;
    const joy=effects?Math.max(mood.joy||0,Math.sin(happy*Math.PI)):0;
    const puzzled=mood.puzzled||0;
    const look=mood.look||0;
    const dig=effects&&mood.dig?Math.sin(mood.dig*Math.PI/.78):0;
    const bow=Math.max(dig,ease(pulse(loop,7.05,1.03))*idle*(1-joy));
    const sniff=effects?Math.max(ease(pulse(loop,4.61,1.12))*idle*(1-joy),mood.sniff||0):0;
    const beg=Math.max(ease(pulse(loop,2.84,.84)),joy*.7)*idle;
    const clock=effects?t:0;
    const brace=effects?(mood.guard||0):0, recoil=effects?(mood.recoil||0):0;
    const magic=effects?(mood.power||0):0;
    const spell=mood.spell;
    const channel=spell&&effects?pulse(mood.age,.29,.29):0;
    const soaring=spell==='sky'?air:0;
    const stomp=spell==='festival'||spell==='frost'?channel:0;
    const turnCast=spell==='wordwood'||spell==='coast'?channel:0;
    // The second jump tucks into a forward roll around the ribcage.
    // This moves the rig only. Collision, landing and steering stay live.
    if(effects&&!mood.race&&p.jumps===2&&lastJumps===1&&p.vy<-250)flip=0;
    lastJumps=p.jumps;
    flip=!effects||grounded?1:Math.min(1,flip+dt*2.48);
    const tuck=Math.sin(flip*Math.PI);
    roll.rotation.x=-TAU*ease(flip);
    tint.set(mood.tint||0);
    aura.lerp(tint,blend);
    gold.emissive.copy(aura);
    gold.emissiveIntensity=.66+channel*.78;
    // The shake travels from the muzzle down the spine. Delay the bell,
    // scarf and tail so that they settle after the head has stopped.
    const shake=!mood.race&&effects?idle*pulse(loop,5.82,.586)*(1-joy):0;
    const ripple=offset=>shake*Math.sin(clock*26-offset);
    const visitor=effects&&!mood.race?ease(clamp((loop-7.9)*2.35))*ease(clamp((11.91-loop)*1.85))*idle*(1-joy):0;
    const perch=ease(clamp((loop-9.1)*2.1))*ease(clamp((11.15-loop)*2.35));
    flutter(clock,visitor,perch,portrait);
    const fall=Math.max(-1,Math.min(1,p.vy/490));
    const turnSweep=Math.max(-1,Math.min(1,p.strafe/6));
    gait=(gait+dt*(3.6+moving*12.6))%TAU;
    const phase=Math.cos(gait*2);
    const racing=mood.race&&!mood.finish;
    const crouch=Math.max(mood.crouch||0,brace*.88,recoil*.74);
    const heading=portrait?-2.53+look*.071:racing?angle-idle*.11*look:
      mood.finish?2.41:angle+idle*.44;
    const turn=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*Math.min(1,dt*11);
    yaw+=turn;
    // The tail and bell follow a quick change of direction with a damped
    // overshoot. Keep the spring stable when the tab regains focus.
    const step=Math.min(.05,dt);
    swing=(swing-65*lag*step-turn*2.62)*Math.exp(-8*step);
    lag=effects?Math.max(-.48,Math.min(.48,lag+swing*step)):0;
    interest+=((racing&&mood.hunt?1:0)-interest)*blend;
    fox.rotation.y=yaw;
    // Celebrate on the platform, never by changing the physics body.
    const toss=mood.toss||0;
    const leap=Math.sin(Math.PI*toss);
    const hop=(portrait?.28*joy*(1-joy):mood.finish?.12*joy*(1-joy):.32*joy)+.68*leap;
    const pounce=happy>0&&effects&&idle&&!mood.race?ease(clamp(happy))*TAU:0;
    body.rotation.y=pounce+ease(toss)*TAU+.174*ripple(1.12);
    if(turnCast)body.rotation.y+=ease(mood.age/.58)*TAU;
    const breath=effects?idle*Math.sin(3.95*clock+.26*Math.sin(clock*1.2)):0;
    chest.scale.set(1+.026*breath,1+.018*breath,1+.021*breath);
    const dy=run*(.028-.081*phase)+idle*Math.sin(clock*3.44)*.012-.102*landing-.132*bow-.05*sniff-.105*dash-.166*crouch;
    const pitch=-.219*bow-.079*sniff-.118*dash-.12*crouch+.106*Math.cos(gait)*run-p.vy*.000354*air+joy*.14+.23*interest*air+.23*leap;
    body.position.y=dy+hop+.288*turnCast-.109*stomp;
    body.rotation.x=pitch+.12*channel-.163*soaring;
    body.rotation.z=-p.strafe*(p.ice?.044:.021)+.031*run*Math.sin(gait)+.095*joy*Math.sin(t*11)+.136*ripple(1.77)+.196*recoil;
    body.scale.set(1+.042*landing,1-.076*dash-.057*landing,1+.16*dash+.069*air);
    const swat=Math.max(interest*air*clamp(.87-.6*fall),leap,joy*idle*.82,magic*.62,channel*.9,soaring*.36,tuck*.66);
    for(const move of legs)move(gait,run,Math.max(air,leap*.72),dash,dy,pitch,bow,beg,fall,swat,dig,clock);
    head.rotation.y=mood.finish?.67:racing?-.24*look:(portrait?-.61+.145*look:idle*(1.466+.163*Math.sin(clock*1.43)-.87*sniff))-p.strafe*.021;
    head.rotation.x=.064+(racing?.115:0)+Math.sin(clock*2.7)*.051-.056*run-.31*sniff+bow*.164-.19*puzzled+joy*.073;
    head.rotation.z=idle*(.068*Math.sin(clock*2.14)+.264*beg-.144*bow)-.265*puzzled+.097*joy;
    head.rotation.x+=visitor*(.08+.138*(1-perch))+.13*air*fall+interest*(.22+.067*Math.cos(clock*4.3));
    head.rotation.y-=interest*idle*look*(.326+.16*Math.cos(clock*2.3));
    head.position.y=1.325+breath*.013-.049*landing;
    head.rotation.y-=visitor*Math.cos(clock*3.04)*.244*(1-perch);
    head.rotation.z+=.167*perch*visitor;
    head.rotation.y+=.479*ripple(0);
    head.rotation.z+=.244*ripple(.31);
    head.rotation.x+=.328*magic-.22*brace+.204*recoil+.276*channel-.421*tuck;
    head.rotation.z+=.117*channel+.119*turnSweep;
    head.rotation.y+=.22*turnSweep*run;
    animate(clock,run,dash,joy,puzzled,sniff,look,effects,visitor*perch,air,interest,landing,Math.max(magic,channel),brace,recoil,shake);
    ornaments.pose(clock,lag+ripple(.54),landing);
    const wag=Math.sin(clock*4.1+Math.sin(clock*8)*bow);
    tail.rotation.y=mood.finish?-.96+.28*wag:portrait?-.93+.13*wag+.1*joy*Math.sin(17*clock):
      .17+.038*run-.076*air-.31*turnSweep+.238*wag+.16*joy*Math.sin(17*clock);
    tail.rotation.x=(portrait?-.228:.035)+.124*run+.38*air+.103*air*fall+Math.sin(gait)*run*.142+.125*Math.cos(clock*2.65)-.19*bow;
    head.rotation.x-=dig*(.43+.12*Math.cos(clock*25));
    head.rotation.y*=1-dig;
    tail.rotation.y+=lag+.37*ripple(3.4);
    tail.rotation.x+=.48*brace-.264*recoil+.35*soaring-1.044*tuck-.217*channel;
    const fan=effects?ease(clamp((mood.foxfire||0)*2.4)):0;
    // Sweep the extra tails behind the hips. When airborne, stream them
    // lower so they leave the shoulders and the wing joints in view.
    if(fan){
      const stream=-.93+.19*wag-.27*turnSweep+.44*lag;
      tail.rotation.y+=(stream-tail.rotation.y)*fan;
      tail.rotation.x+=(.43+.22*soaring+.08*Math.sin(clock*5)-tail.rotation.x)*fan;
    }
    for(const {plume,side} of wisps){
      plume.visible=fan>.01;
      if(!plume.visible)continue;
      plume.scale.setScalar(fan*(.78-.1*soaring));
      plume.rotation.set(.32+.117*Math.sin(clock*5+side)+.22*air,tail.rotation.y+side*(.91+.07*wag),side*.11,'YXZ');
    }
    sway.set(.23*wag-.106*run+lag*.66-.33*turnSweep,.143*Math.sin(clock*3.47)+.171*joy-.18*landing,.28*Math.sin(clock*4.7+.4)+.31*run);
    bell.rotation.z=.113*Math.sin(clock*4)+run*.51*Math.cos(gait*2)-lag*.91+.533*ripple(1.95);
    bell.rotation.x=.51*air*fall-.3*landing;
    for(const wave of ribbons)wave(clock,moving,Math.max(air,leap),turnSweep+lag*1.6,fall);
    fox.scale.setScalar(p.invulnerable>1.28?.87:1);
  }};
}
