// Original pentatonic phrases. Index into the local five-note scale, above
// or below the root. Nulls leave space for the player and ambience.
const SCORES = {
  frost: {
    root:369.994,bpm:96,scale:[0,2,5,7,10],chords:[0,2,-2,1,-3,-1,-2,-1],
    melody:[7,null,5,4,null,3,5,null, 2,null,3,null,null,1,0,null,
            5,null,4,3,2,null,4,null, 3,null,1,null,-1,null,0,null]
  },
  coast: {
    root:349.228,bpm:116,scale:[0,3,5,7,9],chords:[0,-1,2,1,0,3,1,-1],
    melody:[0,null,3,4,null,3,5,6, 4,2,null,1,2,null,0,null,
            3,5,null,6,5,null,4,3, 2,null,4,5,null,2,1,null]
  },
  festival: {
    root:246.942,bpm:120,scale:[0,1,5,7,8],chords:[0,-1,0,3,2,0,-1,0],
    melody:[5,5,6,null,3,5,null,2, 3,4,null,3,0,null,1,2,
            3,null,5,6,7,null,5,3, 4,3,2,3,0,null,0,null]
  },
  wordwood: {
    root:293.665, bpm:108, scale:[0,2,4,7,9], chords:[0,-2,-1,-3,0,1,-2,-1],
    melody:[2,null,3,4,5,null,4,null, 3,null,1,2,0,null,null,null,
            1,3,4,null,2,3,1,null, 0,null,1,2,3,null,null,null],
  },
  workshop: {
    root:329.628, bpm:124, scale:[0,2,5,7,9], chords:[0,0,-2,-3,0,1,3,-2],
    melody:[0,2,null,3,4,null,3,2, 0,null,0,1,3,null,null,4,
            5,null,4,3,null,2,1,null, -2,1,null,0,null,3,2,null],
  },
  sky: {
    root:261.626, bpm:90, scale:[0,2,3,7,10], chords:[0,-3,-2,-1,2,0,-1,-3],
    melody:[5,null,4,null,3,null,1,2, 0,null,null,null,-1,0,2,null,
            3,null,5,6,7,null,null,6, 4,null,3,null,2,null,null,null],
  }
};

export function pitch(world,index){
  const {root,scale}=SCORES[world]||SCORES.wordwood;
  return root * 2**(Math.floor(index/5)+scale[(index%5+5)%5]/12);
}

