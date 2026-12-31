// Fixed regions in the pre-rendered gold and balloon texture.
export const goldX = {'2':0,'0':328,'6':656,'7':984}
export type Digit = keyof typeof goldX
export const surface = (w:number,h:number) => {
  const el = document.createElement('canvas')
  el.width=w; el.height=h
  return el.getContext('2d')!
}
export function randomSource(seed:number) {
  return () => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296 }
}
export const colors=['#ffc664','#ff7198','#ab82ff','#6bbcff','#f2a374']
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
