import { GateCourse } from './gate-ui.mjs';
import { SCARVES, equipped, starCount } from './scarves.mjs';
import { LESSONS, lessonWorld } from './content.mjs';
import { starsFor, nextTrial, puzzlePieces, deal } from './lessons.mjs';

const $=id=>document.getElementById(id);
const num=n=>String(n).padStart(2,'0');
const focus=el=>el.focus({preventScroll:true});
const icon=id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
const starLine=(lit,recent=-1)=>`<span class="stars" role="img" aria-label="${lit.filter(Boolean).length} of ${lit.length} stars">${lit.map((on,i)=>
  `<span class="${on?'lit':''} ${i===recent?'just-earned':''}">${icon('star')}</span>`).join('')}</span>`;

export function collectionCard(lesson,progress){
  // Only the built-in collection uses these trusted card templates.
  const lit=starsFor(lesson,progress),n=LESSONS.indexOf(lesson);
  return `<button class="guide-entry" data-lesson="${lesson.id}" data-terrain="${lessonWorld(lesson.id)||''}" data-set="${Math.floor(n/3)%4}">
    <span class="card-face"><span class="card-code">${lesson.kind} · ${num(n+1)}</span>
      <b lang="ja" class="guide-word ${lesson.title.length===1?'single':''}">${lesson.title}</b>${starLine(lit)}
    </span>
    <span class="card-info"><b>${lesson.romaji}</b><span>${lesson.meaning}</span></span>
  </button>`;
}

