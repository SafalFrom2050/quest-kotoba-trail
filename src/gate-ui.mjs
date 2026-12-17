import { GateRun, gateOrder, TAKEOFF } from './gate-run.mjs';
import { starsFor } from './lessons.mjs';
import { lessonWorld } from './content.mjs';

const $=id=>document.getElementById(id);
const focus=el=>el.focus({preventScroll:true});

export class GateCourse {
  constructor(scroll){
    this.scroll=scroll;
    this.app=scroll.app;
    this.root=$('gate-course');
    this.labels=Array.from($('gate-labels').children);
    for(const [lane,button] of this.labels.entries())button.onclick=()=>this.steer(lane);
    $('gate-left').onclick=()=>this.steer(this.run.lane-1);
    $('gate-right').onclick=()=>this.steer(this.run.lane+1);
    $('gate-jump').onclick=()=>this.jump();
    $('gate-back').onclick=()=>this.back();
    $('gate-cards').onclick=()=>{
      if(!this.aiming)return;
      this.leave();
      this.scroll.cards=true;
      this.scroll.trial(true);
    };
    $('gate-hint').onclick=()=>this.hint($('gate-help').hidden);
    $('gate-hide-hint').onclick=()=>this.hint(false);
    $('gate-continue').onclick=()=>this.proceed();
    $('gate-more').onclick=()=>this.scroll.trial();
    this.root.addEventListener('pointerdown',e=>{
      if(e.target===this.root)this.down={x:e.clientX,y:e.clientY,id:e.pointerId};
    });
    this.root.addEventListener('pointerup',e=>{
      const start=this.down;this.down=null;
      if(e.pointerId!==start?.id||!this.aiming||e.target!==this.root)return;
      const dx=e.clientX-start.x,dy=e.clientY-start.y;
      if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy))this.steer(this.run.lane+Math.sign(dx));
      else if(dy< -39)this.jump();
      else {
        const delta=this.labels.map(b=>Math.abs(parseFloat(b.style.left)-e.clientX));
        this.steer(delta.indexOf(Math.min(...delta)));
      }
    });
  }
  get aiming(){return this.active&&this.run.state==='aim';}
  release(){this.up=false;this.downKey=false;this.down=null;}
  enter(){
    const {engine,lesson,lessonStore,question:q}=this.app;
    this.release();
    this.active=true;this.last=0;this.remainder=0;this.outcome=null;
    this.stage=engine.renderer.gateStage(lessonWorld(lesson.id)||engine.world.id);
    this.run=new GateRun(gateOrder());
    this.root.hidden=false;
    for(const label of this.labels)label.scrollTop=0;
    this.root.dataset.mode='aim';
    this.scroll.dialog.classList.add('in-course');
    this.scroll.dialog.setAttribute('aria-labelledby','gate-prompt');
    document.body.classList.add('on-course');
    $('trail-canvas').hidden=false;
    $('gate-controls').hidden=false;
    $('gate-back').querySelector('span').textContent='Scroll';
    $('gate-back').setAttribute('aria-label','Review the lesson');
    $('gate-back').title='Review lesson · Esc';
    this.root.querySelector('.gate-question').scrollTop=0;
    $('gate-actions').hidden=$('gate-help').hidden=$('gate-explain').hidden=true;
    $('gate-cards').hidden=false;
    $('gate-hint').setAttribute('aria-expanded','false');
    $('gate-round').textContent='Gate run · '+(lesson.questions.indexOf(q)+1)+' / '+lesson.questions.length;
    this.stars(starsFor(lesson,lessonStore.value));
    $('gate-prompt').textContent=q.prompt;
    $('gate-context').textContent=q.context||'';
    $('gate-reading').textContent=q.romaji||'';
    $('gate-unlock').textContent='';
    for(const [i,label] of this.labels.entries()){
      const choice=q.choices[this.run.order[i]].text;
      label.textContent=choice;
      label.title=choice;
      label.setAttribute('aria-label',`Steer to ${['left','middle','right'][i]} gate, ${choice}`);
      label.dataset.size=choice.length>17?'long':choice.length>7?'medium':'short';
    }
    void this.app.audio.unlock();
    this.app.audio.setMode('playing',engine.world.id);
    this.app.audio.cue('shrine');
    this.direction();
    this.stage.draw(this.run,0,this.labels,false,engine.effects);
    this.app.announce(q.prompt+' '+(q.context||'')+' '+this.labels.map(b=>b.getAttribute('aria-label')).join('. ')+'. Jump with Space.');
    focus(this.root);
  }
  stars(lit){
    $('gate-star-count').textContent=lit.map(bit=>bit?'★':'☆').join(' ');
    $('gate-star-count').setAttribute('aria-label',lit.filter(Boolean).length+' stars');
  }
  direction(){
    for(const [i,b] of this.labels.entries())b.setAttribute('aria-pressed',String(this.run.lane===i));
    const aim=this.labels[this.run.lane].textContent;
    const inPlace=this.run.z===TAKEOFF;
    $('gate-jump').querySelector('span').textContent=inPlace?'Jump':'Run & jump';
    $('gate-direction').textContent=this.run.queued?'Running to '+aim:
      (inPlace?'Jump through ':matchMedia('(pointer:coarse)').matches?'Swipe to steer · ':'A / D steer · W runs · ')+aim;
  }
  renderHint(){
    const {question,lesson}=this.app;
    $('gate-clue').textContent=this.app.learningText(question.support);
    $('gate-memory').textContent=this.app.learningText(lesson.hook);
    const ne=this.app.store.value.preferences.language==='ne';
    $('gate-clue').lang=ne&&question.support?.ne?'ne-Latn':'en';
    $('gate-memory').lang=ne&&lesson.hook.ne?'ne-Latn':'en';
  }
  hint(open){
    if(!this.aiming)return;
    this.release();this.run.queued=false;
    $('gate-help').hidden=!open;
    $('gate-hint').setAttribute('aria-expanded',String(open));
    if(open){
      this.renderHint();this.app.hinted=true;
      $('gate-help').scrollTop=0;
      focus($('gate-hide-hint'));
    }else focus(this.root);
    this.direction();
    this.app.audio.cue('click');
  }
  steer(lane){
    if(!this.aiming||!$('gate-help').hidden)return;
    this.run.aim(lane);
    this.direction();
    this.app.audio.cue('steer',this.run.lane);
    focus(this.root);
  }
  jump(){
    if(!this.aiming||!$('gate-help').hidden)return;
    this.run.jump();this.direction();
    focus(this.root);
  }
  keyDown(event){
    const key=event.key.toLowerCase();
    if(key==='escape'){
      event.preventDefault();
      if(!$('gate-help').hidden)this.hint(false);
      else this.back();
      return;
    }
    if(event.target instanceof HTMLButtonElement&&['enter',' '].includes(key))return;
    if(key==='h'&&!event.repeat){this.hint($('gate-help').hidden);return;}
    if(!$('gate-help').hidden)return;
    if(!['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown','1','2','3',' ','enter'].includes(key))return;
    event.preventDefault();
    if(event.repeat)return;
    if(this.run.state==='settled'){
      if(key==='enter'||key===' ')this.proceed();
      return;
    }
    if(!this.aiming)return;
    if(key==='a'||key==='arrowleft')this.steer(this.run.lane-1);
    if(key==='d'||key==='arrowright')this.steer(this.run.lane+1);
    if(key==='w'||key==='arrowup')this.up=true;
    if(key==='s'||key==='arrowdown'){this.downKey=true;this.run.queued=false;this.direction();}
    if(['1','2','3'].includes(key))this.steer(Number(key)-1);
    if(key===' '||key==='enter')this.jump();
  }
  keyUp({key}){
    if(['w','arrowup'].includes(key.toLowerCase()))this.up=false;
    if(['s','arrowdown'].includes(key.toLowerCase()))this.downKey=false;
  }
  back(){
    if(!this.active)return;
    if(this.outcome){this.app.closeLesson();return;}
    this.leave();
    this.app.question=null;
    this.scroll.page('teach');
    this.scroll.stars();
    this.app.renderLanguage();
    focus($('ready-button'));
  }
  leave(){
    if(!this.active)return;
    this.release();this.active=false;
    this.root.hidden=true;
    this.scroll.dialog.classList.remove('in-course');
    document.body.classList.remove('on-course');
    $('trail-canvas').hidden=!this.app.inRun;
    this.app.redraw=true;
    this.app.audio.setMode('lesson',this.app.engine.world.id);
  }
  proceed(){
    if(this.run.state!=='settled')return;
    if(this.outcome.correct)this.app.closeLesson();
    else this.scroll.trial(true);
  }
  finish(){
    const {correct,earned,lit,unlock,result,reward,nextText}=this.outcome;
    const {question:q}=this.app;
    this.app.quizState=correct?'correct':'wrong';
    this.root.dataset.mode=this.app.quizState;
    this.root.querySelector('.gate-question').scrollTop=0;
    $('gate-back').querySelector('span').textContent='Exit';
    $('gate-back').setAttribute('aria-label','Exit lesson');
    $('gate-back').title='Exit lesson · Esc';
    $('gate-actions').hidden=false;
    $('gate-more').hidden=!correct||lit.every(Boolean);
    $('gate-continue').textContent=correct?nextText:'Run again ↻';
    $('gate-round').textContent=correct?result+reward:'Try another gate';
    $('gate-prompt').textContent=correct?q.choices[q.answer].text:'Look for '+q.choices[q.answer].text;
    $('gate-context').textContent='';
    $('gate-reading').textContent='';
    $('gate-explain').hidden=false;
    $('gate-explain').textContent=q.why;
    $('gate-unlock').textContent=unlock?`✦ ${unlock.name} scarf unlocked in the Field Guide!`:'';
    this.stars(lit);
    this.scroll.stars(earned?this.app.lesson.questions.indexOf(q):-1);
    this.app.audio.setMode('lesson',this.app.engine.world.id);
    this.app.announce(result+' '+q.why+' '+$('gate-unlock').textContent);
    focus($('gate-continue'));
  }
  event(event){
    if(event.kind==='launch'){
      this.root.dataset.mode='air';
      $('gate-controls').hidden=$('gate-cards').hidden=true;
      this.app.audio.cue('jump');
    }else if(event.kind==='cross'){
      this.outcome=this.scroll.grade(event.answer);
      this.app.audio.cue(this.outcome.correct?'pass':'wrong');
      this.root.dataset.mode=this.outcome.correct?'burst':'miss';
    }else if(event.kind==='land'){
      if(this.outcome?.correct)this.app.audio.cue('yip');
    }else if(event.kind==='finish')this.finish();
    else if(event.kind==='miss')this.scroll.trial(true);
  }
  frame(now){
    const dt=this.last?Math.min(.065,(now-this.last)/1000):0;
    this.last=now;
    const run=this.run,atLine=run.z===TAKEOFF;
    if($('gate-help').hidden){
      this.remainder+=dt;
      while(this.remainder>=1/120){
        this.remainder-=1/120;
        const event=run.step(1/120,Number(this.up)-Number(this.downKey));
        if(event)this.event(event);
        if(run!==this.run)return;
      }
    }
    if(atLine!==(run.z===TAKEOFF)&&this.aiming)this.direction();
    this.stage.draw(run,dt,this.labels,this.outcome?.correct,this.app.engine.effects);
  }
}
