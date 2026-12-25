import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useFrame} from '@react-three/fiber'
import {useProgress} from '@react-three/drei'

type ReadyProps={onReady:(ready:boolean)=>void}

/** Suspense fires this whenever a new scene's resources are still loading. */
export function ScenePending({onReady}:ReadyProps){
 useLayoutEffect(()=>onReady(false),[onReady])
 return null
}

/** R3F frame callbacks precede WebGL draw; wait for the following browser paint. */
export function SceneRendered({onReady}:ReadyProps){
 const scheduled=useRef(false),frame=useRef(0),paint=useRef(0)
 useLayoutEffect(()=>{
  scheduled.current=false
  return()=>{cancelAnimationFrame(frame.current);cancelAnimationFrame(paint.current)}
 },[onReady])
 useFrame(()=>{
  if(scheduled.current)return
  scheduled.current=true
  frame.current=requestAnimationFrame(()=>{paint.current=requestAnimationFrame(()=>onReady(true))})
 })
 return null
}

/** This stays outside the WebGL canvas so even initial shader compilation has a loading state. */
export function SceneLoading(){
 const {active,loaded,total}=useProgress()
 const known=total>0
 const target=known?Math.min(95,Math.max(0,Math.round(loaded/total*95))):0
 const [percent,setPercent]=useState(0)
 // Smooth actual asset completion over several ticks; later-discovered assets cannot pull the bar backwards.
 useEffect(()=>{
  if(!known||percent>=target)return
  const timer=window.setTimeout(()=>setPercent(p=>Math.min(target,p+Math.max(1,Math.ceil((target-p)*.14)))),65)
  return()=>window.clearTimeout(timer)
 },[known,percent,target])
 const message=known&&!active?'Renderizando ambiente…':'Carregando ambiente 3D…'
 return <div className="scene-loading" role="status" aria-live="polite">
  <div className="scene-loading-inner">
   <div className="scene-loading-label"><span>{message}</span>{known&&<span className="scene-loading-percent">{percent}%</span>}</div>
   <div className="scene-loading-track" role="progressbar" aria-label="Carregamento do ambiente 3D" aria-valuemin={0} aria-valuemax={100} aria-valuenow={known?percent:undefined}>
    <div className={known?'scene-loading-fill':'scene-loading-fill indeterminate'} style={known?{width:percent+'%'}:undefined}/><div className="scene-loading-shimmer" aria-hidden="true"/>
   </div>
  </div>
 </div>
}