export class LessonScroll {
  constructor(app){
    this.app=app;
    this.dialog=$('lesson-dialog');
    this.gates=new GateCourse(this);
    const lights=this.dialog.querySelector('.garden-lights');
    for(let i=0;i<19;i++){
      const light=document.createElement('i');
      light.style.cssText=`left:${6+(i*47)%87}%;bottom:${8+(i*29)%77}%;animation-delay:-${.47*i}s`;
      lights.append(light);
    }
    $('previous-example').onclick=()=>this.example(-1);
    $('next-example').onclick=()=>this.example(1);
    $('more-button').onclick=()=>app.showQuestion();
    $('build-button').onclick=()=>this.puzzle();
    $('puzzle-hint').onclick=()=>this.reveal();
    $('back-to-scroll').onclick=()=>{
      this.page('teach');
      focus($('build-button'));
    };
    $('puzzle-tiles').onclick=event=>{
      const tile=event.target.closest('button');
      if(tile)this.playTile(tile);
    };
    $('pet-fox').onclick=()=>{
      this.pet();
      app.audio.cue('yip');
    };
    this.dialog.addEventListener('pointermove',event=>{
      const box=$('pet-fox').getBoundingClientRect();
      if(box.width)this.actor?.gaze(Math.max(-1,Math.min(1,(event.clientX-box.left)/box.width*2-1)));
    });
    this.dialog.addEventListener('pointerleave',()=>this.actor?.gaze(0));
    $('hint-button').onclick=()=>{
      const hint=$('quiz-hint');
      hint.hidden=!hint.hidden;
      $('hint-button').setAttribute('aria-expanded',String(!hint.hidden));
      if(!hint.hidden){
        app.hinted=true;
        hint.scrollIntoView({block:'nearest'});
        this.pet();
      }
      app.audio.cue('click');
    };
  }
  pet(){
    this.actor?.pet();
    if(!this.app.engine.effects)return;
    const heart=$('fox-heart');
    heart.getAnimations().forEach(a=>a.cancel());
    heart.animate([{opacity:0,transform:'scale(.3)'},{opacity:1,offset:.24},
      {opacity:0,transform:'translate(12px,-48px) scale(1.26) rotate(12deg)'}],{duration:1020});
  }
  async mount(){
    if(!this.app.engine.renderer||this.mounted)return;
    this.mounted=true;
    try{
      const {createCompanion}=await import('./scene/companion.mjs');
      this.actor=createCompanion($('fox-stage'));
      if(this.actor){
        this.actor.setCoat(this.app.engine.renderer.coat);
        this.actor.adorn(this.app.engine.renderer.charm);
        this.actor.dress(equipped(this.app.store.value));
        $('fox-fallback').hidden=true;
        $('fox-stage').hidden=false;
      }
    }catch(error){console.warn('Using the painted fox emblem.',error);}
  }
  frame(time){
    if(this.gates.active){this.gates.frame(time);return;}
    const state=this.solved&&this.app.quizState==='puzzle'?'correct':this.app.quizState;
    this.actor?.draw(time,this.app.engine.effects,state);
  }
  page(state){
    this.app.quizState=state;
    this.dialog.dataset.state=state;
    $('lesson-teach').hidden=state!=='teach';
    $('lesson-puzzle').hidden=state!=='puzzle';
    $('lesson-quiz').hidden=state==='teach'||state==='puzzle';
    this.dialog.scrollTop=0;
    // Hide all three reading cues while a star is in play, even from
    // the accessible name of the dialog.
    const hidden=state==='question'||state==='puzzle';
    $('lesson-title').textContent=hidden?'':this.app.lesson.title;
    this.dialog.setAttribute('aria-labelledby',state==='question'?'lesson-kind question-prompt':state==='puzzle'?'lesson-kind puzzle-kind':'lesson-kind lesson-title');
  }
  stars(recent=-1){
    const {lesson,lessonStore}=this.app;
    $('lesson-stars').innerHTML=starLine(starsFor(lesson,lessonStore.value),recent);
  }
  open(){
    const {lesson,lessonSource,engine}=this.app;
    const index=LESSONS.indexOf(lesson);
    this.onTrail=lessonSource==='shrine';
    this.cards=!engine.renderer;
    $('build-label').textContent=this.cards?'Sentence puzzle':'Sentence puzzle · Lantern leap';
    $('ready-button').textContent=this.cards?'Start challenge →':'Run the gates →';
    this.canFire=this.onTrail&&Boolean(engine.renderer);
    this.fire=false;
    this.exampleIndex=0;
    this.solved=false;
    this.actor?.gaze(0);
    this.page('teach');
    this.mount();
    const type=lesson.kind==='grammar'?'Grammar':'Kanji';
    $('lesson-kind').textContent=type+(index===-1?' · Personal':' · '+num(index+1));
    this.dialog.dataset.length=lesson.title.length>6?'long':lesson.title.length>2?'mid':'short';
    this.dialog.dataset.set=index<0?3:Math.floor(index/3)%4;
    $('lesson-location').textContent=this.onTrail?engine.world.name:lessonSource==='library'?'My Lessons':'Field Guide';
    $('lesson-kana').textContent=lesson.kana;
    $('lesson-romaji').textContent=lesson.romaji;
    $('lesson-meaning').textContent=lesson.meaning;
    $('study-notes').open=false;
    $('lesson-explanation').textContent=lesson.explanation;
    this.example(0);
    this.stars();
    $('listen-button').hidden=!this.app.voice;
    this.app.renderLanguage();
    this.dialog.showModal();
    focus($('ready-button'));
    this.app.audio.cue('shrine');
    this.app.announce(`${lesson.title}, ${lesson.romaji}. ${lesson.meaning}.`);
  }
  example(delta){
    const {examples}=this.app.lesson;
    if(delta){
      speechSynthesisSafeCancel();
      this.app.audio.cue('click');
    }
    this.exampleIndex=(this.exampleIndex+delta+examples.length)%examples.length;
    this.current=examples[this.exampleIndex];
    const {japanese,romaji,english}=this.current;
    $('example-japanese').textContent=japanese;
    $('example-romaji').textContent=romaji;
    $('example-english').textContent=english;
    $('example-steps').hidden=examples.length<2;
    $('example-count').textContent=examples.length>1?`${this.exampleIndex+1} / ${examples.length}`:'';
    this.pieces=puzzlePieces(japanese);
    $('build-button').hidden=!this.pieces.length;
    this.reward();
  }
  reward(){
    $('puzzle-reward').textContent=this.canFire?(this.fire?'✓ Foxfire ready':'+ Foxfire'):'Play →';
  }
  puzzle(tiles=false){
    speechSynthesisSafeCancel();
    this.solved=false;
    this.matched=0;
    this.page('puzzle');
    if(!tiles&&this.app.engine.renderer){
      this.app.hunt.open();
      return;
    }
    $('puzzle-kind').textContent=this.canFire?'Bonus round · Foxfire':'Bonus round';
    $('puzzle-prompt').textContent=this.current.english;
    $('puzzle-status').textContent='Tap the tiles in the order you saw on the scroll.';
    $('puzzle-hint').hidden=false;
    const board=$('puzzle-tiles'),track=$('puzzle-track');
    board.replaceChildren();track.replaceChildren();
    deal(this.pieces).forEach((text,i)=>{
      const tile=document.createElement('button');
      tile.textContent=text;tile.dataset.key=i+1;
      board.append(tile);
      const slot=document.createElement('span');
      slot.textContent=i+1;track.append(slot);
    });
    focus(board.firstElementChild);
    this.app.audio.cue('shrine');
  }
  reveal(){
    const tile=Array.from($('puzzle-tiles').children).find(b=>!b.disabled&&b.textContent===this.pieces[this.matched]);
    if(!tile)return;
    tile.classList.add('revealed');
    $('puzzle-status').textContent='Next tile · '+tile.textContent;
    focus(tile);
    this.pet();
    this.app.audio.cue('click');
  }
  playTile(tile){
    if(tile.disabled||this.solved||this.app.quizState!=='puzzle')return;
    const status=$('puzzle-status');
    if(tile.textContent!==this.pieces[this.matched]){
      this.app.audio.cue('wrong');
      status.textContent='Try a different tile. The pieces you placed are safe.';
      if(this.app.engine.effects)tile.animate([{transform:'translateX(-4px)'},{transform:'translateX(4px)'}],{duration:75,iterations:3});
      return;
    }
    tile.disabled=true;
    $('puzzle-tiles').querySelector('.revealed')?.classList.remove('revealed');
    const slot=$('puzzle-track').children[this.matched++];
    slot.textContent=tile.textContent;
    slot.className='placed';
    this.app.audio.cue('coin',this.matched);
    this.solved=this.matched===this.pieces.length;
    if(!this.solved){
      status.textContent=`${this.matched} / ${this.pieces.length} tiles in place`;
      focus($('puzzle-tiles').querySelector(':enabled'));
      return;
    }
    $('puzzle-hint').hidden=true;
    this.fire=this.canFire;
    this.reward();
    this.pet();
    this.app.audio.cue('correct');
    status.textContent=this.fire?'Foxfire charged! Restore the shrine to activate it for 4 seconds.':'Sentence complete! '+this.current.romaji;
    focus($('back-to-scroll'));
  }
  trial(retry=false){
    const app=this.app;
    speechSynthesisSafeCancel();
    if(!retry)app.question=nextTrial(app.lesson,app.lessonStore.value);
    const q=app.question;
    this.page('question');
    if(!this.cards){
      this.gates.enter();
      return;
    }
    const i=app.lesson.questions.indexOf(q);
    $('trial-count').textContent=`Challenge ${i+1} / ${app.lesson.questions.length} · Choose a charm`;
    $('question-prompt').textContent=q.prompt;
    $('question-example').hidden=!q.context&&!q.romaji;
    $('question-context').textContent=q.context||'';
    $('question-romaji').textContent=q.romaji||'';
    app.renderLanguage();
    for(const id of ['answer-feedback','continue-button','quiz-hint','more-button'])$(id).hidden=true;
    $('hint-button').hidden=false;
    $('hint-button').setAttribute('aria-expanded','false');
    const choices=$('answer-choices');
    choices.replaceChildren();
    choices.classList.toggle('wide',q.choices.some(c=>c.text.length>17||(c.note?.length||0)>18));
    choices.classList.toggle('long-reading',q.choices.some(c=>/[A-Za-z]{8}/.test(c.text)));
    q.choices.forEach((choice,i)=>{
      const button=document.createElement('button');
      button.className='answer-choice';
      button.dataset.answer=i;
      button.innerHTML=`<span class="charm-ribbon">${icon('knot')}</span><span class="choice-key">${i+1}</span><span class="choice-content"><b></b><small></small></span>`;
      button.querySelector('b').textContent=choice.text;
      // Translations on some charms would reveal the right answer.
      button.querySelector('small').textContent='';
      button.onclick=()=>app.answer(i);
      choices.append(button);
    });
    focus(choices.firstElementChild);
    app.audio.cue('click');
  }
  grade(index){
    const app=this.app,{lesson,lessonStore,question:q}=app;
    if(app.quizState!=='question'||!Number.isInteger(index)||index<0||index>=q.choices.length)return;
    const correct=index===q.answer;
    const earned=correct&&!lessonStore.value.stars.includes(q.id);
    lessonStore.attempt({lessonId:lesson.id,questionId:q.id,selected:index,correct,hinted:true});
    const lit=starsFor(lesson,lessonStore.value);
    const fresh=this.onTrail&&!app.engine.learned.has(lesson.id);
    if(correct&&this.onTrail&&app.restored===null){
      app.engine.learn(lesson.id);
      app.engine.burst(app.engine.player.x+17,app.engine.player.y,35,['#7af5cf','#ffe49b']);
      app.engine.renderer?.fox?.cheer();
    }
    const result=correct?(earned?(lit.every(Boolean)?'All three stars!':'Star earned!'):'Correct!'):'Almost! Here’s the clue';
    const reward=fresh&&correct?' · +250 pts':correct&&this.fire?' · Foxfire ready':'';
    const unlock=earned&&app.engine.renderer&&app.store===lessonStore&&SCARVES.find(s=>s.need===starCount(lessonStore.value));
    const nextText=this.onTrail?'Back to trail →':app.lessonSource==='library'?'My Lessons →':'Field Guide →';
    return {correct,earned,lit,unlock,result,reward,nextText};
  }
  answer(index){
    if(this.gates.active)return;
    const outcome=this.grade(index);
    if(!outcome)return;
    const {correct,earned,lit,unlock,result,reward,nextText}=outcome;
    const app=this.app,{lesson,lessonStore,question:q}=app;
    this.page(correct?'correct':'wrong');
    this.stars(earned?lesson.questions.indexOf(q):-1);
    for(const [i,button] of Array.from($('answer-choices').children).entries()){
      button.disabled=true;
      button.querySelector('small').textContent=q.choices[i].note||'';
      if(i===q.answer||i===index){
        button.classList.add(i===q.answer?'correct':'wrong');
        button.querySelector('.choice-key').textContent=i===q.answer?'✓':'×';
      }
    }
    const feedback=$('answer-feedback');
    feedback.hidden=false;
    const label=document.createElement('strong');
    label.textContent=result+reward;
    feedback.replaceChildren(label,q.why);
    if(unlock){
      const badge=document.createElement('strong');
      badge.className='unlocked';
      badge.textContent=`✦ ${unlock.name} scarf unlocked in the Field Guide!`;
      feedback.append(badge);
    }
    if(earned&&app.engine.effects){
      for(const [i,light] of Array.from(this.dialog.querySelectorAll('.garden-lights i')).entries()){
        light.animate([{transform:'scale(.25)',opacity:0},{opacity:1,offset:.2},
          {transform:`translate(${Math.cos(i)*44}px,-90px) scale(2.2)`,opacity:0}],{duration:880+(i%4)*92});
      }
    }
    $('hint-button').hidden=$('quiz-hint').hidden=true;
    $('more-button').hidden=!correct||lit.every(Boolean);
    const next=$('continue-button');
    next.hidden=false;
    const retry=nextTrial(lesson,lessonStore.value)===q?'Try again ↻':'Try a new charm ↻';
    next.textContent=correct?nextText:retry;
    app.audio.cue(correct?'correct':'wrong');
    app.announce(label.textContent+' '+q.why+(unlock?' '+feedback.lastElementChild.textContent:''));
    focus(next);
    next.scrollIntoView({block:'nearest'});
  }
}

function speechSynthesisSafeCancel(){globalThis.speechSynthesis?.cancel();}
