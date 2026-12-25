import {useLayoutEffect,useRef,type ReactNode} from 'react'
import {useFrame} from '@react-three/fiber'
import type {Group} from 'three'
import type {Vec} from './geometry'
import {hingeAngle,hingeDuration} from './doorMotion'

/** Keeps the pivot on the physical hinge and integrates motion in seconds,
 * independently of frame rate. A reversal begins at the current angle. */
export default function HingedDoor({position,angle,seconds=.48,delay=0,children,name}:{position:Vec,angle:number,seconds?:number,delay?:number,children:ReactNode,name:string}){
 const ref=useRef<Group>(null)
 const initialAngle=useRef(angle)
 const motion=useRef({from:angle,to:angle,elapsed:0,duration:0,delay:0})
 useLayoutEffect(()=>{
  const g=ref.current
  if(!g)return
  const from=g.rotation.y
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){g.rotation.y=angle;motion.current={from:angle,to:angle,elapsed:0,duration:0,delay:0};return}
  motion.current={from,to:angle,elapsed:0,duration:hingeDuration(from,angle,seconds),delay}
 },[angle,seconds,delay])
 useFrame((_,dt)=>{
  const m=motion.current
  if(!ref.current||m.from===m.to||m.elapsed>=m.duration+m.delay)return
  m.elapsed+=Math.min(dt,.1)
  ref.current.rotation.y=hingeAngle(m.from,m.to,m.elapsed,m.duration,m.delay)
 })
 return <group ref={ref} name={name} position={position} rotation={[0,initialAngle.current,0]}>{children}</group>
}
