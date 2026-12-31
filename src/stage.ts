import {Effects} from './effects'
import {goldX,colors,type Digit} from './materials'
import {cueTime,ease,landing,midnight,sceneAt} from './time'

type Point={x:number,y:number}
type Hit=Point & {r:number,id:number,color:number}
const sin=Math.sin
const frames: [number,number,number,number,number][]=[
  [.142,.687,.047,2,-.15],[.082,.47,.060,1,-.18],[.016,.625,.105,0,.12],
  [.93,.445,.048,0,.14],[.985,.555,.092,2,-.12],[.904,.69,.070,1,.15],
  [.045,.85,.046,2,.2],[.975,.855,.044,0,-.1]
]
export class Stage {
  private fx=new Effects()
  private c:CanvasRenderingContext2D
  private atlas = new Image()
  private watchdog=0
  private lastCallback=0
  private due=0
  private busyUntil=0
  private slow=false
  private maxQuality=1
  private overlay=false
  private hits:Hit[]=[]
  private popped=new Map<number,number>()
  private start=performance.now()
  private now=0
  private prev=0
  private lastDust=0
  private dx=0;private dy=0;private tx=0;private ty=0
  private w=0;private h=0;private size=0;private y=0
  private raf=0
  private arrived=false
  private next=1
  private side=1
  private sample=0
  private frames=0
  private watching=Date.now()<midnight
  private synced=false
  private m=matchMedia('(prefers-reduced-motion: reduce)')
  private abort=new AbortController()
  private observer:ResizeObserver
  constructor(private canvas:HTMLCanvasElement,private anchor:HTMLElement,private onLand:(done:boolean)=>void,private play:(kind:'pop'|'fire'|'land')=>void){
    this.c=canvas.getContext('2d')!
    this.atlas.onload=()=>{if(!document.hidden)this.paint(0)}
    this.atlas.src='/celebration.webp'
    const opts={signal:this.abort.signal}
    this.observer=new ResizeObserver(this.resize)
    this.observer.observe(canvas);this.observer.observe(anchor)
    this.resize()
    window.addEventListener('pointermove',this.move,opts)
    window.addEventListener('deviceorientation',this.orient,opts)
    canvas.addEventListener('click',this.click,opts)
    document.addEventListener('visibilitychange',this.visible,opts)
    this.m.addEventListener('change',this.replay,opts)
    this.replay()
  }
  destroy(){
    this.atlas.onload=null
    this.abort.abort();this.observer.disconnect();this.stop()
  }
  setOverlay(open:boolean){
    this.overlay=open
    this.due=0
  }
  private resize=()=>{
    const box=this.anchor.getBoundingClientRect()
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight
    if(w===this.w&&h===this.h&&this.size===box.width&&this.y===box.top+box.height/2)return
    this.w=w;this.h=h;this.size=box.width;this.y=box.top+box.height/2
    this.maxQuality=Math.min(w<700?.72:1,(navigator.hardwareConcurrency||6)<=4?.65:1)
    this.fx.quality=this.slow?.38:this.maxQuality
    this.resolution()
    if(this.m.matches)this.paint(0)
  }
  private resolution(){
    const {w,h}=this
    if(w<=0||h<=0)return
    const budget=this.slow?630000:this.maxQuality<1?950000:1570000
    const dpr=Math.min(devicePixelRatio||1,this.slow?1:1.5,Math.sqrt(budget/(w*h)))
    const width=Math.round(w*dpr),height=Math.round(h*dpr)
    if(this.canvas.width!==width||this.canvas.height!==height){
      this.canvas.width=width;this.canvas.height=height
      this.c.setTransform(width/w,0,0,height/h,0,0)
    }
  }
  private stop(){
    cancelAnimationFrame(this.raf)
    window.clearInterval(this.watchdog)
  }
  private visible=()=>{
    this.stop()
    if(document.hidden)return
    this.prev=0;this.due=0;this.sample=0;this.frames=0
    this.lastCallback=performance.now()
    this.raf=requestAnimationFrame(this.loop)
    if(this.m.matches)return
    // Some embedded browsers suspend animation callbacks even for a visible
    // document. Keep one clock and replace a stalled request, never stack them.
    this.watchdog=window.setInterval(()=>{
      const stamp=performance.now()
      if(document.hidden||stamp-this.lastCallback<240)return
      cancelAnimationFrame(this.raf)
      this.loop(stamp)
    },250)
  }
  private orient=(e:DeviceOrientationEvent)=>{
    if(e.gamma==null||e.beta==null||this.m.matches)return
    this.tx=Math.max(-11,Math.min(11,e.gamma*.55))
    this.ty=Math.max(-9,Math.min(9,(e.beta-45)*.32))
  }
  private move=(e:PointerEvent)=>{
    if(this.m.matches||e.target!==this.canvas)return
    this.busyUntil=this.now+.38
    this.tx=(e.clientX/this.w-.5)*23;this.ty=(e.clientY/this.h-.5)*16
    if(this.now-this.lastDust>.04){
      this.fx.scatter(e.clientX,e.clientY,2,1,55,'#ffce69');this.lastDust=this.now
    }
    if(e.pointerType==='mouse')this.canvas.style.cursor=this.hit(e.clientX,e.clientY)?'pointer':'crosshair'
  }
  private hit(x:number,y:number){
    for(let i=this.hits.length-1;i>=0;i--){
      const b=this.hits[i]
      if(((x-b.x)/b.r)**2+((y-b.y)/(1.25*b.r))**2<1.08)return b
    }
  }
  private click=(e:MouseEvent)=>{
    const x=e.clientX,y=e.clientY, b=this.hit(x,y)
    this.busyUntil=this.now+1.1;this.due=0
    if(b){
      this.popped.set(b.id,this.now);this.play('pop')
      this.fx.scatter(x,y,32,2,155,colors[b.color])
    }else this.play('fire')
    this.fx.fire(x,y,Math.min(this.w*.33,this.h*.24),this.now)
    this.fx.scatter(x,y,18,1,135,'#ffcc58')
    if(this.m.matches){this.now+=.8;this.paint(0)}
  }
  replay=()=>{
    this.synced=false
    this.fx.reset();this.popped.clear();this.next=1.05;this.lastDust=0;this.busyUntil=0
    this.start=performance.now();this.prev=0;this.now=this.m.matches?14:0
    this.arrived=this.m.matches;this.onLand(this.arrived)
    this.sky(0,.77);this.sky(1,.97)
    this.paint(0)
    this.visible()
  }
  private sky(i:number,age=0){
    const mobile=this.w/this.h<.9
    const x=this.w*(i%2===0?.166:.838)
    const y=this.h*(mobile?.16:.24)+sin(i*4.3)*this.h*.038
    this.fx.fire(x,y,Math.min(this.w*(mobile?.31:.17),this.h*.27),this.now,[0,1,2,4,1,3][i%6],age)
  }
  private loop=(stamp:number)=>{
    if(document.hidden)return
    const remaining=(midnight-Date.now())/1000
    const holiday=this.watching&&remaining<=10
    this.lastCallback=stamp
    // Maintain a high cadence for the countdown, entrance and interaction.
    // Bound idle GPU work and redraw behind open dialogs only occasionally.
    const active=this.now<landing+2.4||this.now<this.busyUntil||holiday
    const hz=this.overlay&&!holiday?8:this.slow?30:active?60:30
    const gap=1000/hz
    if(stamp<this.due-1 && !(this.watching&&remaining<=0)){
      this.raf=requestAnimationFrame(this.loop);return
    }
    this.due=this.due>0&&stamp-this.due<gap?this.due+gap:stamp+gap
    const delta=this.prev?(stamp-this.prev)/1000:0
    const dt=Math.max(0,Math.min(delta,.15))
    this.prev=stamp
    if(this.watching && !this.synced && remaining<=landing && !this.m.matches){
      this.synced=true;this.arrived=false;this.onLand(false);this.popped.clear()
      this.fx.reset();this.next=0;this.lastDust=0;this.busyUntil=0
    }
    if(this.watching&&remaining<=0){
      this.watching=false
      if(this.m.matches)this.play('land')
      else this.start=stamp-landing*1000
    }
    this.now=this.m.matches?this.now:Math.max(0,this.synced&&this.watching?landing-remaining:(stamp-this.start)/1000)
    if(!this.arrived&&this.now>=landing){
      this.arrived=true;this.onLand(true);this.play('land')
      this.fx.scatter(this.w*.5,this.y,76*this.fx.quality,2,this.h*.59)
      this.fx.scatter(this.w*.5,this.y,10,4,this.h*.46)
      this.fx.scatter(this.w*.5,this.h*.83,8,3,105)
      for(let i=0;i<5;i++)this.fx.fire(this.w*(.12+i*.19),this.h*(i%2?.15:.31),this.h*.27,this.now,i,-.085*i)
    }
    if(!this.m.matches && this.now>=this.next){
      this.sky(++this.side)
      if(remaining>0&&remaining<=10){
        this.fx.fire(this.w*(.1+Math.random()*.8),this.h*(.1+Math.random()*.42),this.h*.15,this.now)
        this.next=this.now+.52
      }else this.next=this.now+1.48+Math.random()*.4
      if(this.now>landing+3&&this.side%3===0)this.play('fire')
    }
    this.dx+=(this.tx-this.dx)*.065;this.dy+=(this.ty-this.dy)*.065
    if(!this.m.matches||dt===0)this.paint(dt)
    if(!this.overlay && delta>0 && delta<.24){
      this.sample+=delta;this.frames++
      if(this.sample>=.6){
        const fps=this.frames/this.sample
        if(fps<hz*.74){
          this.fx.quality=Math.max(.32,this.fx.quality-.25)
          if(!this.slow){this.slow=true;this.resolution();this.paint(0)}
        }
        this.sample=0;this.frames=0
      }
    }
    if(!this.m.matches)this.raf=requestAnimationFrame(this.loop)
  }
  private balloon(id:number,x:number,y:number,r:number,color:number,angle:number,end?:Point,attach=1){
    const c=this.c,t=this.now,pop=this.popped.get(id)
    if(pop!==undefined){
      if(t-pop<6||id>=10)return
      r*=ease((t-pop-6)/1.4)
    }
    if(r<.5||y< -r*1.5&&!end)return
    const sx=x-sin(angle)*r*1.23,sy=y+Math.cos(angle)*r*1.23
    const u=end?.x??sx+r*.62*sin(t*.77+id), v=end?.y??sy+3.6*r
    const len=(v-sy)*attach
    c.save()
    const grad=c.createLinearGradient(sx,sy,u,v)
    grad.addColorStop(0,'#fff0bdc9');grad.addColorStop(1,end?'#ffdb93cc':'#efbaff00')
    c.strokeStyle=grad;c.lineWidth=Math.max(.8,r*.022)
    c.beginPath();c.moveTo(sx,sy)
    const wind=sin(t*1.75+id)*r*(end?.22:.63)
    c.bezierCurveTo(sx+wind,sy+len*.43,u-wind,sy+len*.59,sx+(u-sx)*attach,sy+len)
    c.stroke();c.translate(x,y);c.rotate(angle)
    if(this.atlas.naturalWidth)c.drawImage(this.atlas,color*164,440,160,208,-r,-1.25*r,r*2,2.6*r)
    else {c.fillStyle=colors[color];c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill()}
    c.restore()
    this.hits.push({id,x,y,r,color})
  }
  private paint(dt:number){
    const c=this.c,t=this.now,w=this.w,h=this.h,s=this.size,Y=this.y, state=sceneAt(t)
    const x=w*.5+this.dx*.21,y=Y+this.dy*.21,mobile=w/h<.9
    const cue=cueTime(t)
    this.hits.length=0
    c.clearRect(0,0,w,h)
    this.fx.ambient(c,w,h,t,this.dx,this.dy)
    this.fx.drawBursts(c,t)
    if(state.flash>0.01){
      const b=c.createRadialGradient(x,y,0,x,y,w*.7)
      b.addColorStop(0,'#fffadf');b.addColorStop(.45,'#ffb65666');b.addColorStop(1,'#ffbc5500')
      c.globalAlpha=.75*state.flash;c.fillStyle=b;c.fillRect(0,0,w,h);c.globalAlpha=1
    }
    const u=s/4, dh=u*218/164
    const last=x+u*1.5
    if(state.lift<1){
      const a=state.lift,bx=last+(sin(t*3)*.08+.07)*a*s,by=y-(y+dh)*a+sin(t*6)*u*.023*state.attached
      // Keep the knot on the rotating tip. Compress the balloon bouquet
      // on shallow screens so every balloon is visible before takeoff.
      const tilt=(sin(t*4)*.12+.12)*a
      const knot={x:bx+u*(.246*Math.cos(tilt)+.6*sin(tilt)),y:by+u*(.246*sin(tilt)-.6*Math.cos(tilt))}
      const high=Math.min(1.63,y/u-.316)
      for(let i=0;i<4;i++){
        const f=ease((cue-.36-i*.17)/1.32)
        const pos=(i-1.5)*.43
        this.balloon(10+i,bx+u*(pos+sin(t*2+i)*.05),by-u*(high-(i%2===0?.29:0))-(1-f)*h*.35,u*.217*f,[2,1,0,3][i],pos*.48,knot,state.attached)
      }
      this.digit('6',bx,by,u,tilt)
      if(a>0&&a<.94&&dt>0)this.fx.scatter(bx,by+dh*.41,1,1,116,'#ffcc71')
    }
    if(cue>=5.15){
      const by=y-(y+dh)*state.drop, bx=last+state.drop*s*.105
      if(t<landing){
        c.save();c.globalCompositeOperation='lighter'
        const tail=c.createLinearGradient(0,by,0,by-dh*1.4)
        tail.addColorStop(0,'#ffd580');tail.addColorStop(1,'#fa8a1700')
        c.fillStyle=tail;c.beginPath();c.moveTo(bx-u*.42,by);c.lineTo(bx+u*.32,by);c.lineTo(bx+u*.68,by-dh*1.6);c.fill()
        c.restore();this.fx.shine(c,bx,by+dh*.4,dh)
        if(dt>0)this.fx.scatter(bx+(Math.random()-.5)*u*.72,by-dh*.4,3,1,115,'#ffd468')
      }
      this.digit('7',bx,by,u,state.drop*.15)
    }
    this.digit('2',x-u*1.5,y,u,0);this.digit('0',x-u*.5,y,u,0);this.digit('2',x+u*.5,y,u,0)
    this.fx.swoosh(c,x,y+dh*.47,s,t)
    const lights=[[-1.62,-.45],[-1.22,.31],[-.76,-.39],[-.22,.36],[.61,-.46],[.19,.31],[1.86,-.45],[1.33,.41]]
    lights.forEach(([a,b],i)=>{
      if(i>5&&!state.arrived)return
      const strength=(.5+.5*sin(t*2.3+4*i))**3
      this.fx.shine(c,x+u*a,y+dh*b,u*(.14+.57*strength),.22+sin(i)*.32)
    })
    const after=t-landing
    if(after>=0&&after<6&&!this.m.matches){
      for(let i=0;i<Math.ceil(11*this.fx.quality);i++) {
        const a=i*2.4
        this.balloon(20+i,w*(.5+sin(a)*.49)+sin(t*2+a)*27,h*(1.13-after*(.25+.16*(i%4)/3)+.13*sin(i)),Math.min(w,h)*(.016+.009*(i%4)),i%5,sin(a+t)*.2)
      }
    }
    frames.forEach(([px,py,scale,col,rot],i)=>{
      const r=Math.min(w,mobile?h:h*1.7)*scale*.5*(mobile?1.32:1)
      if(mobile){px=px<.5?px*.68:1-(1-px)*.68;py=py<.5?.242:py+.015}
      this.balloon(i,px*w+sin(t*.73+i*2)*r*.17+this.dx*.7,py*h+sin(t*.84+i)*r*.24+this.dy*.7,r,col,rot+.13*sin(t*.87+i))
    })
    this.fx.drawSparks(c,dt,t)
  }
  private digit(n:Digit,x:number,y:number,w:number,angle:number){
    const c=this.c,h=w*218/164
    c.save();c.translate(x,y);c.rotate(angle)
    if(this.atlas.naturalWidth){
      c.drawImage(this.atlas,goldX[n],0,328,436,-w*.5,-h*.5,w,h)
    }else{
      c.fillStyle='#ffdc93';c.font='bold '+h*1.38+'px Georgia'
      c.textAlign='center';c.textBaseline='middle';c.fillText(n,0,0,w)
    }
    c.restore()
  }
}
