/** Procedural, non-musical room Foley. Each source has its own 3D position. */
export type MechanicalKind='door'|'blind'
type MovingSound={panner:PannerNode,gain:GainNode,loop:AudioBuffer,source:AudioBufferSourceNode|null,moving:boolean,stoppedAt:number,closing:boolean}
export type MechanicalAudio={motion:(kind:MechanicalKind,velocity:number,closed:boolean)=>void,dispose:()=>void}

const envelope=(t:number,d:number,attack=.009)=>Math.min(1,t/attack)*Math.pow(Math.max(0,1-t/d),2)
export function createMechanicalAudio(ctx:AudioContext,roomReverb:ConvolverNode):MechanicalAudio{
 const dry=ctx.createGain();dry.gain.value=.7;dry.connect(ctx.destination)
 const wet=ctx.createGain();wet.gain.value=.11;roomReverb.connect(wet).connect(ctx.destination)
 let seed=74393
 const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 const buffer=(seconds:number,generate:(t:number,w:number,low:number)=>number)=>{
  const n=Math.ceil(ctx.sampleRate*seconds),b=ctx.createBuffer(1,n,ctx.sampleRate),a=b.getChannelData(0);let low=0
  for(let i=0;i<n;i++){const w=noise();low+=.06*(w-low);a[i]=generate(i/ctx.sampleRate,w,low)}
  return b
 }
 const doorLoop=buffer(.43,(t,w,low)=>{const edge=Math.min(1,t/.022,(.43-t)/.022);return edge*(.18*low+.016*w+.027*Math.sin(2*Math.PI*(156*t+17*t*t))*Math.sin(t*24)**2)})
 const blindLoop=buffer(.37,(t,w,low)=>{const edge=Math.min(1,t/.015,(.37-t)/.015);return edge*(.15*(w-low)*(.35+.65*Math.sin(2*Math.PI*31*t)**6)+.32*low)})
 const latch=buffer(.15,(t,w,low)=>{const a=envelope(t,.07,.002),b=t>.039?envelope(t-.039,.11,.002):0;return a*(.22*w+.52*low)+b*(.08*w+.28*Math.sin(2*Math.PI*178*t)+.16*low)})
 const close=buffer(.22,(t,w,low)=>envelope(t,.22,.003)*(.36*low+.15*w+.31*Math.sin(2*Math.PI*79*t)*Math.exp(-18*t)+.09*Math.sin(2*Math.PI*232*t)*Math.exp(-24*t)))
 const slat=buffer(.12,(t,w,low)=>envelope(t,.12,.003)*(.22*(w-low)+.15*Math.sin(2*Math.PI*490*t)*Math.exp(-29*t)))
 const make=(position:[number,number,number],loop:AudioBuffer):MovingSound=>{
  const panner=ctx.createPanner();panner.panningModel='HRTF';panner.distanceModel='inverse';panner.refDistance=.8;panner.rolloffFactor=.7;panner.maxDistance=8
  if(panner.positionX){panner.positionX.value=position[0];panner.positionY.value=position[1];panner.positionZ.value=position[2]}else panner.setPosition(...position)
  panner.connect(dry);panner.connect(roomReverb)
  const gain=ctx.createGain();gain.gain.value=0;gain.connect(panner)
  return {panner,gain,loop,source:null,moving:false,stoppedAt:-Infinity,closing:false}
 }
 const effects={door:make([.88,1.05,4.91],doorLoop),blind:make([.865,1.96,.04],blindLoop)}
 const hits=new Set<AudioBufferSourceNode>()
 function hit(s:MovingSound,b:AudioBuffer,volume:number){
  const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=volume;src.connect(g).connect(s.panner);hits.add(src);src.onended=()=>{hits.delete(src);src.disconnect();g.disconnect()};src.start()
 }
 return {motion(kind,velocity,closed){
  if(ctx.state!=='running')return
  const s=effects[kind],t=ctx.currentTime,moving=Math.abs(velocity)>.008
  if(moving){
   if(!s.source){const src=ctx.createBufferSource();src.buffer=s.loop;src.loop=true;src.connect(s.gain);src.start();s.source=src}
   if(!s.moving&&t-s.stoppedAt>.11&&kind==='door')hit(s,latch,.37)
   s.moving=true;if(kind==='door')s.closing=velocity<0;s.gain.gain.setTargetAtTime(Math.min(1,Math.abs(velocity)*(kind==='door'?.16:.70)),t,.035)
  }else if(s.moving){
   s.moving=false;s.stoppedAt=t;s.gain.gain.setTargetAtTime(0,t,.035)
   if(s.source){const src=s.source;s.source=null;src.stop(t+.19);src.onended=()=>src.disconnect()}
   if(kind==='blind')hit(s,slat,.20)
  }
  // Trigger the impact only when the actual hinge reaches the frame.
  if(kind==='door'&&!moving&&closed&&s.closing){s.closing=false;hit(s,close,.50)}
 },dispose(){
  for(const s of Object.values(effects)){s.source?.stop();s.source?.disconnect();s.panner.disconnect();s.gain.disconnect()}
  for(const src of hits){src.stop();src.disconnect()}
  dry.disconnect();wet.disconnect()
 }}
}
