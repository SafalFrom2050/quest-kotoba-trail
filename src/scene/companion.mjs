import * as T from '../../assets/vendor/three.mjs';
import { Models } from './models.mjs';
import { makeFox } from './fox.mjs';

// A small transparent stage reuses the trail rig. The trail renderer stays
// completely paused, including particle simulation and bonus countdowns.
export function createCompanion(canvas){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!context)return null;
  const gpu=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(29,1,.1,15);
  const soft=new T.HemisphereLight('#fff3db','#adb4df',1.66);
  const sun=new T.DirectionalLight('#fff1cf',1.98);
  const rim=new T.DirectionalLight('#ffba74',2.24);
  sun.position.set(-3,6,4);
  rim.position.set(3,4,-5);
  scene.add(soft,sun,rim);
  const actor=makeFox(new Models(scene),{portrait:true});
  const still={vx:0,strafe:0,vy:0,grounded:true};
  const mood={look:0,joy:0,puzzled:0};
  let last=0,t=0,pet=0,target=0,prior='';
  return {
    setCoat(id){actor.setCoat(id);prior='';},
    adorn(id){actor.adorn(id);prior='';},
    dress(scarf){actor.dress(scarf);prior='';},
    gaze(value){target=value;},
    pet(){pet=1;},
    draw(time,enabled,state){
      const w=canvas.clientWidth,h=canvas.clientHeight;
      if(!w||!h)return;
      const scale=Math.min(devicePixelRatio,2,600/Math.max(w,h));
      const width=Math.round(w*scale),height=Math.round(h*scale);
      const dirty=canvas.width!==width||canvas.height!==height;
      if(!dirty && state===prior && (!enabled||time-last<32))return;
      if(dirty){
        gpu.setSize(width,height,false);
        camera.aspect=width/height;
        camera.position.set(-.085,1.41,5.32);
        camera.lookAt(-.085,1.094,0);
        camera.updateProjectionMatrix();
      }
      const dt=enabled?Math.min(.06,Math.max(0,(time-last)*.001)):0;
      last=time;prior=state;t+=dt;
      pet=Math.max(0,pet-dt*.82);
      const k=enabled?1-Math.exp(-dt*9):1;
      mood.look+=((enabled?target:0)-mood.look)*k;
      mood.joy+=(Math.max(state==='correct'?.88:0,Math.sin(Math.PI*pet))-mood.joy)*k;
      mood.puzzled+=((state==='wrong'?1:0)-mood.puzzled)*k;
      actor.pose(still,t,dt,0,enabled,mood);
      gpu.render(scene,camera);
    }
  };
}
