import * as T from '../../assets/vendor/three.mjs';
import { group } from './models.mjs';

// Folded paper forewings and hindwings, hinged on the thorax. Everything
// lives in the fox's local space, so it also works on the little scroll stage.
export function butterfly(model,head){
  const bug=group(head);
  const wings=[];
  const pts=[
    [.004,0,0],[.048,.025,-.11],[.126,.044,-.166],[.182,.036,-.15],
    [.164,.026,-.042],[.108,.021,.003],[.146,.029,.053],[.125,.031,.095],
    [.061,.026,.096],[.036,.01,.141],[.017,0,.044],[.072,.066,-.055],
    [.069,.048,.041]
  ];
  const colors=['#092141','#15688f','#ffec81','#13244c','#29bfcb','#0f4777','#1d779b',
    '#ffc141','#32bacc','#171844','#06316a','#56ffff','#bffff3'];
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors.flatMap(c=>new T.Color(c).toArray()),3));
  geo.setIndex([0,1,11,1,2,11,2,3,11,3,4,11,4,5,11,5,0,11,
    0,5,12,5,6,12,6,7,12,7,8,12,8,9,12,9,10,12,10,0,12]);
  const silk=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
  model.part(bug,'orb','#332140',0,.012,0,.037,.043,.19);
  for(const s of [-1,1]){
    const wing=group(bug);
    model.part(wing,geo,silk,0,0,0,s,1,1);
    model.part(wing,'orb','!#ffffce',s*.121,.052,-.105,.03,.019,.033);
    model.part(bug,'branch','#4d2841',s*.019,.029,-.11,.009,.112,.009,-1.05,0,-s*.38);
    wings.push([wing,s]);
  }
  bug.visible=false;
  return (t,amount,approach,scarce)=>{
    bug.visible=amount>.01;
    if(!bug.visible)return;
    const free=1-approach;
    const span=scarce?.68:1;
    bug.position.set(span*(.36*Math.cos(t*3.04)+.12*Math.cos(t*6.82))*free,
      .014+span*free*(.38+.154*Math.cos(t*4.22)+.19*(1-amount))+.013*Math.cos(t*4),
      -.697-(.29+.094*Math.sin(t*4.13))*free);
    bug.scale.setScalar(amount);
    bug.rotation.set(.12+Math.sin(t*4.8)*.11,Math.sin(t*3.04)*.6+.22,free*Math.sin(t*6.82)*.25);
    const flap=.59+.68*Math.sin(t*31+Math.sin(t*4)*3);
    for(const [wing,s] of wings)wing.rotation.z=s*(flap*free+approach*(.74+Math.sin(t*8)*.26));
  };
}
