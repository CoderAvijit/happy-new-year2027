import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM,VirtualConsole} from 'jsdom'
import {midnight} from '../src/time.ts'

const noop=()=>{}
function app(width,height,offset=30,reduce=false){
  const html=readFileSync('dist/index.html','utf8')
  const code=readFileSync('dist'+html.match(/src="(\/assets\/.*?\.js)"/)[1],'utf8')
  const errors=[],vc=new VirtualConsole()
  vc.on('jsdomError',err=>errors.push(err.message));vc.on('error',err=>errors.push(err))
  const dom=new JSDOM(html,{url:'https://celebrate.example/',pretendToBeVisual:true,runScripts:'outside-only',virtualConsole:vc})
  const w=dom.window,d=w.document, q=s=>d.querySelector(s)
  let now=0,draws=[],frames=new Map(),id=0,copy='',tones=0
  w.Date.now=()=>midnight+offset*1000+now
  w.performance.now=()=>now
  w.requestAnimationFrame=f=>{frames.set(++id,f);return id}
  w.cancelAnimationFrame=i=>frames.delete(i)
  w.matchMedia=()=>({matches:reduce,addEventListener:noop})
  w.ResizeObserver=class{observe(){}disconnect(){}}
  w.Image=class{naturalWidth=1312;width=1312}
  w.Path2D=class{}
  const ctx={createImageData:(x,y)=>({data:new Uint8ClampedArray(4*x*y)}),createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
    drawImage:(a,...args)=>{assert.ok(args.every(Number.isFinite));draws.push([a.width,...args])}}
  w.HTMLCanvasElement.prototype.getContext=function(){
    return new Proxy({...ctx,canvas:this},{get:(o,k)=>o[k]??noop})
  }
  for(const [key,value] of [['clientWidth',width],['clientHeight',height]])Object.defineProperty(w.HTMLCanvasElement.prototype,key,{get:()=>value})
  const size=Math.min(width*(width<height?.86:.55),height*.92)
  w.HTMLElement.prototype.getBoundingClientRect=()=>({width:size,height:size*.332,top:height*.41-size*.166})
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true}
  w.HTMLDialogElement.prototype.close=function(){this.open=false}
  w.navigator.clipboard={writeText:async v=>{copy=v}}
  d.fullscreenEnabled=true
  const toggle=v=>{d.fullscreenElement=v;d.dispatchEvent(new w.Event('fullscreenchange'))}
  d.documentElement.requestFullscreen=async()=>toggle(d.documentElement)
  d.exitFullscreen=async()=>toggle(null)
  const param={setValueAtTime:noop,exponentialRampToValueAtTime:noop}
  const node=()=>({gain:{...param},frequency:{...param},connect:next=>next,start:()=>tones++,stop:noop})
  w.AudioContext=class{currentTime=0;sampleRate=8000;createGain=node;createOscillator=node;createBufferSource=node;createBiquadFilter=node;createBuffer(){return{getChannelData:()=>new Float32Array(16000)}}async suspend(){} async resume(){}}
  w.eval(code)
  const flush=()=>new Promise(resolve=>setTimeout(resolve,24))
  async function step(t){
    now=t;draws=[]
    const batch=[...frames.values()];frames.clear()
    for(const f of batch)f(t)
    await flush()
    return draws
  }
  async function click(s){assert.ok(q(s),s);q(s).click();await flush()}
  return {w,d,q,flush,step,click,errors,advanceWithoutFrames:t=>{now=t},get frameCount(){return frames.size},get copy(){return copy},get tones(){return tones},close:()=>dom.window.close()}
}
for(const [width,height] of [[1440,900],[390,844],[768,1024],[844,390]]){
  test('production scene and controls '+width+'x'+height,async t=>{
    const a=app(width,height);t.after(a.close)
    const {q,step,click,w,d,flush}=a
    await flush();await flush()
    const first=await step(1)
    assert.equal(first.filter(x=>x[0]===1312&&x[3]===328).length,4)
    assert.equal(q('.clock'),null)
    const balloons=await step(1210)
    assert.ok(balloons.filter(x=>x[0]===1312&&x[3]===160).length>=12)
    assert.equal((await step(3020)).filter(x=>x[0]===1312&&x[3]===328).length,4)
    await step(3520);assert.ok(q('.welcome'))
    await step(14300)
    await click('.sound');assert.equal(q('.sound').textContent.trim(),'Sound on')
    assert.ok(a.tones>0)
    const count=a.tones
    q('canvas').dispatchEvent(new w.MouseEvent('click',{clientX:width*.016,clientY:height*.625,bubbles:true}))
    assert.ok(a.tones>count)
    const popped=await step(14345)
    assert.equal(popped.filter(x=>x[0]===1312&&x[3]===160).length,7)
    q('canvas').dispatchEvent(new w.MouseEvent('click',{clientX:width/2,clientY:height/2,bubbles:true}))
    q('canvas').dispatchEvent(new w.MouseEvent('pointermove',{clientX:120,clientY:120,bubbles:true}))
    assert.ok((await step(14700)).filter(x=>x[0]===420).length>=2)
    await click('.sound');assert.equal(q('.sound').textContent.trim(),'Sound off')
    await click('.tools button');assert.ok(d.fullscreenElement)
    await click('.tools button');assert.equal(d.fullscreenElement,null)
    await click('.under .open');assert.ok(q('dialog').open)
    assert.match(q('dialog').textContent,/Avijit Rana/)
    await click('.close')
    await click('.actions button:nth-child(2)')
    const input=q('input')
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(input,'Riya & Raj')
    input.dispatchEvent(new w.Event('input',{bubbles:true}))
    await click('form .open')
    assert.match(q('.dear').textContent,/Riya & Raj/)
    assert.match(w.location.search,/Riya\+%26\+Raj/)
    await click('.sheet .open')
    assert.ok(q('a[href^="https://wa.me/"]'))
    assert.ok(q('a[href^="https://t.me/"]'))
    await click('.options button');assert.equal(a.copy,w.location.href)
    await click('.close');await click('.actions button:last-child');assert.ok(q('.options'))
    await click('.close');await click('.actions button')
    await step(14750);assert.ok(q('.intro'))
    await step(21300);assert.ok(q('.welcome'))
    assert.deepEqual(a.errors,[])
  })
}
test('crossing midnight resets the year and removes countdown',async t=>{
  const a=app(1366,768,-120);t.after(a.close)
  await a.flush();await a.flush()
  const at=async now=>{await a.step(now);a.d.dispatchEvent(new a.w.Event('visibilitychange'));await a.flush()}
  await at(110010);assert.equal(a.q('.pulse').textContent,'10')
  await at(116520);assert.ok(a.q('.intro'))
  await at(119700);assert.equal(a.q('.pulse').textContent,'1')
  await at(120000);assert.ok(a.q('.welcome'));assert.equal(a.q('.clock'),null)
  const later=await a.step(125000)
  assert.ok(later.some(x=>x[0]===420))
  assert.deepEqual(a.errors,[])
})
test('reduced motion displays the final greeting without a continuous loop',async t=>{
  const a=app(320,568,50,true);t.after(a.close)
  await a.flush();await a.flush();await a.step(100);assert.ok(a.q('.welcome'))
  assert.equal((await a.step(145)).length,0)
  assert.deepEqual(a.errors,[])
})
test('slow callbacks still reveal 2027 and do not spawn duplicate render loops',async t=>{
  const a=app(1366,768);t.after(a.close)
  await a.flush();await a.flush()
  a.advanceWithoutFrames(3600)
  await new Promise(resolve=>setTimeout(resolve,340))
  assert.ok(a.q('.welcome'))
  assert.equal(a.frameCount,1)
  Object.defineProperty(a.d,'hidden',{value:true,configurable:true})
  a.d.dispatchEvent(new a.w.Event('visibilitychange'))
  assert.equal(a.frameCount,0)
})
test('idle frames are bounded and slow rendering lowers the pixel budget',async t=>{
  const a=app(1920,1080);t.after(a.close)
  await a.flush();await a.flush()
  const canvas=a.q('canvas')
  const area=()=>canvas.width*canvas.height
  assert.ok(area()<=1573000)
  await a.step(9100)
  assert.equal((await a.step(9107)).length,0)
  for(let ms=9180;ms<=9900;ms+=80)await a.step(ms)
  assert.ok(area()<635000)
  assert.equal(a.frameCount,1)
  assert.deepEqual(a.errors,[])
})
