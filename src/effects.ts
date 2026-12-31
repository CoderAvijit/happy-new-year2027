import { clamp } from './time'
import { colors, glimmer, randomSource, surface } from './materials'

const tau=Math.PI*2
const rand=Math.random
const fireworks=['#ffbf54','#ff62b5','#ad87ff','#64cbff','#ffe2a2','#ff874a']
type Trail = {x:number,y:number,vx:number,vy:number,life:number,max:number,size:number,color:string,kind:number,phase:number}
type Bloom = {x:number,y:number,r:number,born:number,color:string,texture:HTMLCanvasElement,duration:number}
type Setup = {x:number,y:number,r:number,color:string,age:number}
function path(c:CanvasRenderingContext2D,x:number,y:number,u:number,v:number) {
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
// Stroke each curved ray once. Its gradient supplies the light falloff
// that previously required dozens of separate strokes per filament.
function shell(color:string,seed:number){
  const c=surface(420,420),r=randomSource(seed+176)
  c.translate(210,190)
  const glow=c.createRadialGradient(0,0,0,0,0,180)
  glow.addColorStop(0,'#fffbe8');glow.addColorStop(.04,color+'ee')
  glow.addColorStop(.21,color+'4a');glow.addColorStop(1,color+'00')
  c.fillStyle=glow;c.fillRect(-210,-190,420,420)
  const tail=c.createRadialGradient(0,0,0,0,0,181)
  tail.addColorStop(0,'#fff2c995');tail.addColorStop(.23,color+'56')
  tail.addColorStop(.67,color);tail.addColorStop(1,'#ffeb94ab')
  c.lineCap='round'
  for(let i=0;i<156;i++){
    const a=tau*(i+r()*.85)/156,l=172*(i%5===0?.22+r()*.34:.58+.42*r()**.65)
    const u=Math.cos(a)*l,v=Math.sin(a)*l,fall=l*l*.00096
    c.strokeStyle=i%6===0?'#ffe8a8':tail
    c.globalAlpha=.28+r()*.59;c.lineWidth=.55+r()*.8
    c.beginPath();c.moveTo(0,0)
    c.quadraticCurveTo(u*.54+(r()-.5)*7,v*.54,u,v+fall);c.stroke()
    c.fillStyle=i%3===0?color:'#fff4ca'
    const size=1+r()*1.6
    c.fillRect(u,v+fall,size,size)
    const f=.35+r()*.62
    c.fillRect(f*u,f*(v+f*fall),1.4,1.4)
  }
  return c.canvas
}
export class Effects {
  private sparks:Trail[]=[]
  private bursts:Bloom[]=[]
  private textures=new Map<string,HTMLCanvasElement>()
  private stars=Array.from({length:136},()=>[rand(),rand(),rand(),rand()*tau])
  private flare=glimmer()
  private nextMeteor=1.1
  private meteor=[0,0,-10]
  private ribbons: HTMLCanvasElement
  quality=1
  constructor(){
    const c=surface(984,138), r=randomSource(958)
    c.scale(.6,.6)
    c.globalCompositeOperation='lighter'
    // A softly tilted veil of golden light below the four digits.
    for(let i=0;i<9;i++){
      const g=c.createLinearGradient(0,0,1640,0)
      g.addColorStop(0,'#fa820000');g.addColorStop(.32,'#ff9f2659');g.addColorStop(.65,'#ffae4199');g.addColorStop(1,'#ffc65500')
      c.strokeStyle=g;c.globalAlpha=.32+r()*.63;c.lineWidth=r()*2
      c.beginPath();c.moveTo(5,40+r()*95);c.bezierCurveTo(431,224-r()*59,1170,145+r()*63,1633,15+r()*96);c.stroke()
    }
    for(let i=0;i<380;i++){
      const t=r(),x=t*1640,y=161-375*(t-.455)**2+(r()-.5)*(25+r()**3*174)
      const s=r()**4*3+1.1
      c.fillStyle=r()<.5?'#ffaf47':'#fff1b2';c.globalAlpha=r()*(Math.sin(t*Math.PI))**.6
      c.fillRect(x,y,s,s)
    }
    this.ribbons=c.canvas
  }
  reset(){this.sparks=[];this.bursts=[];this.nextMeteor=1;this.meteor[2]=-10}
  shine(c:CanvasRenderingContext2D,x:number,y:number,size:number,angle=0){
    if(size<2)return
    if(!angle){
      c.drawImage(this.flare,x-size/2,y-size/2,size,size)
      return
    }
    c.save();c.translate(x,y);c.rotate(angle)
    c.drawImage(this.flare,-size/2,-size/2,size,size);c.restore()
  }
  swoosh(c:CanvasRenderingContext2D,x:number,y:number,w:number,t:number){
    c.save();c.globalCompositeOperation='lighter'
    c.drawImage(this.ribbons,x-w*.62,y-w*.096,w*1.24,w*.174)
    for(let i=0;i<3;i++){
      const f=(t*.095+i*.32)%1
      this.shine(c,x+w*1.24*(f-.5),y+w*(.026-.28*(f-.455)**2),w*.065*Math.sin(f*Math.PI),.18)
    }
    c.restore()
  }
  ambient(c:CanvasRenderingContext2D,w:number,h:number,t:number,dx:number,dy:number){
    c.save()
    c.globalCompositeOperation='lighter'
    for(let i=0;i<this.stars.length*Math.min(1,.15+this.quality*.85,w/720+.35);i++){
      const [u,v,z,p]=this.stars[i], dust=i%4===0
      const x=(u*w+dx*z+Math.sin(p+t*.22)*(dust?30:2)+w)%w
      const y=dust?((v*h-t*(4+z*14)+dy*z)%h+h)%h:v*h*.82+dy*z
      const a=.54+.42*Math.cos(t*(z*1.55+.4)+p)
      c.globalAlpha=(.32+.65*z)*a
      const size=dust?1+z**4*3.3:.45+z**4*1.8
      c.fillStyle=dust?'#ffc367':i%3===1?'#e5c4ff':'#fff5d8'
      c.fillRect(x,y,size,size)
      if(i%13===0)this.shine(c,x,y,(8+z*21)*a,.21)
      if(dust&&i%12===0){
        c.globalAlpha*=.12;c.beginPath();c.arc(x,y,size*3.1,0,tau);c.fill()
      }
    }
    if(t>this.nextMeteor){this.meteor=[(.3+rand()*.77)*w,rand()*h*.25,t];this.nextMeteor=t+3+rand()*4}
    const [mx,my,start]=this.meteor, p=(t-start)/1.25
    if(p<1&&p>=0){
      const x=mx-p*305,y=my+p*123
      c.globalAlpha=Math.sin(p*Math.PI)
      const g=c.createLinearGradient(x,y,x+181,y-73)
      g.addColorStop(0,'#ffe5aa');g.addColorStop(1,'#e3bcff00')
      c.strokeStyle=g;c.lineWidth=1.1;path(c,x,y,x+181,y-73);this.shine(c,x,y,22)
    }
    c.restore()
  }
  bloom({x,y,r,color,age}:Setup,now:number){
    if(!this.textures.has(color)) this.textures.set(color,shell(color,this.textures.size*23))
    this.bursts.push({x,y,r,born:now-age,color,texture:this.textures.get(color)!,duration:2.85+rand()*.9})
    if(this.bursts.length>Math.ceil(4+this.quality*3))this.bursts.shift()
  }
  fire(x:number,y:number,r:number,now:number,index=Math.floor(rand()*6),age=0) {
    const color=fireworks[index]
    this.bloom({x,y,r,color,age},now)
    if(!age)this.scatter(x,y,Math.round(22*this.quality),0,r,color)
  }
  drawBursts(c:CanvasRenderingContext2D,t:number) {
    c.save();c.globalCompositeOperation='lighter'
    this.bursts=this.bursts.filter(b=>{
      const age=(t-b.born)/b.duration
      if(age<0)return true
      if(age>=1)return false
      const r=b.r*(1-Math.exp(-age*8)),y=b.y+age*age*r*.23
      c.globalAlpha=Math.min(1,1.6*(1-age))*(.93+.07*Math.sin(age*90))
      c.drawImage(b.texture,b.x-r,y-r*.91,r*2,r*2)
      if(age<.29){
        c.globalAlpha=(1-age/.29)**2
        this.shine(c,b.x,y,b.r*1.1)
        c.strokeStyle=b.color;c.lineWidth=1.3;c.beginPath();c.arc(b.x,y,age*b.r*4,0,tau);c.stroke()
      }
      c.globalAlpha=(1-age)*.77
      for(let i=0;i<13*this.quality;i++){
        const rad=r*(.41+(i*.217)% .45),a=i*2.4
        if(Math.sin(age*56+i*18)>.42)this.shine(c,b.x+rad*Math.cos(a),y+rad*Math.sin(a)+age*r*.23,6+i%9)
      }
      return true
    })
    c.restore()
  }
  // 0 firework sparks, 1 pointer dust, 2 foil, 3 hearts, 4 ribbon curls
  scatter(x:number,y:number,count:number,kind:number,speed:number,color?:string){
    for(let i=0;i<count;i++){
      const a=rand()*tau, v=speed*(.2+rand()*.92), life=(kind===1?.4:kind===0?1:2.2)*(.55+rand())
      this.sparks.push({x,y,vx:v*Math.cos(a),vy:v*Math.sin(a)-(kind>1?speed*.6:0),life,max:life,phase:a,
        size:(kind===0?1.7:kind===1?2.1:6)*(rand()+.6),color:color??colors[Math.floor(rand()*5)],kind})
    }
    const limit=Math.round(64+this.quality*174)
    if(this.sparks.length>limit)this.sparks.splice(0,this.sparks.length-limit)
  }
  drawSparks(c:CanvasRenderingContext2D,dt:number,t:number){
    c.save()
    let live=0
    const fastDrag=Math.exp(-dt*1.24),slowDrag=Math.exp(-dt*.57)
    for(const p of this.sparks){
      p.life-=dt
      if(p.life<=0)continue
      this.sparks[live++]=p
      const a=p.life/p.max,s=p.size,k=p.kind
      const drag=k===0?fastDrag:slowDrag
      p.vx*=drag;p.vy=p.vy*drag+dt*(k===1?28:k===3?-38:k===0?97:235)
      p.x+=p.vx*dt;p.y+=p.vy*dt
      c.globalAlpha=clamp(a*2)
      c.fillStyle=c.strokeStyle=p.color
      if(k<2){
        c.globalCompositeOperation='lighter';c.lineWidth=a*s
        path(c,p.x,p.y,p.x-p.vx*.045,p.y-p.vy*.045)
        if(p.phase>4.6)this.shine(c,p.x,p.y,s*a*7)
      }else{
        c.globalCompositeOperation='source-over';c.save();c.translate(p.x+12*Math.sin(p.phase+t*4),p.y)
        c.rotate(p.phase+Math.sin(t*3+p.phase)*(k===3?.4:3))
        if(k===3){
          c.rotate(-p.phase);c.fillStyle='#ff88ae';c.font='18px Georgia';c.fillText('♥',0,0)
        }else if(k===4){
          c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(21,-19,-19,-22,3,-34);c.stroke()
        }else{
          c.scale(Math.sin(t*8+p.phase),1);c.fillRect(-s/2,-s,s,1.7*s)
          c.globalAlpha*=.67;c.fillStyle='#ffefc3';c.fillRect(-s/2,-s,s,s*.32)
        }
        c.restore()
      }
    }
    this.sparks.length=live
    c.restore()
  }
}
