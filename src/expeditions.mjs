// Ground, jumps and rewards use the same coordinates as the campaign physics.
// Each pair in gaps describes a ledge followed by open water. A third value
// marks a bridge that stays out of the collider list until its shrine clears.
function route({id,name,kicker,subtitle,accent,sky,glyphs,gates,gaps,stones,thorns,slimes,sparks}){
  const platforms=[];
  let x=0;
  for(const [end,width,key] of [...gaps,[4200,0]]){
    platforms.push({id:id+'-bank-'+x,x,y:600,w:end-x,h:180,type:'ground'});
    if(key)platforms.push({id:id+'-bridge-'+key,x:end,y:600,w:width,h:24,type:'bridge',gate:key});
    x=end+width;
  }
  for(const [x,y,w] of stones)platforms.push({id:id+'-rock-'+x,x,y,w,h:22,type:'stone'});
  const coins=[];
  for(const [start,count,step,y=538] of sparks)for(let i=0;i<count;i++){
    const index=coins.length;
    coins.push({id:id+'-spark-'+index,x:start+i*step,y,glyph:glyphs[index%glyphs.length]});
  }
  return {
    id,name,kicker,subtitle,accent,sky,width:4200,spawn:{x:90,y:520},platforms,coins,
    hazards:thorns.map(x=>({id:id+'-thorn-'+x,x,y:576,w:55,h:24})),
    enemies:slimes.map(x=>({id:id+'-ink-'+x,x,y:570,min:x-53,max:x+53})),
    shrines:gates.map(([lessonId,x])=>({id:id+'-'+lessonId,lessonId,x,y:520})),
    portal:{x:4010,y:480,w:92,h:120}
  };
}

export const EXPEDITIONS=[
  route({
    id:'frost',name:'Frostbell Pass',kicker:'Ice slalom',subtitle:'Drift through the bell arches. 左 is left and 右 is right.',
    sky:['#071950','#55fad1'],accent:'#5defef',glyphs:'左右雪山道',
    gates:[['hidari',735],['migi',1830],['tekara',3170]],
    gaps:[[945,159,'hidari'],[2040,149,'migi'],[2600,126],[3440,158,'tekara']],
    stones:[[805,499,107],[1630,508,148],[2280,506,138],[2430,417,160],[3710,515,170]],
    thorns:[2315,3670],slimes:[1650,3070],
    sparks:[[165,7,66],[818,2,69,455],[1138,9,67],[1910,4,68],[2225,6,66],[2320,2,60,462],
      [2470,2,70,373],[2628,2,73,466],[2775,6,69],[3300,4,61],[3630,6,65]]
  }),
  route({
    id:'coast',name:'Koi Coast',kicker:'Wave jumping',subtitle:'Jump from the blue waves to catch three golden koi.',
    sky:['#35cded','#ffecba'],accent:'#24e3d4',glyphs:'海魚泳船島',
    gates:[['umi',785],['oyogu',2120],['tai',3250]],
    gaps:[[1050,146,'umi'],[1760,115],[2320,144,'oyogu'],[3470,165,'tai'],[3770,116]],
    stones:[[891,510,140],[1970,512,109],[3050,515,127],[3635,504,122]],
    thorns:[960,2500],slimes:[1980,3715],
    sparks:[[150,4,58],[391,4,65,460],[655,5,66],[927,2,61,466],[1208,4,55],[1496,4,60,462],
      [1750,3,65,458],[1930,6,65],[2530,4,65],[2780,5,59,465],[3120,6,58],[3680,4,67,441],[3920,3,55]]
  }),
  route({
    id:'festival',name:'Starfall Festival',kicker:'Taiko dash',subtitle:'Dash over the red drum mats. Hit the pulse for extra points.',
    sky:['#29155c','#ec477d'],accent:'#ff9284',glyphs:'祭音楽歌夜',
    gates:[['matsuri',695],['oto',1920],['nagara',3340]],
    gaps:[[921,134,'matsuri'],[1550,112],[2130,155,'oto'],[2920,126],[3570,137,'nagara']],
    stones:[[774,507,124],[1390,493,149],[1690,515,156],[2350,505,128],[2800,512,103],[3080,416,129]],
    thorns:[1110,2420,3120],slimes:[827,1790,3390],
    sparks:[[154,9,60],[795,2,67,463],[1068,7,62],[1560,3,62,465],[1750,7,63],[2300,10,62],
      [2945,2,58,459],[3100,2,57,372],[3215,6,61],[3710,5,65]]
  })
];
