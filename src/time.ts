export const midnight = new Date(2027, 0, 1).getTime()
// Shorter playback, with the same relative lift, flight and landing cues.
export const landing = 3.5
export const cueTime = (t:number) => t * (6.5 / landing)

export function left(now: number, target = midnight) {
  const total = Math.max(0, Math.ceil((target - now) / 1000))
  const parts = [Math.floor(total / 86400), Math.floor(total / 3600) % 24, Math.floor(total / 60) % 60, total % 60]
  return { total, parts: parts.map(p => String(p).padStart(2, '0')) }
}
export const clamp = (n: number) => Math.min(1, Math.max(n, 0))
export function ease(n: number) {
  const t = clamp(n)
  return t*t*(3-2*t)
}
// All positions derive from one clock, so a dropped frame cannot detach a string.
export function sceneAt(t: number) {
  const cue = cueTime(t)
  const lift = clamp((cue-2.55)/2.85)
  const drop = clamp((cue-5.15)/1.35)
  const settle = Math.max(0,t-landing)
  return {
    lift: lift**1.65,
    drop: drop < 1 ? (1-drop**1.9) : -0.037*Math.sin(settle*17)*Math.exp(-settle*6),
    attached: ease((cue-1.8)/.68),
    arrived: t >= landing,
    flash: t >= landing ? Math.exp(-settle*3.4) : 0
  }
}
export function cleanName(value: string) {
  return Array.from(value.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,32).join('')
}
