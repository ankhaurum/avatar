import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const rig = JSON.parse(readFileSync(new URL('../hibiki.rig.json', import.meta.url)));
const exists = path => existsSync(new URL('../' + path, import.meta.url));

test('all rig PNG and WebP textures, runtime modules and vendor exist', () => {
  const textures = new Set(rig.parts.map(p => p.texture));
  assert.equal(textures.size, Object.keys(rig.textureFiles).length);
  for (const f of textures) {
    assert.ok(exists('parts/' + f), f);
    assert.ok(exists('parts/' + f.replace(/\.png$/, '.webp')), f);
    for (const k of ['png', 'webp']) assert.match(rig.textureFiles[f][k], /^[a-f0-9]+$/);
  }
  for (const f of ['app.js','hibiki-avatar.js','motion.js','emotion.js','rig-eval.js','renderer.js','vendor/pixi.min.mjs']) assert.ok(exists(f), f);
});

test('rig hierarchy, mesh indices, masks, blend weights and parameter references are valid', () => {
  assert.deepEqual(rig.canvas, {width:1858,height:2788});
  const params = new Set(), nodes = new Set(), parts = new Map();
  for (const p of rig.parameters) {
    assert.ok(!params.has(p.id)); params.add(p.id);
    assert.ok(p.min <= (p.default ?? 0) && (p.default ?? 0) <= p.max, p.id);
  }
  const keys = k => {
    if (!k) return;
    assert.equal(k.params.length, k.keys.length);
    for (const p of k.params) assert.ok(params.has(p), p);
    assert.equal(k.forms.length, k.keys.reduce((n,a)=>n*a.length,1));
  };
  for (const d of rig.deformers) {
    assert.ok(!nodes.has(d.id) && (!d.parent || nodes.has(d.parent)), d.id);
    nodes.add(d.id); keys(d.keyforms);
  }
  for (const p of rig.parts) {
    assert.ok(!parts.has(p.id)); parts.set(p.id,p);
    assert.ok(!p.parent || nodes.has(p.parent),p.id);
    const { positions, uvs, triangles } = p.mesh;
    assert.ok(positions.length > 0 && positions.length % 2 === 0);
    assert.equal(positions.length,uvs.length);
    assert.ok(positions.every(Number.isFinite) && uvs.every(Number.isFinite));
    assert.ok(triangles.length > 0 && triangles.length % 3 === 0);
    assert.ok(triangles.every(i=>Number.isInteger(i)&&i>=0&&i<positions.length/2),p.id);
    if (p.blend) {
      assert.ok(nodes.has(p.blend.parent));
      assert.equal(p.blend.weights.length,positions.length/2);
      assert.ok(p.blend.weights.every(w=>w>=0&&w<=1));
    }
    keys(p.keyforms); keys(p.opacityKeys);
  }
  for (const p of rig.parts) if(p.mask) assert.ok(parts.get(p.mask)?.maskOnly,p.id);
  for (const g of rig.physics) {
    assert.ok(params.has(g.output));
    for (const [id] of [...g.inputs,...(g.kick || [])]) assert.ok(params.has(id));
  }
});

test('fixed pose dev page uses viewport and all four safe-area edges; clips canvas', () => {
  const html=readFileSync(new URL('../dev.html',import.meta.url),'utf8');
  assert.match(html, /name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/);
  for (const edge of ['top','right','bottom','left']) assert.match(html,new RegExp(edge+':env\\(safe-area-inset-'+edge+',0px\\)'));
  assert.match(html, /#stage\{[^}]*overflow:hidden/);
});
import { RigModel } from '../rig-eval.js';
test('closed eye and mouth mask geometry contracts rather than exposing full interiors', () => {
  const m=new RigModel(JSON.parse(readFileSync(new URL('../hibiki.rig.json',import.meta.url))));
  const area=p=>{
    const q=p.positions,t=p.mesh.triangles;let sum=0;
    for(let i=0;i<t.length;i+=3){
      const a=t[i]*2,b=t[i+1]*2,c=t[i+2]*2;
      sum+=Math.abs((q[b]-q[a])*(q[c+1]-q[a+1])-(q[b+1]-q[a+1])*(q[c]-q[a]))/2;
    }
    return sum;
  };
  const masks=m.parts.filter(p=>p.maskOnly);
  assert.equal(masks.length,3);
  for(const k of ['MouthOpen','EyeLOpen','EyeROpen']) m.set(k,1);
  m.update(0);const open=masks.map(area);
  for(const k of ['MouthOpen','EyeLOpen','EyeROpen']) m.set(k,-1);
  m.update(0);
  masks.forEach((p,i)=>assert.ok(area(p)<open[i]*.03,p.id));
});
test('README local code and asset references exist (external source art excluded)',()=>{
  const doc=readFileSync(new URL('../README.md',import.meta.url),'utf8');
  const paths=[...doc.matchAll(/\x60([^\x60\n]+)\x60/g)].map(m=>m[1]);
  for(const p of paths.filter(p=>/\.(mjs|js|json|png|md|cjs|jsx|html|mp4)$/.test(p))){
    if(/^(Hibiki_|02_Chin_|03_Reach_|face_base_full\.png$|fix-neck\.mjs$|cd )/.test(p)||p.includes('*'))continue;
    assert.ok([p,'tools/'+p,'parts/'+p,'parts/oral/'+p,'../'+p].some(exists),p);
  }
});