export class SoundEngine {
  constructor(preferences={}) {
    this.context=null;
    this.mode='title';
    this.world='wordwood';
    this.step=this.scheduledBeats=this.energy=0;
    this.mutedByVisibility=false;
    this.configure(preferences);
  }
  async unlock() {
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio)return false;
    try{
      if(!this.context){
        this.connect(new Audio({latencyHint:'interactive'}));
        this.timer=setInterval(()=>this.scheduleMusic(),36);
      }
      await this.context.resume();
      return this.context.state==='running';
    }catch{return false;}
  }
  connect(ctx) {
    this.context=ctx;
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-16;
    limiter.ratio.value=4;
    limiter.connect(ctx.destination);
    const gain=(volume,target)=>{
      const node=ctx.createGain();node.gain.value=volume;node.connect(target);return node;
    };
    this.master=gain(.79,limiter);
    this.musicBus=gain(0,this.master);
    this.fxBus=gain(0,this.master);
    // A short stereo reflection field and two staggered mountain echoes.
    const room=ctx.createConvolver();
    const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.85),ctx.sampleRate);
    for(let side=0;side<2;side++){
      const samples=impulse.getChannelData(side);
      for(let i=0;i<samples.length;i++)samples[i]=(2*Math.random()-1)*(1-i/samples.length)**3;
    }
    room.buffer=impulse;
    room.connect(gain(.27,this.master));
    for(const bus of [this.fxBus,this.musicBus])bus.connect(room);
    for(const side of [-1,1]){
      const echo=ctx.createDelay();
      echo.delayTime.value=side===1?.377:.251;
      this.fxBus.connect(echo);this.musicBus.connect(echo);
      const pan=ctx.createStereoPanner();pan.pan.value=side*.76;
      echo.connect(pan);pan.connect(gain(side===1?.086:.124,this.master));
    }
    this.air=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
    const samples=this.air.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const breeze=ctx.createBufferSource(), filter=ctx.createBiquadFilter();
    breeze.buffer=this.air;breeze.loop=true;
    filter.type='lowpass';filter.frequency.value=575;
    breeze.connect(filter);filter.connect(gain(.164,this.musicBus));breeze.start();
    const gust=ctx.createOscillator();
    gust.frequency.value=.12;gust.connect(gain(271,filter.frequency));gust.start();
    this.startTime=ctx.currentTime;
    this.nextTime=ctx.currentTime+.06;
    this.applyGains();
  }
  voice(source,bus,t,duration,peak,attack,pan) {
    const ctx=this.context;
    const envelope=ctx.createGain(),stereo=ctx.createStereoPanner();
    stereo.pan.value=pan;
    envelope.gain.setValueAtTime(.00001,t);
    envelope.gain.linearRampToValueAtTime(peak,t+attack);
    envelope.gain.exponentialRampToValueAtTime(.00001,t+duration);
    source.connect(envelope);envelope.connect(stereo);stereo.connect(bus);
  }
  note(bus,t,freq,duration,level,options={}){
    const {type='sine',to=freq,pan=0,attack=.006}=options;
    const osc=this.context.createOscillator();
    osc.type=type;
    osc.frequency.setValueAtTime(freq,t);
    osc.frequency.exponentialRampToValueAtTime(to,t+duration*.77);
    this.voice(osc,bus,t,duration,level,attack,pan);
    osc.start(t);osc.stop(t+duration+.02);
  }
  rush(bus,t,from,to,duration,level,pan=0){
    const air=this.context.createBufferSource(),filter=this.context.createBiquadFilter();
    air.buffer=this.air;filter.type='bandpass';filter.Q.value=1.25;
    filter.frequency.setValueAtTime(from,t);
    filter.frequency.exponentialRampToValueAtTime(to,t+duration*.82);
    air.connect(filter);
    this.voice(filter,bus,t,duration,level,duration*.21,pan);
    air.start(t,.4*Math.random());air.stop(t+duration);
  }
  bell(bus,t,hz,level,pan=0,length=1.55) {
    this.note(bus,t,hz,length,level,{pan});
    this.note(bus,t,hz*2.014,length*.45,level*.34,{pan:-pan});
    this.note(bus,t,hz*3.78,length*.21,level*.113,{pan});
  }
  drum(bus,t,level){
    this.note(bus,t,128,.55,level,{to:43});
    this.note(bus,t,208,.26,level*.26,{to:89,type:'triangle'});
    this.rush(bus,t,1300,220,.16,level*.35);
  }
  bar(step,t) {
    const bus=this.musicBus, score=SCORES[this.world];
    const i=step%8, bar=Math.floor(step/8)%8;
    const f=index=>pitch(this.world,index);
    const root=score.chords[bar];
    const active=this.mode==='playing';
    if(this.mode==='duel'){
      // Leave the low beat to the tiger's visible drum cue.
      if(this.world!=='festival'&&(i===0||i===3||i===6))this.drum(bus,t,i===0?.63:.35);
      if(i%2===0)this.note(bus,t,f(root-10+(i===6?2:0)),.38,.34,{type:'triangle',to:f(root-11)});
      if(i%2)this.bell(bus,t,f(root+[0,2,5,3][i>>1]),.082,i%4===1?-.53:.53,.49);
    }
    if(active&&this.world==='festival'&&i%2===0)this.drum(bus,t,i===0?.58:.29);
    if(i===0) {
      for(const semitones of [0,7,12,19]){
        this.note(bus,t,f(root-10)*2**(semitones/12),4.3,.132,{attack:.38,pan:semitones/25-.42});
      }
      this.note(bus,t,f(root-10),1.5,.36,{type:'triangle'});
      if(active)this.drum(bus,t,.47);
    }
    if(active&&i===4)this.drum(bus,t,.21);
    if(active&&[2,6].includes(i))this.rush(bus,t,2500,5400,.14,.089,.34);
    const melody=score.melody[step%32];
    if(melody!=null){
      const freq=f(melody+(bar>3&&i===0?5:0));
      this.note(bus,t,freq,1.22,.169,{type:'triangle',pan:-.24});
      this.bell(bus,t+.003,freq*2,.062,.3);
    }
    if(i%2===1 && (this.energy>0 || this.world==='workshop') && active){
      this.bell(bus,t+.024,f(root+[0,1,2,3,4,5,6,3][i]),.09,.57,.8);
    }
    if(step%64===21 && this.world!=='sky'){
      for(let n=0;n<3;n++)this.note(bus,t+n*.156,1590+n*165,.136,.038,{to:2510,pan:-.8});
    }
  }
  scheduleMusic(){
    const ctx=this.context;
    if(!ctx||ctx.state!=='running'||!this.music||this.mutedByVisibility)return;
    if(this.nextTime<ctx.currentTime)this.nextTime=ctx.currentTime+.018;
    while(this.nextTime<ctx.currentTime+.16){
      this.bar(this.step++,this.nextTime);
      this.scheduledBeats++;
      this.nextTime+=30/SCORES[this.world].bpm;
    }
  }
  cue(kind,combo=1){
    if(!this.sound||this.mutedByVisibility||this.context?.state!=='running')return;
    const bus=this.fxBus,t=this.context.currentTime+.005;
    const f=n=>pitch(this.world,n);
    const bell=(n,delay,amp,pan=0)=>this.bell(bus,t+delay,f(n),amp,pan);
    if(kind==='power'){
      const line={wordwood:[2,4,5,7,10],workshop:[2,7,2,7],sky:[0,3,5,10,12],
        frost:[10,5,8,3,12],coast:[7,5,4,7,9],festival:[-6,0,3,-4,5]}[combo];
      if(combo==='festival'){
        this.drum(bus,t,.85);this.drum(bus,t+.23,.64);
        this.rush(bus,t,7900,108,.7,.61);
      }else if(combo==='workshop'){
        for(let n=0;n<5;n++)this.rush(bus,t+n*.104,3600,1230,.049,.38,n%2?.45:-.45);
      }else if(combo==='coast'){
        for(let n=0;n<8;n++)this.note(bus,t+n*.066,203+n*42,.154,.132,{to:431+n*94,pan:Math.sin(n)});
      }else this.rush(bus,t,276,combo==='sky'?4900:2120,.81,.36);
      line.forEach((n,i)=>bell(n,.097*i,.203,Math.sin(i*1.7)*.64));
    } else if(kind==='challenge'){
      const call={
        wordwood:[1,0,3,5],workshop:[5,2,5,2,7],sky:[-2,0,3,7,10],
        frost:[9,7,4,5,2],coast:[0,-2,1,3,6],festival:[-4,1,0]
      }[this.world];
      this.rush(bus,t,160,1850,.83,.26);
      this.drum(bus,t,.7);
      call.forEach((n,i)=>bell(n,.136*i,.2,Math.sin(i*2)*.58));
    } else if(kind==='pulse'){
      this.drum(bus,t,.53);
      this.note(bus,t,660,.066,.075,{type:'triangle',to:330});
    } else if(kind==='spell'){
      this.rush(bus,t,430,6600,.69,.34,-.3);
      [0,3,5,7,10].forEach((n,i)=>this.note(bus,t+i*.115,f(n),.366,.139,{to:f(n+2),pan:i*.3-.6}));
    } else if(kind==='warning'){
      this.rush(bus,t,3900,270,.86,.41,.31);
      this.note(bus,t,f(2),.87,.28,{type:'triangle',to:f(-9)});
      this.drum(bus,t+.2,.59);
    } else if(kind==='shatter'){
      this.drum(bus,t,.79);
      this.rush(bus,t,6300,520,.48,.37);
      [12,7,9,5,10,12].forEach((n,i)=>bell(n,.041*i,.173,Math.cos(i*3)*.69));
    } else if(kind==='taiko'){
      this.drum(bus,t,.84);
      this.note(bus,t,138,.45,.31,{type:'triangle',to:51});
      this.rush(bus,t,420,3200,.09,.26);
      if(combo>1)for(let i=0;i<3;i++)bell(5+i*2,.07*i,.21);
    } else if(kind==='surf'){
      this.rush(bus,t,370,6100,.69,.47);
      for(let i=0;i<5;i++)this.note(bus,t+i*.068,340+i*93,.135,.105,{to:690+i*170,pan:i*.29-.61});
    } else if(kind==='dig'){
      for(let i=0;i<4;i++)this.rush(bus,t+i*.127,1800,260,.13,.35,.33*(i%2?1:-1));
      bell(5,.46,.21);bell(7,.55,.18);
    } else if(kind==='lantern'){
      const n=[2,4,5,7,9][combo-1]??5;
      this.rush(bus,t,2100,6400,.27,.092);
      bell(n,0,.24,-.24);bell(n+5,.062,.132,.36);
      this.note(bus,t+.08,f(n+2),.24,.06,{type:'triangle',to:f(n+3)});
    } else if(kind==='steer'){
      bell(3+combo,0,.128,(combo-1)*.6);
    } else if(kind==='pass'){
      this.rush(bus,t,170,4200,.65,.28);
      this.drum(bus,t,.43);
      [2,5,7,10].forEach((n,i)=>bell(n,i*.062,.18,(i-1.5)*.41));
    } else if(kind==='yip'){
      // A pair of short rising chirps with a breathy transient.
      for(const [offset,hz] of [[0,622],[.143,786]]){
        this.rush(bus,t+offset,2100,6600,.077,.09);
        this.note(bus,t+offset,hz,.097,.103,{type:'triangle',to:hz*1.82});
        this.note(bus,t+offset+.048,hz*1.82,.085,.08,{to:hz*.93});
      }
    } else if(kind==='coin'){
      const n=5+(combo-1)%8;
      bell(n,0,.29,-.22);bell(n+2,.063,.144,.36);
      if(combo%5===0)bell(n+5,.12,.13);
    } else if(kind==='jump'||kind==='double'){
      const up=kind==='double';
      this.rush(bus,t,210,2700,.37,.36);
      this.note(bus,t,up?420:245,.32,.236,{to:up?1340:784,type:'triangle'});
      if(up)bell(9,.075,.185);
    } else if(kind==='dash'){
      this.rush(bus,t,5400,117,.41,.84,-.39);
      this.rush(bus,t+.04,300,4400,.27,.63,.5);
      this.note(bus,t,287,.5,.37,{to:42,type:'triangle'});
      bell(10,.1,.098);
    } else if(kind==='foxfire'){
      this.rush(bus,t,360,5430,.72,.51,.32);
      this.note(bus,t,98,1.4,.21,{to:196,type:'triangle'});
      [3,5,8,10,12].forEach((n,i)=>bell(n,i*.069,.143,Math.sin(i*1.3)*.77));
    } else if(kind==='hurt'||kind==='stomp'){
      this.drum(bus,t,.64);
      this.note(bus,t,kind==='hurt'?323:152,.33,.19,{type:'triangle',to:kind==='hurt'?61:690});
      if(kind==='stomp')bell(6,.055,.22);
    } else if(kind==='wrong'){
      bell(1,0,.22);bell(0,.15,.19);
    } else if(['shrine','restore','correct','win'].includes(kind)){
      const line={shrine:[0,3,5],correct:[3,5,7,8],restore:[0,2,3,5,7,10],win:[0,3,5,7,8,7,8,10]}[kind];
      if(kind==='restore'||kind==='win'){
        this.rush(bus,t,148,4250,1.2,.33);
        this.drum(bus,t+.1,.67);
        this.note(bus,t,f(-5),2.32,.27,{type:'triangle'});
      }
      line.forEach((n,i)=>bell(n,i*(kind==='win'?.14:.076),.246,i%2?.38:-.38));
    } else this.bell(bus,t,f(6),.14,0,.45);
  }
  configure({music=this.music??true,sound=this.sound??true}={}) {
    this.music=music;this.sound=sound;this.applyGains();
  }
  setMode(mode,world=this.world) {
    if(world!==this.world){
      this.step=0;
      if(this.context)this.nextTime=this.startTime=this.context.currentTime+.03;
    }
    this.world=world;this.mode=mode;this.applyGains();
  }
  applyGains(){
    if(!this.context)return;
    const t=this.context.currentTime;
    const level=this.mode==='duel'?.34:this.mode==='playing'?.39:this.mode==='title'?.23:.093;
    this.musicBus.gain.setTargetAtTime(this.music?level:0,t,.09);
    this.fxBus.gain.setTargetAtTime(this.sound?.65:0,t,.025);
    this.master.gain.setTargetAtTime(this.mutedByVisibility||(!this.sound&&!this.music)?0:.79,t,.03);
  }
  setHidden(hidden){this.mutedByVisibility=hidden;this.applyGains();}
  pulse(){
    if(!this.context||!this.music)return 0;
    const beats=this.step/2+(this.context.currentTime-this.nextTime)*SCORES[this.world].bpm/60;
    return Math.exp(-(beats-Math.floor(beats))*6);
  }
  dispose(){clearInterval(this.timer);this.context?.close();}
}
