import { Duel } from './duel.mjs';
import { GUARDIANS } from './guardians.mjs';
import { SPELLS } from './powers.mjs';

const $=id=>document.getElementById(id);
const focus=el=>el.focus({preventScroll:true});
const labels={
  wordwood:'Sniff out the buried kanji',workshop:'Rotate the answer into the lock',
  sky:'Collect the three phrases',frost:'Skate the route',coast:'Jump at high tide',festival:'Echo the beat'
};

export class Battle {
  constructor(app){
    this.app=app;this.root=$('duel');
    if(!app.engine.renderer){
      this.sprites=new Image();
      this.sprites.src=new URL('../assets/duel-fox.webp',import.meta.url).href;
    }
    this.options=[...$('duel-options').children];
    this.options.forEach((el,i)=>el.onclick=()=>this.select(i));
    $('duel-prev').onclick=()=>this.turn(-1);
    $('duel-next').onclick=()=>this.turn(1);
    $('duel-go').onclick=()=>this.act();
    $('duel-hint').onclick=()=>this.clue();
    $('duel-assist').onclick=()=>{
      this.run.assist=!this.run.assist;
      this.run.feedback='';this.run.version++;
    };
    $('duel-pause').onclick=()=>this.pause();
    $('duel-resume').onclick=()=>this.resume();
    $('duel-menu').oncancel=e=>{e.preventDefault();this.resume();};
    $('duel-exit').onclick=()=>this.exit();
    this.root.addEventListener('pointerdown',e=>{this.swipe=[e.clientX,e.clientY];});
    this.root.addEventListener('pointerup',e=>{
      if(!this.swipe||e.target.closest('button'))return;
      const dx=e.clientX-this.swipe[0],dy=e.clientY-this.swipe[1];
      if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy))this.turn(Math.sign(dx));
      else if(dy< -44)this.act();
      else if(Math.abs(dx)<15&&Math.abs(dy)<15&&this.run?.state==='aim'){
        const {width:w,height:h}=this.root.getBoundingClientRect();
        const x=w*.5+this.run.x*Math.min(h*.43,w*.3);
        if(Math.abs(e.clientX-x)<Math.min(.17*h,.19*w)&&Math.abs(e.clientY-.731*h)<h*.095)this.clue();
      }
      this.swipe=null;
    });
  }
  open(run,practice=false){
    this.practice=practice;this.run=run;
    const app=this.app,renderer=app.engine.renderer;
    app.setPhase('duel');
    this.root.hidden=false;this.paused=false;
    this.root.dataset.rival=run.id;
    this.root.style.setProperty('--aura',run.boss.color);
    this.root.style.setProperty('--night',run.boss.dark);
    this.root.querySelector('.duel-flat').hidden=!!renderer;
    $('duel-kind').textContent=(practice?'Practice':'Guardian')+' · '+run.boss.title;
    $('duel-name').textContent=run.boss.name;
    this.stage=renderer?.battleStage(run.boss);
    this.last=0;this.prior=-1;this.beat=0;this.swipe=null;
    app.audio.setMode('duel',run.id);
    void app.audio.unlock().then(()=>{if(this.run===run)app.audio.cue('challenge');});
    this.draw(0);focus(this.root);
  }
  preview(id){
    this.open(new Duel(id,{assist:!this.app.engine.effects}),true);
  }
  pause(){
    if(!this.run||this.paused)return;
    this.paused=true;
    const {boss,sealed}=this.run;
    $('duel-menu-title').textContent=boss.name+' · '+boss.move;
    $('duel-guide').textContent=boss.rule+' Move with A and D or tap a target. Use Space or the action button to commit. Pet Quest or press H for a clue. Each seal earns 250 points, or 150 with a hint or retry.';
    $('duel-exit').textContent=this.practice?'Boss selection':sealed?'Claim victory':'Return to trail';
    this.app.audio.setMode('pause',boss.id);
    $('duel-menu').showModal();focus($('duel-resume'));
  }
  resume(){
    $('duel-menu').close();this.paused=false;this.last=0;
    this.app.audio.setMode('duel',this.run.id);
    focus(this.root);
  }
  exit(){
    const {run,app,practice}=this;
    if(!run)return;
    $('duel-menu').close();
    this.root.hidden=true;
    this.stage?.dispose();this.stage=null;this.run=null;
    if(practice){
      app.setPhase('title');app.renderTrails(true);
      $('trail-dialog').showModal();focus($('boss-mode'));
    }else if(run.sealed){
      app.store.unlockCharm(run.id);app.syncCharm();
      app.engine.finish();
    }else{
      app.engine.retreat();app.setPhase('playing');app.focusGame();
    }
  }
  select(i){
    if(this.run.aim(i))this.app.audio.cue('click');
  }
  clue(){
    if(this.run.state!=='aim')return;
    this.run.reveal();
    if(this.run.hinted){
      this.stage?.actor.cheer();
      this.app.audio.cue('yip');
    }
  }
  turn(dir){
    if(this.run.steer(dir))this.app.audio.cue('click');
  }
  act(){
    if(this.run.sealed){this.exit();return;}
    const event=this.run.act();
    const cue={cast:'spell',counter:'warning',miss:'jump',drum:'taiko',next:'lantern',retry:'yip'}[event];
    if(cue)this.app.audio.cue(cue);
  }
  key(e){
    if(this.paused)return;
    if(e.repeat){
      if(e.key===' '||e.key==='Enter')e.preventDefault();
      return;
    }
    // Keep Tab and native activation available to keyboard-only players.
    if(e.key==='Enter'&&e.target instanceof HTMLButtonElement)return;
    const key=e.key.toLowerCase();
    if(key==='escape')this.pause();
    else if(['a','arrowleft'].includes(key))this.turn(-1);
    else if(['d','arrowright'].includes(key))this.turn(1);
    else if(/^[1-3]$/.test(key))this.select(Number(key)-1);
    else if([' ','arrowup','enter','e'].includes(key))this.act();
    else if(key==='h'||key==='f')this.clue();
    else if(key==='m')this.app.togglePreference('music');
    else return;
    e.preventDefault();
  }
  sync(){
    const r=this.run,c=r.challenge,boss=r.boss,state=r.state;
    this.prior=r.version;
    const aim=state==='aim',done=state==='success'||r.sealed;
    const result=done||state==='fallen'||state==='retry';
    this.root.dataset.mode=state;
    $('duel-hearts').textContent='♥'.repeat(r.health)+'♡'.repeat(3-r.health);
    $('duel-hearts').setAttribute('aria-label',r.health+' hearts');
    const seals=$('duel-seals');
    seals.setAttribute('aria-label',r.remaining+' seals left');
    [...seals.children].forEach((s,i)=>s.classList.toggle('broken',i>=r.remaining));
    $('duel-prompt').textContent=c.prompt;
    $('duel-line').textContent=c.line;
    $('duel-steps').textContent=r.required>1?
      r.id==='festival'?'Beat '+Math.min(r.step+1,r.required)+' of '+r.required:
      r.chosen.map(i=>c.choices[i]).join(r.id==='frost'?'   ·   ':'')+'  '+('◇ '.repeat(r.required-r.step)):'';
    $('duel-options').hidden=result;
    this.options.forEach((el,i)=>{
      const word=c.choices[r.pad[i]],hidden=r.hidden(i);
      const text=r.spent(i)?'✓':hidden?'墨 ？':word;
      el.lastElementChild.textContent=text;
      el.lastElementChild.lang=r.id==='frost'?'en':'ja';
      el.dataset.wide=text.length>5?'yes':'no';
      el.setAttribute('aria-pressed',String(i===r.index));
      el.setAttribute('aria-label',hidden?'Sniff mound '+(i+1):text);
      el.disabled=!aim||r.spent(i);
    });
    const panel=$('duel-result');panel.hidden=!result;
    if(result){
      const [code,title,body]=panel.children;
      title.textContent=r.sealed?boss.name+' defeated!':done?'Seal broken':state==='fallen'?'Quest needs a rest':'Try a different path';
      code.textContent=done?r.sealed?(this.practice?'Try on · ':'Charm earned · ')+boss.charm+'  ·  +'+r.score:
        'Seal '+(r.round+1)+' / 3   ·   +'+r.earned:state==='fallen'?'Return with three hearts':'Guardian counter  ·  −1 ♥';
      body.textContent=done?r.feedback:'You chose '+c.choices[r.token]+'. '+r.feedback;
      this.app.announce(title.textContent+'. '+r.feedback);
    }
    $('duel-go').firstElementChild.textContent=r.sealed&&this.practice?'Boss selection':r.action;
    $('duel-go').disabled=r.casting||r.spent(r.index)&&aim;
    for(const name of ['duel-prev','duel-next','duel-hint']){
      $(name).hidden=result;$(name).disabled=!aim;
    }
    $('duel-hint').setAttribute('aria-pressed',String(r.hinted));
    $('duel-assist').hidden=result||!r.timed;
    $('duel-assist').setAttribute('aria-pressed',String(r.assist));
    $('duel-assist').textContent=r.assist?'Auto ✓':'Assist';
    $('duel-assist').title=r.assist?'Enable manual timing':'Automatically time jumps and drum hits';
    $('duel-timing').hidden=!r.timed||result||r.assist;
    const action=state==='counter'?'Watch out!':state==='cast'?'Foxfire!':r.feedback;
    const rule=$('duel-rule');
    rule.textContent=result?(r.sealed?(this.practice?'Win on the trail to learn ':'Power learned · ')+SPELLS[r.id].name:''):action||(
      r.hinted?c.hint:r.assist&&r.timed?'Timing assist · Choose your answer and press '+boss.action+
      (r.id==='festival'?' '+r.required+'×':''):boss.rule);
    rule.dataset.hint=String(r.hinted);
    if(aim)this.app.announce(c.prompt+' '+c.line+'. '+rule.textContent);
  }
  frame(time){
    if(this.paused)return;
    const dt=this.last?Math.max(0,Math.min(.072,(time-this.last)/1000)):0;
    this.last=time;
    const r=this.run,event=r.tick(dt);
    if(event){
      if(event==='defeat')this.stage?.actor.adorn(r.id);
      const cue={defeat:'win',break:'shatter',link:'lantern',hurt:'hurt'}[event];
      if(cue)this.app.audio.cue(cue);
    }
    if(!r.assist&&r.id==='festival'&&this.beat!==Math.floor(r.time)){
      this.beat=Math.floor(r.time);
      if(r.state==='aim')this.app.audio.cue('pulse');
    }
    this.draw(dt);
  }
  draw(dt){
    const r=this.run;
    if(this.prior!==r.version)this.sync();
    if(r.timed&&!r.assist){
      const meter=$('duel-timing');
      meter.firstElementChild.firstElementChild.style.left=r.meter*100+'%';
      meter.dataset.ready=String(r.ready);
      meter.lastElementChild.textContent=r.ready?(r.id==='coast'?'Jump!':'Beat!'):(r.id==='coast'?'Wave':'Wait');
    }
    if(r.id==='workshop'){
      this.options.forEach((el,i)=>{
        const shift=r.slide+(i===0&&r.slide<0?3*Math.abs(r.slide):i===2&&r.slide>0?-3*Math.abs(r.slide):0);
        el.style.translate=this.app.engine.effects?shift*Math.min(innerWidth*.3,innerHeight*.43)+'px 0':'';
      });
    }else for(const el of this.options)el.style.translate='';
    if(this.stage)this.stage.draw(r,dt,this.app.engine.effects);
    else this.classic();
  }
  classic(){
    const canvas=$('duel-sprite'),w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h)return;
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext('2d');ctx.clearRect(0,0,w,h);
    const r=this.run;
    const effects=this.app.engine.effects;
    const x=w*.5+(r.sealed?0:r.x)*Math.min(h*.43,w*.3);
    const hop=effects&&r.state==='cast'?Math.sin(Math.PI*r.progress):0;
    const size=Math.min(h*.295,w*.434),y=h*(.82-.124*hop);
    for(let i=-1;i<=1;i++){
      const mid=w/2+i*Math.min(h*.43,w*.3);
      ctx.fillStyle='#0b142d8c';ctx.beginPath();
      ctx.ellipse(mid,h*.81,Math.min(h*.13,w*.132),h*.032,0,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle=i===r.index-1?r.boss.color:'#aecbea66';ctx.lineWidth=3;ctx.stroke();
    }
    if(!this.sprites.naturalWidth)return;
    const charm=r.sealed?r.id:this.app.store.value.preferences.charm;
    const row=1+Object.keys(GUARDIANS).indexOf(charm);
    const col=r.sealed?4:hop?2:['retry','fallen','counter'].includes(r.state)?3:
      r.x!==r.index-1?1:r.id==='wordwood'&&r.sniff>.3&&effects?5:0;
    const dw=this.sprites.naturalWidth/6,dh=this.sprites.naturalHeight/7;
    const bounce=effects?Math.sin(r.time*4.1)*.014:0;
    ctx.save();
    ctx.translate(x,y);ctx.scale(!r.sealed&&r.x>0?-1:1,1+bounce);
    ctx.drawImage(this.sprites,col*dw,row*dh,dw,dh,-size*.5,-size*.717,size,size*dh/dw);
    ctx.restore();
    if(effects&&(r.state==='cast'||r.state==='counter')){
      const f=r.state==='cast'?r.progress:1-r.progress;
      const px=x+(w*.5-x)*f,py=h*(.74-.41*f-.134*Math.sin(Math.PI*f));
      ctx.fillStyle='#fffadf';ctx.shadowBlur=21;
      ctx.shadowColor=r.state==='cast'?r.boss.color:'#ff5c5c';
      ctx.beginPath();ctx.arc(px,py,Math.min(w,h)*.026,0,Math.PI*2);ctx.fill();
      ctx.shadowBlur=0;
    }
  }
}

export function bossCard(id,number,won){
  const b=GUARDIANS[id];
  return `<button class="trail-option" data-boss="${id}"><span class="trail-number">0${number}</span>
    <span class="trail-check">${won?'✓ Won':'↗'}</span>
    <span class="trail-place"><small>${b.title}</small><strong>${b.name}</strong>
    <span>${labels[id]}</span></span></button>`;
}
