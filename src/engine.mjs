import { DEPTH, HEIGHT, spatialRoute, steer, stopAtGate, inLane } from './traverse.mjs';
import { createPlayer, stepPlayer, overlaps, clamp } from './physics.mjs';
import { getWorld } from './worlds.mjs';
import { findLesson } from './content.mjs';
import { drawCountryside, drawCountryWater, drawCountryPlatform, drawCountryShrine, drawCountryPortal, drawCountryWaterwheel, drawCountrySentenceBridge } from './countryside.mjs';
import { MILL_STAMP, createWaterwheel, advanceWaterwheel } from './waterwheel.mjs';
import { SENTENCE_STAMP, createSentenceBridge, checkSentenceBridge } from './sentence-bridge.mjs';
import { createTask, dig, sprout, updateTask, drawTask } from './trail-tasks.mjs';
import { Duel } from './duel.mjs';
import { Magic } from './powers.mjs';
import { drawMagic } from './magic-classic.mjs';

const rand = (min, max) => min + Math.random() * (max - min);
const pixelFont = '"Yu Gothic", "Noto Sans JP", sans-serif';
const UI_FONT = '"Segoe UI", sans-serif';

export class GameEngine {
  constructor(canvas, atlas, { onEvent = () => {}, pulse = () => 0, effects = true, lookupLesson = findLesson } = {}) {
    this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.atlas = atlas; this.onEvent = onEvent; this.pulse = pulse; this.effects = effects;
    this.lookupLesson = lookupLesson;
    this.phase = 'title'; this.input = { left: false, right: false, jumpPressed: false, dashPressed: false };
    this.time = 0; this.lastFrame = 0; this.accumulator = 0; this.camera = { x: 0, y: 0 }; this.view = { w: 1280, h: 800 };
    this.particles = []; this.floaters = []; this.ghosts = []; this.shake = 0; this.hitStop = 0; this.flash = 0;
    this.animation = 'idle'; this.animationTime = 0; this.load('wordwood');
  }
  load(id,owned,selected) {
    this.world = typeof id === 'object' && id ? id : getWorld(id) || getWorld('wordwood'); if (this.renderer) this.world = spatialRoute(this.world);
    this.player = createPlayer(this.world.spawn); this.player.y = 544;
    if (this.renderer) Object.assign(this.player, { lane:0, strafe:0, runSpeed:242 });
    this.task=createTask(this.world,Boolean(this.renderer));
    this.duel=null;
    this.magic=new Magic(owned,selected,this.world.training);
    this.player.ice=this.world.id==='frost';
    if(this.player.ice)this.player.runSpeed=this.renderer?284:362;
    this.shake = this.flash = this.hitStop = 0;
    this.waterwheel = createWaterwheel(this.world.waterwheel);
    this.sentenceBridge = createSentenceBridge(this.world.sentenceBridge);
    this.learned = new Set(); this.collected = new Set(); this.enemies = this.world.enemies.map((e,i) => ({ ...e, w: 38, h: 30, direction: i % 2 ? -1 : 1, alive: true }));
    this.score = 0; this.health = 3; this.combo = 0; this.bestCombo = 0; this.foxfire = 0; this.comboTime = 0; this.elapsed = 0; this.boost = 0;
    this.checkpoint = { x: this.world.spawn.x, y: 544 }; this.camera = { x: 0, y: 0 }; this.particles = []; this.floaters = []; this.ghosts = [];
    this.animation = 'idle'; this.animationTime = 0; this.input.jumpPressed = false; this.input.dashPressed = false; this.onEvent('state', this.snapshot());
  }
  start(id,owned,selected) { this.clearInput(); this.load(id,owned,selected); this.phase = 'playing'; this.onEvent('start', this.snapshot()); }
  setPhase(phase) { this.phase = phase; this.clearInput(); }
  clearInput() { this.input.east = this.input.west = this.input.left = this.input.right = this.input.jumpPressed = this.input.dashPressed = false; }
  snapshot() { return { world: this.world.id, score: this.score, health: this.health, coins: this.collected.size, totalCoins: this.world.coins.length, shrines: this.learned.size, combo: this.combo, bestCombo: this.bestCombo, time: this.elapsed, boost: this.boost, foxfire: this.foxfire }; }
  activePlatforms() {
    const platforms = this.world.platforms.filter(p => !p.gate || this.learned.has(p.gate));
    if (this.waterwheel?.repaired) platforms.push(this.waterwheel.lift, this.waterwheel.site.loft);
    if (this.sentenceBridge?.built) platforms.push(this.sentenceBridge.site.deck);
    if(this.magic.active==='frost')platforms.push(this.magic.floor(this.player));
    return platforms;
  }
  lessonLookup(id) { return this.lookupLesson(id); }
  nearby() {
    const p = this.player; const center = p.x + p.w / 2;
    const shrine = this.world.shrines.find(s => this.renderer ? center >= s.x - 145 && center < s.x + 57 : Math.abs(center - s.x) < 95 && Math.abs(p.y + p.h - 600) < 155);
    if (shrine) return { type: 'shrine', ...shrine, solved: this.learned.has(shrine.lessonId) };
    const plant=sprout(this);
    if(plant)return {type:'dig',plant};
    if (this.waterwheel && !this.waterwheel.repaired && Math.abs(center - this.waterwheel.site.x) < 74 &&
        Math.abs(p.y + p.h - 600) < 105) return { type: 'waterwheel' };
    const sentenceBridge = this.sentenceBridge;
    if (sentenceBridge && !sentenceBridge.built && center < sentenceBridge.site.deck.x &&
        Math.abs(center - sentenceBridge.site.x) < 68 && Math.abs(p.y + p.h - 600) < 85) {
      return { type: 'sentence-bridge', remaining: sentenceBridge.site.tiles.length - sentenceBridge.found.size };
    }
    if (Math.abs(center - (this.world.portal.x + 46)) < 110) return { type: 'portal', ready: this.learned.size === this.world.shrines.length };
    return null;
  }
  interact() {
    if (this.phase !== 'playing') return;
    const target = this.nearby(); if (!target) return;
    if (target.type === 'shrine') this.onEvent('lesson', target);
    else if(target.type==='dig')dig(this,target.plant);
    else if (target.type === 'waterwheel') this.onEvent('waterwheel');
    else if (target.type === 'sentence-bridge') this.onEvent('sentence-bridge', target);
    else if (target.ready) this.win();
    else { const remaining = this.world.shrines.length - this.learned.size; this.onEvent('toast', { message: `${remaining} lesson shrine${remaining === 1 ? '' : 's'} still glowing. Follow their light!` }); }
  }
  submitSentenceBridge(order) {
    if (this.phase !== 'bridge-puzzle' || this.nearby()?.type !== 'sentence-bridge') return null;
    return checkSentenceBridge(this.sentenceBridge, order);
  }
  updateSentenceBridge() {
    const state = this.sentenceBridge;
    if (!state) return;
    const { tiles, prize } = state.site;
    if (!state.built) {
      for (const tile of tiles) {
        if (state.found.has(tile.id) || !inLane(this.player,tile) || !overlaps(this.player, tile)) continue;
        state.found.add(tile.id);
        this.burst(tile.x + tile.w / 2, tile.y + tile.h / 2, 13, ['#fff4c2', '#dcab66', '#a4c190']);
        this.onEvent('sentence-tile', { text: tile.text, count: state.found.size, total: tiles.length });
      }
    } else if (!state.collected && overlaps(this.player, prize)) {
      state.collected = true;
      this.score += 300;
      this.burst(prize.x + prize.w / 2, prize.y, 38, ['#ffe9a0', '#d1a977', '#fff4cc']);
      this.float(prize.x + prize.w / 2, prize.y - 18, '+300 · SENTENCE STAMP', '#684a2a', 2.2);
      this.onEvent('stamp', { id: SENTENCE_STAMP });
    }
  }
  celebrateSentenceBridge() {
    const state = this.sentenceBridge;
    if (!state?.built) return;
    const { deck, order } = state.site;
    for (let i = 0; i < order.length; i++) {
      this.burst(deck.x + deck.w * (i + .5) / order.length, deck.y - 8, 8, ['#fff4c2', '#c4dd9f', '#deac6b']);
    }
    this.float(deck.x + deck.w / 2, deck.y - 45, 'BRIDGE BUILT', '#684a2a', 2);
  }
  chooseWaterwheelTool(tool) {
    if (this.phase !== 'side-quest' || this.nearby()?.type !== 'waterwheel') return null;
    if (tool === 'medicine') return 'retry';
    if (tool !== 'wrench') return null;
    const state = this.waterwheel;
    state.repaired = true;
    this.burst(state.site.wheelX, 546, 40, ['#fff2c0', '#6eab91', '#d0ebc0']);
    return 'repaired';
  }
  collectMillStamp() {
    const state = this.waterwheel;
    if (!state?.repaired || state.collected || !inLane(this.player,state.site.prize) || !overlaps(this.player, state.site.prize)) return;
    state.collected = true; this.score += 300;
    const { x, y, w } = state.site.prize;
    this.burst(x + w / 2, y, 40, ['#ffe9a0', '#a6d3ab', '#fff4cc']);
    this.float(x + w / 2, y - 15, '+300 · MILL STAMP', '#684a2a', 2.2);
    this.onEvent('stamp', { id: MILL_STAMP });
  }
  learn(id) {
    const shrine = this.world.shrines.find(s => s.lessonId === id); if (!shrine) return;
    const fresh = !this.learned.has(id); this.learned.add(id); this.boost = 8;
    if (fresh) { this.magic.recharge(); this.score += 250; this.checkpoint = { x: shrine.x - 45, y: 544 }; }
    this.burst(shrine.x, shrine.y + 30, 65, [this.world.accent, '#ffe497', '#effffd']);
    this.float(shrine.x, shrine.y - 5, fresh ? '+250 · PATH OPEN' : 'MEMORY REFRESHED', '#b9ffdb', 1.8);
    this.flash = this.effects ? .1 : 0; this.shake = this.effects ? .15 : 0;
    this.onEvent('learned', { id, fresh, ...this.snapshot() });
  }
  win(){
    if(this.phase!=='playing'||!this.world.shrines.every(s=>this.learned.has(s.lessonId)))return;
    if(this.world.training){
      this.setPhase('training-finish');this.onEvent('training-finish');return;
    }
    if(!this.world.practice){
      this.duel??=new Duel(this.world.id,{assist:!this.effects});
      this.setPhase('duel');
      this.onEvent('duel',this.duel);
      return;
    }
    this.finish();
  }
  retreat(){
    if(this.phase!=='duel'||this.duel.sealed)return;
    Object.assign(this.player,{x:this.world.portal.x-98,y:544,vx:0,vy:0,lane:0,strafe:0,dashTimer:0,invulnerable:1.3});
    this.setPhase('playing');
  }
  finish(){
    if(this.world.training)return;
    if(this.world.practice){
      if(this.phase!=='playing'||!this.world.shrines.every(s=>this.learned.has(s.lessonId)))return;
    }else{
      if(this.phase!=='duel'||!this.duel?.sealed)return;
      this.score+=this.duel.score;
    }
    this.setPhase('win');
    this.burst(this.player.x,this.player.y-20,140,['#7af5cf','#ffe49b','#9ac4ff','#ffffff']);
    this.onEvent('win',this.snapshot());
  }
  damage(reason = 'slime', fromX = this.player.x) {
    if(this.magic.active==='coast'){
      this.magic.rescue(this.player);return;
    }
    if(this.magic.active==='festival'&&reason!=='fall')return;
    const p = this.player; if (p.invulnerable > 0 && reason !== 'fall') return;
    this.health--; this.foxfire = 0; this.combo = 0; this.comboTime = 0; this.boost = 0;
    p.invulnerable = 1.5; p.vx = p.x < fromX ? -290 : 290; p.vy = -380; p.grounded = false; p.support = null;
    this.shake = this.effects ? .22 : 0; this.burst(p.x + 17, p.y + 25, 14, ['#ffa8bc','#ffc875']);
    if (reason === 'fall' || this.health <= 0) { if (this.renderer) p.lane = p.strafe = 0; p.x = this.checkpoint.x; p.y = this.checkpoint.y; p.vx = 0; p.vy = 0; p.dashTimer = 0; p.jumps = 0; p.coyote = 0; p.jumpBuffer = 0; this.score = Math.max(0, this.score - 50); if (this.health <= 0) this.health = 3; this.camera.x = clamp(p.x - this.view.w * .3, 0, this.world.width - this.view.w); this.onEvent('toast', { message: 'A small reset. Your discoveries stay lit—try that jump again.' }); }
    this.onEvent('hurt', this.snapshot());
  }
  float(x, y, text, color = '#fff4b7', duration = 1.05) { this.floaters.push({ x, y, text, color, life: duration, max: duration }); }
  burst(x, y, count, colors = ['#7af5cf','#ffd578']) {
    count = this.effects ? count : Math.min(6, count);
    for (let i = 0; i < count; i++) { const angle = rand(0, Math.PI * 2); const speed = rand(45, 260); this.particles.push({ x, y, lane:this.player.lane, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, life: rand(.3, .85), max: .85, size: rand(2, 6), color: colors[i % colors.length] }); }
    if (this.particles.length > 350) this.particles.splice(0, this.particles.length - 350);
  }
  update(dt) {
    this.time += dt; this.animationTime += dt; this.shake = Math.max(0, this.shake - dt); this.flash = Math.max(0, this.flash - dt);
    for (const particle of this.particles) { particle.life -= dt; particle.x += particle.vx * dt; particle.y += particle.vy * dt; particle.vy += 330 * dt; }
    this.particles = this.particles.filter(p => p.life > 0);
    for (const f of this.floaters) { f.life -= dt; f.y -= 35 * dt; } this.floaters = this.floaters.filter(f => f.life > 0);
    for (const ghost of this.ghosts) ghost.life -= dt; this.ghosts = this.ghosts.filter(g => g.life > 0);
    if (this.phase !== 'playing') return;
    this.magic.tick(this.player,dt);
    const frozen=this.magic.active==='workshop';
    this.elapsed += dt; this.foxfire = Math.max(0, this.foxfire - dt); this.comboTime = Math.max(0, this.comboTime - (frozen?0:dt)); this.boost = Math.max(0, this.boost - dt);
    if (!this.comboTime) this.combo = 0;
    if (this.hitStop > 0) { this.hitStop -= dt; return; }
    const p = this.player;
    advanceWaterwheel(this.waterwheel, dt, p.grounded && p.support === this.waterwheel?.lift);
    let input=this.task?.dig>0?{}:this.input;
    if(this.magic.active==='festival'&&p.dashTimer>0&&this.magic.age<.51){
      input={east:input.east,west:input.west};
    }
    if (this.renderer) steer(p, input, dt);
    const surfaces = this.activePlatforms().filter(surface => inLane(p,surface));
    const fromX=p.x;
    const events = stepPlayer(p, input, surfaces, dt,this.magic.active==='sky');
    if(this.renderer)stopAtGate(p,this.world,this.learned);
    else if(this.magic.active==='festival')stopAtGate(p,this.world,this.learned,fromX);
    this.input.jumpPressed = this.input.dashPressed = false;
    p.x = clamp(p.x, 0, this.world.width - p.w);
    updateTask(this,events,dt);
    for (const event of events) {
      if (event.type === 'jump' || event.type === 'bounce') this.burst(p.x + p.w / 2, p.y + p.h, event.double || event.type === 'bounce' ? 20 : 10, ['#b8f9e4','#79dad4']);
      if (event.type === 'dash') this.burst(p.x + 17, p.y + 35, 18, ['#78eaf7','#caffff']);
      this.onEvent(event.type, event);
    }
    if (p.dashTimer > 0 && this.effects && Math.random() < .55) this.ghosts.push({ lane:p.lane, x:p.x, y:p.y, direction:p.direction, time:this.animationTime, life:.19 });
    if (p.y > 900) this.damage('fall');
    for (const coin of this.world.coins) {
      if (this.collected.has(coin.id)) continue;
      const close = inLane(p,coin) && overlaps(p,{x:coin.x-12,y:coin.y-12,w:24,h:this.renderer?39:24});
      // Five consecutive sparks ignite a short-range magnet and clear slimes.
      const magnet = this.foxfire>0 && Math.hypot((coin.x-p.x-17)/DEPTH,(coin.y-p.y-18)/HEIGHT,coin.lane-p.lane)<2.65;
      const pulled=this.magic.attracts(p,coin);
      if (!close && !magnet&&!pulled) continue;
      if(pulled&&!close&&this.effects)this.magic.pulls.push({...coin,life:.43});
      this.collected.add(coin.id); this.combo = this.comboTime > 0 ? this.combo + 1 : 1; this.comboTime = 2.2; this.bestCombo = Math.max(this.bestCombo, this.combo);
      if (this.renderer && this.combo===5) {
        this.foxfire=4;
        this.onEvent('foxfire');
      }
      const points = (25 + Math.min(15, this.combo) * 2) * (this.boost > 0 ? 2 : 1); this.score += points;
      this.burst(coin.x, coin.y, 12, ['#ffe6a0','#ffc85f','#e9ffc7']); this.float(coin.x, coin.y - 8, coin.glyph, '#795b30');
      this.onEvent('coin', { glyph: coin.glyph, points, ...this.snapshot() });
    }
    if(this.magic.active==='festival')this.magic.strike(this);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if(!frozen)e.x += e.direction * 48 * dt;
      if (e.x >= e.max) { e.x = e.max; e.direction = -1; } if (e.x <= e.min) { e.x = e.min; e.direction = 1; }
      if (this.renderer&&!frozen) e.lane = Math.sin(this.magic.enemyTime * 1.34 + e.min) * 2;
      if (!inLane(p,e) || !overlaps(p,e)) continue;
      if (this.foxfire>0 || p.dashTimer > 0 || (p.vy > 60 && p.previousY + p.h <= e.y + 16)) { e.alive = false;
        if (!this.foxfire && !p.dashTimer) { p.vy=-465; p.jumps=1; } this.score += 100; this.burst(e.x + 19,e.y + 15,24,['#c6a5ff','#b2ffdb']); this.float(e.x,e.y - 12,'+100','#755e87'); this.hitStop = this.effects ? .04 : 0; this.onEvent('stomp', this.snapshot()); }
      else this.damage('slime', e.x + 19);
    }
    for (const h of this.world.hazards) if (inLane(p,h) && overlaps(p,h)) this.damage('hazard',h.x + h.w / 2);
    this.collectMillStamp();
    this.updateSentenceBridge();
    if (this.learned.size === this.world.shrines.length && overlaps(p,this.world.portal)) return this.win();
    const desired = clamp(p.x - this.view.w * (p.direction < 0 ? .53 : .34), 0, Math.max(0,this.world.width - this.view.w));
    this.camera.x += (desired - this.camera.x) * Math.min(1,dt * 7);
    this.camera.y += (clamp(p.y + 20 - this.view.h * .6,0,Math.max(0,780-this.view.h)) - this.camera.y) * Math.min(1,dt * 6);
    const animation = p.invulnerable > 1.2 ? 'hurt' : p.dashTimer > 0 ? 'dash' : !p.grounded ? p.vy < 0 ? 'jump' : 'fall' : Math.abs(p.vx) > 25 ? 'run' : 'idle';
    if (animation !== this.animation) { this.animation = animation; this.animationTime = 0; }
  }
  tick(timestamp) {
    const dt = this.lastFrame ? Math.min(.06, (timestamp - this.lastFrame) / 1000) : 1/60; this.lastFrame = timestamp;
    this.accumulator += dt; while (this.accumulator >= 1/120) { if (this.phase === 'playing' || this.phase === 'win') this.update(1/120); this.accumulator -= 1/120; }
    this.render();
  }
  resize() {
    const rect = this.canvas.getBoundingClientRect(); const dpr = Math.min(2,globalThis.devicePixelRatio || 1);
    const width = Math.max(1,Math.round(rect.width*dpr)); const height = Math.max(1,Math.round(rect.height*dpr));
    if (this.canvas.width !== width || this.canvas.height !== height) { this.canvas.width = width; this.canvas.height = height; }
    this.screenW = rect.width; this.screenH = rect.height; this.view.w = Math.max(420,Math.min(1540,780*rect.width/Math.max(1,rect.height))); this.view.h = this.view.w * rect.height / Math.max(1,rect.width); this.camera.y = 780 - this.view.h;
    this.ctx.setTransform(width / this.view.w,0,0,height / this.view.h,0,0);
    this.ctx.imageSmoothingEnabled = false;
  }
  render() {
    if (this.renderer) { this.renderer.draw(this); return; }
    this.resize(); const ctx = this.ctx, W = this.view.w, H = this.view.h; ctx.clearRect(0,0,W,H);
    this.background(ctx,W,H);
    ctx.save();
    const jitter = this.effects && this.shake > 0 ? this.shake * 14 : 0;
    ctx.translate(-Math.round(this.camera.x) + rand(-jitter,jitter), -Math.round(this.camera.y) + rand(-jitter,jitter));
    this.drawWater(ctx,W,H);
    if (this.waterwheel) drawCountryWaterwheel(ctx, this.waterwheel, this);
    for (const platform of this.world.platforms) this.drawPlatform(ctx,platform);
    drawTask(ctx,this);
    for (const coin of this.world.coins) if (!this.collected.has(coin.id) && this.visible(coin.x,24)) this.drawCoin(ctx,coin);
    for (const shrine of this.world.shrines) this.drawShrine(ctx,shrine);
    if (this.sentenceBridge) drawCountrySentenceBridge(ctx, this.sentenceBridge, this);
    this.drawPortal(ctx);
    for (const hazard of this.world.hazards) this.drawHazard(ctx,hazard);
    for (const enemy of this.enemies) if (enemy.alive && this.visible(enemy.x,40)) this.drawEnemy(ctx,enemy);
    drawMagic(ctx,this);
    const p = this.player;
    ctx.fillStyle = '#4d624738'; ctx.beginPath(); ctx.ellipse(p.x+17, Math.min(603,p.y+p.h+2),24,5,0,0,Math.PI*2); ctx.fill();
    if (this.boost > 0) { ctx.save(); ctx.strokeStyle = '#a4ffdd'; ctx.globalAlpha = .13 + (this.effects ? this.pulse()*.16 : 0); ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(p.x+17,p.y+26,40,48,0,0,Math.PI*2); ctx.stroke(); ctx.restore(); }
    for (const ghost of this.ghosts) this.atlas.draw(ctx,{x:ghost.x,y:ghost.y-20,width:p.w,height:p.h+20,direction:ghost.direction,state:'dash',time:ghost.time,alpha:ghost.life*1.1});
    this.atlas.draw(ctx,{x:p.x,y:p.y-20,width:p.w,height:p.h+20,direction:p.direction,state:this.phase==='win'?'celebrate':this.phase==='title'?'idle':this.animation,time:this.animationTime,alpha:p.invulnerable>0?.62:1});
    if (p.dashTimer>0 && this.effects) { ctx.strokeStyle='#a6ffff';ctx.lineWidth=5;ctx.globalAlpha=.5;ctx.beginPath();ctx.moveTo(p.x+17-p.direction*45,p.y+27);ctx.lineTo(p.x+17-p.direction*18,p.y+27);ctx.stroke();ctx.globalAlpha=1; }
    for(const particle of this.particles){ctx.globalAlpha=Math.max(0,particle.life/particle.max);ctx.fillStyle=particle.color;ctx.fillRect(Math.round(particle.x),Math.round(particle.y),particle.size,particle.size);}ctx.globalAlpha=1;
    for(const f of this.floaters){ctx.globalAlpha=Math.min(1,f.life*3);ctx.font=f.text.length<3?`600 26px ${pixelFont}`:`700 13px ${UI_FONT}`;ctx.textAlign='center';ctx.fillStyle=f.color;ctx.fillText(f.text,f.x,f.y);}ctx.globalAlpha=1;
    ctx.restore();
    if(this.flash>0){ctx.globalAlpha=this.flash*.75;ctx.fillStyle='#d1ffe7';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
    if(this.phase==='playing')this.drawWaypoint(ctx,W,H);
  }
  visible(x,w=80){return x+w>this.camera.x-80&&x<this.camera.x+this.view.w+80;}
  background(ctx,W,H){drawCountryside(ctx,{worldId:this.world.id,W,H,camera:this.camera,time:this.time,motion:this.effects,pulse:this.pulse(),foregroundMill:Boolean(this.waterwheel)});}
  drawWater(ctx){drawCountryWater(ctx,this);}
  drawPlatform(ctx,p){drawCountryPlatform(ctx,p,this);}
  drawCoin(ctx,coin){const y=coin.y+Math.sin(this.time*3+coin.x)*3;ctx.save();ctx.translate(coin.x,y);ctx.fillStyle='#f9d478';ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(9,-6);ctx.lineTo(12,3);ctx.lineTo(0,13);ctx.lineTo(-12,3);ctx.lineTo(-9,-6);ctx.closePath();ctx.fill();ctx.fillStyle='#694f29';ctx.font=`600 13px ${pixelFont}`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(coin.glyph,0,1);ctx.restore();}
  drawShrine(ctx,s){drawCountryShrine(ctx,s,this);}
  drawPortal(ctx){drawCountryPortal(ctx,this);}
  drawHazard(ctx,h){if(!this.visible(h.x,h.w))return;ctx.fillStyle='#ff9bb0';ctx.beginPath();for(let x=h.x;x<h.x+h.w;x+=16){ctx.moveTo(x,h.y+h.h);ctx.lineTo(x+8,h.y);ctx.lineTo(x+16,h.y+h.h);}ctx.fill();ctx.fillStyle='#553b50';ctx.fillRect(h.x,h.y+h.h-4,h.w,4);}
  drawEnemy(ctx,e){ctx.save();ctx.translate(Math.round(e.x),Math.round(e.y+Math.sin(this.time*4+e.min)*1.5));ctx.fillStyle='#151e3550';ctx.fillRect(-2,27,42,4);ctx.fillStyle='#74639b';ctx.fillRect(3,7,32,22);ctx.fillRect(7,2,24,27);ctx.fillStyle='#a58bbd';ctx.fillRect(8,7,24,8);ctx.fillStyle='#f2e6f7';ctx.fillRect(e.direction>0?15:8,13,6,7);ctx.fillRect(e.direction>0?27:20,13,6,7);ctx.fillStyle='#243246';ctx.fillRect(e.direction>0?18:8,16,3,4);ctx.fillRect(e.direction>0?30:20,16,3,4);ctx.restore();}
  drawWaypoint(ctx,W,H){const next=this.world.shrines.find(s=>!this.learned.has(s.lessonId));if(!next)return;const sx=next.x-this.camera.x;if(sx>80&&sx<W-80)return;const right=sx>W/2;const x=right?W-24:24,y=H*.53;ctx.fillStyle=this.world.accent;ctx.globalAlpha=.65;ctx.beginPath();ctx.moveTo(x+(right?7:-7),y);ctx.lineTo(x+(right?-5:5),y-7);ctx.lineTo(x+(right?-5:5),y+7);ctx.closePath();ctx.fill();ctx.globalAlpha=1;}
}
