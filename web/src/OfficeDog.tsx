import {useMemo,useRef,type RefObject} from 'react'
import {useFrame} from '@react-three/fiber'
import * as THREE from 'three'
import type {Pose,Vec} from './geometry'
import type {SpatialAudioGraph} from './SpatialAudio'
import {dogFoleyEvents,sniffDip} from './dogFoley'
import {DOG_TIME as T,JUMP_APPROACH,REST_FRONT_DISTANCE,dogLeap,dogCirclePose,dogSettle,CORRIDOR_ENTER,CORRIDOR_EXIT} from './dogMotion'

// Poco: muted cream/isabella merle, medium brown-taupe patches, tan points,
// pale blue-grey eyes, brown-pink nose and soft hanging ears.
const fawn='#c4b5a2',tan='#c39b75',nose='#9b786e'
const fract=(n:number)=>n-Math.floor(n)
const hash=(x:number,y:number,z:number,seed:number)=>fract(Math.sin(x*127.1+y*311.7+z*74.7+seed*19.7)*43758.5453)
function noise(x:number,y:number,z:number,seed:number){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=(v:number)=>v*v*(3-2*v),u=f(x-X),v=f(y-Y),w=f(z-Z),m=THREE.MathUtils.lerp;return m(m(m(hash(X,Y,Z,seed),hash(X+1,Y,Z,seed),u),m(hash(X,Y+1,Z,seed),hash(X+1,Y+1,Z,seed),u),v),m(m(hash(X,Y,Z+1,seed),hash(X+1,Y,Z+1,seed),u),m(hash(X,Y+1,Z+1,seed),hash(X+1,Y+1,Z+1,seed),u),v),w)}
function coatColors(g:THREE.BufferGeometry,baseColor:string,seed:number,head=false,realUnits=false){
 const p=g.attributes.position,colors=new Float32Array(p.count*3),base=new THREE.Color(baseColor),patch=new THREE.Color('#87786d'),fleck=new THREE.Color('#dbccba'),point=new THREE.Color(tan),browColor=new THREE.Color('#987050'),scale=realUnits?30:3.6
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=x*scale,v=y*scale,w=z*scale
  const n=.64*noise(u,v,w,seed)+.23*noise(u*2.8+5,v*2.8,w*2.8,seed)+.13*noise(u*7,v*7+2,w*7,seed),island=THREE.MathUtils.smoothstep(n,.46,.61),mottle=noise(u*9,v*9,w*9,seed)
  const c=base.clone().lerp(patch,island*(head?.66:.92)).lerp(fleck,THREE.MathUtils.smoothstep(mottle,.58,.86)*.27)
  if(head){c.lerp(point,THREE.MathUtils.smoothstep(z,.035,.135)*.65)
   // Tan points over the eyes are pigmentation on the coat, not geometry.
   const brow=Math.exp(-(((Math.abs(x)-.043)/.015)**2+((y-.037)/.012)**2+((z-.036)/.026)**2))
   c.lerp(browColor,brow*.72)
  }
  colors.set([c.r,c.g,c.b],i*3)
 }g.setAttribute('color',new THREE.BufferAttribute(colors,3));return g
}
function Coat({position,size,pattern=false,color=fawn,seed=4}:{position:Vec,size:Vec,pattern?:boolean,color?:string,seed?:number}){
 const geometry=useMemo(()=>{const g=new THREE.SphereGeometry(1,48,32);return pattern?coatColors(g,color,seed):g},[pattern,color,seed])
 return <mesh position={position} scale={size} geometry={geometry} castShadow receiveShadow><meshStandardMaterial color={pattern?'#ffffff':color} vertexColors={pattern} roughness={.83}/></mesh>
}
type Section=[number,number,number,number] // z, center y, horizontal radius, vertical radius
// Bend the longitudinal spine into a C, preserving the original skin and coat.
function blendCurl(x:number,z:number,amount:number){
 // A continuous constant-length arc, rather than blending two meshes linearly.
 // Enough clearance between the rib cage and the inner curve avoids pinching.
 if(Math.abs(amount)<.0001)return {x,z,angle:0}
 const radius=.182/amount,theta=z/radius
 return {x:radius*(1-Math.cos(theta))+x*Math.cos(theta)-.050*amount,z:radius*Math.sin(theta)-x*Math.sin(theta),angle:theta}
}
function Skin({sections,position=[0,0,0],head=false,color=fawn,seed=3,flex}:{sections:Section[],position?:Vec,head?:boolean,color?:string,seed?:number,flex?:RefObject<number>}){
 const mesh=useRef<THREE.Mesh>(null)
 const geometry=useMemo(()=>{const vertices:number[]=[],indices:number[]=[],rows=84,sides=42
  const cat=(a:number,b:number,c:number,d:number,t:number)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
  for(let j=0;j<=rows;j++){const f=j/rows*(sections.length-1),i=Math.min(sections.length-2,Math.floor(f)),t=f-i;const sec=sections[i],next=sections[i+1],prev=sections[Math.max(0,i-1)],after=sections[Math.min(sections.length-1,i+2)];const q=sec.map((v,k)=>cat(prev[k],v,next[k],after[k],t));for(let k=0;k<=sides;k++){const a=k/sides*Math.PI*2;vertices.push(Math.max(.001,q[2])*Math.cos(a),q[1]+Math.max(.001,q[3])*Math.sin(a),q[0]);if(j<rows&&k<sides){const n=j*(sides+1)+k,m=n+sides+1;indices.push(n,n+1,m,n+1,m+1,m)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();coatColors(g,color,seed,head,true)
  return g
 },[sections,head,color,seed,flex])
 const initial=useMemo(()=>Float32Array.from(geometry.attributes.position.array),[geometry]),last=useRef(-1)
 useFrame(()=>{if(!flex||Math.abs(flex.current-last.current)<.007)return;last.current=flex.current;const p=geometry.attributes.position;for(let i=0;i<p.count;i++){const j=i*3,q=blendCurl(initial[j],initial[j+2],flex.current);p.setXYZ(i,q.x,initial[j+1],q.z)}p.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()})
 return <mesh ref={mesh} position={position} geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.82}/></mesh>
}
function LegMesh({front,seed}:{front:boolean,seed:number}){
 // One continuous anatomical leg with a tapering wrist/ankle and a flattened paw.
 const geometry=useMemo(()=>{const sec=[ [ .019,0,.014,.018],[.006,0,.028,.030],[-.035,-.004,.026,.027],[-.073,.002,.017,.018],[-.100,.016,.022,.030],[-.119,.025,.024,.032],[-.132,.024,.004,.006] ],rows=42,sides=28,verts:number[]=[],indices:number[]=[]
  const cat=(a:number,b:number,c:number,d:number,t:number)=>.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t)
  for(let j=0;j<=rows;j++){const f=j/rows*(sec.length-1),i=Math.min(sec.length-2,Math.floor(f)),t=f-i,prev=sec[Math.max(0,i-1)],a=sec[i],b=sec[i+1],next=sec[Math.min(sec.length-1,i+2)],v=a.map((n,k)=>cat(prev[k],n,b[k],next[k],t));for(let k=0;k<=sides;k++){const angle=k/sides*Math.PI*2,scale=front?1:.84;verts.push(Math.cos(angle)*Math.max(.001,v[2])*scale,v[0],v[1]+Math.sin(angle)*Math.max(.001,v[3])*scale);if(j<rows&&k<sides){const n=j*(sides+1)+k,m=n+sides+1;indices.push(n,n+1,m,n+1,m+1)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();coatColors(g,'#b49e88',seed,false,true)
  const p=g.attributes.position,c=g.attributes.color,base=new THREE.Color(),brown=new THREE.Color('#9b6e4c')
  for(let i=0;i<p.count;i++){base.fromBufferAttribute(c,i).lerp(brown,THREE.MathUtils.smoothstep(-p.getY(i),.014,.086)*.93);c.setXYZ(i,base.r,base.g,base.b)}return g
 },[front,seed])
 return <group><mesh geometry={geometry} castShadow receiveShadow><meshStandardMaterial vertexColors roughness={.88}/></mesh>{[-.014,0,.014].map(x=><Coat key={x} position={[x*(front?1:.84),-.119,.052]} size={[.0022,.0024,.005]} color="#51423d"/>)}</group>
}
const torso:Section[]=[[-.272,.155,.006,.006],[-.238,.150,.045,.052],[-.184,.154,.060,.064],[-.09,.155,.070,.063],[.027,.166,.077,.071],[.128,.174,.087,.094],[.194,.193,.071,.083],[.238,.216,.057,.062],[.273,.246,.033,.035],[.281,.247,.003,.003]]
const skull:Section[]=[[-.075,.005,.004,.004],[-.056,.013,.044,.054],[-.015,.012,.061,.066],[.025,-.002,.052,.053],[.058,-.021,.044,.035],[.076,-.028,.036,.028],[.106,-.031,.028,.024],[.119,-.030,.020,.018],[.124,-.03,.003,.003]]
type Waypoint={t:number,p:Vec}
const front=(p:Pose,d:number,y=0):Vec=>[p.x+Math.sin(p.rotation*Math.PI/180)*d,y,p.z+Math.cos(p.rotation*Math.PI/180)*d]
function route(sofa:Pose,before:boolean):Waypoint[]{
 const seat=before?.455:.44,corner=before?-.46:-.58,a=sofa.rotation*Math.PI/180
 const shift=(p:Vec):Vec=>[p[0]+Math.cos(a)*corner,p[1],p[2]-Math.sin(a)*corner]
 const close=shift(front(sofa,JUMP_APPROACH)),on=shift(front(sofa,REST_FRONT_DISTANCE,seat))
 const first:Waypoint[]=[...CORRIDOR_ENTER.map(v=>({t:v.t,p:[...v.p] as Vec})),{t:1.5,p:[.49,0,4.42]},{t:3.0,p:before?[.68,0,3.82]:[.94,0,3.57]},{t:4.5,p:before?[.72,0,3.05]:[1.38,0,2.94]}]
 if(before)first.push({t:5.3,p:[.74,0,4.02]})
 return [...first,{t:T.prep,p:close},{t:T.takeoff,p:close},{t:T.land,p:on},{t:T.circles,p:on},{t:T.exit,p:on},{t:T.exitLand,p:close},{t:14.7,p:before?[.74,0,4.02]:[1.38,0,2.94]},{t:16.2,p:before?[.68,0,3.82]:[.94,0,3.57]},{t:17.6,p:[.49,0,4.42]},...CORRIDOR_EXIT.map(v=>({t:v.t,p:[...v.p] as Vec}))]
}
function sample(points:Waypoint[],t:number,arrivalYaw:number,restYaw:number){
 let i=points.findIndex(v=>v.t>=t);if(i<=0)i=1
 const a=points[i-1],b=points[i],u=THREE.MathUtils.clamp((t-a.t)/(b.t-a.t),0,1)
 const jump=a.p[1]!==b.p[1],paused=a.p===b.p,prep=t>=T.prep&&t<T.takeoff,circle=t>=T.land&&t<T.circles,rest=t>=T.circles&&t<=T.exit
 let p:THREE.Vector3;let dx=b.p[0]-a.p[0],dz=b.p[2]-a.p[2],spin=0,circleYaw=arrivalYaw,gait=1
 if(jump){const j=dogLeap(u,a.p[1],b.p[1]);p=new THREE.Vector3(...a.p).lerp(new THREE.Vector3(...b.p),j.travel);p.y=j.y}
 else if(circle){const v=dogCirclePose((t-T.land)/(T.circles-T.land),arrivalYaw,restYaw);p=new THREE.Vector3(...a.p);p.x+=v.x;p.z+=v.z;spin=v.angle;circleYaw=v.yaw;gait=v.gait}
 else if(paused)p=new THREE.Vector3(...a.p)
 else {const prev=points[Math.max(0,i-2)],next=points[Math.min(points.length-1,i+1)],A=new THREE.Vector3(...a.p),B=new THREE.Vector3(...b.p),P=new THREE.Vector3(...prev.p),N=new THREE.Vector3(...next.p),m0=prev.p[1]===a.p[1]?B.clone().sub(P).multiplyScalar(.40):B.clone().sub(A).multiplyScalar(.30),m1=next.p[1]===b.p[1]?N.clone().sub(A).multiplyScalar(.40):B.clone().sub(A).multiplyScalar(.30),u2=u*u,u3=u2*u
  p=A.clone().multiplyScalar(2*u3-3*u2+1).addScaledVector(m0,u3-2*u2+u).addScaledVector(B,-2*u3+3*u2).addScaledVector(m1,u3-u2);let tang=A.clone().multiplyScalar(6*u2-6*u).addScaledVector(m0,3*u2-4*u+1).addScaledVector(B,-6*u2+6*u).addScaledVector(m1,3*u2-2*u);dx=tang.x;dz=tang.z}
 return {p,dx,dz,jump,rest,prep,circle,spin,circleYaw,gait,u}

}
export default function OfficeDog({requested,sofa,desk,before,onOccupied,audio}:{requested:boolean,sofa:Pose,desk:Pose,before:boolean,onOccupied:(v:boolean)=>void,audio:RefObject<SpatialAudioGraph|null>}){
 const root=useRef<THREE.Group>(null),body=useRef<THREE.Group>(null),lying=useRef(0),shapeFlex=useRef(0),legs=useRef<(THREE.Group|null)[]>([]),tail=useRef<THREE.Group>(null),head=useRef<THREE.Group>(null),collar=useRef<THREE.Mesh>(null),eyes=useRef<(THREE.Group|null)[]>([])
 const previousFoley=useRef(Number.NaN)
 const state=useRef({active:false,t:0,delay:.72,dir:1,exitPause:0,routeKey:'',points:route(sofa,before)})
 const tailGeo=useMemo(()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,0),new THREE.Vector3(0,.02,-.045),new THREE.Vector3(.012,.062,-.102),new THREE.Vector3(.030,.092,-.178)]),14,.012,8,false),[])
 useFrame((_,dt)=>{
  const q=state.current,g=root.current;if(!g)return;dt=Math.min(dt,.08)
  const routeKey=[before,sofa.x,sofa.z,sofa.rotation].join(':')
  const changed=q.routeKey!==routeKey
  if(changed){q.routeKey=routeKey;q.points=route(sofa,before);if(q.active&&requested&&q.t>=T.land&&q.t<T.exit)q.t=T.hold}
  if(q.active&&requested&&!changed&&q.t===T.hold&&lying.current>.998&&shapeFlex.current>.998)return
  if(!q.active){previousFoley.current=Number.NaN;g.visible=false;if(!requested){q.delay=.72;return}q.delay-=dt;if(q.delay>0)return;q.active=true;q.t=T.start;q.dir=1;q.exitPause=0;q.points=route(sofa,before);onOccupied(true)}
  if(!requested){
   // Uncurl and lift the head before jumping down, rather than sliding off the sofa.
   if(q.t>=T.land&&q.t<T.exit){q.t=T.exit;q.exitPause=.85;q.dir=1}
   q.dir=q.t<T.takeoff?-1:1
  }
  else {q.dir=1;if(q.exitPause>0){q.exitPause=0;q.t=T.hold}}
  // Stay on the sofa indefinitely while the door remains open.
  if(q.exitPause>0)q.exitPause=Math.max(0,q.exitPause-dt)
  else if(requested&&q.t<T.exit)q.t=Math.min(T.hold,q.t+dt)
  else q.t+=dt*q.dir*(requested?1:1.7)
  if(q.t<=T.start&&q.dir<0||q.t>=T.end){q.active=false;q.delay=.72;g.visible=false;onOccupied(false);return}
  const approach=q.points.find(w=>w.t===T.takeoff)!.p,landing=q.points.find(w=>w.t===T.land)!.p,baseAngle=Math.atan2(landing[0]-approach[0],landing[2]-approach[2]),restYaw=Math.atan2(desk.x-landing[0],desk.z-landing[2])-1.69
  const v=sample(q.points,q.t,baseAngle,restYaw),walk=Math.hypot(v.dx,v.dz)>.01||v.circle,resting=v.rest&&requested,prep=v.prep?Math.sin(Math.PI*v.u):0
  const prev=changed?Number.NaN:previousFoley.current;previousFoley.current=q.t
  g.visible=true;g.position.copy(v.p);if(walk&&!v.jump)g.position.y+=Math.abs(Math.sin(v.circle?v.spin*3:q.t*15))*.010*v.gait;g.rotation.x=THREE.MathUtils.lerp(g.rotation.x,v.jump?-.23*Math.sin(2*Math.PI*v.u):0,Math.min(1,dt*12))
  if(v.circle)g.rotation.y=v.circleYaw
  else if(resting)g.rotation.y=restYaw
  else if(walk||v.rest||v.prep){const angle=v.prep?baseAngle+(q.dir<0?Math.PI:0):v.rest?Math.atan2(approach[0]-v.p.x,approach[2]-v.p.z):Math.atan2(v.dx*q.dir,v.dz*q.dir),diff=Math.atan2(Math.sin(angle-g.rotation.y),Math.cos(angle-g.rotation.y));if(q.t<T.start+.12||changed)g.rotation.y=angle;else g.rotation.y+=diff*Math.min(1,dt*(v.rest?5:12))}

  const settle=resting?dogSettle((q.t-T.circles)/1.12):null
  lying.current=settle?settle.body:THREE.MathUtils.lerp(lying.current,0,Math.min(1,dt*6));const lie=lying.current
  shapeFlex.current=settle?settle.curl:THREE.MathUtils.lerp(shapeFlex.current,v.circle?-.28*v.gait:0,Math.min(1,dt*7));const bend=shapeFlex.current
  if(body.current){body.current.position.y=-.067*lie-.034*prep;body.current.rotation.x=settle?.14*(settle.front-settle.rear):0}
  for(let i=0;i<4;i++){const leg=legs.current[i];if(!leg)continue;const legLie=settle?(i%2===0?settle.front:settle.rear):lie,phase=(v.circle?v.spin*3:q.t*15)+(i===0||i===3?0:Math.PI),angle=v.jump?-(i%2===0?.88:.62)*Math.sin(Math.PI*v.u):v.prep?(i%2===0?-.45:.80)*prep:walk?Math.sin(phase)*.48*v.gait:0,baseX=(i<2?-1:1)*(i%2===0?.052:.045),baseZ=i%2===0?.142:-.165,bent=blendCurl(baseX,baseZ,bend);leg.rotation.x=THREE.MathUtils.lerp(leg.rotation.x,angle*(1-legLie)+(i%2===0?-1.32:1.22)*legLie,Math.min(1,dt*20));leg.rotation.y=bent.angle+(i<2?.24:-.24)*legLie;leg.position.set(bent.x,.145-.065*legLie-.032*prep+(walk&&!v.jump?Math.max(0,Math.sin(phase))*.022*v.gait:0),bent.z)}
  if(tail.current){const bent=blendCurl(0,-.24,bend);tail.current.position.set(bent.x,.175-.104*lie,bent.z);tail.current.rotation.set(-.87*lie,bent.angle-1.20*lie+Math.sin(q.t*17)*.32*(1-lie),0)}
  if(head.current){const bent=blendCurl(0,.256,bend);head.current.position.set(bent.x,.252-.003*lie,bent.z);head.current.rotation.set((walk?Math.sin(q.t*15)*.035:.07*lie+.19*prep)+(requested&&q.dir>0?sniffDip(q.t):0),bent.angle+.29*lie,.055*lie)}
  if(collar.current){const bent=blendCurl(0,.223,bend);collar.current.position.set(bent.x,.217,bent.z);collar.current.rotation.set(1.08,bent.angle,0,'YXZ')}
  for(const eye of eyes.current)if(eye)eye.scale.y=1-.17*lie
  const sound=audio.current?.dog
  if(sound){const a=g.rotation.y,x=v.p.x,z=v.p.z
   sound.position([x,v.p.y+.025,z],[x+Math.sin(a)*.36,v.p.y+.22,z+Math.cos(a)*.36])
   const onFloor=v.p.y<.025&&!v.jump&&!v.circle&&!v.rest,inside=z<=5.88&&z>=0&&x<=2.3&&x>=0
   for(const event of dogFoleyEvents(prev,q.t,onFloor,inside,walk&&!v.prep,requested&&q.dir>0))sound.play(event)
  }

 })
 return <group ref={root} visible={false} name="isabella-dapple-dachshund">
 <group ref={body}>
 <Skin sections={torso} seed={9} flex={shapeFlex}/>
 {/* The blue/grey collar is visible in the reference photographs. */}
 <mesh ref={collar} position={[0,.217,.223]} rotation={[1.08,0,0]}><torusGeometry args={[.061,.006,8,36]}/><meshStandardMaterial color="#4b656a" roughness={.9}/></mesh>
 <group ref={head} position={[0,.252,.256]}>
 <Skin sections={skull} color="#b4a396" seed={18} head/>
 <Coat position={[0,-.030,.114]} size={[.022,.019,.016]} color={nose}/>
 {[-1,1].map(side=><group key={side}>
 <Coat position={[side*.011,-.026,.127]} size={[.0045,.003,.0025]} color="#604b47"/>
 <group ref={e=>{eyes.current[side===-1?0:1]=e}} position={[side*.047,.012,.038]} rotation={[0,side*1.04,0]}>
 {/* Thin almond-shaped surface decals, nested in the cheek instead of protruding spheres. */}
 <mesh position={[0,0,.001]} scale={[1,.64,1]}><circleGeometry args={[.010,32]}/><meshStandardMaterial color="#5b4940" roughness={.75}/></mesh>
 <mesh position={[0,0,.0016]} scale={[.92,1,1]}><circleGeometry args={[.0062,32]}/><meshStandardMaterial color="#778b91" roughness={.44}/></mesh>
 <mesh position={[0,0,.0019]}><circleGeometry args={[.0037,24]}/><meshStandardMaterial color="#282a2b" roughness={.38}/></mesh>
 <mesh position={[.0014,.0017,.0022]}><circleGeometry args={[.0011,12]}/><meshStandardMaterial color="#d4d9d6" roughness={.4}/></mesh>
 </group>
 <group position={[side*.052,.012,-.030]} rotation={[.16,0,side*.18]}>
 <Coat position={[side*.007,-.043,.004]} size={[.016,.066,.049]} pattern color="#ac9988" seed={side===1?22:31}/>
 <Coat position={[side*.012,-.079,.010]} size={[.012,.044,.035]} pattern color="#c0ad99" seed={side===1?25:36}/>
 </group>
 </group>)}
 </group>
 </group>
 {[-1,1].flatMap((side,i)=>[.142,-.165].map((z,j)=><group key={side+':'+z} ref={e=>{legs.current[i*2+j]=e}} position={[side*.052,.145,z]}>
 <LegMesh front={j===0} seed={12+i*5+j}/>
 </group>))}
 <group ref={tail} position={[0,.175,-.24]}><mesh geometry={tailGeo} castShadow><meshStandardMaterial color="#ad9986" roughness={.85}/></mesh></group>
 </group>
}
