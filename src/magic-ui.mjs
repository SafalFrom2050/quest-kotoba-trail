import { POWER_IDS, SPELLS, availablePowers, equippedPower, trainingGrove, RECHARGE } from './powers.mjs';
import { GUARDIANS } from './guardians.mjs';
import { getWorld } from './worlds.mjs';

const $=id=>document.getElementById(id);

export class MagicUI {
  constructor(app){
    this.app=app;
    this.dialog=$('magic-dialog');
    $('magic-mode').onclick=()=>this.open('try');
    $('spell-guide').onclick=()=>this.open('guide');
    $('swap-power').onclick=()=>this.open('trail');
    $('cast-power').onclick=()=>{this.cast();app.focusGame();};
    $('close-magic').onclick=()=>this.close();
    this.dialog.oncancel=e=>{e.preventDefault();this.close();};
    this.dialog.addEventListener('keydown',e=>{
      if(e.repeat)return;
      if(e.key.toLowerCase()==='q'||/^[1-6]$/.test(e.key)){
        e.preventDefault();e.stopPropagation();
        if(e.key.toLowerCase()==='q')this.close();
        else this.pick(POWER_IDS[Number(e.key)-1]);
      }
    });
    $('spell-list').onclick=e=>{
      const button=e.target.closest('[data-power]');
      if(button)this.pick(button.dataset.power);
    };
  }
  training(id){
    const {app}=this;
    if($('trail-dialog').open)$('trail-dialog').close();
    app.customRun=null;app.lessonStore=app.store;
    app.engine.start(trainingGrove(getWorld('wordwood')),POWER_IDS,id);
    app.setPhase('playing');app.focusGame();
    app.announce('Spirit Grove. Practise any power here. Press R to cast and Q to switch.');
    void app.audio.unlock().then(()=>app.audio.cue('lantern'));
  }
  open(source){
    const {app}=this;
    this.source=source;
    const practice=source==='try',inRun=source==='trail';
    const {magic}=app.engine;
    const demo=magic.training;
    const owned=inRun||demo?magic.owned:availablePowers(app.store.value);
    const current=inRun||demo?magic.selected:equippedPower(app.store.value);
    if(inRun)app.setPhase('powers');
    if(practice)$('trail-dialog').close();
    $('magic-kicker').textContent=practice||demo?'Spirit Grove  ·  Free practice':'Guardian magic  ·  '+owned.length+' of 6';
    $('magic-title').textContent=practice?'Try a power':'Choose a power';
    $('magic-desc').textContent=practice?'Pick a power to enter the grove. Try all six without changing your save.':
      demo?'Switch freely. Press R or tap the glowing kanji to cast.':
      'Defeat a guardian on its trail to learn a power. Use it on any trail, with any outfit.';
    $('magic-note').textContent=practice||demo?'Cast with R or tap the kanji. Switch with Q, 1–6 or the arrows.':
      'Recharges in '+RECHARGE+' seconds or when you restore a new shrine.';
    $('spell-list').innerHTML=POWER_IDS.map((id,i)=>{
      const p=SPELLS[id],g=GUARDIANS[id];
      const locked=!practice&&!owned.includes(id),chosen=!practice&&id===current;
      return `<button data-power="${id}" data-rival="${id}" style="--shine:${p.color};--depth:${p.dark}" ${locked?'disabled':''} aria-pressed="${chosen}">
        <span class="spell-photo"><b>${i+1}</b><span class="spell-kanji" lang="ja">${p.glyph}</span></span>
        <span class="spell-copy"><small>${g.name} · <span lang="ja">${p.reading}</span> · ${p.meaning}</small>
        <strong>${p.name}</strong><span>${p.effect}</span></span>
        <span class="spell-foot">${locked?getWorld(id).name:practice?'Try in grove →':chosen?'✓ Equipped':'Equip →'}<span>${p.duration} s</span></span>
      </button>`;
    }).join('');
    this.dialog.showModal();$('close-magic').focus({preventScroll:true});
    this.dialog.scrollTop=0;
    app.audio.cue('click');
  }
  close(){
    this.dialog.close();
    if(this.source==='trail'){
      this.app.setPhase('playing');this.app.focusGame();
    }else if(this.source==='try'){
      $('trail-dialog').showModal();$('magic-mode').focus({preventScroll:true});
    }else $('spell-guide').focus({preventScroll:true});
  }
  pick(id){
    if(this.source==='try'){
      this.dialog.close();this.training(id);return;
    }
    if(!this.select(id))return;
    this.close();
  }
  select(id){
    const {app}=this,{magic}=app.engine;
    if(!magic.training){
      if(!availablePowers(app.store.value).includes(id))return false;
      app.store.setPreference('power',id);
    }
    magic.select(id);
    app.audio.cue('lantern');
    app.announce(SPELLS[id].name+' equipped. '+SPELLS[id].effect);
    if(app.phase==='playing')this.update();
    return true;
  }
  key(key){
    if(key==='q')this.open('trail');
    else if(key==='r')this.cast();
    else if(/^[1-6]$/.test(key)){
      if(!this.select(POWER_IDS[Number(key)-1]))this.app.toast('Defeat '+GUARDIANS[POWER_IDS[Number(key)-1]].name+' to unlock this power.');
    }else return false;
    return true;
  }
  cast(){
    const e=this.app.engine;
    if(this.app.phase!=='playing')return;
    if(!e.magic.selected){this.open('trail');return;}
    if(e.magic.cast(e)){
      $('world-banner').hidden=true;
      this.update();
    }
  }
  update(){
    const {engine:e,phase}=this.app;
    const m=e.magic,info=SPELLS[m.selected],dock=$('spell-dock');
    dock.hidden=!info||phase!=='playing';
    if(dock.hidden)return;
    const waiting=!m.ready;
    if(dock.dataset.selected!==m.selected){
      dock.dataset.selected=m.selected;
      dock.style.setProperty('--shine',info.color);
      dock.style.setProperty('--depth',info.dark);
      dock.querySelector('.spell-orb').textContent=info.glyph;
      dock.querySelector('strong').textContent=info.name;
      $('cast-power').title=info.effect;
    }
    const readyText=m.active===m.selected?'Cast again':'Cast';
    const text=waiting?(m.active===m.selected?'Active '+Math.ceil(m.remaining)+'s':'Ready in '+Math.ceil(m.cooldown)+'s'):readyText;
    dock.querySelector('.cast-label span').textContent=text;
    dock.dataset.ready=String(!waiting);
    dock.style.setProperty('--charge',(1-m.cooldown/(m.training?.65:RECHARGE))*360+'deg');
    $('cast-power').setAttribute('aria-label',info.name+' · '+text);
    $('cast-power').setAttribute('aria-disabled',String(waiting));
  }
}
