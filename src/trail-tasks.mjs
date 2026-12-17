// Markers are measured along the path, except lateral offsets in metres.
// The six optional stamps have stable IDs, independent of lesson progress.
import { MILL_STAMP } from './waterwheel.mjs';
import { SENTENCE_STAMP } from './sentence-bridge.mjs';

export const STAMPS={
  wordwood:{id:'harvest',glyph:'芽',name:'Harvest',goal:'Dig up three glowing sprouts'},
  workshop:{id:MILL_STAMP,glyph:'水',name:'Mill',goal:'Repair the wheel and ride the lift'},
  sky:{id:SENTENCE_STAMP,glyph:'橋',name:'Sentence',goal:'Build the Sentence Bridge'},
  frost:{id:'snowbell',glyph:'雪',name:'Snowbell',goal:'Pass through all four ice arches'},
  coast:{id:'gold-koi',glyph:'魚',name:'Golden Koi',goal:'Jump from three waves to catch koi'},
  festival:{id:'taiko',glyph:'祭',name:'Taiko',goal:'Dash across four drum mats'}
};
const tasks={
  wordwood:[345,1450,3350],
  frost:[345,1340,2880,3860],
  coast:[341,1420,2730],
  festival:[340,1340,2670,3790]
};
export function createTask(world,spatial){
  // In side view the first mushroom fills the whole lane. Put the sprout
  // before the spring so a grounded approach can still reach it.
  const points=world.id==='wordwood'&&!spatial?[210,1450,3350]:tasks[world.id];
  if(!points||world.practice)return null;
  return {
    ...STAMPS[world.id],count:0,dig:0,pulse:0,perfect:0,
    markers:points.map((x,i)=>({x,lane:world.id==='frost'?(i%2?1.96:-1.96):0,done:false}))
  };
}
export const isNear=(p,marker,radius)=>Math.abs(p.x+p.w/2-marker.x)<radius;
export function sprout(engine){
  if(engine.world.id!=='wordwood'||!engine.player.grounded)return;
  return engine.task?.markers.find(m=>!m.done&&isNear(engine.player,m,73));
}

function award(e,mark,perfect=false){
  const task=e.task;
  mark.done=true;
  task.count++;
  if(perfect)task.perfect++;
  const reward=perfect?180:100;
  const p=e.player;
  e.score+=reward;
  e.burst(p.x+17,p.y+12,26,['#fff7a7','#ff9f51','#80ffff']);
  e.onEvent('task',{name:task.name,count:task.count,total:task.markers.length,reward,perfect});
  if(task.count===task.markers.length){
    e.score+=300;
    e.onEvent('stamp',{id:task.id});
  }
}

export function dig(e,marker){
  if(!marker||marker!==sprout(e))return;
  e.task.dig=.78;
  e.player.vx=e.player.strafe=e.player.dashTimer=0;
  e.health=Math.min(3,e.health+1);
  award(e,marker);
}

export function updateTask(e,events,dt){
  const task=e.task;
  if(!task)return;
  const p=e.player,id=e.world.id;
  task.dig=Math.max(0,task.dig-dt);
  // The soundtrack supplies the pulse. A silent game still gets the same
  // visible beat at 120 bpm, with a generous independent window for a dash.
  if(id==='festival')task.pulse=e.pulse()||Math.exp(-(e.elapsed*2%1)*6);
  for(const mark of task.markers){
    if(mark.done)continue;
    if(id==='frost'&&isNear(p,mark,33)){
      const hit=e.renderer?Math.abs(p.lane-mark.lane)<1.24&&p.y>401:p.y<506;
      if(hit)award(e,mark);
    }
    if(id==='festival'&&p.dashTimer>0&&p.y>463&&isNear(p,mark,53)){
      award(e,mark,task.pulse>.31||task.pulse<.006);
    }
    if(id==='coast'){
      if(isNear(p,mark,70)&&events.some(event=>event.type==='jump'&&!event.double)){
        p.vy=-1060;
        mark.launched=e.elapsed;
        e.burst(p.x+17,p.y+56,36,['#9bfaff','#edf8ff','#1bb5fa']);
        e.onEvent('surf');
      }
      const dx=p.x+17-mark.x;
      if(mark.launched!=null&&e.elapsed-mark.launched<1.26&&Math.abs(dx-145)<62&&p.y<265)
        award(e,mark);
    }
  }
}

export function taskLabel(e){
  const {world,task,player:p}=e;
  if(!task)return '';
  if(task.markers.length===task.count)return '✦ '+task.name+' Stamp';
  const tally=task.count+' / '+task.markers.length;
  if(world.id==='wordwood')return 'Dig up sprouts · '+tally;
  if(world.id==='coast')return (task.markers.some(m=>!m.done&&isNear(p,m,70))?'Jump now!':'Jump from waves')+' · '+tally;
  if(world.id==='festival')return 'Dash on drums · '+tally;
  const next=task.markers.find(m=>!m.done&&m.x>p.x-16);
  if(!next)return '↶ Missed a bell · '+tally;
  return (e.renderer?(next.lane<0?'← 左 Left':'右 Right →'):'Jump through bells')+' · '+tally;
}

export function drawTask(ctx,e){
  if(!e.task)return;
  const world=e.world.id;
  for(const m of e.task.markers){
    ctx.save();
    ctx.translate(m.x,600);
    if(m.done)ctx.globalAlpha=.58;
    ctx.lineWidth=4;ctx.strokeStyle='#ffe085';
    if(world==='frost'){
      ctx.beginPath();ctx.arc(0,-124,53,0,Math.PI*2);ctx.stroke();
    }
    if(world==='coast'){
      ctx.fillStyle='#40cde5';ctx.fillRect(-70,-10,140,10);
      if(!m.done){
        ctx.fillStyle='#ffc558';ctx.beginPath();ctx.ellipse(145,-322,30,16,0,0,Math.PI*2);ctx.fill();
      }
    }
    if(world==='festival'){
      ctx.fillStyle='#e44b45';ctx.fillRect(-53,-11,106,11);
      ctx.beginPath();ctx.ellipse(0,-10,48+e.task.pulse*32,9,0,0,Math.PI*2);ctx.stroke();
    }
    const text=m.done?'✓':({wordwood:'✦ Dig',festival:'太鼓 · Dash',coast:'波 · Jump',frost:'鈴 · Jump'})[world];
    ctx.fillStyle='#09243d';ctx.fillRect(-61,-84,122,32);
    ctx.fillStyle='#ffeba0';ctx.font='bold 17px sans-serif';ctx.textAlign='center';ctx.fillText(text,0,-62);
    ctx.restore();
  }
}
