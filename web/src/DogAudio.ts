import type {DogFoleyEvent} from './dogFoley'
type Point=[number,number,number]
export type DogAudio={position:(paw:Point,nose:Point)=>void,play:(event:DogFoleyEvent)=>void,dispose:()=>void}
/** Original Foley synthesis: soft pad impact plus short nail taps on ceramic,
 * and little nasal inhalations, with variation to avoid an obvious loop. */
export function createDogAudio(ctx:AudioContext,reverb:ConvolverNode):DogAudio{
 const dry=ctx.createGain();dry.gain.value=.78;dry.connect(ctx.destination)
 const spatial=(ref:number)=>{const p=ctx.createPanner();p.panningModel='HRTF';p.distanceModel='inverse';p.refDistance=ref;p.rolloffFactor=.65;p.maxDistance=8;p.connect(dry);p.connect(reverb);return p}
 const paws=spatial(.65),nose=spatial(.75)
 let seed=977839,variant=0
 const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 const render=(seconds:number,sample:(t:number,w:number,low:number,mid:number)=>number)=>{
  const n=Math.round(seconds*ctx.sampleRate),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);let low=0,mid=0
  for(let i=0;i<n;i++){const w=rnd();low+=.055*(w-low);mid+=.20*(w-mid);d[i]=sample(i/ctx.sampleRate,w,low,mid)}
  return b
 }
 const tap=(t:number,f:number,scale:number,w:number,l:number,m:number)=>{
  if(t<0)return 0
  const a=Math.min(1,t/.0015)*Math.exp(-t*64),pad=Math.min(1,t/.004)*Math.exp(-t*32),nail=Math.min(1,t/.0008)*Math.exp(-t*245)
  return scale*(pad*(.35*l+.11*Math.sin(2*Math.PI*131*t)) + a*.10*(m-l) + nail*(.31*(w-m)+.20*Math.sin(2*Math.PI*f*t)))
 }
 const steps=Array.from({length:5},(_,i)=>render(.16,(t,w,l,m)=>tap(t,1650+i*137,1,w,l,m)+tap(t-.018-i*.003,2100-i*91,.64,w,l,m)))
 const landing=render(.22,(t,w,l,m)=>tap(t,1350,1.15,w,l,m)+tap(t-.026,1810,.94,w,l,m)+tap(t-.065,1550,.54,w,l,m))
 const sniffs=Array.from({length:4},(_,i)=>render(.17+i*.012,(t,w,low,mid)=>{
  const d=.17+i*.012,attack=Math.min(1,t/.026),release=Math.min(1,(d-t)/.055),inhalation=attack*release*(.55+.45*Math.sin(Math.PI*t/d))
  // Two soft bands simulate air through nostrils, avoiding a harsh whistle.
  return inhalation*(.41*(mid-low)+.14*(w-mid)+.26*low)*(.83+.17*Math.sin(2*Math.PI*(27+i*3)*t))
 }))
 const running=new Set<AudioBufferSourceNode>()
 function set(p:PannerNode,xyz:Point){
  if(p.positionX){const t=ctx.currentTime;[p.positionX,p.positionY,p.positionZ].forEach((param,i)=>param.setTargetAtTime(xyz[i],t,.018))}
  else p.setPosition(...xyz)
 }
 return {position(paw,head){if(ctx.state==='running'){set(paws,paw);set(nose,head)}},play(event){
  if(ctx.state!=='running')return
  const src=ctx.createBufferSource(),gain=ctx.createGain(),i=variant++
  src.buffer=event==='sniff'?sniffs[i%sniffs.length]:event==='land'?landing:steps[i%steps.length]
  src.playbackRate.value=.93+(i%5)*.033;gain.gain.value=event==='sniff'?.66:event==='land'?.72:.60+(i%4)*.045
  src.connect(gain).connect(event==='sniff'?nose:paws);running.add(src)
  src.onended=()=>{running.delete(src);src.disconnect();gain.disconnect()};src.start()
 },dispose(){for(const src of running){src.stop();src.disconnect()}paws.disconnect();nose.disconnect();dry.disconnect()}}
}
