// Vector molds in a common 164 x 218 space. The bevel is layered over an
// extruded edge, then the face gets brushed-metal grain and tiny inclusions.
const molds = {
 '2': 'M10 203L10 188C46 155 111 100 111 55C111 26 98 15 77 15C54 15 39 28 37 44C66 44 69 84 38 85C23 85 11 74 12 56C14 27 42 4 82 4C122 4 151 24 151 58C151 101 104 130 41 172H106C131 172 137 165 143 147H154L145 203Z',
 '0': 'M82 2C131 2 157 48 157 104C157 160 132 206 82 206C32 206 7 160 7 104C7 48 33 2 82 2ZM82 14C56 14 49 53 49 104C49 155 55 194 82 194C109 194 115 155 115 104C115 53 108 14 82 14Z',
 '6': 'M140 4L142 14C85 26 58 58 52 98C64 86 78 80 96 80C132 80 156 104 156 141C156 182 124 206 84 206C35 206 9 170 9 122C9 61 53 10 140 4ZM83 94C61 94 50 110 50 134C50 176 62 194 84 194C105 194 115 175 115 144C115 110 104 94 83 94Z',
 '7': 'M12 6H154V20C117 78 91 139 88 202H43C48 147 95 76 126 39H52C30 39 23 44 17 65H6Z'
}
export type Digit = keyof typeof molds
export const surface = (w:number,h:number) => {
  const el = document.createElement('canvas')
  el.width=w; el.height=h
  return el.getContext('2d')!
}
export function randomSource(seed:number) {
  return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296 }
}
export function goldDigit(n:Digit) {
  const c=surface(164*3,218*3), path=new Path2D(molds[n])
  c.scale(3,3)
  const grad=(x:number,y:number,u:number,v:number,stops:string[])=>{
    const g=c.createLinearGradient(x,y,u,v)
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
    return g
  }
  const metal=['#7b380d','#ffe68c','#fffbce','#c1771f','#7a3708','#ffe59a','#ffae35','#fff5bd','#723104','#ef9e36','#ffee9f']
  const side=grad(9,5,145,173,metal)
  c.lineJoin='round'
  c.fillStyle=side
  for(let i=9;i>0;i-=.5){
    c.save(); c.translate(i*.33,i)
    c.lineWidth=1.5; c.strokeStyle=i===9?'#ffcc7e':side; c.stroke(path); c.fill(path,'evenodd');c.restore()
  }
  c.fillStyle=grad(68,0,96,207,['#fffbd5','#ffe6a3','#ffcf64','#e49a32','#b56414','#ffbd42','#ffdf7b','#fff3bb','#efae42','#ffdf87'])
  c.fill(path,'evenodd')
  c.save();c.clip(path,'evenodd')
  const r=randomSource(+n+768)
  for(let i=0;i<33000;i++){
    c.fillStyle=r()<.5?'rgba(90,29,0,.14)':'rgba(255,255,240,.32)'
    c.fillRect(r()*164,r()*207,r()*1.1,r()*.58)
  }
  const glint=grad(33,0,110,190,['#fffde0','#ffefad','#bd6611','#ffcd59','#fffbe1','#cb7319','#813000','#ffda64','#fff9b8'])
  const edge=grad(132,0,35,198,metal.slice().reverse())
  const layers:[number,CanvasGradient|string][]=[[13,'#ad5e0e'],[11.8,'#fff3ac'],[10,edge],[7,glint],[2.8,'#9d4e06'],[1.7,'#fffad3']]
  layers.forEach(([w,col])=>{c.lineWidth=w;c.strokeStyle=col;c.stroke(path)})
  c.restore()
  return c.canvas
}

export const colors=['#ffc664','#ff7198','#ab82ff','#6bbcff','#f2a374']
const palettes=[[248,161,38],[235,37,95],[126,51,230],[30,118,245],[243,111,74]]
// Evaluate a teardrop-shaped reflective surface once for each color.
// The light sources are an overhead softbox, two strips and the warm horizon.
export function balloonSkin(index:number) {
  const c=surface(240,312), field=c.createImageData(240,312)
  const hue=palettes[index], r=randomSource(index)
  const spot=(x:number,y:number)=>Math.exp(-x*x-y*y)
  for(let py=0;py<300;py++) for(let px=0;px<240;px++) {
    const y=(py-150)/148, x=(px-120)/(116*(1-y*.155))
    const d=x*x+y*y
    if(d>=1)continue
    const z=Math.sqrt(1-d), j=(py*240+px)*4
    const rim=1-z, side=spot((x+.85)/.13,(y+.11)/.5)
    const light=.22+.6*spot((x+.32)/.75,(y+.48)/.69)+.73*spot((x-.29)/.63,(y-.6)/.42)+rim*.75
    const env=1.6*spot((x+.39)/.225,(y+.67-x*.22)/.074)+.54*spot((x+.41)/.29,(y+.61-x*.22)/.22)
      +.84*spot((x-.83+.47*y*y)/.045,(y+.23)/.39)+.53*side+.5*spot(x/.55,(y-.84+.43*x*x)/.043)
      +.23*spot((x+.35)/.32,(y+.4)/.24)+rim**5*.71+.14*spot(x/.75,(y-.44+.13*x*x)/.1)
    const noise=(r()-.5)*4
    for(let k=0;k<3;k++)field.data[j+k]=hue[k]*light+env*[255,238,214][k]+noise+(k===2?23:4)
    field.data[j+3]=Math.min(255,(1-d)*14000)
  }
  c.putImageData(field,0,0)
  c.fillStyle=colors[index]; c.beginPath();c.moveTo(120,294);c.lineTo(110,310);c.lineTo(129,310);c.fill()
  c.fillStyle='#ffe6a6';c.fillRect(116,297,8,3)
  return c.canvas
}
export function glimmer() {
  const c=surface(128,128)
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'#fffffc');g.addColorStop(.065,'#fff5ce');g.addColorStop(.24,'#ffa83388');g.addColorStop(1,'#ee6a0000')
  c.fillStyle=g;c.fillRect(0,0,128,128)
  c.fillStyle='#fff7cd'
  c.translate(64,64)
  for(let i=0;i<4;i++){
    c.beginPath();c.moveTo(-3,0);c.quadraticCurveTo(-1,-2,0,-62);c.quadraticCurveTo(1,-2,3,0);c.fill()
    c.rotate(Math.PI/2)
  }
  return c.canvas
}
