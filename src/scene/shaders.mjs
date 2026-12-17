import * as T from '../../assets/vendor/three.mjs';
import { centre, DEPTH } from '../traverse.mjs';

const noise = `
  float hash(vec2 p){
    vec3 q = fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
    q += dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise2(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
               mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
`;
const localPosition = `varying vec3 spot; varying vec2 coords;\n`;
function groundShader(shader,fragment) {
  shader.vertexShader=localPosition+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    spot=position;coords=uv;
  `);
  shader.fragmentShader=localPosition+noise+shader.fragmentShader.replace('#include <color_fragment>',fragment);
}

const climate=theme=>({frost:1,coast:2,festival:3})[theme.climate]||0;

export function atmosphere(scene,sky,theme,clock) {
  const uniforms={
    vista:{value:sky},pan:{value:0}, aspect:{value:1}, tilt:{value:0},
    season:{value:climate(theme)},evening:{value:theme.evening}, time:clock,
  };
  const skyMesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
    varying vec2 vUv;
    void main(){vUv=uv;gl_Position=vec4(position.xy,1.,1.);}
    `,
    fragmentShader:noise+`
    varying vec2 vUv;
    uniform sampler2D vista;
    uniform float aspect,pan,evening,time,tilt,season;
    void main(){
      vec2 pos=vec2(.535 + (vUv.x-.5)*min(.82,aspect*.45)+pan, .559+(vUv.y-.78)*.96+tilt);
      pos.y=clamp(pos.y,.0,.999);
      vec3 col=texture2D(vista,pos).rgb;
      float light = dot(col,vec3(.3,.59,.11));
      vec3 dusk=mix(vec3(.16,.07,.34),vec3(1.,.43,.22),smoothstep(.1,.68,light));
      dusk+=vec3(.3,.28,.054)*smoothstep(.76,1.,light);
      col=mix(col,dusk,evening);
      float a=atan(vUv.y-1.15,vUv.x-.04);
      float rays=pow(.5+.5*sin(19.*a+sin(37.*a+time*.24)),3.);
      col+=vec3(1.,.91,.54)*rays*.082*pow(vUv.y,2.);
      if(season==1. || season==3.){
        vec2 uv=vec2((vUv.x-.5)*aspect+pan*1.8,vUv.y+tilt);
        bool frost=season==1.;
        vec3 low=frost?vec3(.24,.45,.73):vec3(.39,.105,.4);
        col=mix(low,vec3(.009,.009,.078),smoothstep(.52,.99,uv.y));
        vec2 grid=uv*129.;
        float star=hash(floor(grid));
        col+=step(.968,star)*(1.-smoothstep(.02,.22,length(fract(grid)-.5)))*(.63+.36*sin(time*2.+star*620.));
        float moon=length(uv-vec2(.24,.838));
        col+=vec3(1.,.94,.74)*(.16*exp(-moon*12.)+1.-smoothstep(.048,.05,moon));
        if(frost){
          float ribbon=.785+.077*sin(7.*uv.x+time*.36)+.047*sin(13.*uv.x+time*.28);
          float streak=noise2(vec2(82.*uv.x+time*1.4,uv.y*4.));
          float glow=exp(-abs(uv.y-ribbon)*13.)*smoothstep(-.02,.09,uv.y-ribbon);
          col+=mix(vec3(.08,.99,.57),vec3(.11,.38,.96),smoothstep(.0,.2,uv.y-ribbon))*glow*(.75+streak);
        }else{
          for(int i=0;i<4;i++){
            float cycle=time*.45+float(i)*.33;
            float seed=floor(cycle)+float(i)*23.;
            float age=fract(cycle);
            vec2 center=vec2(-.67+.4*float(i)+.2*hash(vec2(seed)),.83+.114*hash(vec2(5.,seed)));
            vec2 delta=uv-center+vec2(0.,age*age*.173);
            float r=length(delta);
            float angle=atan(delta.y,delta.x)*5.73;
            float len=(.111+.104*hash(vec2(floor(angle),seed)))*(1.-exp(-age*4.));
            float v=exp(-abs(len-r)*76.)*smoothstep(.31,.5,abs(fract(angle)-.5));
            v+=.82*exp(-abs(r-len*.91)*450.);
            vec3 hue=mix(vec3(1.,.21,.052),vec3(.27,.81,1.),hash(vec2(seed,1.)));
            col+=hue*(v*1.55+exp(-r*20.)*.34)*(1.-smoothstep(.29,.94,age));
          }
        }
      }
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`
  }));
  skyMesh.renderOrder=-100;
  skyMesh.frustumCulled=false;
  scene.add(skyMesh);
  const water = new T.Mesh(new T.PlaneGeometry(320,330),new T.ShaderMaterial({
    uniforms:{time:clock,sea:{value:new T.Color(theme.sea)},haze:{value:new T.Color(theme.haze)}},
    vertexShader:`
      varying vec3 wp;
      void main(){
        wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:noise+`
      varying vec3 wp;
      uniform vec3 sea,haze;
      uniform float time;
      void main(){
        vec2 p=wp.xz;
        float f=noise2(p*vec2(.44,2.6)+vec2(.5,time*.5));
        float w=noise2(p*vec2(.45,5.)+vec2(-.24*time,f*3.));
        float sparkle=smoothstep(.77,.87,w)*smoothstep(.39,.7,f);
        float dist=distance(wp,cameraPosition);
        vec3 tint=mix(sea,vec3(.19,.91,.87),.19*(w+f));
        tint+=sparkle*vec3(1.,.93,.76);
        tint+=.08*smoothstep(.96,1.,sin(w*2.+f*2.+p.y*3.+time));
        gl_FragColor=vec4(mix(tint,haze,smoothstep(12.,66.,dist)),1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2;
  water.position.set(0,theme.climate==='coast'?-.78:-3.9,-70);
  scene.add(water);
  return uniforms;
}

export function ground(scene,world,theme) {
  const surface=new T.MeshLambertMaterial({side:T.DoubleSide});
  surface.onBeforeCompile=shader=>{
    shader.uniforms.season={value:climate(theme)};
    shader.uniforms.moss={value:new T.Color(theme.grass)};
    groundShader(shader,`
      vec2 p=spot.xz;
      float grains=noise2(p*15.);
      float n=.55*noise2(p*1.4)+.26*noise2(p*4.)+.19*grains;
      float lane=abs(coords.x+.24*sin(p.y*1.4)+.11*sin(p.y*2.41));
      float edge=smoothstep(1.87,2.34,lane+n*.95);
      vec3 dirt=mix(vec3(.53,.293,.088),vec3(.91,.7,.38),n+.03);
      if(season==1.){
        float cracks=noise2(vec2(p.x*8.+p.y*.54,p.y*.39));
        dirt=mix(vec3(.05,.38,.68),vec3(.44,.96,1.),.44*n+.34*cracks);
        dirt+=vec3(.36)*smoothstep(.79,.98,cracks);
      }else if(season==2.){
        dirt=mix(vec3(.74,.39,.14),vec3(.99,.9,.54),n);
        dirt+=vec3(.26)*smoothstep(.93,1.,grains);
      }else if(season==3.){
        vec2 grid=vec2(coords.x*1.36+mod(floor(p.y),2.)*.5,p.y);
        vec2 tile=smoothstep(vec2(.0),vec2(.038),fract(grid));
        dirt=mix(vec3(.03,.017,.059),vec3(.23,.18,.32),tile.x*tile.y*n);
        dirt+=vec3(.74,.24,.045)*step(abs(abs(coords.x)-1.41),.032);
      }
      vec3 meadow=mix(moss*.63,moss*1.48,n);
      diffuseColor.rgb=mix(dirt,meadow,edge)*(.94+.14*grains);
    `);
    shader.fragmentShader='uniform float season;uniform vec3 moss;\n'+shader.fragmentShader;
  };
  const pos=[],uv=[],indices=[];
  for(const p of world.platforms.filter(p=>p.type==='ground')){
    const start=p.x ? p.x/DEPTH : -12, end=(p.x+p.w)/DEPTH, divisions=Math.ceil(end-start);
    for(let i=0;i<=divisions;i++){
      const distance=start+(end-start)*i/divisions;
      const base=pos.length/3;
      for(const side of [-1,1]){
        const x=side*(5.15+Math.sin(distance*.57+side)*.44);
        pos.push(centre(distance)+x,0,-distance);
        uv.push(x,distance);
      }
      if(i)indices.push(base-2,base-1,base,base,base-1,base+1);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh=new T.Mesh(geo,surface);
  mesh.receiveShadow=true;
  scene.add(mesh);
}

// One vertex buffer for the whole meadow. The roots have zero flex so
// gusts bend leaves without sliding them across the trail.
export function meadow(scene,world,theme,rand,clock) {
  const positions=[],colors=[],flex=[];
  const dark=new T.Color(theme.blade),lit=new T.Color(theme.tip),shade=new T.Color();
  for(const floor of world.platforms.filter(p=>p.type==='ground')){
    for(let i=0;i<floor.w*5;i++){
      const d=(floor.x+rand()*floor.w)/DEPTH;
      const side=rand()<.5?-1:1, l=1.62+rand()*3.1;
      const x=centre(d)+l*side;
      const h=(.12+rand()*.48)*Math.min(1,(l-1.32)*.78);
      const b=rand();
      for(let j=0;j<3;j++){
        const dx=(rand()-.5)*.19, dz=(rand()-.5)*.19, v=h*(.5+rand()*.6);
        const w=.017+v*.1;
        positions.push(x+dx-w,-.02,-d+dz,x+dx+w,-.02,-d+dz,x+dx*3,v,-d+dz*2);
        flex.push(0,0,v);
        shade.copy(dark).lerp(lit,b*.29);
        for(let k=0;k<2;k++) colors.push(shade.r,shade.g,shade.b);
        shade.lerp(lit,.3+b*.7);
        colors.push(shade.r,shade.g,shade.b);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
  const mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=clock;
    shader.vertexShader='uniform float clock;attribute float flex;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=flex*(.18*sin(clock*3.+position.x-position.z*1.8)+.34*sin(clock*1.6+position.z*.61));
    `);
  };
  scene.add(new T.Mesh(geo,mat));
}

export function sealMaterial(clock,colour) {
  return new T.ShaderMaterial({
    uniforms:{time:clock,energy:{value:new T.Color(colour)}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
    vertexShader:`varying vec2 st;
      void main(){st=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noise+`
      varying vec2 st;
      uniform float time;uniform vec3 energy;
      void main(){
        float r=length(st),a=atan(st.y,st.x);
        float runes=smoothstep(.27,.6,cos(32.*a+time*1.35));
        float s=noise2(vec2(cos(a)*3.,sin(a)*3.)+vec2(r*4.-time,time*.32));
        float wave=abs(r-.73-.044*sin(a*5.+time*1.8)-.08*s);
        float bands=.009/(.009+wave)+.008/(.008+abs(r-.61));
        bands+=runes*.015/(.018+abs(r-.55));
        float aura=pow(1.-smoothstep(.0,1.,r),2.)*s;
        gl_FragColor=vec4(energy*(bands+aura),(1.-smoothstep(.81,1.,r))*.52);
        #include <colorspace_fragment>
      }`
  });
}

export function driftingPetals(scene,theme,rand,clock){
  const seeds=[];
  for(let i=0;i<640;i++)seeds.push(rand(),rand(),rand());
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(seeds,3));
  const points=new T.Points(geometry,new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{time:clock,tint:{value:new T.Color(theme.petal)}},
    vertexShader:`
      uniform float time;
      varying float phase; varying float fade;
      void main(){
        phase=position.y*80.+time*1.6;
        vec3 wp=vec3(mod(position.x*33.+time*1.39,33.)-16.5,
          mod(position.y*13.-time*.6,13.)-.7,
          cameraPosition.z-mod(position.z*40.+cameraPosition.z-time*.71,40.));
        wp.x+=sin(phase*1.4);wp.y+=.38*sin(phase);
        vec4 mv=viewMatrix*vec4(wp,1.);
        fade=smoothstep(1.4,4.,-mv.z)*(1.-smoothstep(24.,40.,-mv.z));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(99./max(1.,-mv.z),1.,29.);
      }`,
    fragmentShader:`
      varying float phase; varying float fade;uniform vec3 tint;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        p=mat2(cos(phase),sin(phase),-sin(phase),cos(phase))*p;
        float r=length(p*vec2(1.,1.5+1.1*abs(cos(phase))));
        float alpha=(1.-smoothstep(.68,1.,r))*fade;
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`,
  }));
  points.frustumCulled=false;
  scene.add(points);
  return points;
}

// Sunshafts and radial dash lines share a single screen pass. No scene
// colour copy or full-size blur chain is needed, even on high-DPI phones.
export function lightVeil(scene,clock,theme) {
  const intensity={value:0}, pulse={value:0}, hurt={value:0};
  const material=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    uniforms:{time:clock,intensity,pulse,hurt,colour:{value:new T.Color(theme.sun)}},
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:noise+`
      varying vec2 coord;
      uniform float time,intensity,pulse,hurt;
      uniform vec3 colour;
      void main() {
        vec2 p=coord-vec2(.5,.47);
        float r=length(p);
        float ang=atan(p.y,p.x);
        float beam=coord.x+(.97-coord.y)*.48+sin(time*.18)*.053;
        float shafts=noise2(vec2(beam*18.,time*.17))*.8+.2*noise2(vec2(beam*85.,time*.17));
        float falloff=smoothstep(.12,1.,coord.y)*(1.-smoothstep(.27,1.1,abs(coord.x-.78)));
        vec3 light=colour*.28*pow(shafts,3.)*falloff;
        if(intensity>.005){
          float speed=hash(vec2(floor(ang*113.),0.));
          float band=fract(2.*r-time*3.5+speed*4.);
          float lines=pow(speed,7.)*smoothstep(.17,.53,r)*smoothstep(.36,1.,band);
          light+=vec3(.47,.94,1.)*(1.55*lines+.19*r)*intensity;
        }
        light+=vec3(.21,.92,.84)*pulse*(.1+smoothstep(.32,.72,r)*.68);
        light+=vec3(1.,.04,.01)*hurt*smoothstep(.29,.75,r);
        gl_FragColor=vec4(light,1.);
      }`,
  });
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material);
  mesh.frustumCulled=false;mesh.renderOrder=80;scene.add(mesh);
  return (e,amount)=>{
    intensity.value=amount;
    pulse.value=e.effects?Math.max(e.flash*10,Math.max(0,e.foxfire-3.48)*1.66):0;
    hurt.value=e.effects?Math.max(0,e.player.invulnerable-1.12)*1.6:0;
  };
}
