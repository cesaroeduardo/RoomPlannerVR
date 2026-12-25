import {useMemo,useRef} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import type {Pose,Vec} from './geometry'

const fawn='#c5a98a',tan='#d3ab80',nose='#665047'
function Coat({position,size,pattern=false,color=fawn}:{position:Vec,size:Vec,pattern?:boolean,color?:string}){
 const geometry=useMemo(()=>{
  const g=new THREE.SphereGeometry(1,32,24),p=g.attributes.position
  if(pattern){
   const colors=new Float32Array(p.count*3),base=new THREE.Color(fawn),dapple=new THREE.Color('#9e8877'),light=new THREE.Color('#dfc5a9')
   const spots=[[.72,.50,-.40],[-.85,.25,.18],[.71,-.15,.66],[-.32,.91,.29],[.14,.68,-.79],[-.78,-.23,-.62],[.19,-.83,.43]]
   for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);let d=10;for(const [a,b,c] of spots){d=Math.min(d,Math.hypot((x-a)*1.05,(y-b)*1.15,(z-c)*.8))}const edge=.40+.055*Math.sin(x*29+z*16)*Math.cos(y*21);const mix=1-THREE.MathUtils.smoothstep(d,edge-.03,edge+.035);const c=base.clone().lerp(light,Math.max(0,-y)*.20).lerp(dapple,mix);colors.set([c.r,c.g,c.b],3*i)}
   g.setAttribute('color',new THREE.BufferAttribute(colors,3))
  }return g
 },[pattern])
 return <mesh position={position} scale={size} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={pattern?'#ffffff':color} vertexColors={pattern} roughness={.88}/></mesh>
}
type Waypoint={t:number,p:Vec}
const front=(p:Pose,d:number,y=0):Vec=>[p.x+Math.sin(p.rotation*Math.PI/180)*d,y,p.z+Math.cos(p.rotation*Math.PI/180)*d]
function route(sofa:Pose,before:boolean):Waypoint[]{
 const edge=before?.42:.56,seat=before?.445:.44
 const corner=before?-.29:-.58,a=sofa.rotation*Math.PI/180
 const shift=(p:Vec):Vec=>[p[0]+Math.cos(a)*corner,p[1],p[2]-Math.sin(a)*corner]
 const close=shift(front(sofa,edge)),on=shift(front(sofa,.045,seat))
 return [{t:0,p:[.49,0,5.18]},{t:1.5,p:[.49,0,4.42]},{t:3.0,p:[.94,0,3.57]},{t:4.5,p:[1.38,0,2.94]},{t:6,p:close},{t:6.65,p:on},{t:9.5,p:on},{t:10.15,p:close},{t:11.8,p:[1.38,0,2.94]},{t:13.1,p:[.94,0,3.57]},{t:14.5,p:[.49,0,4.42]},{t:16,p:[.49,0,5.18]}]
}
function sample(points:Waypoint[],t:number){
 let i=points.findIndex(v=>v.t>=t);if(i<=0)i=1
 const a=points[i-1],b=points[i],u=THREE.MathUtils.clamp((t-a.t)/(b.t-a.t),0,1)
 const jump=a.p[1]!==b.p[1],rest=a.p===b.p
 let p:THREE.Vector3;let dx=b.p[0]-a.p[0],dz=b.p[2]-a.p[2]
 if(jump){const ease=u*u*(3-2*u);p=new THREE.Vector3(...a.p).lerp(new THREE.Vector3(...b.p),ease);p.y+=Math.sin(Math.PI*u)*.16}
 else if(rest)p=new THREE.Vector3(...a.p)
 else {const prev=points[Math.max(0,i-2)],next=points[Math.min(points.length-1,i+1)],A=new THREE.Vector3(...a.p),B=new THREE.Vector3(...b.p),P=new THREE.Vector3(...prev.p),N=new THREE.Vector3(...next.p),m0=prev.p[1]===a.p[1]?B.clone().sub(P).multiplyScalar(.40):B.clone().sub(A).multiplyScalar(.30),m1=next.p[1]===b.p[1]?N.clone().sub(A).multiplyScalar(.40):B.clone().sub(A).multiplyScalar(.30),u2=u*u,u3=u2*u
  p=A.clone().multiplyScalar(2*u3-3*u2+1).addScaledVector(m0,u3-2*u2+u).addScaledVector(B,-2*u3+3*u2).addScaledVector(m1,u3-u2);let tang=A.clone().multiplyScalar(6*u2-6*u).addScaledVector(m0,3*u2-4*u+1).addScaledVector(B,-6*u2+6*u).addScaledVector(m1,3*u2-2*u);dx=tang.x;dz=tang.z}
 return {p,dx,dz,jump,rest,u}

}
export default function OfficeDog({requested,sofa,desk,before,onOccupied}:{requested:boolean,sofa:Pose,desk:Pose,before:boolean,onOccupied:(v:boolean)=>void}){
 const root=useRef<THREE.Group>(null),body=useRef<THREE.Group>(null),lying=useRef(0),legs=useRef<(THREE.Group|null)[]>([]),tail=useRef<THREE.Group>(null),head=useRef<THREE.Group>(null)
 const state=useRef({active:false,t:0,delay:.72,dir:1,points:route(sofa,before)})
 const tailGeo=useMemo(()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.02,-.045),new THREE.Vector3(0,.066,-.095),new THREE.Vector3(0,.10,-.135)]),14,.012,8,false),[])
 useFrame((_,dt)=>{
  const q=state.current,g=root.current;if(!g)return;dt=Math.min(dt,.08)
  if(!q.active){g.visible=false;if(!requested){q.delay=.72;return}q.delay-=dt;if(q.delay>0)return;q.active=true;q.t=0;q.dir=1;q.points=route(sofa,before);onOccupied(true)}
  if(!requested){if(q.t>=6.65&&q.t<9.5)q.t=9.5;q.dir=q.t<6.65?-1:1}
  else q.dir=1
  // Stay on the sofa indefinitely while the door remains open.
  if(requested&&q.t<9.5)q.t=Math.min(8.7,q.t+dt)
  else q.t+=dt*q.dir*(requested?1:1.7)
  if(q.t<=0&&q.dir<0||q.t>=16){q.active=false;q.delay=.72;g.visible=false;onOccupied(false);return}
  const v=sample(q.points,q.t),walk=Math.hypot(v.dx,v.dz)>.01
  g.visible=true;g.position.copy(v.p);if(walk&&!v.jump)g.position.y+=Math.abs(Math.sin(q.t*15))*.012;g.rotation.x=THREE.MathUtils.lerp(g.rotation.x,v.jump?Math.sin(Math.PI*v.u)*-.18:0,Math.min(1,dt*12))
  if(walk||v.rest){const angle=v.rest?Math.atan2(desk.x-v.p.x,desk.z-v.p.z):Math.atan2(v.dx*q.dir,v.dz*q.dir),diff=Math.atan2(Math.sin(angle-g.rotation.y),Math.cos(angle-g.rotation.y));if(q.t<.1)g.rotation.y=angle;else g.rotation.y+=diff*Math.min(1,dt*(v.rest?5:12))}
  lying.current=THREE.MathUtils.lerp(lying.current,v.rest?1:0,Math.min(1,dt*6));const lie=lying.current
  if(body.current)body.current.position.y=-.075*lie
  for(let i=0;i<4;i++){const leg=legs.current[i];if(!leg)continue;const phase=q.t*15+(i===0||i===3?0:Math.PI),angle=v.jump?-.65*Math.sin(Math.PI*v.u):walk?Math.sin(phase)*.48:0;leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,angle*(1-lie)+(i%2===0?-1.15:1.1)*lie,Math.min(1,dt*20));leg.position.y=.145-.075*lie+(walk&&!v.jump?Math.max(0,Math.sin(phase))*.022:0)}
  if(tail.current){tail.current.rotation.y=Math.sin(q.t*17)*.32*(1-lie);tail.current.position.y=.175-.075*lie}
  if(head.current)head.current.rotation.x=walk?Math.sin(q.t*15)*.035:-.09
 })
 return <group ref={root} visible={false} name="isabella-dapple-dachshund">
 <group ref={body}>
 <Coat position={[0,.165,-.035]} size={[.080,.083,.222]} pattern/>
 <Coat position={[0,.155,.145]} size={[.083,.088,.112]} pattern/>
 <Coat position={[0,.142,-.185]} size={[.078,.074,.085]} pattern/>
 <Coat position={[0,.204,.205]} size={[.063,.082,.09]} color={tan}/>
 <group ref={head} position={[0,.249,.253]}>
 <Coat position={[0,0,0]} size={[.065,.066,.088]} pattern/>
 <Coat position={[0,-.029,.082]} size={[.043,.041,.079]} color={tan}/>
 <Coat position={[0,-.023,.148]} size={[.028,.024,.019]} color={nose}/>
 {[-1,1].map(side=><group key={side}>
 <Coat position={[side*.052,.005,.046]} size={[.012,.012,.013]} color="#322927"/>
 <Coat position={[side*.055,.010,.051]} size={[.003,.003,.003]} color="#f5ecde"/>
 <group position={[side*.055,-.008,-.020]} rotation={[.20,0,side*.09]}><Coat position={[side*.007,-.058,.01]} size={[.022,.082,.047]} color="#a88b72"/><Coat position={[side*.013,-.071,.012]} size={[.015,.060,.033]} color="#cfb39a"/></group>
 </group>)}
 </group>
 </group>
 {[-1,1].flatMap((side,i)=>[.142,-.165].map((z,j)=><group key={side+':'+z} ref={e=>{legs.current[i*2+j]=e}} position={[side*.052,.145,z]}>
 <Coat position={[0,-.045,0]} size={[.034,.061,.035]} color={tan}/>
 <Coat position={[0,-.104,.010]} size={[.031,.035,.039]} color={tan}/>
 </group>))}
 <group ref={tail} position={[0,.175,-.24]}><mesh geometry={tailGeo} castShadow><meshStandardMaterial color="#af977c" roughness={.85}/></mesh></group>
 </group>
}
