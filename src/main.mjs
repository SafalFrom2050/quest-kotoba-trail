import { equipped, starCount, SCARVES, COATS } from './scarves.mjs';
import { LessonScroll, collectionCard } from './lesson-ui.mjs';
import { bindMenu, titleWind } from './menu.mjs';
import { GameEngine } from './engine.mjs';
import { SpriteAtlas } from './sprites.mjs';
import { SoundEngine } from './audio.mjs';
import { ProgressStore, practiceStats } from './progress.mjs';
import { LESSONS, WORLD_LESSONS, findLesson, learningText } from './content.mjs';
import { WORLDS, getWorld } from './worlds.mjs';
import { LessonLibraryUI } from './library-ui.mjs';
import { makePracticeWorld, packLessons } from './packs.mjs';
import { STAMPS, taskLabel } from './trail-tasks.mjs';
import { SentenceBridgeUI } from './sentence-bridge-ui.mjs';
import { LanternHunt } from './lantern-ui.mjs';
import { GUARDIANS } from './guardians.mjs';
import { MagicUI } from './magic-ui.mjs';
import { POWER_IDS, SPELLS, equippedPower } from './powers.mjs';
import { Battle, bossCard } from './duel-ui.mjs';

const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const campaignIds = Object.values(WORLD_LESSONS).flat();

