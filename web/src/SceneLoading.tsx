import {useEffect,useLayoutEffect,useRef,useState} from 'react'
import {useFrame} from '@react-three/fiber'
import {useProgress} from '@react-three/drei'

export type LoadStage='floor'|'furniture'|'walls'|'detail'|'raytrace'|'ready'
const info:Record<LoadStage,{from:number,to:number,label:string}>={
 floor:{from:0,to:20,label:'Carregando piso…'},
 furniture:{from:20,to:65,label:'Montando móveis…'},
 walls:{from:65,to:86,label:'Montando paredes e teto…'},
 detail:{from:86,to:94,label:'Refinando texturas e iluminação…'},
 raytrace:{from:94,to:99,label:'Calculando ray tracing…'},
 ready:{from:100,to:100,label:'Pronto'}
}
type ReadyProps={onReady:(ready:boolean)=>void}
export function ScenePending({onReady}:ReadyProps){useLayoutEffect(()=>onReady(false),[onReady]);return null}
/** Only advance once the current suspense boundary has committed and painted. */
export function StagePainted({id,onPaint}:{id:string,onPaint:()=>void}){
 const scheduled=useRef(false),frame=useRef(0),paint=useRef(0),callback=useRef(onPaint);callback.current=onPaint
 useLayoutEffect(()=>{scheduled.current=false;return()=>{cancelAnimationFrame(frame.current);cancelAnimationFrame(paint.current)}},[id])
 useFrame(()=>{if(scheduled.current)return;scheduled.current=true;frame.current=requestAnimationFrame(()=>{paint.current=requestAnimationFrame(()=>callback.current())})})
 return null
}
export function SceneLoading({stage,furnitureProgress,rayProgress}:{stage:LoadStage,furnitureProgress:number,rayProgress:number}){
 const {loaded,total}=useProgress(),{from,to,label}=info[stage]
 const target=stage==='ready'?100:stage==='furniture'?from+(to-from)*furnitureProgress:stage==='raytrace'?from+(to-from)*Math.max(0,Math.min(1,rayProgress)):Math.min(to-1,Math.max(from,from+(to-from)*Math.min(.95,total?loaded/total:0)))
 const [percent,setPercent]=useState(0),displayed=stage==='ready'?100:Math.round(percent)
 // Real stage boundaries drive percentages; smooth changes without moving backwards.
 useEffect(()=>{const timer=window.setTimeout(()=>setPercent(p=>Math.min(100,Math.max(p,Math.min(target,p+Math.max(1,Math.ceil((target-p)*.16)))))),65);return()=>window.clearTimeout(timer)},[percent,target])
 return <div className={"scene-loading"+(stage==='ready'?' loading-complete':'')} role="status" aria-live="polite" data-stage={stage}>
  <div className="scene-loading-inner">
   <div className="scene-loading-label"><span>{label}</span><span className="scene-loading-percent">{displayed}%</span></div>
   <div className="scene-loading-track" role="progressbar" aria-label="Carregamento do ambiente 3D" aria-valuemin={0} aria-valuemax={100} aria-valuenow={displayed}>
    <div className="scene-loading-fill" style={{width:displayed+'%'}}/><div className="scene-loading-shimmer" aria-hidden="true"/>
   </div>
  </div>
 </div>
}
