export class SoundManager {
  constructor(){
    this.context=null;
    this.master=null;
    this.enabled=true;
  }
  ensure(){
    if(!this.enabled)return null;
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)return null;
    if(!this.context){
      this.context=new AudioContextClass();
      this.master=this.context.createGain();
      this.master.gain.value=.22;
      this.master.connect(this.context.destination);
    }
    if(this.context.state==='suspended')this.context.resume();
    return this.context;
  }
  tone({frequency=220,endFrequency=90,duration=.12,type='triangle',gain=.3}={}){
    const ctx=this.ensure();if(!ctx)return;
    const now=ctx.currentTime;
    const osc=ctx.createOscillator(),amp=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(frequency,now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1,endFrequency),now+duration);
    amp.gain.setValueAtTime(.0001,now);amp.gain.exponentialRampToValueAtTime(gain,now+.008);
    amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
    osc.connect(amp);amp.connect(this.master);osc.start(now);osc.stop(now+duration+.02);
  }
  noise(duration=.16,gain=.16,filterFrequency=1100){
    const ctx=this.ensure();if(!ctx)return;
    const length=Math.max(1,Math.floor(ctx.sampleRate*duration));
    const buffer=ctx.createBuffer(1,length,ctx.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*(1-i/length);
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),amp=ctx.createGain();
    source.buffer=buffer;filter.type='lowpass';filter.frequency.value=filterFrequency;
    amp.gain.setValueAtTime(gain,ctx.currentTime);amp.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration);
    source.connect(filter);filter.connect(amp);amp.connect(this.master);source.start();
  }
  miningHit(){this.tone({frequency:185,endFrequency:82,duration:.13,type:'triangle',gain:.36});this.noise(.10,.18,1700);}
  crystalCrack(){this.tone({frequency:920,endFrequency:360,duration:.19,type:'sine',gain:.22});this.noise(.22,.2,3200);}
  pickup(){this.tone({frequency:520,endFrequency:1040,duration:.18,type:'sine',gain:.17});}
}