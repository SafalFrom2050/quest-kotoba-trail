// Bake portraits and a transparent sprite atlas from the same procedural
// models as live play. Run npm start first, as for the browser check.
import { chromium } from 'playwright-core';
import { writeFile } from 'node:fs/promises';
import { GUARDIANS } from '../src/guardians.mjs';

const base=process.env.TRAIL_URL||'http://127.0.0.1:4280/';
const browser=await chromium.launch({
  ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'}),
  args:['--enable-unsafe-swiftshader']
});
const save=(name,url)=>writeFile('assets/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'));
try{
  const page=await browser.newPage({viewport:{width:1040,height:900}});
  await page.goto(base+'?qa=1');
  await page.evaluate(async()=>{
    window.app=(await import('./src/main.mjs')).app;
    await document.fonts.ready;
  });
  const ids=Object.keys(GUARDIANS);
  for(const id of ids){
    const portrait=await page.evaluate(id=>{
      const b=app.battle;
      b.preview(id);
      const source=app.engine.renderer.canvas;
      b.run.time=2;
      b.stage.actor.fox.visible=false;
      b.stage.shadow.visible=false;
      b.stage.draw(b.run,.017,true);
      const c=document.createElement('canvas');
      c.width=832;c.height=479;
      c.getContext('2d').drawImage(source,0,0,source.width,source.height*.665,0,0,c.width,c.height);
      const result=c.toDataURL('image/webp',.92);
      b.exit();
      document.querySelector('#trail-dialog').close();
      return result;
    },id);
    await save('boss-'+id,portrait);
  }
  const sheet=await page.evaluate(async ids=>{
    const T=await import('./assets/vendor/three.mjs');
    const {makeFox}=await import('./src/scene/fox.mjs');
    const {Models}=await import('./src/scene/models.mjs');
    const w=224,h=176,c=document.createElement('canvas');
    c.width=w*6;c.height=h*(1+ids.length);
    const ctx=c.getContext('2d');
    const gpu=new T.WebGLRenderer({antialias:true,alpha:true});
    gpu.setSize(w,h,false);
    const scene=new T.Scene(),cam=new T.OrthographicCamera(-2.32,2.32,1.82,-1.82,.1,50);
    cam.position.set(-.19,3.22,11);cam.lookAt(-.19,1.32,0);
    const sun=new T.DirectionalLight('#fff0df',2.16);
    sun.position.set(-5,6,8);
    const edge=new T.DirectionalLight('#ffc788',2.19);edge.position.set(2,5,-4);
    scene.add(sun,edge,new T.HemisphereLight('#fff9f6','#c199a4',1.64));
    const actor=makeFox(new Models(scene));
    for(const [row,id] of ['',...ids].entries()){
      actor.adorn(id);
      for(let i=0;i<6;i++){
        const who={vx:i===1?242:0,strafe:0,vy:i===2?-230:0,grounded:i!==2};
        const mood={race:true,power:i===2?.7:0,puzzled:i===3?.93:0,guard:i===3?.62:0,
          joy:i===4?.75:0,finish:i===4,sniff:i===5?1:0};
        actor.fox.position.x=i===4?-.462:0;
        for(let n=0;n<14;n++)actor.pose(who,.26+n/30,1/30,-2.11,true,mood);
        gpu.render(scene,cam);
        ctx.drawImage(gpu.domElement,i*w,row*h);
      }
    }
    gpu.dispose();
    return c.toDataURL('image/webp',.9);
  },ids);
  await save('duel-fox',sheet);
}finally{
  await browser.close();
}
