import * as T from '../../assets/vendor/three.mjs';
import { randomStream } from './models.mjs';

const V=T.Vector3;
const TAU=Math.PI*2;
const ramp=(a,b,t)=>Math.max(0,Math.min(1,(t-a)/(b-a)));

// Sweep elliptical cross-sections along a curved centreline. The extra
// coordinate is the distance along the coat, shared with the guide hairs.
export function coat(points, {sections=24, hairs=0, length=.07, tint, seed=1, flow=1}={}){
  const pos=[], col=[], norm=[], idx=[], along=[];
  const random=randomStream(seed);
  const centers=points.map(p=>new V(...p));
  let axis=new V(1,0,0);
  const frames=centers.map((o,i)=>{
    const tangent=(centers[i+1]||o).clone().sub(centers[i-1]||o).normalize();
    if(Math.abs(tangent.dot(axis))>.98)axis.set(0,0,1);
    const b=new V().crossVectors(tangent,axis).normalize();
    axis=new V().crossVectors(b,tangent).normalize();
    return [axis,b,tangent];
  });
  function surface(i,theta){
    const point=points[i], [a,b]=frames[i], x=Math.cos(theta),y=Math.sin(theta);
    const v=centers[i].clone().addScaledVector(a,x*point[3]).addScaledVector(b,y*(point[4]??point[3]));
    const c=new T.Color(tint?.(v,i/(points.length-1),theta)??'#fff8ef');
    return {v,c};
  }
  for(let i=0;i<points.length;i++)for(let j=0;j<sections;j++){
    const {v,c}=surface(i,j*TAU/sections);
    pos.push(...v.toArray());col.push(...c.toArray());along.push(i/(points.length-1));
    if(i){
      const k=i*sections+j, n=i*sections+(j+1)%sections;
      idx.push(k-sections,n-sections,k,k,n-sections,n);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setIndex(idx);
  geometry.computeVertexNormals();
  norm.push(...geometry.attributes.normal.array);
  // Tapered locks follow the surface and inherit the underlying normals.
  // This keeps the silhouette soft without alpha sorting or layered shells.
  const normalAt=(i,j)=>new V().fromArray(norm,(i*sections+j%sections)*3);
  for(let i=0;i<hairs;i++){
    const u=.5+random()*(points.length-2), row=Math.floor(u), v=u-row;
    const j=random()*sections, a=Math.floor(j), theta=j*TAU/sections;
    const normal=r=>normalAt(r,a).lerp(normalAt(r,a+1),j-a);
    const n=normal(row).lerp(normal(row+1),v).normalize();
    const {v:root,c}=surface(row,theta),next=surface(row+1,theta);
    root.lerp(next.v,v);
    c.lerp(next.c,v).multiplyScalar(.74+random()*.26);
    const l=length*(.46+.68*random());
    const cross=new V().crossVectors(n,frames[row][2]).normalize();
    const dir=new V().crossVectors(cross,n).multiplyScalar(flow);
    dir.addScaledVector(cross,(random()-.5)*.48).addScaledVector(n,.18+random()*.34);
    const w=l*(.043+random()*.09);
    const k=along.length;
    root.addScaledVector(n,-.003);
    for(const side of [-1,1,0]){
      const tip=side===0;
      const p=root.clone().addScaledVector(cross,side*w).addScaledVector(dir,tip?l:0);
      pos.push(...p.toArray());
      col.push(...c.clone().multiplyScalar(tip?1.08:1).toArray());
      norm.push(...n.toArray());along.push(u/(points.length-1));
    }
    if(flow>0)idx.push(k+1,k,k+2);
    else idx.push(k,k+1,k+2);
  }
  geometry.setIndex(idx);
  for(const [name,values] of Object.entries({position:pos,normal:norm,color:col,along})){
    geometry.setAttribute(name,new T.Float32BufferAttribute(values,name==='along'?1:3));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

export function brushGeometry(){
  // A pale winter coat with a flame marking, broken at the edge like guard hairs.
  const cream=new T.Color('#fffaf2'), red=new T.Color('#ed4927');
  return coat([
    [0,0,0,.08],[.012,.011,.17,.146],[.032,.025,.33,.197],
    [.1,.04,.52,.246],[.20,.066,.7,.30],[.34,.103,.84,.344],
    [.51,.169,.939,.369],[.693,.262,1,.375],[.865,.386,1.016,.365],
    [1.016,.533,.989,.318],[1.126,.704,.932,.261],[1.194,.853,.835,.199],
    [1.216,.982,.713,.149],[1.208,1.091,.578,.098],[1.161,1.187,.449,.046],[1.095,1.251,.348,.002],
  ],{sections:36,hairs:3200,length:.138,seed:37,tint:(v,u,a)=>
    cream.clone().lerp(red,ramp(.612,.725,u+.051*Math.sin(a*9))).multiplyScalar(.89+.1*Math.cos(a*2))});
}

export function plumeMaterial(sway){
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.wave={value:sway};
    shader.vertexShader='attribute float along; uniform vec3 wave;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float bend=along*along;
      transformed.x+=bend*wave.x-.52*along*wave.z;
      transformed.y+=bend*(wave.y+.095*sin(wave.z*3.+along*6.));
      transformed.z+=bend*wave.z;
    `);
    coatLight(shader,material);
  };
  return material;
}

function coatLight(shader,material){
  const aura=material.userData.aura??=new T.Color(0);
  shader.uniforms.foxAura={value:aura};
  shader.fragmentShader='uniform vec3 foxAura;\n'+shader.fragmentShader;
  // Front and back of each lock share the same outward strand normal.
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
    #include <normal_fragment_begin>
    normal *= faceDirection;
  `).replace('#include <opaque_fragment>',`
    float edge=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.);
    vec3 light=outgoingLight;
    // Soft skylight in the shadows. Roll highlights off before adding the rim.
    outgoingLight = mix(light, .86-.32*exp(-max(light-.54,0.)*2.55),smoothstep(.48,.74,light));
    outgoingLight += vec3(.104,.093,.116)*diffuseColor.rgb + edge*vec3(.23,.16,.125);
    outgoingLight += foxAura*(.018+.69*edge)*(1.-.54*outgoingLight);
    #include <opaque_fragment>
  `);
}

export function furMaterial(color) {
  const mat=new T.MeshLambertMaterial({color:color??0xffffff,side:T.DoubleSide,vertexColors:!color});
  mat.onBeforeCompile=shader=>coatLight(shader,mat);
  return mat;
}
