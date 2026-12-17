import * as T from '../../assets/vendor/three.mjs';

// A small cutout of clustered five-petalled blossoms. Each batch shares
// one texture, with the local palette and branch height carried per instance.
function blossoms(rand) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<56;i++){
    const a=rand()*Math.PI*2,r=Math.sqrt(rand())*51;
    ctx.save();
    ctx.translate(64+Math.cos(a)*r,64+Math.sin(a)*r);
    const v=rand()*84+171;
    ctx.fillStyle='rgb('+v+','+v+','+v+')';
    for(let k=0;k<5;k++){
      ctx.rotate(1.25664);
      ctx.beginPath();
      ctx.ellipse(0,5,3.7,6.7,0,0,Math.PI*2);
      ctx.fill();
    }
    ctx.fillStyle='#fff';
    ctx.beginPath();ctx.arc(0,0,2.8,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }
  const map=new T.CanvasTexture(canvas);
  return map;
}

export function canopy(model,rand,clock){
  const shape=new T.PlaneGeometry(1,1);
  const material=new T.MeshBasicMaterial({map:blossoms(rand),side:T.DoubleSide,alphaTest:.34});
  material.onBeforeCompile=shader=>{
    shader.uniforms.breeze=clock;
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.x+=.048*sin(breeze*1.65+instanceMatrix[3].z*1.6);
      transformed.y+=.037*cos(breeze*2.+instanceMatrix[3].x*2.);
    `);
  };
  for(const batch of model.canopies.values()){
    const mesh=new T.InstancedMesh(shape,material,batch.length);
    const card=new T.Object3D();
    batch.forEach(([x,y,z,s,color],i)=>{
      card.position.set(x,y,z);
      card.rotation.set(-rand()*.87,rand()*.76-.38,rand()*6);
      card.scale.set(s,s*.88,1);
      card.updateMatrix();
      mesh.setMatrixAt(i,card.matrix);
      mesh.setColorAt(i,new T.Color(color).multiplyScalar(1.24));
    });
    model.scene.add(mesh);
  }
}
