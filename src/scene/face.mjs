import * as T from '../../assets/vendor/three.mjs';
import { group } from './models.mjs';
import { coat } from './coat.mjs';

const ink='#281c27', lacquer='#d83322';
const iris=new T.Color('#ffab21'), umber=new T.Color('#5c230d');
const snow=new T.Color('#fffaf0'), honey=new T.Color('#ffddb6');

export function face(body,{oval,locks,line}){
  const head=group(body,0,1.325,-.637);
  const ears=[],eyes=[],brows=[];
  // A sloped brow flows into the bridge of the snout and the broad ruff.
  locks(head,[
    [0,.016,-.468,.048,.048],[0,.014,-.445,.188,.163],
    [0,.015,-.397,.303,.257],[0,.015,-.315,.398,.342],
    [0,.012,-.2,.46,.396],[0,.007,-.074,.498,.42],
    [0,0,.067,.496,.423],[0,0,.196,.452,.391],
    [0,.012,.306,.37,.317],[0,.03,.398,.227,.208],[0,.05,.43,.01]
  ],{dye:'head',hairs:1600,length:.056,sections:32,tint:(v,u)=>snow.clone().lerp(honey,Math.max(0,.5-v.y)*u)});
  // Muzzle, dark lower lip and a moving jaw. Keep the nose crisp at game scale.
  const jaw=group(head,0,-.216,-.371);
  oval(jaw,'ivory',0,-.034,-.088,.304,.145,.329,-.06);
  oval(jaw,ink,0,.003,-.09,.29,.10,.307,.024);
  const tongue=oval(jaw,'#ff7280',0,-.008,-.212,.14,.069,.17,-.21);
  const lick=oval(head,'#ff7c8c',0,-.187,-.686,.102,.121,.041,.21);
  locks(head,[
    [0,-.103,-.706,.054,.027],[0,-.118,-.671,.123,.073],
    [0,-.121,-.615,.168,.103],[0,-.129,-.53,.206,.134],
    [0,-.124,-.425,.257,.187],[0,-.1,-.325,.305,.226],[0,-.09,-.216,.318,.203],
  ],{sections:24,tint:(v,u)=>v.y<-.209?'#ffeed8':'#fff9ee'});
  const nose=group(head,0,-.081,-.685);
  oval(nose,ink,0,0,0,.185,.114,.112,.07);
  oval(nose,'#1b1421',0,-.031,-.006,.116,.082,.102);
  oval(nose,'!#a68c86',-.023,.021,-.051,.063,.014,.009,0,0,.16);
  line(head,ink,[[0,-.14,-.696,.007],[0,-.184,-.671,.006],[0,-.204,-.64,.006]]);
  for(const s of [-1,1]){
    // Low, outward-facing cheek fans and fine guard hairs.
    const cheek=group(head,.313*s,-.126,-.197);
    cheek.rotation.y=s*.85;
    locks(cheek,[[0,0,-.205,.061,.105],[0,.018,-.13,.16,.168],
      [0,.014,-.012,.19,.215],[0,.006,.114,.2,.212],[0,.008,.226,.151,.174],
      [0,.023,.327,.093,.103],[0,.092,.441,.004]],
    {sections:18,hairs:610,seed:6,length:.088,tint:v=>v.y<-.15?'#ffebd1':'#fff9f0'});
    for(let k=0;k<2;k++){
      line(cheek,'ivory',[[.048*s,-.071,.028,.12],[.028*s,-.092-k*.049,.212,.098-k*.014],
        [.004*s,-.049-k*.088,.4-.036*k,.002]]);
      oval(head,lacquer,s*(.372-.009*k),-.099-.064*k,-.372+.004*k,.163-.05*k,.034,.04,0,-s*.735,s*.34);
    }
    for(let i=0;i<3;i++){
      const x=.143+i*.024, y=-.167-i*.012;
      oval(head,'#b99475',s*x,y,-.589+i*.036,.011,.012,.015);
      line(head,'#846156',[[s*x,y,-.593+i*.03,.0038],[s*.291,y+.013-i*.015,-.614+i*.031,.0026],
        [s*(.55-i*.026),y+.064-.068*i,-.59+i*.035,.00035]]);
    }
    line(head,ink,[[0,-.204,-.64,.006],[.066*s,-.218,-.612,.007],[.153*s,-.202,-.547,.009],[.202*s,-.178,-.492,.002]]);
    // Curved ears with a thick outside rim, warm cartilage and a downy inner fold.
    const ear=group(head,s*.292,.245,.042);
    locks(ear,[[0,-.062,0,.168,.14],[0,.026,0,.216,.162],[0,.129,.004,.213,.142],
      [s*.01,.255,.006,.178,.116],[s*.021,.379,.014,.138,.086],[s*.03,.481,.028,.088,.059],
      [s*.036,.559,.047,.043,.039],[s*.038,.601,.067,.004]],
      {dye:'ear',sections:22,hairs:510,seed:12,length:.048,tint:(v,u)=>u>.81?'#b64732':v.z>.02&&u>.56?'#ed6645':'#fff2df'});
    locks(ear,[[0,.04,-.091,.099,.055],[0,.103,-.118,.153,.055],
      [s*.012,.22,-.103,.13,.039],[s*.018,.34,-.079,.096,.03],
      [s*.03,.427,-.052,.056,.018],[s*.037,.525,-.016,.003]],
      {sections:16,tint:(v,u)=>u<.35?'#b54948':u<.74?'#f48172':'#ffc2a0'});
    for(let i=0;i<3;i++)line(ear,'ivory',[
      [(i-1)*.049,.052,-.13,.051],[(i-1)*.046,.123,-.155,.048],
      [(i-1)*.076,.205+(i===1?.069:0),-.151,.002]]);
    ears.push({ear,s});
    // Eyes point slightly outwards. Amber irises darken underneath the upper lid.
    const socket=group(head,s*.222,.038,-.427);
    socket.rotation.set(.068,-s*.497,s*.18,'YXZ');
    const eye=group(socket);
    oval(eye,ink,0,0,0,.203,.231,.072);
    oval(eye,'#491f18',0,-.006,-.015,.172,.203,.059);
    const gaze=group(eye);
    locks(gaze,[[0,-.099,-.031,.004],[0,-.083,-.034,.048,.016],[0,-.048,-.036,.073,.021],
      [0,-.005,-.037,.078,.022],[0,.05,-.036,.069,.018],[0,.089,-.032,.041,.014],[0,.097,-.03,.004]],
      {sections:20,tint:(v,u)=>iris.clone().lerp(umber,Math.min(1,u*1.55))});
    oval(gaze,'!#221623',0,.015,-.051,.098,.162,.029);
    oval(gaze,'!#ffffff',-.028,.052,-.065,.058,.056,.017);
    oval(gaze,'!#fff3c6',.039,-.035,-.063,.023,.023,.009);
    oval(gaze,'!#ffce54',-.028,-.07,-.055,.032,.011,.008,0,0,-.38);
    line(eye,ink,[[-s*.093,.02,.003,.009],[0,.098,.004,.022],[s*.069,.075,0,.02],[s*.142,.074,.009,.002]]);
    const lid=group(socket);
    line(lid,ink,[[-s*.09,-.012,0,.005],[-s*.061,.014,0,.012],[0,.033,-.019,.016],[s*.058,.024,-.009,.014],[s*.113,.008,0,.003]]);
    eyes.push({eye,gaze,lid,s});
    const brow=group(head,s*.205,.195,-.386);
    brow.rotation.y=-s*.535;
    line(brow,'#924532',[[-s*.068,-.018,0,.004],[-s*.028,.01,-.013,.015],[s*.017,.014,-.01,.017],[s*.087,-.005,.013,.002]]);
    brows.push({brow,s});
  }
  line(head,lacquer,[[0,.109,-.469,.001],[0,.218,-.41,.043],[0,.34,-.305,.001]]);
  return {head,animate(t,run,dash,joy,puzzled,sniff,target,enabled,perch,air,interest,landing,magic,brace,recoil,shake){
    const cycle=t%5.73, blink=enabled?Math.max(0,1-Math.min(Math.abs(cycle-2.35),Math.abs(cycle-5.25))*8):0;
    const smile=Math.max(blink,joy*joy,perch*.41,landing*.45,recoil,shake*1.18);
    // A quick nose lick after a sniff. Both ears turn independently to
    // listen between bounds, then fold along the neck on the dive.
    const wet=enabled?Math.max(0,1-Math.abs(t%6.75-3.72)*4.7)*(1-run)*(1-air):0;
    lick.visible=wet>.06;
    lick.position.set(.038*Math.sin(t*15),-.211+.117*wet,-.686-.059*wet);
    lick.scale.y=.144*wet;
    const pant=enabled?(run+joy)*Math.sin(14*t):0;
    nose.position.y=-.081+sniff*.009*Math.sin(t*24);
    jaw.rotation.x=-.007-run*.17-joy*.203-(enabled?.03*Math.sin(5*t):0)-.041*pant;
    jaw.rotation.x-=magic*.367+wet*.116;
    tongue.visible=run+joy+magic>.28;
    tongue.position.z=-.212-.055*(run+joy);
    tongue.rotation.x=-.21+.19*pant;
    for(const {eye,gaze,lid,s} of eyes){
      // A short wink as Quest offers a paw, then look up at the paper light.
      const wink=enabled&&s===1&&joy>.48?Math.max(0,1-Math.abs(t%2.44-.48)*5):0;
      const close=Math.max(smile,wink);
      eye.scale.y=(1-.91*close)*(1+.054*interest);
      eye.visible=close<.65;lid.visible=!eye.visible;
      gaze.position.x=target*.01-s*perch*.017;
      gaze.position.y=interest*.016+.019*(brace+magic);
    }
    for(const {brow,s} of brows)brow.rotation.z=s*(joy*.2-puzzled*.46)-puzzled*.22;
    for(const {ear,s} of ears){
      const twitch=enabled?Math.pow(Math.max(0,Math.sin(t*2.3+s*2)),18)*Math.sin(t*24):0;
      ear.rotation.x=.075+dash*.91+run*(.36+.096*Math.cos(15*t))+twitch*.38+.32*puzzled+.292*air+.32*landing;
      ear.rotation.z=-s*(.325+.14*sniff+.26*puzzled+.11*joy+.18*perch+.15*twitch+.17*landing-.094*interest);
      const listen=enabled?Math.pow(Math.max(0,Math.cos(t*1.88+s*.96)),6)*(1-air):0;
      ear.rotation.y=-s*(.24+.12*target+.26*twitch+.473*listen)+.24*interest*target;
      ear.rotation.x+=brace*.63+recoil*.74-.18*magic+shake*Math.sin(t*26-s*.56)*.49;
    }
  }};
}
