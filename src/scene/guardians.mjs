import * as T from '../../assets/vendor/three.mjs';
import { group } from './models.mjs';
import { glow } from './shrines.mjs';

const black='#1e162b',cream='#fff1c8',gold='#ffb633',coral='#e64027',wine='#7b273c';
const sides=[-1,1],tau=Math.PI*2;
const orb='orb',gem='gem',bud='bud';

// Each rig faces local +Z. Horns, feathers and markings are attached to
// articulated joints so they follow the guardian's gaze and reaction.
export function makeGuardian(m,map,boss){
  const root=group(m.scene),body=group(root),head=group(body);
  const part=m.part.bind(m), eyes=[], motions=[];
  const shine='!'+boss.color;
  const oval=(parent,c,x,y,z,w,h=w,d=w,rz=0)=>part(parent,orb,c,x,y,z,w,h,d,0,0,rz);
  const bar=(parent,c,a,b,r,shape='branch',depth=r)=>{
    const v=new T.Vector3(...b).sub(new T.Vector3(...a));
    const q=part(parent,shape,c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length()+.035,depth);
    q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return q;
  };
  const ring=(parent,c,x,y,z,r,t=.85)=>part(parent,'torus',c,x,y,z,r,r,t);
  function eye(x,y,z,size,tilt,colour){
    const s=Math.sign(x),e=group(head,x,y,z);
    e.scale.setScalar(size);e.rotation.z=s*tilt;e.rotation.y=s*.225;
    oval(e,black,0,0,0,.97,.99,.34);
    oval(e,'!'+colour,0,-.023,.123,.805,.82,.209);
    const iris=group(e,0,0,.228);
    oval(iris,black,0,.033,0,.473,.669,.14);
    oval(iris,'!#fffef7',-.117,.192,.081,.171);
    oval(iris,'!#fffdbf',.112,-.177,.091,.074);
    oval(e,black,.066*s,.343,.146,1.07,.19,.21,s*.125);
    eyes.push({e,iris,size});
  }
  function jewel(parent,x,y,z,size,c){
    part(parent,gem,gold,x,y,z,size*.83,size*1.33,size*.71);
    part(parent,gem,'!'+c,x,y,z+size*.13,size*.616,size*1.082,size*.68);
  }
  function ruff(parent,c,x,y,z,w,h,angle){
    return part(parent,bud,c,x,y,z,w,h,w*.78,.08,0,angle);
  }
  function paws(c,tip,x,y,z){
    for(const s of sides){
      const paw=group(body,s*x,y,z);
      oval(paw,c,0,0,0,1.05,1.12,1.19);
      for(let j=-1;j<=1;j++)oval(paw,tip,j*.29,-.18+.1*Math.abs(j),.413,.351,.48,.42);
      motions.push((t,cast)=>{paw.position.y=y+.087*Math.sin(t*2+s)+cast*(.68+s*.24);paw.rotation.x=cast*-.78;});
    }
  }
  function collar(y,width){
    oval(body,coral,0,y,0,width,.668,2.54);
    oval(body,wine,0,y-.134,0,width*.97,.478,2.48);
    ring(body,gold,0,y-.3,1.33,.37,.96);
    jewel(body,0,y-.3,1.42,.396,boss.color);
  }
  function maskBear(){
    const brown='#87472f',tan='#b96432',ink='#322132';
    oval(body,brown,0,-1.681,-.18,4.11,3.65,3.06);
    oval(body,cream,0,-1.977,.626,3.49,3.038,1.92);
    collar(-1.34,3.59);
    oval(head,tan,0,.021,0,4.332,3.114,2.969);
    oval(head,cream,0,-.627,.312,4.36,2.02,2.471);
    for(const s of sides){
      oval(head,ink,s*1.6,1.06,-.14,1.314);
      oval(head,'#ca6149',s*1.596,1.057,.328,.836,.85,.344);
      oval(head,ink,s*.99,.019,1.197,1.965,1.24,.645,-s*.28);
      eye(s*.911,.013,1.461,.715,.18,'#edac28');
      oval(head,cream,s*.76,.676,1.347,.595,.194,.155,s*.224);
      for(let i=0;i<3;i++)oval(head,'#eb754b',s*(1.204+i*.178),-.661,.994-i*.096,.127,.273,.16,-.27);
    }
    oval(head,cream,0,-.447,1.38,1.466,.921,.738);
    oval(head,black,0,-.253,1.765,.632,.393,.303);
    oval(head,'!#fff1cd',-.124,-.172,1.91,.155,.071,.034);
    for(const s of sides)bar(head,black,[0,-.551,1.742],[s*.274,-.641,1.675],.05,'pillar');
    const hat=group(head,-.162,1.555,0);
    oval(hat,'#1f854b',0,0,0,3.28,.366,2.52);
    for(let i=0;i<9;i++){
      const a=i*tau/9;
      oval(hat,i%2?'#52be57':'#92d447',1.21*Math.cos(a),.018,1.022*Math.sin(a),1.1,.32,.91);
    }
    bar(hat,'#b9cc42',[0,.02,0],[.297,.625,0],.21);
    ruff(hat,'#9bdf3e',.647,.703,0,.458,1.1,-1.19);
    motions.push(t=>hat.rotation.z=.106+Math.sin(t*2)*.078);
    jewel(head,0,.692,1.527,.331,'#adff69');
    paws(ink,tan,1.91,-1.39,1.004);
    // A big ink-stained tail arcs up behind Sumi.
    const tail=group(body,1.01,-1.71,-1.67);
    for(let i=0;i<7;i++)oval(tail,i%2?ink:brown,1.28+i*.28,-.29+i*.41,-.534,1.421,1.18,1.738,-.52);
    motions.push(t=>tail.rotation.z=.15*Math.sin(t*1.78));
  }
  function cog(parent,x,y,z,r,offset){
    const g=group(parent,x,y,z);
    ring(g,gold,0,0,0,r,1.75);
    ring(g,shine,0,0,.06,r*.785,1);
    for(let i=0;i<12;i++){
      const a=i*tau/12;
      part(g,'box',gold,Math.sin(a)*r,Math.cos(a)*r,.012,.24*r,.34*r,.199,0,0,-a);
      if(i%3===0)part(g,'box','#a96031',0,0,-.09,.166,1.96*r,.164,0,0,a+.25);
    }
    motions.push((t,cast)=>g.rotation.z=offset*(t*.34+cast*.37));
  }
  function wings(mechanical){
    const colours=mechanical?['#147578','#29acaa','#2b4558',gold]:['#fff6d8','#ed7c69','#ba304a','#55366d'];
    for(const s of sides){
      const g=group(body,s*1.034,-.883,-.41);
      for(let i=0;i<9;i++){
        const a=i*.211-.824;
        const tip=[s*(1.27+3.68*Math.cos(a)),.55+3.483*Math.sin(a),-.76];
        const base=[s*.41,.13,-.3];
        bar(g,colours[i%3],base,tip,1.131,mechanical?'box':gem,.325);
        bar(g,i%2?gold:shine,tip.map((v,j)=>v*.741+base[j]*.259),tip,.209,gem,.275);
      }
      for(let i=0;i<6;i++){
        const a=i*.341-.87;
        bar(g,mechanical?gold:cream,[0,0,.012],[s*(1.07+1.778*Math.cos(a)),.38+2.563*Math.sin(a),-.228],.855,bud,.52);
      }
      if(mechanical)cog(g,s*1.474,.34,.136,.794,s);
      motions.push((t,cast,hit)=>{
        g.rotation.z=s*(.18+Math.sin(t*(mechanical?1.9:2.54))*.156+cast*.352-hit*.355);
        g.rotation.y=s*(.062+.162*Math.sin(t*1.82));
      });
    }
  }
  function owl(){
    const shell='#154651',brass='#c4792d',teal='#2e948a';
    wings(true);
    oval(body,shell,0,-1.736,0,3.12,3.7,2.51);
    for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)
      ruff(body,i%2?brass:teal,j*.66,-2.72+i*.4+.16*Math.abs(j),1.04,.873,1.328,.24*j);
    oval(head,shell,0,0,-.35,4.432,3.378,2.6);
    for(const s of sides){
      bar(head,teal,[s*.49,0,0],[s*2.58,2.063,0],1.451,gem,1.302);
      oval(head,brass,s*.989,.008,.544,2.225,2.348,.842);
      oval(head,shell,s*.984,.049,.803,1.958,1.999,.616);
      cog(head,s*.987,.041,1.17,.775,s);
      eye(s*.986,.027,1.165,1.226,.08,'#ffcc37');
      bar(head,gold,[s*.106,.414,1.462],[s*2.344,1.501,1.092],.441,gem,.434);
      bar(head,brass,[s*1.91,-.154,.493],[s*1.241,-1.622,.548],.786,gem,.591);
    }
    part(head,gem,gold,0,-.52,1.484,.767,1.398,.805,-.29);
    jewel(head,0,1.01,1.122,.607,'#74fcda');
    cog(body,0,-1.832,1.466,.507,-1);
    jewel(body,0,-1.85,1.55,.468,'#a7ffff');
  }
  function crane(){
    wings(false);
    oval(body,cream,0,-1.93,-.148,2.684,2.972,2.211);
    for(let i=0;i<8;i++){
      const u=i/7;
      oval(body,'#fff5d5',.442*Math.sin(u*Math.PI*1.6),-1.88+u*2.23,.512+.363*u,1.308-u*.45,1.27,.931);
    }
    for(const s of sides){
      for(let i=0;i<4;i++)bar(head,i%2?cream:coral,[s*.323,.385,.677],[s*(1.834+i*.21),2.01-.436*i,-.79],.54,gem,.326);
      bar(body,'#603450',[s*.423,-1.514,1.118],[s*1.033,-3.568,1.04],.67,gem,.433);
    }
    oval(head,cream,0,.25,.617,2.947,2.155,2.04);
    oval(head,coral,0,1.211,.503,1.31,.624,1.26);
    for(const s of sides){
      oval(head,'#41324f',s*.943,.183,1.179,1.121,.675,.607,s*.409);
      eye(s*.849,.207,1.436,.612,.2,'#ffbe37');
      ring(head,gold,s*1.372,-.244,.938,.218,.723);
      jewel(head,s*1.372,-.76,.938,.26,'#ff8aad');
    }
    part(head,gem,'#ffab31',0,-.322,1.844,.75,.755,2.164,.596);
    jewel(body,0,-1.504,1.24,.699,boss.color);
    for(let j=0;j<7;j++)bar(body,j%2?coral:cream,[0,-1.884,0],[(j-3)*1.1,-4.81,-2.282],1.17,gem,.335);
  }
  function antlers(length,c){
    for(const s of sides){
      let a=[s*.759,.74,-.115];
      for(let i=0;i<4;i++){
        const b=[s*(1.267+.53*i),1.324+length*(.353*i+.226*Math.sin(i*2)),.249*i-.4];
        bar(head,c,a,b,.385-.065*i);
        const budTip=[b[0]-s*.094,b[1]+length*(i===2?.846:.57),b[2]];
        bar(head,c,b,budTip,.248-.027*i);
        jewel(head,...budTip,.163,boss.color);
        a=b;
      }
    }
  }
  function kirin(){
    const ice='#89cdf3',navy='#3555a0';
    antlers(1.18,'#88fafa');
    oval(body,navy,0,-2,-.336,2.682,3.78,2.523);
    for(let i=-3;i<=3;i++)ruff(body,i%2?'#cceaff':'#87c9fc',.475*i,-1.661+.236*Math.abs(i),.798,.956,3.39-.348*Math.abs(i),.182*i);
    for(const s of sides){
      ruff(head,navy,s*1.581,.38,-.093,.879,2.1,-s*1.024);
      ruff(head,'#76edff',s*1.675,.483,.095,.537,1.647,-s*1.024);
      for(let j=0;j<3;j++)ruff(head,ice,s*(1.4+j*.113),-.581+j*.214,.185,.526,1.548,-s*.74);
      jewel(body,s*.748,-2.44,1.033,.485,ice);
    }
    oval(head,ice,0,.015,.212,2.973,2.651,2.224);
    oval(head,'#e4fcff',0,-.493,.852,1.587,2.001,1.24);
    for(const s of sides){
      eye(s*.739,-.108,1.166,.706,.245,'#2adfc1');
      for(let j=0;j<3;j++)oval(head,'!#efffff',s*(.956+j*.128),.541-.106*j,1.054-j*.112,.133);
    }
    oval(head,'#fffaf4',0,-.983,1.36,1.365,.88,1);
    oval(head,navy,0,-.816,1.844,.636,.318,.242);
    jewel(head,0,.727,1.229,.522,'#83ffff');
    jewel(body,0,-1.86,1.382,.614,'#b4fdff');
  }
  function dragon(){
    const aqua='#138294',mint='#86ffdc';
    // A continuous travelling wave runs from the neck to the tail.
    for(const s of sides)for(let i=0;i<22;i++){
      const u=i/21,link=group(body,s*(.627+u*5.58),0,-1.271-u);
      const r=1.906-u*.869;
      oval(link,aqua,0,0,0,r,r,r);
      oval(link,'#a8eed6',0,-r*.159,.22,r*.815,r*.727,r*.824);
      part(link,gem,i%2?gold:mint,0,r*.525,0,.316,.857,.376);
      motions.push(t=>link.position.y=-2.674+Math.sin(u*5.37+t*1.68+s)*1.124+u*1.88);
    }
    antlers(.82,gold);
    for(const s of sides){
      for(let i=0;i<6;i++){
        const a=i*.398-.904;
        bar(head,i%2?'#0acdc2':mint,[s*.661,0,0],[s*(1.245+1.542*Math.cos(a)),2.312*Math.sin(a),-.52],1.059,gem,.756);
      }
    }
    oval(head,aqua,0,0,0,3.774,2.805,2.852);
    oval(head,'#ffe9b1',0,-1.178,1.309,2.226,.859,1.403);
    oval(head,'#4bc8be',0,-.725,1.443,2.522,1.165,1.4);
    for(const s of sides){
      eye(s*.951,.115,1.18,.841,.185,'#fe9734');
      ruff(head,mint,s*.98,.752,1.088,.342,1.984,-s*1.193);
      oval(head,black,s*.552,-.516,2.044,.269,.167,.112);
      part(head,'cone',cream,s*.831,-1.258,1.857,.284,.631,.282,Math.PI);
      const whisker=group(head,s*.838,-.822,1.984);
      let a=[0,0,0];
      for(let i=1;i<13;i++){
        const b=[s*.264*i,.377*Math.sin(i*.545)+i*.068,-.138*i];
        bar(whisker,gold,a,b,.091-i*.004,'pillar');a=b;
      }
      motions.push(t=>whisker.rotation.z=s*.158*Math.sin(t*2.26+s));
    }
    jewel(head,0,.863,1.252,.598,'#ffec77');
  }
  function tiger(){
    const fur='#f17920';
    oval(body,fur,0,-1.855,-.1,3.743,3.63,2.861);
    oval(body,cream,0,-1.989,.365,3,3.333,2.516);
    oval(head,fur,0,0,0,4.09,3.203,2.951);
    collar(-1.444,3.835);
    paws(fur,cream,1.896,-1.669,1.11);
    for(const s of sides){
      oval(head,black,s*1.479,1.111,-.169,1.357);
      oval(head,coral,s*1.504,1.153,.234,.958,.919,.41);
      for(let i=0;i<3;i++){
        ruff(head,cream,s*(1.4+.104*i),-.881+.266*i,.592,.737,1.34,-s*(.81+i*.123));
        bar(head,black,[s*2.179,.585-.416*i,.713],[s*1.166,.329-.375*i,1.143],.42,'cone',.332);
      }
      eye(s*.847,.021,1.262,.801,.31,'#ffdb63');
      oval(head,cream,s*.437,-.592,1.366,1.186,.909,.681);
      for(let j=0;j<3;j++)bar(head,cream,[s*.704,-.572,1.475],[s*2.462,-.458-.314*j,1.06],.048,'pillar');
    }
    for(let j=-1;j<=1;j++)part(head,'cone',black,j*.446,.973,1.275,.356,1.084-Math.abs(j)*.39,.364,Math.PI+.52,0,j*.2);
    oval(head,black,0,-.44,1.699,.667,.363,.269);
    jewel(head,0,1.102,1.478,.427,'#ff322e');
    const drums=group(body,0,.071,-1.538);
    for(let i=0;i<8;i++){
      const a=tau*i/8,d=group(drums,3.466*Math.sin(a),2.68*Math.cos(a),0);
      part(d,'pillar',coral,0,0,0,1.584,.873,1.584,Math.PI/2);
      part(d,'pillar',cream,0,0,.44,1.472,.064,1.472,Math.PI/2);
      ring(d,black,0,0,.504,.735,1.164);
      ring(d,coral,0,0,.487,.439,.745);
      for(let j=0;j<3;j++){
        const w=j*tau/3;
        oval(d,wine,.217*Math.sin(w),.217*Math.cos(w),.508,.218,.326,.058,-w);
      }
      motions.push((t,cast)=>d.scale.setScalar(.94+.08*Math.cos(t*tau)+cast*.167));
    }
    motions.push(t=>drums.rotation.z=.12*Math.sin(t*.83));
  }
  ({wordwood:maskBear,workshop:owl,sky:crane,frost:kirin,coast:dragon,festival:tiger})[boss.id]();
  const flare=glow(head,map,boss.color,0,.828,1.626,1.34,.46);
  return {root,pose(t,look,cast,hit,peace){
    body.position.y=Math.sin(t*1.85)*.117+cast*.237-hit*.358;
    body.rotation.z=.023*Math.sin(t*1.634)+hit*.163;
    head.rotation.set(-.04+cast*.24-hit*.432+peace*.216,.208*look+.058*Math.sin(t*1.37),.036*Math.cos(1.69*t));
    const blink=Math.pow(Math.max(0,Math.cos(t*1.534+2.87)),155);
    for(const {e,iris,size} of eyes){
      e.scale.y=size*(1-.932*Math.max(blink,peace,hit*.91));
      iris.position.x=look*.087;
    }
    flare.material.opacity=.38+.18*Math.sin(t*2)+cast*.41;
    for(const move of motions)move(t,cast,hit);
  }};
}
