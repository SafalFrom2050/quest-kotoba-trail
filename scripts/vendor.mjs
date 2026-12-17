// Regenerate the distributable, local browser dependencies for static hosting.
import { build } from 'esbuild';
import { copyFile, mkdir } from 'node:fs/promises';

const dir = 'assets/vendor';
await mkdir(dir, { recursive: true });
await build({
  stdin: { contents: `export {
    AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry,
    Camera, CanvasTexture, CircleGeometry, Color, ConeGeometry, Curve, CylinderGeometry,
    DirectionalLight, DodecahedronGeometry, DoubleSide, DynamicDrawUsage, Euler,
    Float32BufferAttribute, Fog, FogExp2, Group, HemisphereLight, IcosahedronGeometry,
    InstancedBufferAttribute, InstancedMesh, LatheGeometry, LinearFilter, Matrix4,
    Mesh, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial, NormalBlending,
    Object3D, OctahedronGeometry, OrthographicCamera, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry,
    Points, PointsMaterial, Quaternion, RingGeometry, Scene, ShaderMaterial,
    SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TextureLoader,
    TorusGeometry, Vector2, Vector3, WebGLRenderer
  } from 'three';`, resolveDir: process.cwd() },
  outfile: dir + '/three.mjs', bundle: true, format: 'esm', minify: true,
  banner: { js: '// Three.js, MIT license. See three-LICENSE.txt. Regenerate with npm run vendor.' },
});
for (const [pkg, name, font] of [
  ['three','three'],
  ['@fontsource-variable/nunito-sans','nunito','nunito-sans-latin-wght-normal'],
  ['@fontsource/averia-serif-libre','averia','averia-serif-libre-latin-700-normal']
]) {
  const src = 'node_modules/' + pkg;
  await copyFile(src + '/LICENSE', dir + '/' + name + '-LICENSE.txt');
  if (font) await copyFile(src + '/files/' + font + '.woff2', dir + '/' + name + '.woff2');
}
