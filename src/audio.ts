// Original 8-bar miniature, synthesized locally after the first user gesture.
const chords=[[50,57,62,66],[47,54,62,69],[43,50,59,66],[45,52,61,64],
              [42,49,57,64],[43,50,59,62],[40,47,55,62],[45,52,57,61]]
const tune=[78,81,85,83,81,78,76,74,71,74,78,81,83,81,76,73,
            69,74,76,78,79,83,86,85,83,79,78,74,76,73,69,81]
export class Soundtrack {
  private ctx?:AudioContext
  private master?:GainNode
  private timer=0
  private beat=0
  private next=0
  private noise?:AudioBuffer
  active=false
  async toggle(){
    if(!this.ctx){
      const ac=this.ctx=new AudioContext()
      this.master=ac.createGain();this.master.gain.value=.34
      this.master.connect(ac.destination)
      this.noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate)
      const data=this.noise.getChannelData(0)
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    }
    this.active=!this.active
    await this.visibility()
    return this.active
  }
  visibility=async()=>{
    const ac=this.ctx
    clearInterval(this.timer)
    if(!ac)return
    if(!this.active||document.hidden){await ac.suspend();return}
    await ac.resume()
    this.next=Math.max(this.next,ac.currentTime+.05)
    this.timer=window.setInterval(this.schedule,100)
    this.schedule()
  }
  private tone(note:number,time:number,length:number,volume:number,attack=.03){
    const ac=this.ctx!,osc=ac.createOscillator(),g=ac.createGain()
    osc.frequency.value=440*2**((note-69)/12)
    g.gain.setValueAtTime(.0001,time)
    g.gain.exponentialRampToValueAtTime(volume,time+attack)
    g.gain.exponentialRampToValueAtTime(.0001,time+length)
    osc.connect(g).connect(this.master!);osc.start(time);osc.stop(time+length+.02)
  }
  private schedule=()=>{
    const now=this.ctx!.currentTime
    this.next=Math.max(now,this.next)
    while(this.next<now+.33){
      const i=this.beat%32,chord=chords[Math.floor(i/4)]
      if(i%4===0)chord.forEach((n,j)=>this.tone(n,this.next+.04*j,4.9,.095,.52))
      this.tone(tune[i],this.next,2.8,i%2?.064:.106)
      this.tone(chord[i%4]+12,this.next+.337,1.7,.052)
      this.tone(tune[i]+12,this.next+.012,.95,.017)
      this.next+=.675;this.beat++
    }
  }
  effect=(kind:'fire'|'pop'|'land')=>{
    if(!this.active||!this.ctx||document.hidden)return
    const ac=this.ctx,t=ac.currentTime,pop=kind==='pop',land=kind==='land'
    const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain()
    src.buffer=this.noise!;f.type='lowpass'
    f.frequency.setValueAtTime(pop?5200:3300,t);f.frequency.exponentialRampToValueAtTime(pop?350:88,t+(pop?.1:.4))
    g.gain.setValueAtTime(land?.93:pop?.48:.32,t);g.gain.exponentialRampToValueAtTime(.0001,t+(pop?.13:1.55))
    src.connect(f).connect(g).connect(this.master!);src.start(t);src.stop(t+(pop?.15:1.65))
    if(land)[62,69,74,78,81,86,90].forEach((n,i)=>this.tone(n,t+.09*i,3.8,.14))
  }
  destroy(){clearInterval(this.timer);this.ctx?.close()}
}
