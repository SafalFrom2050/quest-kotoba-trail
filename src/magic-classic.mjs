import { SPELLS } from './powers.mjs';

export function drawMagic(ctx,e){
  const {magic:m,player:p}=e,id=m.active;
  if(!id)return;
  ctx.save();
  const c=SPELLS[id].color,t=e.effects?m.age:0;
  ctx.strokeStyle=c;ctx.lineWidth=3;
  ctx.shadowColor=c;ctx.shadowBlur=e.effects?9:0;
  if(id==='frost'){
    const floor=m.floor(p);
    for(let i=0;i<19;i++){
      const x=floor.x+30*i,y=floor.y;
      ctx.fillStyle='#4089e0';ctx.fillRect(x,y,29,13);
      ctx.fillStyle='#d4fdff';ctx.fillRect(x,y,29,5);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+16,y+17);ctx.lineTo(x+30,y);ctx.stroke();
    }
  }
  if(id==='workshop')for(const enemy of e.enemies){
    if(!enemy.alive||!e.visible(enemy.x,40))continue;
    ctx.fillStyle=c;for(const x of [9,20])ctx.fillRect(enemy.x+x,enemy.y-23,6,15);
  }
  const x=p.x+17,y=p.y+23;
  for(const spark of m.pulls){
    const k=spark.life/.43;
    ctx.fillStyle=c;ctx.beginPath();
    ctx.arc(x+(spark.x-x)*k,y+(spark.y-y)*k-45*Math.sin(k*Math.PI),7,0,Math.PI*2);ctx.fill();
  }
  for(const bolt of m.bolts){
    ctx.beginPath();ctx.moveTo(bolt.x,bolt.y);
    for(let j=1;j<=10;j++)ctx.lineTo(bolt.x+(j%2?14:-12),bolt.y-j*39);
    ctx.stroke();
  }
  ctx.translate(x,y);
  if(id==='sky')for(const s of [-1,1]){
    ctx.save();ctx.scale(s,1);ctx.rotate(.23*Math.sin(t*7));
    for(let i=0;i<6;i++){
      ctx.fillStyle=i%2?c:'#fff9df';ctx.beginPath();
      ctx.ellipse(43-i*4,-21+i*7,46-i*5,5.7,i*.17-.7,0,2*Math.PI);ctx.fill();
    }
    ctx.restore();
  }
  if(id==='coast'){
    ctx.beginPath();ctx.arc(0,0,56,0,Math.PI*2);
    ctx.fillStyle='#13deff52';ctx.fill();ctx.stroke();
    ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(0,0,48,3.64,4.36);ctx.stroke();
  }
  ctx.rotate(t*2.5);
  for(let i=0;i<12;i++){
    ctx.rotate(Math.PI/6);
    if(id==='wordwood'||id==='festival'){
      ctx.fillStyle=i%3?c:'#fff7bf';ctx.beginPath();
      ctx.ellipse(54+13*Math.sin(i*2+t*2),0,4,11,.4,0,2*Math.PI);ctx.fill();
    }else if(id==='workshop'){
      ctx.strokeRect(43,-4,14,8);
      if(!i){ctx.beginPath();ctx.arc(0,0,43,0,Math.PI*2);ctx.stroke();}
    }
  }
  ctx.restore();
}
