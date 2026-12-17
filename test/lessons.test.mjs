import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/content.mjs';
import { starsFor,nextTrial,puzzlePieces,phrases,deal } from '../src/lessons.mjs';
import { freshProgress,normalizeProgress,recordAttempt } from '../src/progress.mjs';
import { SCARVES,starCount,equipped } from '../src/scarves.mjs';
import { makeFox } from '../src/scene/fox.mjs';
import { Models,disposeScene } from '../src/scene/models.mjs';
import * as T from '../assets/vendor/three.mjs';

const lesson=LESSONS[0];
const attempt=(questionId,correct=true)=>({lessonId:lesson.id,questionId,correct,hinted:true,selected:0});

test('earned stars are unique, migrate from practice history and outlast the rolling log',()=>{
  const old=normalizeProgress({version:1,attempts:[attempt('gi-1'),attempt('gi-1'),attempt('gi-3',false)]});
  assert.deepEqual(starsFor(lesson,old),[true,false,false]);
  old.attempts=Array(2000).fill(attempt('gi-2',false));
  const next=recordAttempt(old,attempt('gi-3'));
  assert.deepEqual(starsFor(lesson,next),[true,false,true]);
  assert.equal(next.attempts.at(-1).support,'after-review-or-hint');
  assert.equal(nextTrial(lesson,next).id,'gi-2');
});

test('rotate after errors and come back for the missing star',()=>{
  let progress=freshProgress();
  for(const [id,correct] of [['gi-1',false],['gi-2',true],['gi-3',true],['gi-1',false],['gi-1',true]]){
    assert.equal(nextTrial(lesson,progress).id,id);
    progress=recordAttempt(progress,attempt(id,correct));
  }
  assert.equal(nextTrial(lesson,progress).id,'gi-2');
  assert.equal(starCount(progress),3);
});

test('all campaign examples have authored tile boundaries and deal out of order',()=>{
  for(const l of LESSONS)for(const e of l.examples){
    assert.ok(phrases.has(e.japanese));
    const pieces=puzzlePieces(e.japanese);
    assert.equal(pieces.join(''),e.japanese);
    assert.ok(pieces.length>=3&&pieces.length<=5);
    for(const seed of [0,.41,.99]){
      const hand=deal(pieces,()=>seed);
      assert.notEqual(hand.join(''),e.japanese);
      assert.deepEqual([...hand].sort(),[...pieces].sort());
    }
  }
});

test('personal puzzles preserve punctuation, spaces and graphemes, and omit single-tile puzzles',()=>{
  for(const text of ['私の名前はカイトです。','A boat on the lake.','ここで お茶を 飲みます。']){
    const pieces=puzzlePieces(text);
    assert.ok(pieces.length>=2&&pieces.length<=5);
    assert.equal(pieces.join(''),text);
    assert.ok(!pieces.some(piece=>/^[。、\p{M}]/u.test(piece)));
  }
  assert.deepEqual(puzzlePieces('月。'),[]);
});

test('scarves use campaign stars only and cannot be equipped early',()=>{
  const progress=freshProgress();
  progress.stars=['other:q1','other:q2','other:q3'];
  progress.preferences.scarf=1;
  assert.equal(equipped(progress),SCARVES[0]);
  for(const [index,scarf] of SCARVES.entries()){
    progress.stars=LESSONS.flatMap(l=>l.questions.map(q=>q.id)).slice(0,scarf.need);
    progress.preferences.scarf=index;
    assert.equal(equipped(normalizeProgress(progress)),scarf);
  }
});

test('fox rig stays finite during idle, dashes, flight, landings and reactions',()=>{
  for(const portrait of [false,true]){
    const scene=new T.Scene(),actor=makeFox(new Models(scene),{portrait});
    const pose={vx:0,vy:0,strafe:0,grounded:true};
    actor.dress(SCARVES[3]);
    for(let i=0;i<270;i++){
      if(i===55)actor.cheer();
      pose.vx=i>170?242:0;
      pose.vy=i===202?-620:i===203?610:0;
      pose.strafe=i>228?-6:0;pose.grounded=i<202||i>212;pose.dashTimer=i>230&&i<236?.1:0;
      actor.pose(pose,i/20,.05,.7,true,{look:.8,puzzled:i===120?1:0});
      scene.updateMatrixWorld(true);
      scene.traverse(item=>assert.ok(item.matrixWorld.elements.every(Number.isFinite)));
    }
    scene.traverse(item=>{
      if(!item.isMesh)return;
      for(const attribute of Object.values(item.geometry.attributes)){
        assert.ok(attribute.array.every(Number.isFinite));
      }
    });
    disposeScene(scene);
  }
});
