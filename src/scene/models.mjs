import * as T from '../../assets/vendor/three.mjs';

export function randomStream(seed) {
  let state = seed;
  return () => ((state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296);
}

export function group(parent,x=0,y=0,z=0) {
  const g = new T.Group();
  g.position.set(x,y,z);
  parent.add(g);
  return g;
}

// Shared unit meshes. Scenery is baked into spatial batches; moving parts
// keep their local pivots. All sizes are full extents, including spheres.
export class Models {
  constructor(scene) {
    this.scene=scene;
    this.geometry={
      box:new T.BoxGeometry(),
      orb:new T.SphereGeometry(.5,18,12),
      bud:new T.IcosahedronGeometry(.5,1),
      rock:new T.DodecahedronGeometry(.5,0),
      chip:new T.IcosahedronGeometry(.5,0),
      pillar:new T.CylinderGeometry(.5,.5,1,12),
      branch:new T.CylinderGeometry(.31,.5,1,7),
      cone:new T.ConeGeometry(.5,1,8),
      roof:new T.CylinderGeometry(.28,.7,1,4,1,false,Math.PI/4),
      gem:new T.OctahedronGeometry(.5),
    };
    this.materials=new Map();
    this.instances=new Map();
    this.canopies=new Map();
    this.solid=new T.MeshLambertMaterial();
    this.bright=new T.MeshBasicMaterial();
    // Fade overhead planks and crossbeams between the camera and the fox.
    for(const mat of [this.solid,this.bright])mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 nearEdge;\n'+shader.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        nearEdge=vec3(-mvPosition.z,mvPosition.y,mvPosition.x);
      `);
      shader.fragmentShader='varying vec3 nearEdge;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
        #include <clipping_planes_fragment>
        // Keep signed X through interpolation across wide crossbeams.
        if(nearEdge.x<6.3 && nearEdge.y> -2.3 && abs(nearEdge.z)<2.1){
          float stipple=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
          // Center the clear area in projected space. A fixed offset in
          // metres drifts below the flying fox as the beam nears the camera.
          vec2 sight=nearEdge.zy/max(.1,nearEdge.x);
          float radius=length(vec2(sight.x,.81*sight.y+.047));
          if(max(smoothstep(4.75,6.3,nearEdge.x),smoothstep(.28,.416,radius))<stipple)discard;
        }
      `);
    };
  }
  material(tint) {
    if(!this.materials.has(tint)){
      const emissive=tint.startsWith('!');
      const m=emissive?new T.MeshBasicMaterial({color:tint.slice(1)}):new T.MeshLambertMaterial({color:tint});
      this.materials.set(tint,m);
    }
    return this.materials.get(tint);
  }
  part(parent,shape,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    const item = new T.Mesh(this.geometry[shape] || shape,typeof tint==='string'?this.material(tint):tint);
    item.position.set(x,y,z);item.scale.set(w,h,d);
    item.rotation.set(rx,ry,rz);
    item.castShadow=!item.material.isMeshBasicMaterial;
    item.receiveShadow=true;
    parent.add(item);
    return item;
  }
  put(shape,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0,order='XYZ') {
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,order));
    matrix.scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    this.record(shape,tint,matrix,z);
  }
  branch(tint,a,b,width,shape='branch'){
    const p = new T.Vector3(...a), q=new T.Vector3(...b);
    const dir=q.clone().sub(p);
    const r=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.clone().normalize());
    const m = new T.Matrix4().compose(p.lerp(q,.5),r,new T.Vector3(width,dir.length()+.04,width));
    this.record(shape,tint,m,p.z);
  }
  record(shape,tint,matrix,z){
    const bright=tint.startsWith('!');
    const key=shape+':'+Math.floor(-z/30)+':'+bright;
    if (!this.instances.has(key)) this.instances.set(key,{shape,bright,items:[]});
    this.instances.get(key).items.push([matrix,new T.Color(bright?tint.slice(1):tint)]);
  }
  commit(){
    for (const {shape,bright,items} of this.instances.values()){
      const mesh=new T.InstancedMesh(this.geometry[shape],bright?this.bright:this.solid,items.length);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
      mesh.castShadow=!bright;
      mesh.receiveShadow=true;
      this.scene.add(mesh);
    }
    this.instances.clear();
  }
}

export function disposeScene(scene) {
  const resources=new Set();
  scene.traverse(o=>{
    if (o.isInstancedMesh) resources.add(o);
    if (o.geometry) resources.add(o.geometry);
    if (o.material) {
      resources.add(o.material);
      if (o.material.map) resources.add(o.material.map);
    }
    if (o.shadow) resources.add(o.shadow);
  });
  resources.forEach(resource=>resource.dispose());
}
