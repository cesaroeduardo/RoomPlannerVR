/** First-order image sources for the actual dimensions of the office.
 * Direct sound remains HRTF; reflected paths have a small delay,
 * directional attenuation and frequency absorption. */
export type AcousticPoint=[number,number,number]
type Reflection={image:AcousticPoint,delay:number,gain:number}
const distance=(a:AcousticPoint,b:AcousticPoint)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function reflectionPaths(source:AcousticPoint,listener:AcousticPoint):Reflection[]{
 const [x,y,z]=source,images:AcousticPoint[]=[[-x,y,z],[5.6-x,y,z],[x,-y,z],[x,5.072-y,z],[x,y,-z],[x,y,9.84-z]],absorption=[.055,.055,.075,.045,.045,.05]
 const direct=distance(source,listener)
 return images.map((image,i)=>({image,delay:Math.max(.001,(distance(image,listener)-direct)/343),gain:absorption[i]}))
}
export function createRoomReflections(ctx:AudioContext,source:AudioNode,destination:AudioNode){
 const paths=Array.from({length:6},()=>{
  const d=ctx.createDelay(.12),f=ctx.createBiquadFilter(),gain=ctx.createGain(),p=ctx.createPanner()
  d.delayTime.value=.01;f.type='lowpass';f.frequency.value=3100;f.Q.value=.45;gain.gain.value=0
  p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=.65;p.rolloffFactor=.8;p.maxDistance=15
  source.connect(d).connect(f).connect(gain).connect(p).connect(destination)
  return {d,f,gain,p}
 })
 let last:AcousticPoint|null=null,previous:AcousticPoint|null=null
 return {update(src:AcousticPoint,listener:AcousticPoint){
  if(last&&previous&&distance(last,src)<.025&&distance(previous,listener)<.025)return
  last=[...src];previous=[...listener];const t=ctx.currentTime
  reflectionPaths(src,listener).forEach((r,i)=>{
   const {d,gain,p}=paths[i];d.delayTime.setTargetAtTime(r.delay,t,.055);gain.gain.setTargetAtTime(r.gain,t,.04)
   if(p.positionX){p.positionX.setTargetAtTime(r.image[0],t,.055);p.positionY.setTargetAtTime(r.image[1],t,.055);p.positionZ.setTargetAtTime(r.image[2],t,.055)}else p.setPosition(...r.image)
  })
 },dispose(){for(const {d,f,gain,p} of paths){source.disconnect(d);d.disconnect();f.disconnect();gain.disconnect();p.disconnect()}}}
}
