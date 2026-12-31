import React, { useEffect, useRef, useState } from 'react'
import {createRoot} from 'react-dom/client'
import {VolumeX, Volume2, Maximize, Minimize, RotateCcw, Share2, PenLine, Mail, X, Copy, Check, MessageCircle, Send, Sparkles, MousePointerClick, Smartphone, Link2} from 'lucide-react'
import {Stage} from './stage'
import {Soundtrack} from './audio'
import {left, cleanName} from './time'
import './style.css'

type Panel='wish'|'personalize'|'share'
const greeting='Goodbye 2026. Welcome 2027!'
const wish1='May this year bring new dreams, endless happiness, beautiful memories, greater achievements, and countless reasons to smile.'
const wish2='Leave behind what hurts, carry forward what matters, and welcome a beautiful new beginning.'
const sound=new Soundtrack()
function useLocalClock(){
  const [clock,set]=useState(()=>left(Date.now()))
  useEffect(()=>{
    let id=0
    function tick(){
      const now=Date.now(),value=left(now)
      set(value)
      if(value.total>0) id=window.setTimeout(tick,1004-now%1000)
    }
    function refresh(){clearTimeout(id);tick()}
    tick();document.addEventListener('visibilitychange',refresh)
    return ()=>{clearTimeout(id);document.removeEventListener('visibilitychange',refresh)}
  },[])
  return clock
}

