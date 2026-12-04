import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Only the graphics/DOM boundary is stubbed. Renderer layout, real rig,
// motion, package clock, listeners and state machine remain production code.
const pixi = `
export class Application {
  constructor(){this.canvas={getBoundingClientRect:()=>({left:0,top:0})};this.stage=new Container();this.ticker={add(){},remove(){},stop:()=>{this.stopped=true}};}
  async init(o){this.screen={width:o.resizeTo.width,height:o.resizeTo.height};this.renderer={resolution:o.resolution,on(){}};}
  render(){} destroy(){}
}
export class Container {constructor(){this.scale={set:s=>{this.scale.x=this.scale.y=s}};this.position={set:(x,y)=>{this.position.x=x;this.position.y=y}};} addChild(){}}
export class Mesh {constructor(o){Object.assign(this,o)}}
export class MeshGeometry {constructor(o){this.positions=o.positions} getBuffer(){return {data:this.positions,update(){}}}}
export class Shader {static from(){return {}}}
export class UniformGroup {constructor(o){this.uniforms={}}}
export class Texture {constructor(o){Object.assign(this,o)}}
export class ImageSource {constructor(){this.style={}} updateMipmaps(){}}
`;
const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='./vendor/pixi.min.mjs') return {url:'data:text/javascript,'+encodeURIComponent(pixi),shortCircuit:true};
  return next(specifier,context);
}});
const events=new EventTarget();
globalThis.addEventListener=events.addEventListener.bind(events);
globalThis.removeEventListener=events.removeEventListener.bind(events);
globalThis.Image=class {set src(v){this.width=1;this.onload?.()} async decode(){}};
globalThis.ResizeObserver=class {observe(){}};
globalThis.matchMedia=()=>({matches:false});
globalThis.document={getElementById:()=>null,createElement:()=>({remove(){}}),head:{prepend(){}}};
globalThis.window=globalThis;
globalThis.fetch=async()=>({json:async()=>JSON.parse(readFileSync(new URL('../hibiki.rig.json',import.meta.url)))});
const { mountHibikiAvatar }=await import('../hibiki-avatar.js');
hook.deregister();
const host=(width,height)=>({width,height, dataset:{},classList:{add(){},remove(){}},appendChild(){},addEventListener(){},removeEventListener(){},getBoundingClientRect:()=>({left:0,width,height})});
async function mount(w,h,dpr=3,options={}){
  globalThis.innerWidth=w;globalThis.innerHeight=h;globalThis.devicePixelRatio=dpr;
  return mountHibikiAvatar(host(w,h),{autoplay:false,rememberView:false,viewToggle:false,...options});
}
const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,actual+' != '+expected);
for(const [w,h] of [[390,844],[430,932],[1280,800]]) test('bust framing and canvas '+w+'x'+h,async()=>{
  const a=await mount(w,h);
  try {
    const r=a.renderer;assert.equal(r.app.renderer.resolution,2);assert.ok(r.app.stopped);
    assert.deepEqual(r.app.screen,{width:w,height:h});
    assert.deepEqual(r.view,[37.21,-4.36,972.78,943.74]);
    const [x,y,vw,vh]=r.view,s=Math.min(h/vh,1);
    close(r.root.scale.x,s);close(r.root.position.x+x*s+vw*s/2,w/2);
    close(r.root.position.y+y*s+vh*s/2,h/2);
    assert.ok(vh*s<=h+1e-6);
    a.step(0);
    for(const p of a.model.parts.filter(p=>/^(head_skin|head_under|hair_front|eye_white_[LR]|lip_[a-z]+)$/.test(p.id))){
      for(let i=0;i<p.positions.length;i+=2){
        const px=r.root.position.x+p.positions[i]*s,py=r.root.position.y+p.positions[i+1]*s;
        assert.ok(px>=0&&px<=w&&py>=0&&py<=h,p.id);
      }
    }
    if(w<500) assert.ok(vw*s>w,'intentional side crop');
    for(const v of ['full','face']){
      a.setView(v);assert.ok(r.view[2]*r.root.scale.x<=w+1e-6&&r.view[3]*r.root.scale.y<=h+1e-6);
    }
    assert.equal(a.setView('unknown'),false);assert.equal(a.view,'face');
  } finally {a.destroy()}
});

test('fixed-step state, gaze, mouth, blink, mesh edges and opacity stay bounded',async()=>{
  const random=Math.random;Math.random=()=>0.5;
  const a=await mount(390,844);
  try{
    const advance=(n)=>{for(let i=0;i<n;i++)a.step(.01)};
    const m=a.motion;
    assert.equal(a.getSnapshot().state,'idle');
    const pointer=(type,pointerType,x,y)=>{const e=new Event(type);Object.assign(e,{pointerType,clientX:x,clientY:y});events.dispatchEvent(e)};
    pointer('pointerdown','touch',-10000,10000);assert.deepEqual([m.look.x,m.look.y],[-1,1]);
    pointer('pointermove','touch',10000,-10000);assert.deepEqual([m.look.x,m.look.y],[-1,1]);
    pointer('pointermove','mouse',10000,-10000);assert.deepEqual([m.look.x,m.look.y],[1,-1]);
    m.lookAt(NaN,0);assert.equal(m.look.x,1);
    m.setFacing(99);assert.equal(m.facing,1);m.setMotionSize(-99);assert.equal(m.size,0);
    assert.equal(a.step(-1),false);assert.equal(a.step(NaN),false);
    assert.equal(a.setState('unknown'),false);assert.equal(a.setEmotion('unknown'),false);
    a.chatLifecycle({phase:'thinking'});advance(100);
    a.chatLifecycle({phase:'speaking'});advance(20);
    a.chatLifecycle({phase:'complete',emotion:'concern'});advance(10);
    assert.equal(a.getSnapshot().state,'concern');
    advance(72);assert.equal(a.getSnapshot().state,'idle');
    a.setState('attention');advance(93);assert.equal(a.getSnapshot().state,'idle');
    a.setState('speaking');advance(181);assert.equal(a.getSnapshot().phase,'calm');
    let low=1,high=0,blink=1;
    for(let i=0;i<320;i++){
      a.step(.01);const v=a.model.values;
      low=Math.min(low,v.MouthOpen);high=Math.max(high,v.MouthOpen);blink=Math.min(blink,v.EyeLOpen);
      for(const p of a.model.parameters)assert.ok(v[p.id]>=p.min-1e-8&&v[p.id]<=p.max+1e-8,p.id);
      for(const p of a.model.parts){assert.ok(p.opacity>=0&&p.opacity<=1,p.id);assert.ok(p.positions.every(Number.isFinite),p.id);}
    }
    assert.ok(low<.1&&high>.2);assert.equal(blink,0);assert.equal(a.getSnapshot().state,'happy');
    advance(111);assert.equal(a.getSnapshot().state,'idle');
    for(const state of a.states){a.setState(state,{duration:0,calm:false});advance(20);assert.equal(a.getSnapshot().state,state);}
    a.setState('sleep');advance(100);assert.ok(a.model.values.EyeLOpen<.01&&a.model.values.MouthOpen<.01);
    a.setState('wake');advance(77);assert.equal(a.getSnapshot().state,'idle');
    a.chatLifecycle({phase:'dismiss'});assert.equal(a.getSnapshot().state,'idle');
  }finally{a.destroy();Math.random=random}
});
