import { STAMPS } from './trail-tasks.mjs';
import { COATS } from './scarves.mjs';
import { GUARDIANS,guardianFor } from './guardians.mjs';

export const STORAGE_KEY = 'quest-kotoba-trail.v1';
export const DEFAULT_PREFERENCES = Object.freeze({ music: true, sound: true, effects: true, language: 'en', scarf: 0, coat:'snow' });
const TRAIL_STAMPS = Object.values(STAMPS).map(stamp=>stamp.id);
export function freshProgress() { return { version: 1, attempts: [], stars: [], discovered: [], worlds: {}, stamps: [], preferences: { ...DEFAULT_PREFERENCES }, lastWorld: 'wordwood' }; }
export function normalizeProgress(value) {
  const result = freshProgress();
  if (!value || value.version !== 1) return result;
  result.attempts = Array.isArray(value.attempts) ? value.attempts.filter(a => a && typeof a.lessonId === 'string' && typeof a.correct === 'boolean').slice(-2000) : [];
  // Older saves only contain attempts. Keep earned stars even after the
  // rolling history has discarded the original correct answer.
  const ids=Array.isArray(value.stars)?value.stars:[];
  result.stars=[...new Set([...ids,...result.attempts.filter(a=>a.correct).map(a=>a.questionId)]
    .filter(id=>typeof id==='string'))];
  result.discovered = Array.isArray(value.discovered) ? [...new Set(value.discovered.filter(id => typeof id === 'string'))] : [];
  result.worlds = value.worlds && typeof value.worlds === 'object' && !Array.isArray(value.worlds) ? { ...value.worlds } : {};
  if (Array.isArray(value.stamps)) result.stamps = TRAIL_STAMPS.filter(id => value.stamps.includes(id));
  for (const key of ['music', 'sound', 'effects']) if (typeof value.preferences?.[key] === 'boolean') result.preferences[key] = value.preferences[key];
  if (Number.isSafeInteger(value.preferences?.scarf)) result.preferences.scarf=value.preferences.scarf;
  if (['en', 'ne'].includes(value.preferences?.language)) result.preferences.language = value.preferences.language;
  if (typeof value.lastWorld==='string'&&Object.hasOwn(STAMPS,value.lastWorld)) result.lastWorld = value.lastWorld;
  if(COATS.some(c=>c.id===value.preferences?.coat))result.preferences.coat=value.preferences.coat;
  if(Array.isArray(value.guardians))result.guardians=Object.keys(GUARDIANS).filter(id=>value.guardians.includes(id));
  if(result.guardians?.includes(value.preferences?.charm))result.preferences.charm=value.preferences.charm;
  if(result.guardians?.includes(value.preferences?.power))result.preferences.power=value.preferences.power;
  return result;
}
export function recordAttempt(progress, attempt, now = new Date().toISOString()) {
  const next = normalizeProgress(progress);
  next.attempts.push({ lessonId: attempt.lessonId, questionId: attempt.questionId, selected: attempt.selected, correct: Boolean(attempt.correct), hinted: Boolean(attempt.hinted), support: attempt.hinted ? 'after-review-or-hint' : 'without-in-game-hint', at: now });
  next.attempts = next.attempts.slice(-2000);
  if (attempt.correct && typeof attempt.questionId==='string' && !next.stars.includes(attempt.questionId)) next.stars.push(attempt.questionId);
  if (attempt.correct && !next.discovered.includes(attempt.lessonId)) next.discovered.push(attempt.lessonId);
  return next;
}
export function practiceStats(progress) {
  const attempts = progress.attempts || [];
  return { tries: attempts.length, correct: attempts.filter(a => a.correct).length, discoveries: (progress.discovered || []).length, supported: attempts.filter(a => a.correct && a.hinted).length };
}
export class ProgressStore {
  constructor(storage, key = STORAGE_KEY) { this.storage = storage; this.key = key; this.available = Boolean(storage); this.value = freshProgress(); try { this.value = normalizeProgress(JSON.parse(storage?.getItem(this.key) || 'null')); } catch { this.available = false; } }
  save() { try { this.storage?.setItem(this.key, JSON.stringify(this.value)); } catch { this.available = false; } return this.value; }
  attempt(value) { this.value = recordAttempt(this.value, value); return this.save(); }
  awardStamp(id) {
    if (!TRAIL_STAMPS.includes(id) || this.value.stamps.includes(id)) return;
    this.value.stamps.push(id); this.save();
  }
  unlockCharm(id){
    if(!guardianFor(id))return;
    this.value.guardians??=[];
    if(this.value.guardians.includes(id))return;
    this.value.guardians.push(id);
    this.value.preferences.power=id;
    this.setPreference('charm',id);
  }
  setPreference(key, value) {
    if (key === 'scarf' && Number.isSafeInteger(value)) this.value.preferences.scarf=value;
    else if(key==='charm'&&this.value.guardians?.includes(value))this.value.preferences.charm=value;
    else if(key==='charm'&&!value)delete this.value.preferences.charm;
    else if(key==='power'&&this.value.guardians?.includes(value))this.value.preferences.power=value;
    else if(key==='coat'&&COATS.some(c=>c.id===value))this.value.preferences.coat=value;
    else if (key === 'language') {
      if (value === 'en' || value === 'ne') this.value.preferences.language = value;
    } else if (['music','sound','effects'].includes(key)) this.value.preferences[key] = Boolean(value);
    this.save();
  }
  complete(worldId, summary) { const old = this.value.worlds[worldId] || {}; this.value.worlds[worldId] = { completed: true, bestScore: Math.max(Number(old.bestScore) || 0, summary.score), bestTime: Math.min(Number(old.bestTime) || Infinity, summary.time), runs: (Number(old.runs) || 0) + 1 }; this.save(); }
}