function App(){
  const [arrived,land]=useState(false)
  const [muted,mute]=useState(true)
  const [full,expand]=useState(false)
  const [panel,show]=useState<Panel|null>(null)
  const [name,setName]=useState(()=>cleanName(new URLSearchParams(location.search).get('to')||''))
  const [draft,edit]=useState(name)
  const [notice,inform]=useState('')
  const [copied,copy]=useState(false)
  const [fallback,setFallback]=useState(false)
  const canvas=useRef<HTMLCanvasElement>(null), anchor=useRef<HTMLDivElement>(null)
  const stage=useRef<Stage>(),dialog=useRef<HTMLDialogElement>(null)
  const clock=useLocalClock(), final=clock.total>0&&clock.total<=10
  const link=location.href, local=location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  const title='Happy New Year'+(name?', '+name:'')+'!'
  const body=[title,greeting,wish1,wish2,'Happy New Year 2027!','With love,\nAvijit Rana'].join('\n\n')
  const message=local?body:[title,'Open your New Year wish from Avijit Rana ✨',link].join('\n')
  const orientation=window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<string>})|undefined
  const [tilt,setTilt]=useState(!!orientation?.requestPermission)
  useEffect(()=>{
    const onFull=()=>expand(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange',onFull)
    document.addEventListener('visibilitychange',sound.visibility)
    if(canvas.current?.getContext('2d')){
      stage.current=new Stage(canvas.current,anchor.current!,land,sound.effect)
    } else {setFallback(true);land(true)}
    return ()=>{stage.current?.destroy();sound.destroy();document.removeEventListener('fullscreenchange',onFull);document.removeEventListener('visibilitychange',sound.visibility)}
  },[])
  useEffect(()=>{
    stage.current?.setOverlay(!!panel)
    if(panel)dialog.current?.showModal()
    else dialog.current?.close()
    copy(false)
  },[panel])
  useEffect(()=>{
    if(!notice)return
    const id=setTimeout(()=>inform(''),3600)
    return ()=>clearTimeout(id)
  },[notice])
  useEffect(()=>{if(final)show(null)},[final])
  async function fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.fullscreenEnabled)await document.documentElement.requestFullscreen()
      else expand(!full)
    }catch{expand(!full);inform('Browser fullscreen unavailable. Using focus mode.')}
  }
  async function share(){
    try{await navigator.share(local?{title,text:body}:{title,text:title+' ✨ With love, Avijit Rana',url:link})}
    catch(e){if((e as Error).name!=='AbortError')inform('Choose a sharing option or copy the wish.')}
  }
  async function clipboard(){
    try{await navigator.clipboard.writeText(local?body:link);copy(true)}
    catch{const field=document.querySelector<HTMLTextAreaElement>('#manual');if(field){field.hidden=false;field.select()}}
  }
  function personalize(value:string){
    const n=cleanName(value),url=new URL(location.href)
    if(n)url.searchParams.set('to',n)
    else url.searchParams.delete('to')
    if(location.protocol!=='file:')history.replaceState(null,'',url)
    setName(n);show('wish')
  }
  const focus=full&&!document.fullscreenElement
  return <main className={(arrived?'welcome':'intro')+(final?' final':'')+(focus?' focus':'')}>
    <div className="landscape"/><div className="aurora"/>
    <canvas ref={canvas} aria-hidden="true"/>
    <header>
      <button className="glass sound" onClick={async()=>{try{mute(!await sound.toggle())}catch{inform('Audio is unavailable in this browser.')}}} aria-pressed={!muted}>
        {muted?<VolumeX/>:<Volume2/>} Sound {muted?'off':'on'}
      </button>
      <div className="tools">
        {tilt&&<button className="glass icon" aria-label="Enable tilt" title="Enable tilt" onClick={async()=>{
          try{if(await orientation?.requestPermission?.()!=='granted')inform('Tilt permission was declined.')}catch{inform('Tilt is unavailable.')}setTilt(false)
        }}><Smartphone/></button>}
        <button className="glass icon" title={full?'Exit fullscreen':'Fullscreen'} aria-label={full?'Exit fullscreen':'Fullscreen'} onClick={fullscreen}>{full?<Minimize/>:<Maximize/>}</button>
      </div>
    </header>
    <section className="hero" ref={anchor}>
      <h1 aria-live="polite">
        <span className="sr">{arrived?'Happy New Year 2027':'Goodbye 2026'}</span>
        {!arrived&&<span className="goodbye" aria-hidden="true">Goodbye</span>}
        <img className="script" alt="" src="/lettering.webp" />
        {fallback&&<span className="fallback">2027</span>}
      </h1>
      <div className="under">
        {clock.total>0?<div className="clock" role="timer" aria-label={clock.parts.join(' : ')+' until 2027'}>
          {clock.parts.map((s,i)=><React.Fragment key={i}>
            {i>0&&<span className="colon">:</span>}
            <div className="unit"><span key={s}>{s}</span><small>{['Days','Hours','Minutes','Seconds'][i]}</small></div>
          </React.Fragment>)}
        </div>:<p className="subline">{name?'For '+name:arrived?greeting:'A new beginning awaits'}</p>}
        <button className="open" onClick={()=>show('wish')}><Mail/> {name?'Open your wish':'A wish for you'} <span className="tiny">✦</span></button>
      </div>
    </section>
    {final&&<div key={clock.total} className="pulse" aria-live="assertive">{clock.total}</div>}
    <footer>
      <div className="hint"><MousePointerClick/><span><b>Click</b><i>Tap</i> anywhere for fireworks</span></div>
      <div className="actions">
        {!fallback&&<button onClick={()=>stage.current?.replay()} className="glass"><RotateCcw/>Replay</button>}
        <button onClick={()=>{edit(name);show('personalize')}} className="glass"><PenLine/>Personalize</button>
        <button onClick={()=>show('share')} className="glass"><Share2/>Share</button>
      </div>
    </footer>
    <dialog ref={dialog} onCancel={()=>show(null)} onClick={e=>{if(e.target===dialog.current)show(null)}} aria-labelledby="dialog-title">
      <div className={'sheet '+panel} key={panel}>
        <button aria-label="Close" className="close icon" onClick={()=>show(null)}><X/></button>
        <div className="ornament"><Sparkles/></div>
        {panel==='wish'&&<>
          {name&&<p className="dear">Dear {name},</p>}
          <h2 id="dialog-title">{greeting}</h2>
          <p>{wish1}</p><p>{wish2}</p>
          <strong>Happy New Year 2027!</strong>
          <p className="signed">With love,<br/><em>Avijit Rana</em></p>
          <button className="open" onClick={()=>show('share')}><Share2/>Share this wish</button>
        </>}
        {panel==='personalize'&&<form onSubmit={e=>{
          e.preventDefault()
          personalize(draft)
        }}>
          <h2 id="dialog-title">Make it personal</h2>
          <label htmlFor="name">Who is this wish for?</label>
          <input id="name" placeholder="Enter a name" value={draft} onChange={e=>edit(e.target.value)} autoFocus maxLength={32} autoComplete="off"/>
          <p className="note">{local?'The name appears in your greeting.':'The name appears in the greeting and its link.'}</p>
          <button type="submit" className="open"><Mail/>Preview wish</button>
          {name&&<button className="clear" onClick={()=>personalize('')} type="button">Remove name</button>}
        </form>}
        {panel==='share'&&<>
          <h2 id="dialog-title">Share the celebration</h2>
          <p className="note">{local?'This preview is local. Share the greeting as a message.':name?'A New Year wish for '+name:'Send a little midnight magic.'}</p>
          <div className="options">
            <a href={'https://wa.me/?text='+encodeURIComponent(message)} target="_blank" rel="noreferrer"><MessageCircle/>WhatsApp</a>
            <a href={'https://t.me/share/url?url='+encodeURIComponent(local?'':link)+'&text='+encodeURIComponent(local?body:title)} target="_blank" rel="noreferrer"><Send/>Telegram</a>
            {typeof navigator.share==='function'&&<button onClick={share}><Share2/>More apps</button>}
            <button onClick={clipboard}>{copied?<Check/>:local?<Copy/>:<Link2/>}{copied?'Copied':local?'Copy greeting':'Copy link'}</button>
            <textarea id="manual" hidden readOnly value={local?body:link} aria-label="Copy to share"/>
          </div>
        </>}
        {notice&&<div role="status">{notice}</div>}
      </div>
    </dialog>
    {notice&&!panel&&<div role="status" className="toast">{notice}</div>}
  </main>
}
createRoot(document.getElementById('root')!).render(<App/>)
