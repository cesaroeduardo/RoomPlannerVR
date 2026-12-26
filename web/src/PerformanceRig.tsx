import {useEffect,useRef,useSyncExternalStore,type RefObject} from 'react'
import {useFrame,useThree} from '@react-three/fiber'
import type {Pose} from './geometry'
import {frameStats,adjustedDpr,limits,type FrameStats,type RenderMode} from './performanceModel'

let current:FrameStats={fps:0,refresh:60,dpr:1}
const subscribers=new Set<()=>void>()
const subscribe=(fn:()=>void)=>{subscribers.add(fn);return()=>subscribers.delete(fn)}
const snapshot=()=>current
function publish(stats:FrameStats){current=stats;subscribers.forEach(f=>f())}
export function PerformanceReadout(){
 const s=useSyncExternalStore(subscribe,snapshot,snapshot)
 return <p className="hint performance-readout">{s.fps?<> {s.fps} FPS medidos · resolução {Math.round(s.dpr*100)}% · {s.refresh===120?'meta 120 FPS':'meta adaptativa 60 FPS'}</>:'Medindo a fluidez do dispositivo…'}</p>
}
/** The render loop follows the browser's RAF (no app-side 60fps cap).
 * Change resolution only after sustained measurements, never per frame. */
export function AdaptivePerformance({mobile,mode,xr,enabled,onDpr}:{mobile:boolean,mode:RenderMode,xr:boolean,enabled:boolean,onDpr:(n:number)=>void}){
 const {setDpr,viewport}=useThree(),samples=useRef<number[]>([]),elapsed=useRef(0),good=useRef(0),refresh=useRef(60)
 const dpr=useRef(viewport.dpr)
 useEffect(()=>{
  if(!enabled||xr)return
  samples.current=[];elapsed.current=0;good.current=0;refresh.current=60
  dpr.current=limits(mobile,mode).start;setDpr(dpr.current);onDpr(dpr.current)
  return()=>{samples.current=[]}
 },[mode,mobile,xr,enabled,setDpr,onDpr])
 useFrame((_,dt)=>{
  if(!enabled||xr||document.hidden||dt<=0||dt>2)return
  elapsed.current+=dt;samples.current.push(dt)
  if(elapsed.current<1.2)return
  const {fps,refresh:detected}=frameStats(samples.current);samples.current=[];elapsed.current=0
  if(detected===120)refresh.current=120
  good.current=fps>=(mode==='quality'?35:refresh.current*.97)?good.current+1:0
  // On a slower/browser-capped device, improve stable 60fps instead of chasing impossible 120.
  const next=adjustedDpr(dpr.current,fps,refresh.current,good.current,mobile,mode)
  if(next!==dpr.current){dpr.current=next;setDpr(next);onDpr(next);good.current=0}
  publish({fps,refresh:refresh.current,dpr:dpr.current})
 })
 return null
}
/** Keep fixed-world shadow maps cached while only the camera is moving.
 * Invalidate on real geometry/light changes, and throttle animation updates. */
export function ShadowScheduler({signature,door,dogInside,mobile,seat,seated,enabled}:{signature:string,door:boolean,dogInside:boolean,mobile:boolean,seat:RefObject<Pose>,seated:boolean,enabled:boolean}){
 const {gl}=useThree(),until=useRef(0),last=useRef(-Infinity),chair=useRef<Pose|null>(null),previousDoor=useRef(door)
 useEffect(()=>{
  if(!enabled)return
  const original=gl.shadowMap.autoUpdate
  gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=true
  return()=>{gl.shadowMap.autoUpdate=original;gl.shadowMap.needsUpdate=true}
 },[gl,enabled])
 useEffect(()=>{
  if(!enabled)return
  const now=performance.now(),changed=door!==previousDoor.current;previousDoor.current=door
  // Includes blind settling and cabinet doors; Poco walks and returns independently.
  const duration=changed?(door?16500:10500):dogInside?1800:1500
  until.current=Math.max(until.current,now+duration)
 },[signature,door,dogInside,enabled])
 useFrame(()=>{
  if(!enabled)return
  const now=performance.now(),p=seat.current
  if(seated&&p){const q=chair.current;if(!q||Math.hypot(p.x-q.x,p.z-q.z)>.008||Math.abs(p.rotation-q.rotation)>.8){chair.current={...p};until.current=Math.max(until.current,now+180)}}
  if(now>until.current||now-last.current<(mobile?50:32))return
  last.current=now;gl.shadowMap.needsUpdate=true
 })
 return null
}
