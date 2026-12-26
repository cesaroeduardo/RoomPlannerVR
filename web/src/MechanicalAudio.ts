/** Procedural, non-musical room Foley. Each source has its own 3D position. */
export type MechanicalKind='door'|'blind'|'desk'|'ac'
type MovingSound={panner:PannerNode,gain:GainNode,loop:AudioBuffer,source:AudioBufferSourceNode|null,moving:boolean,stoppedAt:number,closing:boolean}
export type MechanicalAudio={motion:(kind:MechanicalKind,velocity:number,closed:boolean)=>void,position:(kind:MechanicalKind,point:[number,number,number])=>void,switchClick:(point:[number,number,number],on:boolean)=>void,airConditioner:(point:[number,number,number],on:boolean,beep?:boolean)=>void,dispose:()=>void}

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
 const motor=buffer(.75,(t,w,low)=>{const roll=Math.sin(Math.PI*t/.75)**.18;return roll*(.09*Math.sin(2*Math.PI*108*t+.13*Math.sin(2*Math.PI*7*t))+.05*Math.sin(2*Math.PI*216*t)+.025*Math.sin(2*Math.PI*324*t)+.18*low+.012*w)})
 const relayOn=buffer(.085,(t,w,low)=>envelope(t,.085,.001)*(.28*w+.33*low+.19*Math.sin(2*Math.PI*380*t)*Math.exp(-32*t)))
 const relayOff=buffer(.070,(t,w,low)=>envelope(t,.070,.001)*(.24*w+.29*low+.17*Math.sin(2*Math.PI*275*t)*Math.exp(-36*t)))
 const airLoop=buffer(2.3,(t,w,low)=>{const edge=Math.min(1,t/.055,(2.3-t)/.055);return edge*(.11*low+.012*w+.025*Math.sin(2*Math.PI*59*t)*(.80+.20*Math.sin(t*3)))})
 const acBeep=buffer(.20,(t,w,low)=>{const env=Math.min(1,t/.008,Math.max(0,(.20-t)/.045));return env*(.22*Math.sin(2*Math.PI*2250*t)+.025*Math.sin(2*Math.PI*4500*t))})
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
 const effects={door:make([.88,1.05,4.91],doorLoop),blind:make([.865,1.96,.04],blindLoop),desk:make([.38,.55,1.8],motor),ac:make([2.69,2.365,1.9],airLoop)}
 const switchEffect=make([1.114,1.225,4.90],relayOn)
 const hits=new Set<AudioBufferSourceNode>()
 function hit(s:MovingSound,b:AudioBuffer,volume:number){
  const src=ctx.createBufferSource(),g=ctx.createGain();src.buffer=b;g.gain.value=volume;src.connect(g).connect(s.panner);hits.add(src);src.onended=()=>{hits.delete(src);src.disconnect();g.disconnect()};src.start()
 }
 const place=(s:MovingSound,point:[number,number,number])=>{const p=s.panner;if(p.positionX){p.positionX.value=point[0];p.positionY.value=point[1];p.positionZ.value=point[2]}else p.setPosition(...point)}
 return {position(kind,point){place(effects[kind],point)},airConditioner(point,on,beep=true){
  if(ctx.state!=='running')return
  const s=effects.ac,t=ctx.currentTime;place(s,point)
  if(s.moving===on)return
  if(beep)hit(s,acBeep,.62)
  s.moving=on
  if(on){const src=ctx.createBufferSource();src.buffer=s.loop;src.loop=true;src.connect(s.gain);src.start();s.source=src;s.gain.gain.setTargetAtTime(.55,t,.18)}
  else{s.gain.gain.setTargetAtTime(0,t,.14);if(s.source){const src=s.source;s.source=null;src.stop(t+.65);src.onended=()=>src.disconnect()}}
 },switchClick(point,on){if(ctx.state!=='running')return;place(switchEffect,point);hit(switchEffect,on?relayOn:relayOff,.43)},motion(kind,velocity,closed){
  if(ctx.state!=='running')return
  const s=effects[kind],t=ctx.currentTime,moving=Math.abs(velocity)>.008
  if(moving){
   if(!s.source){const src=ctx.createBufferSource();src.buffer=s.loop;src.loop=true;src.connect(s.gain);src.start();s.source=src}
   if(!s.moving&&t-s.stoppedAt>.11&&kind==='door')hit(s,latch,.37)
   s.moving=true;if(kind==='door')s.closing=velocity<0;s.gain.gain.setTargetAtTime(Math.min(1,Math.abs(velocity)*(kind==='door'?.16:kind==='desk'?3.1:.70)),t,.035)
  }else if(s.moving){
   s.moving=false;s.stoppedAt=t;s.gain.gain.setTargetAtTime(0,t,.035)
   if(s.source){const src=s.source;s.source=null;src.stop(t+.19);src.onended=()=>src.disconnect()}
   if(kind==='blind')hit(s,slat,.20)
   if(kind==='desk')hit(s,relayOff,.20)
  }
  // Trigger the impact only when the actual hinge reaches the frame.
  if(kind==='door'&&!moving&&closed&&s.closing){s.closing=false;hit(s,close,.50)}
 },dispose(){
  for(const s of [...Object.values(effects),switchEffect]){s.source?.stop();s.source?.disconnect();s.panner.disconnect();s.gain.disconnect()}
  for(const src of hits){src.stop();src.disconnect()}
  dry.disconnect();wet.disconnect()
 }}
}