export class QuestApp {
  constructor(renderer) {
    let storage; try { storage = globalThis.localStorage; } catch { storage = null; }
    this.qa = new URLSearchParams(location.search).get('qa') === '1';
    this.store = new ProgressStore(storage, this.qa ? 'quest-kotoba-trail.qa.v1' : undefined); this.audio = new SoundEngine(this.store.value.preferences);
    this.image = new Image(); if (!renderer) this.image.src = new URL('../assets/quest-spritesheet.png',import.meta.url).href;
    this.atlas = new SpriteAtlas(this.image); this.phase = 'title'; this.guideFilter = 'all'; this.selectedWorld = this.store.value.lastWorld;
    this.motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    this.engine = new GameEngine($('game-canvas'),this.atlas,{ onEvent:(type,data)=>this.engineEvent(type,data),pulse:()=>this.audio.pulse(),effects:this.store.value.preferences.effects && !this.motionQuery.matches,lookupLesson:id=>this.findLesson(id) });
    this.engine.renderer = renderer;
    renderer?.setCoat(this.store.value.preferences.coat);
    renderer?.adorn(this.store.value.preferences.charm);
    renderer?.dress(equipped(this.store.value));
    if (!renderer) {
      $('control-mode').textContent = 'Classic mode · Run to the right, collect sparks, and open three shrines. Use a WebGL 2 browser for the 3D trail.';
      $('move-keys').textContent = 'A / D or ← / →';
    }
    this.wind = titleWind($('petals'));
    this.lastHUD = 0; this.voice = null; this.lesson = null; this.lessonSource = 'shrine'; this.lessonReturn = 'playing'; this.question = null; this.quizState = 'teach';
    this.customRun = null; this.lessonStore = this.store;
    this.sentenceUI = new SentenceBridgeUI({
      onClose:()=>this.closeSentenceBridge(),
      onCheck:order=>this.engine.submitSentenceBridge(order),
      language:()=>this.store.value.preferences.language,
      cue:type=>this.audio.cue(type),
    });
    this.libraryUI = new LessonLibraryUI({
      qa:this.qa,onClose:()=>this.closeLibrary(),onPlay:(record,theme)=>this.startPack(record,theme),
      onStudy:(lesson,store)=>{this.libraryUI.hide();this.openLesson(lesson.id,{source:'library',store});},
      onError:message=>this.toast(message),
    });
    this.scroll = new LessonScroll(this);
    this.hunt = new LanternHunt(this);
    this.battle = new Battle(this);
    this.magic = new MagicUI(this);
    bindMenu(this); this.bindUI(); this.renderTrails(); this.renderPreferences(); this.updateHUD();  this.findVoice();
    if (globalThis.speechSynthesis) speechSynthesis.addEventListener('voiceschanged',()=>this.findVoice());
    this.motionQuery.addEventListener?.('change',()=>this.renderPreferences());
    this.engine.load(this.selectedWorld); this.setPhase('title');
    this.frame = this.frame.bind(this); requestAnimationFrame(this.frame);
  }
  bindUI() {
    for(const id of ['library-button','guide-library-button'])$(id).addEventListener('click',()=>this.openLibrary());
    $('start-button').addEventListener('click',()=>this.start(this.selectedWorld));
    for(const id of ['guide-button','title-guide-button','win-guide-button'])$(id).addEventListener('click',()=>this.openGuide());
    document.querySelectorAll('[data-language-toggle]').forEach(button=>button.addEventListener('click',()=>this.toggleLanguage()));
    $('music-button').addEventListener('click',()=>this.togglePreference('music'));
    $('sound-button').addEventListener('click',()=>this.togglePreference('sound'));
    $('fx-button').addEventListener('click',()=>this.togglePreference('effects'));
    $('pause-button').addEventListener('click',()=>this.phase==='pause'?this.resume():this.pause());
    $('resume-button').addEventListener('click',()=>this.resume());
    $('restart-button').addEventListener('click',()=>this.restartCurrent());
    $('pause-home-button').addEventListener('click',()=>this.home());
    $('win-home-button').addEventListener('click',()=>this.home());
    $('next-button').addEventListener('click',()=>this.nextAdventure());
    $('interact-button').addEventListener('click',()=>this.engine.interact());
    $('close-waterwheel-button').addEventListener('click',()=>this.closeWaterwheelQuest());
    $('waterwheel-continue').addEventListener('click',()=>this.closeWaterwheelQuest());
    $('waterwheel-dialog').addEventListener('cancel',event=>{event.preventDefault();this.closeWaterwheelQuest();});
    $('waterwheel-tools').addEventListener('click',event=>{
      const button=event.target.closest('[data-waterwheel-tool]');
      if(button)this.chooseWaterwheelTool(button.dataset.waterwheelTool);
    });
    $('close-lesson-button').addEventListener('click',()=>this.closeLesson());
    $('lesson-dialog').addEventListener('cancel',e=>{e.preventDefault();if(this.hunt.active)this.hunt.back();else this.closeLesson();});
    $('ready-button').addEventListener('click',()=>this.showQuestion());
    $('continue-button').addEventListener('click',()=>this.continueLesson());
    $('listen-button').addEventListener('click',()=>this.listen());
    $('wardrobe').hidden=!this.engine.renderer;
    $('outfit-preview').onclick=()=>{
      this.scroll.actor?.pet();
      this.audio.cue('yip');
    };
    $('coat-colors').onclick=event=>{
      const button=event.target.closest('[data-coat]');
      if(!button)return;
      const id=button.dataset.coat;
      this.store.setPreference('coat',id);
      this.engine.renderer.setCoat(id);
      this.scroll.actor?.setCoat(id);
      this.scroll.actor?.pet();
      this.renderWardrobe();
      this.audio.cue('yip');
      this.announce(COATS.find(c=>c.id===id).name+' coat equipped.');
      $('coat-colors').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    $('scarf-colors').onclick=event=>{
      const button=event.target.closest('[data-scarf]');
      if(!button||button.disabled)return;
      this.store.setPreference('scarf',Number(button.dataset.scarf));
      const scarf=equipped(this.store.value);
      this.engine.renderer.dress(scarf);
      this.scroll.actor?.dress(scarf);
      this.renderWardrobe();
      this.audio.cue('correct');
      this.announce(`${scarf.name} scarf equipped.`);
      $('scarf-colors').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    $('trail-canvas').addEventListener('pointerdown',event=>{
      if(this.phase==='playing'&&this.engine.renderer?.hitFox(event.clientX,event.clientY))this.petFox();
    });
    $('close-guide-button').addEventListener('click',()=>this.closeGuide());
    $('stamp-book').addEventListener('click',event=>{
      const button=event.target.closest('[data-stamp]');
      if(!button)return;
      const world=button.dataset.stamp;
      this.guideFilter=this.guideFilter===world?'all':world;
      this.renderGuide();
      $('stamp-book').querySelector('[data-stamp="'+world+'"]').focus({preventScroll:true});
      this.audio.cue('click');
    });
    $('guide-dialog').addEventListener('cancel',e=>{e.preventDefault();this.closeGuide();});
    $('guide-filters').addEventListener('click',e=>{const button=e.target.closest('[data-filter]');if(!button)return;this.guideFilter=button.dataset.filter;this.renderGuide();this.audio.cue('click');});
    $('guide-grid').addEventListener('click',e=>{const button=e.target.closest('[data-lesson]');if(button)this.openLesson(button.dataset.lesson,{source:'guide'});});
    $('export-button').addEventListener('click',()=>this.exportPractice());
    $('campaign-mode').onclick=()=>this.renderTrails(false);
    $('boss-mode').onclick=()=>this.renderTrails(true);
    $('trail-picker').addEventListener('click',e=>{
      const button=e.target.closest('[data-world],[data-boss]');
      if(!button)return;
      $('trail-dialog').close();
      if(button.dataset.boss)this.battle.preview(button.dataset.boss);
      else void this.start(button.dataset.world);
    });
    $('trophy-list').onclick=e=>{
      const button=e.target.closest('[data-charm]');
      if(!button||button.disabled)return;
      this.store.setPreference('charm',button.dataset.charm);
      this.syncCharm();this.renderCharms();
      this.scroll.actor?.pet();this.audio.cue('lantern');
      $('trophy-list').querySelector('[aria-pressed=true]').focus({preventScroll:true});
    };
    document.addEventListener('keydown',e=>this.keyDown(e));
    document.addEventListener('keyup',e=>this.keyUp(e));
    window.addEventListener('blur',()=>this.clearControls());
    document.addEventListener('visibilitychange',()=>{this.audio.setHidden(document.hidden);if(document.hidden&&this.phase==='playing')this.pause();if(document.hidden&&this.phase==='duel')this.battle.pause();this.clearControls();});
    document.querySelectorAll('[data-control]').forEach(button=>{
      const control=button.dataset.control;
      button.addEventListener('pointerdown',e=>{e.preventDefault();if(this.phase!=='playing')return;button.setPointerCapture(e.pointerId);button.classList.add('pressed');if(control==='left'||control==='right')this.engine.input[control]=true;else this.engine.input[control==='jump'?'jumpPressed':'dashPressed']=true;});
      const release=()=>{button.classList.remove('pressed');if(control==='left'||control==='right')this.engine.input[control]=false;};
      button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);
    });
  }
  petFox(){
    const e=this.engine;
    if(!e.renderer?.fox || performance.now()-(this.lastPet??-1000)<650)return;
    this.lastPet=performance.now();
    if(e.nearby()?.type==='dig'){e.interact();return;}
    e.renderer.fox.cheer();
    this.audio.cue('yip');
    e.burst(e.player.x+17,e.player.y,12,['#ff5889','#fff2c9','#ffb6ca']);
  }
  focusGame(){ $(this.engine.renderer?'trail-canvas':'game-canvas').focus({preventScroll:true}); }
  keyDown(e) {
    if (document.querySelector('.small-dialog[open]') || e.metaKey || e.altKey || e.ctrlKey) return;
    if(this.phase==='duel'){this.battle.key(e);return;}
    if(this.hunt.active){this.hunt.keyDown(e);return;}
    if(this.phase==='library'||this.phase==='bridge-puzzle')return;
    if(this.phase==='side-quest'){
      if(!e.repeat&&(e.key==='1'||e.key==='2')&&!e.altKey&&!e.ctrlKey&&!e.metaKey){
        e.preventDefault();this.chooseWaterwheelTool(e.key==='1'?'medicine':'wrench');
      }
      return;
    }
    if(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement || e.target.isContentEditable)return;
    if(this.phase==='lesson'&&this.scroll.gates.active){
      this.scroll.gates.keyDown(e);
      return;
    }
    if(e.target instanceof HTMLButtonElement&&['Enter',' '].includes(e.key))return;
    const key=e.key.toLowerCase();
    if(key==='escape'){e.preventDefault();if(this.phase==='lesson')this.closeLesson();else if(this.phase==='guide')this.closeGuide();else if(this.phase==='playing')this.pause();else if(this.phase==='pause')this.resume();return;}
    if(this.phase==='lesson'){
      if(e.repeat)return;
      if(this.quizState==='puzzle'&&/^[1-5]$/.test(key)){
        e.preventDefault();
        $('puzzle-tiles').children[Number(key)-1]?.click();
        return;
      }
      if(['1','2','3'].includes(key)&&this.quizState==='question'){e.preventDefault();this.answer(Number(key)-1);}
      if(key==='enter'&&!e.repeat){e.preventDefault();if(this.quizState==='teach')this.showQuestion();else if(['correct','wrong'].includes(this.quizState))this.continueLesson();}
      return;
    }
    if(this.phase==='guide')return;
    if(key==='m'&&!e.repeat){e.preventDefault();this.togglePreference('music');return;}
    if(this.phase==='title'&&key==='enter'&&!e.repeat){e.preventDefault();this.start(this.selectedWorld);return;}
    if(this.phase!=='playing')return;
    if(!e.repeat&&this.magic.key(key)){e.preventDefault();return;}
    if (this.engine.renderer) {
      if(key==='f'&&!e.repeat){e.preventDefault();this.petFox();return;}
      const controls={arrowup:'right',w:'right',arrowdown:'left',s:'left',arrowleft:'west',a:'west',arrowright:'east',d:'east'};
      if (controls[key]) {e.preventDefault();this.engine.input[controls[key]]=true;return;}
      if (key==='enter'&&!e.repeat){e.preventDefault();this.engine.interact();return;}
    }
    if(['arrowleft','arrowright','arrowup','arrowdown',' ','a','d','w','e','k','shift'].includes(key))e.preventDefault();
    if(key==='a'||key==='arrowleft')this.engine.input.left=true;
    if(key==='d'||key==='arrowright')this.engine.input.right=true;
    if(!e.repeat&&[' ','w'].includes(key))this.engine.input.jumpPressed=true;
    if(!e.repeat&&key==='arrowup'){if(this.engine.nearby())this.engine.interact();else this.engine.input.jumpPressed=true;}
    if(!e.repeat&&['k','shift'].includes(key))this.engine.input.dashPressed=true;
    if(!e.repeat&&key==='e')this.engine.interact();
  }
  keyUp(e) {
    if(this.hunt.active)this.hunt.keyUp(e);
    if(this.scroll.gates.active)this.scroll.gates.keyUp(e);
    const key=e.key.toLowerCase(), input=this.engine.input;
    if(this.engine.renderer){
      if(['a','arrowleft'].includes(key)) input.west=false;
      if(['d','arrowright'].includes(key)) input.east=false;
      if(['w','arrowup'].includes(key)) input.right=false;
      if(['s','arrowdown'].includes(key)) input.left=false;
    } else {
      if(['a','arrowleft'].includes(key)) input.left=false;
      if(['d','arrowright'].includes(key)) input.right=false;
    }
  }
  clearControls(){this.scroll.gates.release();this.hunt.release();this.engine.clearInput();this.releaseStick?.();document.querySelectorAll('[data-control]').forEach(b=>b.classList.remove('pressed'));}
  setPhase(phase) {
    // The scroll and wardrobe are mutually exclusive. Reuse the portrait
    // renderer and its rig rather than allocating another WebGL context.
    if(this.engine.renderer&&phase==='guide'){
      $('outfit-preview').append($('fox-stage'));
      this.scroll.actor?.gaze(0);
      void this.scroll.mount();
    }else if(this.phase==='guide'){
      $('fox-heart').before($('fox-stage'));
    }
    this.phase=phase;this.engine.setPhase(phase);this.clearControls();document.body.classList.toggle('is-title',phase==='title');
    const isTitle = phase==='title';
    if (isTitle || phase==='playing'||phase==='duel') this.inRun = !isTitle;
    document.body.classList.toggle('playing',phase==='playing');
    $('title-screen').hidden=!!this.inRun;
    $('game-canvas').hidden=!this.inRun||!!this.engine.renderer;
    $('trail-canvas').hidden=!this.inRun||!this.engine.renderer;
    if (phase!=='playing') {
      $('world-banner').hidden = true;
      $('toast').hidden = true;
    }
    this.engine.lastFrame=0;
    $('pause-screen').hidden=phase!=='pause';$('win-screen').hidden=phase!=='win';$('hud').hidden=phase==='title';
    $('pause-button').disabled=!['playing','pause'].includes(phase);$('interact-button').hidden=true;
    this.audio.setMode(phase,this.engine.world.id);this.updateHUD();
  }
  async start(id) {
    this.customRun=null;this.lessonStore=this.store;
    this.selectedWorld=id;this.engine.start(id,this.store.value.guardians,equippedPower(this.store.value));this.store.value.lastWorld=id;this.store.save();this.setPhase('playing');
    this.focusGame();this.showWorldBanner();
    await this.audio.unlock();if(this.phase==='playing')this.audio.cue('shrine');
    this.announce(`${this.engine.world.name}. Move, double jump, and visit three lesson shrines.`);
    if(!this.store.available)this.toast('Practice will stay for this session; browser storage is unavailable.');
  }
  findLesson(id){return findLesson(id)||this.libraryUI?.findLesson(id)|| (this.customRun ? packLessons(this.customRun.record).find(lesson=>lesson.id===id) : null);}
  async startPack(record,theme){
    this.libraryUI.hide();if($('guide-dialog').open)$('guide-dialog').close();
    this.customRun={record,theme,store:this.libraryUI.library.progress(record)};this.lessonStore=this.customRun.store;
    this.engine.start(makePracticeWorld(record,theme),this.store.value.guardians,equippedPower(this.store.value));this.setPhase('playing');
    this.focusGame();this.showWorldBanner();
    await this.audio.unlock();if(this.phase==='playing')this.audio.cue('shrine');
    this.announce(`${record.packet.title}. Custom practice. Visit three lesson shrines.`);
  }
  async restartCurrent(){
    if(this.engine.world.training){this.magic.training(this.engine.magic.selected);return;}
    if(!this.customRun){void this.start(this.engine.world.id);return;}
    await this.libraryUI.library.flush();
    const record=this.libraryUI.library.get(this.customRun.record.id);
    if(record)void this.startPack(record,this.customRun.theme);
  }
  nextAdventure(){if(this.customRun){this.openLibrary();return;}const i=WORLDS.findIndex(w=>w.id===this.engine.world.id);void this.start(WORLDS[(i+1)%WORLDS.length].id);}
  openLibrary(){
    if(['lesson','side-quest','bridge-puzzle','library'].includes(this.phase))return;
    this.phaseBeforeLibrary=this.phase==='guide'?(this.phaseBeforeGuide||'title'):this.phase;
    if($('guide-dialog').open)$('guide-dialog').close();
    this.setPhase('library');this.libraryUI.open();this.audio.cue('click');
  }
  closeLibrary(){this.libraryUI.hide();this.setPhase(this.phaseBeforeLibrary||'title');if(this.phase==='playing')this.focusGame();else if(this.phase==='title')$('library-button').focus();}
  home(){if($('lesson-dialog').open)$('lesson-dialog').close();if($('guide-dialog').open)$('guide-dialog').close();if($('waterwheel-dialog').open)$('waterwheel-dialog').close();this.sentenceUI.close();this.libraryUI.hide();this.lesson=null;this.customRun=null;this.lessonStore=this.store;this.selectedWorld=this.store.value.lastWorld;this.engine.load(this.selectedWorld);this.setPhase('title');this.renderTrails();$('start-button').focus({preventScroll:true});}
  pause(){if(this.phase!=='playing')return;this.setPhase('pause');$('resume-button').focus({preventScroll:true});this.audio.cue('click');}
  resume(){if(this.phase!=='pause')return;this.setPhase('playing');this.focusGame();void this.audio.unlock();}
  showWorldBanner(){
    const w = this.engine.world;
    $('banner-kicker').textContent=this.customRun?'MY LESSONS':('TRAIL 0'+(WORLDS.indexOf(getWorld(w.id))+1));
    $('banner-title').textContent=w.name;
    $('banner-subtitle').textContent=this.customRun?'Restore three shrine words using your own lessons.':!this.engine.renderer&&w.id==='frost'?'Jump through four bells. Slide right to find the shrines.':w.subtitle;
    $('world-banner').hidden=false;
    clearTimeout(this.bannerTimer); this.bannerTimer=setTimeout(()=>$('world-banner').hidden=true,2700);
  }
  renderTrails(practice=false){
    $('campaign-mode').setAttribute('aria-pressed',String(!practice));
    $('boss-mode').setAttribute('aria-pressed',String(practice));
    $('trails-title').textContent=practice?'Guardian duels':'Choose a trail';
    $('trail-description').textContent=practice?'Try any battle. Win on its trail to earn a charm and a power.':'Restore three shrines and defeat the guardian to learn its magic.';
    const stamps=this.store.value.stamps;
    $('trail-picker').innerHTML=WORLDS.map((world,i)=>{
      if(practice)return bossCard(world.id,i+1,this.store.value.guardians?.includes(world.id));
      const stamp=STAMPS[world.id], complete=this.store.value.worlds[world.id]?.completed;
      const glyphs=world.shrines.map(s=>findLesson(s.lessonId).title).join('  ·  ');
      return `<button class="trail-option" data-world="${world.id}" title="${escapeHTML(stamp.goal)}">
        <span class="trail-number">0${i+1}</span>
        <span class="trail-check">${stamps.includes(stamp.id)?'✦ Stamped':complete?'✓ Cleared':'↗'}</span>
        <span class="trail-place"><small>${escapeHTML(world.kicker)}</small><strong>${escapeHTML(world.name)}</strong>
        <span lang="ja">${escapeHTML(glyphs)}</span></span></button>`;
    }).join('');
  }
  learningText(text){return learningText(text,this.store.value.preferences.language);}
  toggleLanguage(){
    this.store.setPreference('language',this.store.value.preferences.language==='en'?'ne':'en');
    this.renderLanguage();this.audio.cue('click');
    if(this.phase==='playing')this.focusGame();
    this.announce(`Learning hints switched to ${this.store.value.preferences.language==='en'?'English':'Nepalish'}.`);
  }
  renderLanguage(){
    const ne=this.store.value.preferences.language==='ne',name=ne?'Nepalish':'English',next=ne?'English':'Nepalish';
    document.querySelectorAll('[data-language-toggle]').forEach(button=>{
      button.textContent=button.dataset.compact?(ne?'NE':'EN'):`Hints: ${name} ⇄`;
      button.setAttribute('aria-label',`Learning hints: ${name}. Switch to ${next}.`);button.title=`Learning hints: ${name}. Switch to ${next}.`;
    });
    for(const id of ['lesson-hook','quiz-hint','question-support'])$(id).lang=ne?'ne-Latn':'en';
    $('lesson-language-note').hidden=!this.lesson||!ne||Boolean(this.lesson.hook.ne);
    if(this.lesson){
      $('lesson-hook').textContent=this.learningText(this.lesson.hook);$('quiz-hint').textContent=this.learningText(this.lesson.hook);
      $('lesson-hook').lang=$('quiz-hint').lang=ne&&this.lesson.hook.ne?'ne-Latn':'en';
      const support=this.learningText(this.question?.support);$('question-support').textContent=support;$('question-support').hidden=!support;
      $('question-support').lang=ne&&this.question?.support?.ne?'ne-Latn':'en';
    }
    if(this.scroll.gates.active)this.scroll.gates.renderHint();
    if(this.phase==='side-quest')this.renderWaterwheelHint();
    if(this.phase==='bridge-puzzle')this.sentenceUI.renderHint();
  }
  togglePreference(key){const value=!this.store.value.preferences[key];this.store.setPreference(key,value);this.renderPreferences();void this.audio.unlock();if(key!=='sound'||value)this.audio.cue('click');}
  renderPreferences(){
    this.renderLanguage();
    const p=this.store.value.preferences;this.audio.configure(p);this.syncMute();this.engine.effects=p.effects&&!this.motionQuery.matches;
    document.body.classList.toggle('reduced-motion',!this.engine.effects);
    for(const [key,label] of [['music','music'],['sound','sound effects'],['effects','visual effects']]){const el=$(key==='effects'?'fx-button':`${key}-button`);const enabled=key==='effects'?this.engine.effects:p[key];el.setAttribute('aria-pressed',String(enabled));el.setAttribute('aria-label',`${enabled?'Turn off':'Turn on'} ${label}`);}
    $('fx-button').disabled=this.motionQuery.matches;$('fx-button').title=this.motionQuery.matches?'Reduced motion follows your system setting':'Visual effects';
  }
  engineEvent(type,data){
    if(!this.engine)return;
    if(type==='training-finish'){
      this.home();this.magic.open('try');return;
    }
    if(type==='spell'){
      const s=SPELLS[data.id];
      this.audio.cue('power',data.id);
      this.announce(s.name+'. '+s.effect);
      return;
    }
    if(type==='duel'){this.battle.open(data);return;}
    if (type==='coin' || type==='jump' || type==='bounce') $('world-banner').hidden=true;
    if(type==='lesson'){this.openLesson(data.lessonId,{source:'shrine'});return;}
    if(type==='waterwheel'){this.openWaterwheelQuest();return;}
    if(type==='sentence-bridge'){
      if(data.remaining){
        this.toast(`Find ${data.remaining} more paper ${data.remaining===1?'tile':'tiles'} before building. Look back along this bank and above the trail.`);
      }else{
        this.setPhase('bridge-puzzle');
        const site=this.engine.sentenceBridge.site;
        if(this.engine.renderer)this.hunt.open(site);
        else {this.sentenceUI.open(site);this.audio.cue('shrine');}
      }
      return;
    }
    if(type==='sentence-tile'){
      this.audio.cue('coin');this.toast(`Paper tile found: ${data.text} · ${data.count} / ${data.total}`);
    }
    if(type==='surf')this.audio.cue('surf');
    if(type==='task'){
      this.audio.cue(({wordwood:'dig',frost:'lantern',coast:'foxfire',festival:'taiko'})[this.engine.world.id],data.perfect?2:1);
      this.toast(`${data.perfect?'On the beat!':data.name} · ${data.count} / ${data.total} · +${data.reward}`);
      if(this.engine.world.id!=='wordwood')this.engine.renderer?.fox?.cheer();
    }
    if(type==='stamp'&&!this.customRun){
      const stamp=Object.values(STAMPS).find(s=>s.id===data.id);
      if(stamp){
        const name=stamp.name+' Stamp';
        this.store.awardStamp(data.id);this.renderTrails();
        this.audio.cue('win');this.toast(`${name} collected! Find it in the field guide.`);this.announce(`${name} collected. 300 bonus points.`);
      }
    }
    if(type==='toast'){this.toast(data.message);return;}
    if(type==='win'){this.showWin(data);this.audio.cue('win');return;}
    if(type==='foxfire'){
      this.audio.cue('foxfire');
      this.toast('Foxfire! Pull in sparks and dash through slimes.');
    }
    if(type==='jump')this.audio.cue(data.double?'double':'jump');
    else if(type==='bounce'){this.audio.cue('double');this.toast('Spring boost! Tap jump again to reach the high sparks.');}
    else if(['dash','coin','hurt','stomp'].includes(type))this.audio.cue(type,data?.combo);
    else if(type==='learned'){this.restored=data.fresh;}
    this.updateHUD();
  }
  updateHUD(){
    const s=this.engine.snapshot();const w=this.engine.world;
    this.audio.energy=s.shrines;
    this.magic.update();
    $('hud-kicker').textContent=w.training?'MAGIC PRACTICE':this.customRun?'CUSTOM PACK':'TRAIL 0'+(WORLDS.findIndex(world=>world.id===w.id)+1);
    $('hud-world').textContent=w.name;
    $('distance').style.transform='scaleX('+Math.min(1,this.engine.player.x / w.portal.x)+')';
    const route=$('distance').parentElement;
    route.classList.toggle('grove',!!w.training);
    route.querySelectorAll('b').forEach((node,i)=>node.classList.toggle('lit',w.training?this.engine.magic.tried.has(POWER_IDS[i]):i<s.shrines));
    $('hearts').textContent=Array.from({length:3},(_,i)=>i<s.health?'♥':'♡').join(' ');$('hearts').setAttribute('aria-label',`${s.health} hearts`);
    $('shrines-count').textContent=`${s.shrines} / ${w.shrines.length} shrines`;$('score').textContent=String(s.score).padStart(6,'0');$('coins-count').textContent=s.coins;$('combo').textContent=s.combo>=3?`×${s.combo}`:'';$('boost-indicator').hidden=!(s.boost||s.foxfire)||this.phase!=='playing';
    $('boost-indicator').textContent=[s.foxfire?'FOXFIRE '+Math.ceil(s.foxfire)+'s':'',s.boost?'2× SPARKS '+Math.ceil(s.boost)+'s':''].filter(Boolean).join(' · ');
    if(w.training)$('shrines-count').textContent=this.engine.magic.tried.size+' / 6 powers';
    const bridge=this.engine.sentenceBridge, tileCount=$('sentence-tile-count');
    tileCount.hidden=!bridge&&!this.engine.task;
    if(this.engine.task)tileCount.textContent=taskLabel(this.engine);
    else if(bridge)tileCount.textContent=bridge.built?'Sentence Bridge built':`${bridge.found.size} / ${bridge.site.tiles.length} paper tiles`;
    const target=this.phase==='playing'?this.engine.nearby():null;
    $('interact-button').hidden=!target;
    if(target){
      const labels={dig:'Dig up sprout',waterwheel:'Talk to the mill keeper','sentence-bridge':target.remaining?'Read the bridge sign':'Build Sentence Bridge',portal:w.training?'Leave grove':target.ready?(w.practice?'Finish practice':'Face '+GUARDIANS[w.id].name):'Find all the shrines'};
      $('interact-button').querySelector('span').textContent=labels[target.type]||`${target.solved?'Review':'Explore'} ${this.findLesson(target.lessonId)?.title||'lesson'}`;
    }
    const line = this.engine.renderer ? 'W A S D   Move      Space   Double jump      Shift   Dash      E   Interact' : '← →   Move      Space   Double jump      Shift   Dash      E   Interact';
    $('status-line').textContent = w.training?'R   Cast      Q   Powers      1–6   Switch      Esc   Pause':this.engine.elapsed<12 ? line : '';
  }
  closeSentenceBridge(){
    if(this.hunt.active&&this.hunt.site)this.hunt.leave();
    else if(this.sentenceUI.dialog.open)this.sentenceUI.close();
    else return;
    this.setPhase('playing');this.focusGame();
    if(this.engine.sentenceBridge?.built){
      this.engine.celebrateSentenceBridge();
      this.toast('Bridge built! Cross to the far bank for the Sentence Stamp.');
    }
  }
  openWaterwheelQuest(){
    if(this.phase!=='playing'||this.engine.nearby()?.type!=='waterwheel')return;
    this.setPhase('side-quest');
    this.waterwheelMissed=false;
    $('waterwheel-request').hidden=false;$('waterwheel-tools').hidden=false;$('waterwheel-success').hidden=true;
    this.renderWaterwheelHint();
    $('waterwheel-dialog').showModal();$('waterwheel-title').focus({preventScroll:true});
    this.audio.cue('shrine');
  }
  renderWaterwheelHint(){
    const hint=$('waterwheel-hint');
    hint.hidden=!this.waterwheelMissed||this.engine.waterwheel?.repaired;
    const ne=this.store.value.preferences.language==='ne';
    hint.lang=ne?'ne-Latn':'en';
    hint.textContent=hint.hidden?'':ne
      ?'Ausadhi le birami manche lai niko parcha (治す). Pani ghatta chai bigreko chha. Kun aujaar le banauna milchha?'
      :'Medicine helps a patient get better (治す). The waterwheel is broken. Which tool can fix it?';
  }
  chooseWaterwheelTool(tool){
    const result=this.engine.chooseWaterwheelTool(tool);
    if(result==='retry'){
      this.waterwheelMissed=true;this.renderWaterwheelHint();this.audio.cue('wrong');
    }else if(result==='repaired'){
      this.renderWaterwheelHint();$('waterwheel-request').hidden=true;$('waterwheel-tools').hidden=true;$('waterwheel-success').hidden=false;
      this.audio.cue('correct');$('waterwheel-continue').focus({preventScroll:true});
    }
  }
  closeWaterwheelQuest(){
    if(!$('waterwheel-dialog').open)return;
    $('waterwheel-dialog').close();this.setPhase('playing');this.focusGame();
    if(this.engine.waterwheel?.repaired)this.toast(this.engine.renderer?'Jump onto the lift behind you on the right.':'Hop onto the lift to your left. It moves when you land on it!');
  }
  openLesson(id,{source='shrine',store=null}={}) {
    const lesson=this.findLesson(id);if(!lesson)return;
    this.lessonStore=store||(source==='shrine'&&this.customRun?this.customRun.store:this.store);
    this.lessonReturn=source==='library'?'library':source==='guide'?'guide':this.phase;this.lessonSource=source;this.lesson=lesson;this.restored=null;this.question=null;this.hinted=true;this.quizState='teach';
    if($('guide-dialog').open)$('guide-dialog').close();this.setPhase('lesson');
    this.scroll.open();
  }
  showQuestion(){this.scroll.trial();}
  answer(index){this.scroll.answer(index);}
  continueLesson(){if(this.quizState==='wrong'){this.hinted=true;this.showQuestion();return;}if(this.quizState==='correct')this.closeLesson();}
  closeLesson(){if(!$('lesson-dialog').open)return;this.scroll.gates.leave();$('lesson-dialog').close();if(globalThis.speechSynthesis)speechSynthesis.cancel();const destination=this.lessonReturn;this.lesson=null;if(destination==='library'){this.setPhase('library');this.libraryUI.open();}else if(destination==='guide'){this.setPhase('guide');this.renderGuide();$('guide-dialog').showModal();$('close-guide-button').focus({preventScroll:true});}else{this.setPhase(destination==='win'?'win':destination==='title'?'title':'playing');this.focusGame();
    if (this.restored!=null && this.phase==='playing') {
      if(this.scroll.fire)this.engine.foxfire=4;
      this.audio.cue('restore');
      this.toast(this.scroll.fire?'Foxfire for 4 seconds · Double sparks for 8!':this.restored ? 'Shrine restored · Double sparks for 8 seconds!' : 'Word recalled · Double sparks!');
      this.restored=null;
    }
  }}
  openGuide(){if(['lesson','side-quest','bridge-puzzle'].includes(this.phase))return;this.phaseBeforeGuide=this.phase;this.setPhase('guide');this.renderGuide();$('guide-dialog').showModal();$('close-guide-button').focus({preventScroll:true});this.audio.cue('click');}
  closeGuide(){if(!$('guide-dialog').open)return;$('guide-dialog').close();this.setPhase(this.phaseBeforeGuide||'title');if(this.phase==='playing')this.focusGame();else if(this.phase==='title')$('start-button').focus({preventScroll:true});}
  renderWardrobe(){
    if(!this.engine.renderer)return;
    const n=starCount(this.store.value),scarf=equipped(this.store.value);
    const coat=this.store.value.preferences.coat;
    $('coat-colors').innerHTML=COATS.map(({id,name,color,tip})=>
      `<button data-coat="${id}" style="--fur:${color};--tip:${tip}" aria-pressed="${id===coat}"><i></i>${name}</button>`).join('');
    const next=SCARVES.find(item=>item.need>n);
    $('scarf-name').textContent=`Quest’s scarf · ${scarf.name}`;
    $('scarf-goal').textContent=next?`${next.need-n} more ${next.need-n===1?'star':'stars'} to unlock ${next.name}`:'Every color unlocked!';
    $('scarf-colors').innerHTML=SCARVES.map(({name,base,dark,light,need},i)=>
      `<button data-scarf="${i}" style="--base:${base};--fold:${dark};--glint:${light}" title="${name} · ${need} stars"
        aria-label="${name} scarf, ${need} stars" aria-pressed="${scarf===SCARVES[i]}" ${need>n?'disabled':''}><span>${need>n?need:scarf===SCARVES[i]?'✓':''}</span></button>`).join('');
  }
  syncCharm(){
    const id=this.store.value.preferences.charm;
    this.engine.renderer?.adorn(id);this.scroll.actor?.adorn(id);
  }
  renderCharms(){
    const {guardians=[],preferences}=this.store.value;
    const selected=preferences.charm||'';
    $('trophy-name').textContent='Guardian charms · '+guardians.length+' / 6';
    $('trophy-list').innerHTML=Object.values(GUARDIANS).map(b=>{
      const owned=guardians.includes(b.id);
      return `<button data-charm="${b.id}" aria-pressed="${selected===b.id}" title="${getWorld(b.id).name} · ${b.title}" ${owned?'':'disabled'}>${owned?'✦ '+b.charm:b.name}</button>`;
    }).join('')+`<button data-charm="" aria-pressed="${!selected}">None</button>`;
  }
  renderGuide(){
    this.renderCharms();
    this.renderWardrobe();
    const stamps=this.store.value.stamps;
    $('stamp-book').innerHTML=WORLDS.map(w=>{
      const stamp=STAMPS[w.id],earned=stamps.includes(stamp.id);
      return `<button data-stamp="${w.id}" aria-pressed="${this.guideFilter===w.id}" title="${w.name} · ${stamp.goal}" class="${earned?'collected':''}" aria-label="${stamp.name} stamp, ${earned?'earned':stamp.goal}. Show ${w.name} lessons">
        <strong lang="ja">${stamp.glyph}</strong><span>${stamp.name}</span></button>`;
    }).join('');
    const trail=getWorld(this.guideFilter);
    $('stamp-goal').hidden=!trail;
    $('stamp-goal').textContent=trail?`${trail.name} · ${STAMPS[trail.id].goal}.`:'';
    const stats=practiceStats(this.store.value);
    const stars=starCount(this.store.value);
    $('guide-summary').innerHTML=`<div class="guide-stat"><strong>${stars} / ${LESSONS.length*3}</strong><span>stars collected</span></div><div class="guide-stat"><strong>${stats.discoveries} / ${LESSONS.length}</strong><span>scrolls found</span></div><div class="guide-stat"><strong>${stats.correct} / ${stats.tries}</strong><span>practice hits</span></div>`;
    $('guide-filters').querySelectorAll('button').forEach(button=>{
      const active=button.dataset.filter===this.guideFilter;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    const lessons=LESSONS.filter(l=>WORLD_LESSONS[this.guideFilter]?.includes(l.id)||this.guideFilter==='all'||this.guideFilter===l.kind||(this.guideFilter==='discovered'&&this.store.value.discovered.includes(l.id)));
    $('guide-grid').innerHTML=lessons.length?lessons.map(l=>collectionCard(l,this.store.value)).join(''):'<p class="guide-intro">Answer a shrine challenge to collect your first star.</p>';
  }
  showWin(summary){
    (this.customRun?.store||this.store).complete(this.engine.world.id,summary);this.setPhase('win');const w=this.engine.world,index=WORLDS.findIndex(world=>world.id===w.id);
    $('win-kicker').textContent=`${w.name.toUpperCase()} · CLEARED`;$('win-heading').textContent=index===WORLDS.length-1?'The night sky sings again.':'Three words returned.';
    $('win-message').textContent=`Three useful ideas, a little courage, and ${summary.coins} word sparks. Carry those connections into your next adventure.`;
    const task=this.engine.task;
    if(task){
      const total=task.markers.length;
      const result=task.count===total?'✦ '+task.name+' Stamp earned!':task.name+' · '+task.count+' / '+total+' this run.';
      $('win-message').textContent=`${result} ${task.perfect?task.perfect+' on the beat. ':''}${summary.coins} word sparks collected.`;
    }
    $('win-stats').innerHTML=`<div><strong>${summary.score}</strong><span>TRAIL SCORE</span></div><div><strong>3 / 3</strong><span>SHRINES</span></div><div><strong>${summary.bestCombo}×</strong><span>BEST COMBO</span></div>`;
    $('win-power').hidden=true;
    if(this.engine.duel?.sealed){
      const {boss,score}=this.engine.duel;
      $('win-heading').textContent=boss.name+' defeated!';
      const spell=SPELLS[boss.id];
      $('win-message').textContent=boss.charm+' charm · +'+score+' battle points. '+$('win-message').textContent;
      $('win-power').hidden=false;
      const command=equippedPower(this.store.value)===boss.id?'R or tap '+spell.glyph:'Equip in Field Guide';
      $('win-power').innerHTML='<b lang="ja">'+spell.glyph+'</b><span><strong>'+spell.name+' · '+command+'</strong>'+spell.effect+'</span>';
    }
    if(this.customRun){$('win-heading').textContent='Your lessons became a path.';$('win-message').textContent=`Three personal discoveries and ${summary.coins} word sparks. Your pack practice is saved separately from the campaign.`;}
    $('next-button').textContent=this.customRun?'My lesson packs →':index===WORLDS.length-1?'Adventure again ↻':'Next adventure →';$('next-button').focus({preventScroll:true});this.renderTrails();this.announce(`${w.name} cleared. All lesson shrines discovered.`);
  }
  findVoice(){this.voice=globalThis.speechSynthesis?.getVoices().find(v=>v.lang.toLowerCase().startsWith('ja'))||null;if(this.lesson)$('listen-button').hidden=!this.voice;}
  listen(){if(!this.voice||!this.lesson)return;speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(this.scroll.current.japanese);utterance.voice=this.voice;utterance.lang='ja-JP';utterance.rate=.82;utterance.volume=.8;speechSynthesis.speak(utterance);}
  exportPractice(){const payload={game:'Quest: Kotoba Trail',sessionKind:this.qa?'automated-qa':'player-practice',exportedAt:new Date().toISOString(),evidenceNote:'Game practice follows teaching. Discoveries are practice milestones, not proof of unaided mastery. This file records game practice only and does not update an external study log.',...this.store.value};const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const anchor=document.createElement('a');anchor.href=url;anchor.download=`quest-practice-${new Date().toISOString().slice(0,10)}.json`;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);this.audio.cue('click');}
  toast(message){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(this.toastTimer);this.toastTimer=setTimeout(()=>$('toast').hidden=true,3400);}
  announce(message){$('announcer').textContent=message;}
  frame(time){
    if (!document.hidden) {
      if(this.phase==='duel')this.battle.frame(time);
      else if(this.hunt.active)this.hunt.frame(time);
      else if(this.phase==='lesson')this.scroll.frame(time);
      else if(this.phase==='guide')this.scroll.actor?.draw(time,this.engine.effects,'wardrobe');
      if(this.phase==='title') this.wind(time,this.engine.effects&&!document.querySelector('dialog[open]'));
      if(this.inRun && this.phase!=='duel'&&!this.scroll.gates.active && !this.hunt.active && (this.phase==='playing'||this.phase==='win'||this.redraw)) {
        this.redraw=false;
        this.engine.tick(time);
        if (time-this.lastHUD>100) {this.updateHUD();this.lastHUD=time;}
      }
    }
    requestAnimationFrame(this.frame);
  }
}

async function loadRenderer() {
  if (new URLSearchParams(location.search).has('classic')) return null;
  const canvas = $('trail-canvas');
  const context = canvas.getContext('webgl2',{ antialias:true, alpha:false, powerPreference:'high-performance' });
  if (!context) return null;
  try {
    const { TrailRenderer } = await import('./scene/trail.mjs');
    return new TrailRenderer(canvas,context);
  } catch (error) {
    console.warn('Starting with the classic renderer.',error);
    return null;
  }
}

export const app = new QuestApp(await loadRenderer());
window.addEventListener('resize',()=>app.redraw=true);
