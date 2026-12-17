import { LanternRun } from './lantern-run.mjs';

const $=id=>document.getElementById(id);
const focus=element=>element.focus({preventScroll:true});
const direction=key=>key==='arrowleft'||key==='a'?-1:key==='arrowright'||key==='d'?1:0;

export class LanternHunt {
  constructor(app){
    this.app=app;
    this.root=$('lantern-course');
    this.dialog=$('lesson-dialog');
    $('leap-back').onclick=()=>this.back();
    $('leap-tiles').onclick=()=>this.tiles();
    $('leap-hint').onclick=()=>this.hint();
    $('leap-jump').onclick=()=>this.jump();
    $('leap-replay').onclick=()=>this.open();
    $('leap-listen').onclick=()=>app.listen();
    $('leap-next').onclick=()=>{
      if(this.site)this.back();
      else {this.leave();app.showQuestion();}
    };
    for(const dir of [-1,1]){
      const b=$(dir<0?'leap-left':'leap-right');
      b.onpointerdown=e=>{
        b.setPointerCapture(e.pointerId);
        this.start(dir);
      };
      b.onlostpointercapture=()=>this.release();
      b.onclick=e=>{if(e.detail===0){this.start(dir);this.release();}};
    }
    this.root.onpointerdown=e=>{
      if(e.target===this.root)this.swipe={id:e.pointerId,x:e.clientX,y:e.clientY};
    };
    this.root.onpointerup=e=>{
      const start=this.swipe;this.swipe=null;
      if(start?.id!==e.pointerId||this.run.complete)return;
      const x=e.clientX-start.x,y=e.clientY-start.y;
      if(Math.abs(x)>38&&Math.abs(x)>Math.abs(y)){this.start(Math.sign(x));this.release();}
      else if(y< -34)this.jump();
    };
  }
  open(site=null){
    const {engine,scroll,audio}=this.app;
    globalThis.speechSynthesis?.cancel();
    this.release();
    this.active=true;this.site=site;
    const pieces=site?site.order.map(id=>site.tiles.find(t=>t.id===id).text):scroll.pieces;
    const run=this.run=new LanternRun(pieces);
    this.stage=engine.renderer.lanternStage();
    this.last=this.remainder=0;
    this.clue=null;
    this.root.hidden=false;
    this.root.dataset.state='running';
    this.dialog.classList.add('in-course');
    this.dialog.setAttribute('aria-labelledby','leap-meaning');
    document.body.classList.add('on-course');
    $('trail-canvas').hidden=false;
    if(!this.dialog.open)this.dialog.showModal();
    $('leap-back').querySelector('span').textContent=site?'Trail':'Scroll';
    $('leap-meaning').textContent=site?site.meaning:scroll.current.english;
    $('leap-reading').textContent='';
    $('leap-line').replaceChildren();
    $('leap-controls').hidden=$('leap-tiles').hidden=false;
    $('leap-done').hidden=true;
    $('leap-status').textContent=matchMedia('(pointer:coarse)').matches?
      'Tap a lantern to run. Jump to collect in order.':'A / D to run · Jump to collect the words in order';
    this.labels=run.nodes.map(({text},i)=>{
      const b=document.createElement('button');
      const word=document.createElement('span');
      word.textContent=Array.from(text).length>12?Array.from(text).slice(0,10).join('')+'…':text;
      b.append(word);
      b.title=text;b.dataset.key=i+1;
      b.setAttribute('aria-label','Run to '+(i+1)+' · '+text);
      b.onclick=()=>this.aim(i);
      const slot=document.createElement('span');
      slot.textContent=i+1;
      $('leap-line').append(slot);
      return b;
    });
    $('lanterns').replaceChildren(...this.labels);
    this.progress();
    this.stage.draw(run,0,this.labels,this.clue,engine.effects);
    focus(this.root);
    audio.setMode('playing',engine.world.id);
    audio.cue('shrine');
    this.app.announce($('leap-meaning').textContent+' '+$('leap-status').textContent);
  }
  progress(){
    const {taken,nodes}=this.run;
    $('leap-count').textContent=(this.site?'Sentence bridge':'Lantern leap')+' · '+taken.length+' / '+nodes.length;
    $('leap-line').children[taken.length]?.classList.add('waiting');
  }
  leave(){
    this.active=false;
    this.release();
    this.root.hidden=true;
    this.dialog.classList.remove('in-course');
    document.body.classList.remove('on-course');
    if(this.site)this.dialog.close();
    $('trail-canvas').hidden=!this.app.inRun;
    this.app.redraw=true;
    this.app.audio.setMode(this.app.phase,this.app.engine.world.id);
  }
  back(){
    if(this.site){this.app.closeSentenceBridge();return;}
    this.leave();
    this.app.scroll.page('teach');
    focus($(this.app.scroll.solved?'ready-button':'build-button'));
  }
  tiles(){
    if(this.run.complete)return;
    this.leave();
    const {taken,nodes}=this.run;
    if(this.site){
      this.app.sentenceUI.open(this.site);
      for(const index of taken){
        const i=this.site.tiles.findIndex(t=>t.text===nodes[index].text);
        $('sentence-tile-bank').children[i].click();
      }
    }else{
      this.app.scroll.puzzle(true);
      for(const i of taken){
        const b=Array.from($('puzzle-tiles').children).find(t=>!t.disabled&&t.textContent===nodes[i].text);
        this.app.scroll.playTile(b);
      }
    }
  }
  release(){
    this.direction=0;
    this.swipe=null;
  }
  start(dir){
    if(this.run.complete)return;
    this.direction=dir;
    this.heldAt=this.run.age;
    this.run.steer(dir);
    this.tellTarget();
    focus(this.root);
  }
  aim(i){
    if(this.run.complete||!this.run.nodes[i]||this.run.nodes[i].caught!==null)return;
    this.release();
    this.run.aim(i);
    this.tellTarget();
    focus(this.root);
    this.app.audio.cue('steer',1);
  }
  tellTarget(){
    const node=this.run.nodes[this.run.target];
    if(node?.caught===null)$('leap-status').textContent='Jump for '+node.text;
    else $('leap-status').textContent='Run to a glowing lantern and jump';
  }
  jump(){
    if(this.run.complete)return;
    this.run.jump();focus(this.root);
  }
  hint(){
    if(this.run.complete)return;
    this.clue=this.run.next;
    const node=this.run.nodes[this.clue];
    $('leap-status').textContent='Next · '+node.text+(this.site?'  ('+this.site.tiles.find(t=>t.text===node.text).romaji+')':'');
    this.labels[this.clue].classList.add('revealed');
    focus(this.root);
    this.app.audio.cue('click');
  }
  keyDown(e){
    const key=e.key.toLowerCase();
    if(e.target instanceof HTMLButtonElement&&['enter',' '].includes(key))return;
    if(key==='escape'){e.preventDefault();if(!e.repeat)this.back();return;}
    const dir=direction(key);
    if(!dir&&!['enter',' ','w','arrowup','h','1','2','3','4','5'].includes(key))return;
    e.preventDefault();
    if(e.repeat||this.run.complete)return;
    if(dir)this.start(dir);
    else if(key==='h')this.hint();
    else if(Number(key))this.aim(Number(key)-1);
    else this.jump();
  }
  keyUp(e){if(direction(e.key.toLowerCase())===this.direction)this.release();}
  event({kind,index,empty}){
    const {audio,engine,scroll}=this.app;
    const run=this.run,status=$('leap-status');
    if(kind==='launch')audio.cue('jump');
    if(kind==='land'&&empty)status.textContent='Get under a lit lantern and jump again';
    if(kind==='wrong'){
      audio.cue('wrong');
      status.textContent='That comes later. Try another lantern!';
      const b=this.labels[index];
      if(engine.effects)b.animate([{marginLeft:'-6px'},{marginLeft:'6px'}],{duration:90,iterations:3});
    }
    if(kind==='catch'){
      this.clue=null;
      const b=this.labels[index],n=run.taken.length;
      const slot=$('leap-line').children[n-1];
      const text=run.nodes[index].text;
      b.hidden=true;
      slot.className='filled';slot.textContent=text;
      if(engine.effects){
        const dst=slot.getBoundingClientRect();
        slot.animate([
          {transform:'translate('+(parseFloat(b.style.left)-dst.x-dst.width/2)+'px,'+(parseFloat(b.style.top)-dst.y)+'px) scale(1.24)'},
          {transform:'translateY(-8px) scale(1.15)',offset:.79},
          {transform:'none'}
        ],{duration:485,easing:'ease-out'});
      }
      audio.cue('lantern',n);
      this.progress();
      status.textContent=text+'  ✓';
      if(!this.site)scroll.matched=n;
      if(run.complete){
        $('leap-tiles').hidden=$('leap-controls').hidden=true;
        if(this.site){
          const order=run.taken.map(i=>this.site.tiles.find(t=>t.text===run.nodes[i].text).id);
          engine.submitSentenceBridge(order);
        }else{
          scroll.solved=true;
          scroll.fire=scroll.canFire;
          scroll.reward();
        }
      }
    }
    if(kind==='finish'){
      this.root.dataset.state='complete';
      if(this.site){
        const tiles=this.site.order.map(id=>this.site.tiles.find(tile=>tile.id===id));
        $('leap-line').textContent=tiles.map(t=>t.text+(t.pauseAfter?'、':'')).join('')+'。';
        $('leap-reading').textContent=tiles.map(t=>t.romaji+(t.pauseAfter?',':'')).join(' ')+'.';
      }else{
        $('leap-line').textContent=scroll.current.japanese;
        $('leap-reading').textContent=scroll.current.romaji;
      }
      $('leap-count').textContent=this.site?'Bridge built!':'Sentence complete!';
      $('leap-done').hidden=false;
      $('leap-listen').hidden=!!this.site||!this.app.voice;
      $('leap-replay').hidden=!!this.site;
      $('leap-next').textContent=this.site?'Cross the bridge →':scroll.cards?'Start challenge →':'Run the gates →';
      status.textContent=this.site?'Cross to the far bank for the Sentence Stamp.':
        scroll.fire?'Foxfire charged! Restore the shrine for a 4-second boost.':'All lanterns collected!';
      audio.cue('restore');
      focus($('leap-next'));
      this.app.announce($('leap-line').textContent+' '+status.textContent);
    }
  }
  frame(now){
    const dt=this.last?Math.max(0,Math.min(.065,(now-this.last)/1000)):0;
    this.last=now;
    this.remainder+=dt;
    const run=this.run;
    while(this.remainder>=1/120){
      this.remainder-=1/120;
      const free=this.direction&&run.age-this.heldAt>.25;
      const event=run.step(1/120,free?this.direction:0);
      if(event)this.event(event);
    }
    this.stage.draw(run,dt,this.labels,this.clue,this.app.engine.effects);
  }
}
