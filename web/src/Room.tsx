import {Suspense,useMemo,useRef,useState,useLayoutEffect,type ReactNode,type RefObject} from 'react'
import {useFrame,useThree,useLoader,type ThreeEvent} from '@react-three/fiber'
import {Html,Line,OrbitControls,OrthographicCamera,PerspectiveCamera,useTexture} from '@react-three/drei'
import * as THREE from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
RectAreaLightUniformsLib.init()
import {XR,XROrigin,useXR,createXRStore,useXRControllerLocomotion} from '@react-three/xr'
import {Box,Furniture} from './Furniture'
import HingedDoor from './HingedDoor'
import DoorClickArea from './DoorClickArea'
import BeforeFurniture from './BeforeFurniture'
import OfficeDog from './OfficeDog'
import {SceneInteractions,useInteractions,sceneClick} from './SceneInteractions'
import type {SceneControl,SceneStates} from './sceneControls'
import type {SpatialAudioGraph} from './SpatialAudio'
import {AdaptivePerformance,ShadowScheduler} from './PerformanceRig'
import type {RenderMode} from './performanceModel'
import RayTraceRig from './RayTraceRig'
import {windowProjection,WINDOW_VIEW} from './windowPerspective'
import {brazilianSocketGeometry} from './socketGeometry'
import {hideFromCamera} from './CutawayShadow'
import {roomLightLevels,sunlightPosition,SUN_TARGET} from './LightingModel'
import {StagePainted,type LoadStage} from './SceneLoading'
import {advanceBlind,blindSlatDistance,blindTransmission,SLAT_COUNT,type BlindMotion} from './blindMotion'
import {ROOM,BEFORE_CAMERA_LAYOUT,BEFORE_DESK,FLOOR_REPEAT,ITEMS,OUTLETS,clearances,fit,snap,format,moveChair,turnChair,normalize,type ItemId,type Layout,type Pose,type Side,type Vec} from './geometry'
export type View='orbit'|'top'|'north'|'south'|'first'|'webcam'|'seat'
export type LookMode='idle'|'pending'|'locked'|'fallback'
export type Palette='project'|'original'
export type LightMode='day'|'sunset'|'night'
export type Cutaway='auto'|'all'|'none'
export const xrStore=createXRStore({emulate:false,offerSession:false})
export type SceneProps={mobile:boolean,renderMode:RenderMode,onDpr:(n:number)=>void,rayTracing:boolean,onRayStatus:(s:string)=>void,onRayProgress:(n:number)=>void,onLoadStage:(stage:LoadStage)=>void,onFurnitureProgress:(fraction:number)=>void,onReady:(ready:boolean)=>void,spatialAudio:RefObject<SpatialAudioGraph|null>,onAlexa:()=>void,alexaPlaying:boolean,alexaTitle:string,audioElement:RefObject<HTMLAudioElement|null>,controls:SceneStates,toggleControl:(id:SceneControl)=>void,keyLightOn:boolean,keyLightBrightness:number,keyLightTemperature:number,view:View,palette:Palette,light:LightMode,cutaway:Cutaway,dimensions:boolean,outlets:boolean,height:number,onHeight:(x:number)=>void,onLookMode:(v:LookMode)=>void,gyroEnabled:boolean,door:boolean,onDogOccupied:(v:boolean)=>void,doors:boolean,blindHeight:number,onBlindToggle:()=>void,layout:Layout,edit:boolean,selected:ItemId|null,onSelect:(id:ItemId|null)=>void,onMove:(id:ItemId,p:Pose)=>void}
const {width:W,length:L,notchX:N,notchZ:D,wall:T,ceiling:H,drop:B,door:DO,window:WI}=ROOM
const center=new THREE.Vector3(W/2,1.1,L/2)
const plane=new THREE.Plane(new THREE.Vector3(0,1,0),0)
const palettes={project:{west:'#46433f',wall:'#817a71',ceil:'#e6e1d7'},original:{west:'#babbbd',wall:'#babbbd',ceil:'#e9edf4'}}
function FloorSurface({texture,detail=false}:{texture?:THREE.Texture,detail?:boolean}){
 const geom=useMemo(()=>{const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(N,0);shape.lineTo(N,D);shape.lineTo(W,D);shape.lineTo(W,L);shape.lineTo(0,L);shape.closePath();const g=new THREE.ShapeGeometry(shape);const pos=g.attributes.position;const uv=g.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/W,pos.getY(i)/L);g.rotateX(Math.PI/2);g.computeVertexNormals();return g},[])
 useEffect(()=>()=>geom.dispose(),[geom])
 return <group><mesh name={detail?'Piso detalhado':'Piso inicial'} position={[0,detail?.0008:0,0]} geometry={geom} receiveShadow><meshStandardMaterial map={texture} color={texture?'#ffffff':'#8c8984'} side={THREE.DoubleSide} roughness={.55}/></mesh></group>
}
function Floor({detail=false}:{detail?:boolean}){
 const ground=useLoader(THREE.TextureLoader,import.meta.env.BASE_URL+'textures/'+(detail?'floor-detail.webp':'floor-preview.jpg'))
 const texture=useMemo(()=>{const t=ground.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...FLOOR_REPEAT);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=detail?4:1;t.needsUpdate=true;return t},[ground,detail])
 useEffect(()=>()=>texture.dispose(),[texture])
 return <FloorSurface texture={texture} detail={detail}/>
}
function CorridorFloor(){
 const image=useLoader(THREE.TextureLoader,import.meta.env.BASE_URL+'textures/floor-preview.jpg')
 const map=useMemo(()=>{const t=image.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(2.3/2.4,.95/2.4);t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t},[image])
 useEffect(()=>()=>map.dispose(),[map])
 return <mesh name="Trecho de circulação fora do escritório" position={[1.15,-.003,L+.475]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[2.3,.95]}/><meshStandardMaterial map={map} color="#b8b5b1" roughness={.62}/></mesh>
}
function Window({height,mode,motion,onToggle,audio}:{height:number,mode:LightMode,motion:RefObject<BlindMotion>,onToggle?:()=>void,audio:RefObject<SpatialAudioGraph|null>}){
 const x=WI.x+WI.width/2,y=WI.bottom+WI.height/2
 const source=useTexture(import.meta.env.BASE_URL+'textures/window-real-panorama.jpg')
 const eye=useMemo(()=>new THREE.Vector3(),[])
 const view=useMemo(()=>{const im=source.image as HTMLImageElement,cv=document.createElement('canvas');cv.width=1000;cv.height=904;const ctx=cv.getContext('2d')!;ctx.drawImage(im,0,0,cv.width,cv.height)
  if(mode!=='day'){const img=ctx.getImageData(0,0,cv.width,cv.height),d=img.data;for(let i=0;i<d.length;i+=4){const x=(i/4%cv.width)/cv.width,y=Math.floor(i/4/cv.width)/cv.height,r=d[i],g=d[i+1],b=d[i+2],l=.213*r+.715*g+.072*b,sky=Math.max(0,1-y/.34),warm=Math.max(0,1-x)*.38+.55;if(mode==='sunset'){d[i]=r*.93+warm*22+sky*12;d[i+1]=g*.79+warm*6;d[i+2]=b*.77+sky*7}else{const f=.115+sky*.085;d[i]=l*f*.75+2;d[i+1]=l*f*.93+6;d[i+2]=l*f*1.25+13;const sign=y>.75&&r>g*1.2&&r>b*1.25;if(sign){d[i]+=r*.11;d[i+1]+=g*.04}}}ctx.putImageData(img,0,0)}
  const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;const initial=windowProjection({x,y,z:WINDOW_VIEW.z+WINDOW_VIEW.referenceDistance});t.offset.set(initial.u,initial.v);t.repeat.set(initial.scale,initial.scale);return t},[source,mode,x,y])
 useEffect(()=>()=>view.dispose(),[view])
 // Keep the geometry and clickable glass in place. Only the image's sampling
 // changes, so the exterior appears to sit behind the real window aperture.
 useFrame(({camera})=>{
  camera.getWorldPosition(eye)
  const next=windowProjection(eye,(camera as THREE.OrthographicCamera).isOrthographicCamera)
  view.offset.set(next.u,next.v);view.repeat.set(next.scale,next.scale)
 })
 const initialized=useRef(false),slats=useRef<(THREE.Group|null)[]>([]),rail=useRef<THREE.Group>(null),cords=useRef<(THREE.Group|null)[]>([]),top=WI.bottom+WI.height-.028
 const update=()=>{const m=motion.current,dist=blindSlatDistance(SLAT_COUNT-1,m.lift,WI.height);for(let i=0;i<SLAT_COUNT;i++){const group=slats.current[i];if(group){group.position.y=top-blindSlatDistance(i,m.lift,WI.height);group.rotation.x=m.tilt}}
  if(rail.current)rail.current.position.y=top-dist-.026
  for(const cord of cords.current)if(cord){cord.position.y=top-(dist+.026)/2;cord.scale.y=dist+.026}
 }
 useFrame((_,dt)=>{const previous=motion.current;const next=advanceBlind(previous,height/100,dt),speed=Math.abs(next.lift-previous.lift)+Math.abs(next.tilt-previous.tilt)*.28;motion.current=next;audio.current?.mechanical.motion('blind',speed/Math.max(dt,.001),next.lift===0);if(!initialized.current||speed>0){update();initialized.current=true}})
 const click=(e:ThreeEvent<MouseEvent>)=>{if(!onToggle||e.delta>5)return;e.stopPropagation();onToggle()}
 return <group name="Janela e persiana interativas" onClick={onToggle?click:undefined}>
 <mesh position={[x,y,-.12]} receiveShadow={false} castShadow={false}><boxGeometry args={[WI.width,WI.height,.026]}/><meshBasicMaterial color="#2a2a2b"/></mesh>
 <mesh position={[x,y,-.100]}><planeGeometry args={[WI.width-.07,WI.height-.07]}/><meshBasicMaterial map={view} toneMapped={false}/></mesh>
 {[-1,0,1].map(i=><Box key={i} p={[x+i*(WI.width/2-.016),y,-.068]} s={[.032,WI.height,.07]} c="#242629"/>)}
 {[-1,1].map(i=><Box key={i} p={[x,y+i*(WI.height/2-.018),-.068]} s={[WI.width,.036,.07]} c="#242629"/>)}
 <group name="Persiana interativa">
 <Box p={[x,WI.bottom+WI.height+.026,.035]} s={[WI.width+.09,.055,.07]} c="#18191a"/>
 {Array.from({length:SLAT_COUNT},(_,i)=><group key={i} ref={g=>{slats.current[i]=g}} position={[x,top-blindSlatDistance(i,motion.current.lift,WI.height),.032]} rotation={[motion.current.tilt,0,0]}><Box p={[0,0,0]} s={[WI.width+.045,.009,.061]} c="#28292a"/></group>)}
 <group ref={rail} position={[x,top-blindSlatDistance(SLAT_COUNT-1,motion.current.lift,WI.height)-.026,.032]}><Box p={[0,0,0]} s={[WI.width+.045,.023,.062]} c="#202122" r={.002}/></group>
 {[-.70,.70].map((v,i)=><group key={v} ref={g=>{cords.current[i]=g}} position={[x+v,y,.072]}><Box p={[0,0,0]} s={[.004,1,.003]} c="#262729"/></group>)}
 </group></group>
}
function Door({open,audio}:{open:boolean,audio:RefObject<SpatialAudioGraph|null>}){
 const scene=useInteractions()
 const x=DO.x,y=DO.height/2, z=L-.012
 return <group>
 <DoorClickArea control="roomDoor" position={[x+DO.width/2,y,z]} width={DO.width} height={DO.height}/>
 {[DO.x,DO.x+DO.width].map(k=><Box key={k} p={[k,y,L-.01]} s={[.038,DO.height,.12]} c="#785539" surface="wood"/>)}
 <Box p={[DO.x+DO.width/2,DO.height,L-.01]} s={[DO.width+.053,.038,.12]} c="#785539" surface="wood"/>
 <HingedDoor name="room-door-hinge" position={[x,0,z]} angle={open?Math.PI/2:0} seconds={open?.56:.44} onMotion={(velocity,closed)=>audio.current?.mechanical.motion('door',velocity,closed)}><group onClick={sceneClick(scene,'roomDoor')}>
 <Box p={[DO.width/2,.018+y,0]} s={[DO.width-.034,DO.height-.045,.043]} c="#a87445" r={.004} surface="wood"/>
 <Box p={[DO.width/2,.03+y,-.024]} s={[DO.width-.105,DO.height-.14,.006]} c="#b38354" surface="wood"/>
 <Box p={[DO.width-.12,1.02,-.043]} s={[.11,.025,.032]} c="#171717" r={.009}/>
 <Box p={[DO.width-.12,1.02,.043]} s={[.11,.025,.032]} c="#171717" r={.009}/>
 </group></HingedDoor></group>
}
function CutawaySurface({show,children}:{show:boolean,children:ReactNode}){
 const ref=useRef<THREE.Group>(null)
 useLayoutEffect(()=>{if(!show&&ref.current)return hideFromCamera(ref.current as unknown as Parameters<typeof hideFromCamera>[0])},[show,children])
 return <group ref={ref}>{children}</group>
}
function Wall({side,children,visible}:{side:Side,children:ReactNode,visible:Record<Side,boolean>}){
 return <CutawaySurface show={visible[side]}>{children}</CutawaySurface>
}
function Architecture({p,visible,ceiling,blindMotion}:{p:SceneProps,visible:Record<Side,boolean>,ceiling:boolean,blindMotion:RefObject<BlindMotion>}){
 const scene=useInteractions()
 const c=palettes[p.palette], a=WI.x, b=a+WI.width, da=DO.x,db=da+DO.width
 return <group>
 <Wall side="Oeste" visible={visible}><Box p={[-T/2,H/2,L/2]} s={[T,H,L+2*T]} c={c.west} surface={p.palette==='project'?'concrete':'paint'}/></Wall>
 <Wall side="Norte" visible={visible}>
 <Box p={[(a-T)/2,H/2,-T/2]} s={[a+T,H,T]} c={c.wall} surface="paint"/>
 <Box p={[(b+N+T)/2,H/2,-T/2]} s={[N+T-b,H,T]} c={c.wall} surface="paint"/>
 <Box p={[(a+b)/2,WI.bottom/2,-T/2]} s={[WI.width,WI.bottom,T]} c={c.wall} surface="paint"/>
 <Box p={[(a+b)/2,(WI.bottom+WI.height+H)/2,-T/2]} s={[WI.width,H-WI.bottom-WI.height,T]} c={c.wall} surface="paint"/>
 <Window audio={p.spatialAudio} height={p.blindHeight} mode={p.light} motion={blindMotion} onToggle={!p.edit?p.onBlindToggle:undefined}/>
 <Box p={[(N+W+T)/2,H/2,D-T/2]} s={[W+T-N,H,T]} c={c.wall} surface="paint"/>
 </Wall>
 <Wall side="Leste" visible={visible}>
 <Box p={[N+T/2,H/2,(D-T)/2]} s={[T,H,D+T]} c={c.wall} surface="paint"/>
 <Box p={[W+T/2,H/2,(D+L+T)/2]} s={[T,H,L+T-D]} c={c.wall} surface="paint"/>
 </Wall>
 <Wall side="Sul" visible={visible}>
 <Box p={[(da-T)/2,H/2,L+T/2]} s={[da+T,H,T]} c={c.wall} surface="paint"/>
 <Box p={[(db+W+T)/2,H/2,L+T/2]} s={[W+T-db,H,T]} c={c.wall} surface="paint"/>
 <Box p={[(da+db)/2,(DO.height+H)/2,L+T/2]} s={[DO.width,H-DO.height,T]} c={c.wall} surface="paint"/>
 <Door open={p.door} audio={p.spatialAudio}/>
 </Wall>
 {/* Ceiling perimeter bottom H; central lowered surface bottom B. */}
 <CutawaySurface show={ceiling}>
 <Box p={[N/2,H+.035,D/2]} s={[N,.07,D]} c={c.ceil} surface="paint"/>
 <Box p={[W/2,H+.035,(D+L)/2]} s={[W,.07,L-D]} c={c.ceil} surface="paint"/>
 <Box p={[N/2,B+.025,(.15+D)/2]} s={[N-.3,.05,D-.15]} c={c.ceil} surface="paint"/>
 <Box p={[W/2,B+.025,(D+L-.15)/2]} s={[W-.3,.05,L-D-.15]} c={c.ceil} surface="paint"/>
 </CutawaySurface>
 <CutawaySurface show={ceiling&&p.view!=='top'}><group onClick={sceneClick(scene,'ceiling')}><Box p={[ROOM.light.x,B-.014,ROOM.light.z]} s={[.42,.025,.42]} c={scene.state.ceiling?'#f5e9d2':'#d4d2cf'} em={scene.state.ceiling?(p.light==='night'?2.6:1.2):0} r={.005}/></group></CutawaySurface>
 </group>
}
const colors={day:{ambient:1.1,sun:2.6,color:'#fff9e9',warm:.25},sunset:{ambient:.9,sun:1.7,color:'#ffe0b8',warm:.65},night:{ambient:.48,sun:.12,color:'#a8bbdb',warm:1.05}}
// A compact filtered environment gives materials believable ambient reflections without a per-frame cube capture.
function InteriorEnvironment({mode,motion,ceiling}:{mode:LightMode,motion:RefObject<BlindMotion>,ceiling:boolean}){
 const {gl,scene}=useThree()
 useEffect(()=>{
  const env=new THREE.Scene();env.background=new THREE.Color('#8d8a84')
  const surfaces:THREE.Mesh[]=[]
  const panel=(w:number,h:number,color:THREE.Color,position:Vec,rotation:Vec)=>{
   const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide}));mesh.position.set(...position);mesh.rotation.set(...rotation);env.add(mesh);surfaces.push(mesh)
  }
  panel(1.55,1.4,new THREE.Color('#dbeaff').multiplyScalar(4),[-.3,.32,-1.9],[0,0,0])
  panel(.48,.48,new THREE.Color('#ffe5c5').multiplyScalar(2.2),[0,1.6,0],[Math.PI/2,0,0])
  panel(3.3,5.4,new THREE.Color('#504a40'),[0,-1.2,0],[-Math.PI/2,0,0])
  const generator=new THREE.PMREMGenerator(gl),target=generator.fromScene(env,.08,.1,30),old=scene.environment
  scene.environment=target.texture
  return()=>{scene.environment=old;target.dispose();generator.dispose();surfaces.forEach(m=>{m.geometry.dispose();(m.material as THREE.Material).dispose()})}
 },[gl,scene])
 useFrame(()=>{const t=blindTransmission(motion.current.lift,motion.current.tilt);scene.environmentIntensity=roomLightLevels(mode,t,ceiling).environment})
 return null
}
function Lighting({mode,blindMotion,quality,mobile,renderMode}:{mode:LightMode,blindMotion:RefObject<BlindMotion>,quality:boolean,mobile:boolean,renderMode:RenderMode}){
 const scene=useInteractions(),q=colors[mode],ambient=useRef<THREE.AmbientLight>(null),hemisphere=useRef<THREE.HemisphereLight>(null),sun=useRef<THREE.DirectionalLight>(null),fill=useRef<THREE.RectAreaLight>(null),ceilingSpot=useRef<THREE.SpotLight>(null)
 const sunTarget=useMemo(()=>new THREE.Object3D(),[]),lightTarget=useMemo(()=>new THREE.Object3D(),[])
 useLayoutEffect(()=>{sunTarget.position.set(...SUN_TARGET);lightTarget.position.set(ROOM.light.x,0,ROOM.light.z);if(sun.current)sun.current.target=sunTarget as unknown as typeof sun.current.target;if(ceilingSpot.current)ceilingSpot.current.target=lightTarget as unknown as typeof ceilingSpot.current.target},[sunTarget,lightTarget])
 const currentDpr=useThree(state=>state.viewport.dpr),renderer=useThree(state=>state.gl)
 const shadowSize=mobile&&(renderMode!=='quality'||currentDpr<.95)?512:1024
 useLayoutEffect(()=>{for(const light of [sun.current,ceilingSpot.current])if(light?.shadow.map){light.shadow.map.dispose();light.shadow.map=null;light.shadow.needsUpdate=true}renderer.shadowMap.needsUpdate=true},[shadowSize,renderer])
 const initial=roomLightLevels(mode,blindTransmission(blindMotion.current.lift,blindMotion.current.tilt),scene.state.ceiling)
 useFrame(()=>{const t=blindTransmission(blindMotion.current.lift,blindMotion.current.tilt),levels=roomLightLevels(mode,t,scene.state.ceiling);if(ambient.current)ambient.current.intensity=levels.ambient;if(hemisphere.current)hemisphere.current.intensity=levels.hemisphere;if(sun.current)sun.current.intensity=levels.sun;if(fill.current)fill.current.intensity=levels.window})
 return <>{quality&&<InteriorEnvironment mode={mode} motion={blindMotion} ceiling={scene.state.ceiling}/>}
 <primitive object={sunTarget}/><primitive object={lightTarget}/>
 <ambientLight ref={ambient} color="#f2eee5" intensity={initial.ambient}/><hemisphereLight ref={hemisphere} color="#e4e8f5" groundColor="#8c7e68" intensity={initial.hemisphere}/>
 <rectAreaLight ref={fill} position={[WI.x+WI.width/2,WI.bottom+WI.height/2,.11]} rotation={[0,Math.PI,0]} width={WI.width-.06} height={WI.height-.06} color={mode==='night'?'#a8bbdb':q.color} intensity={initial.window}/>
 <directionalLight ref={sun} position={sunlightPosition(mode)} intensity={initial.sun} color={q.color} castShadow={quality} shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-left={-3.4} shadow-camera-right={3.4} shadow-camera-top={3.4} shadow-camera-bottom={-3.4} shadow-camera-near={.1} shadow-camera-far={16} shadow-normalBias={.009} shadow-bias={-.000075} shadow-radius={3}/>
 <rectAreaLight position={[ROOM.light.x,2.50,ROOM.light.z]} rotation={[-Math.PI/2,0,0]} width={.42} height={.42} intensity={initial.ceilingArea} color="#ffe8c9"/>
 <spotLight ref={ceilingSpot} position={[ROOM.light.x,2.47,ROOM.light.z]} intensity={initial.ceilingDirect} angle={1.06} penumbra={.72} distance={5} decay={2} color="#ffe4c3" castShadow={quality&&scene.state.ceiling} shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-near={.08} shadow-camera-far={5} shadow-normalBias={.008} shadow-bias={-.00008} shadow-radius={4}/></>
}
function Label({p,text,kind='dimension'}:{p:Vec,text:string,kind?:string}){
 return <Html position={p} center zIndexRange={[20,0]} style={{pointerEvents:'none'}}><div className={'scene-tag '+kind}>{text}</div></Html>
}
function Dim({a,b,text,offset=.045}:{a:Vec,b:Vec,text:string,offset?:number}){
 const m:Vec=[(a[0]+b[0])/2,(a[1]+b[1])/2+.05,(a[2]+b[2])/2]
 return <><Line points={[a,b]} color="#e0e0e0" lineWidth={1.5}/><Line points={[[a[0]-offset,a[1],a[2]-offset],[a[0]+offset,a[1],a[2]+offset]]} color="#e0e0e0" lineWidth={1.5}/><Line points={[[b[0]-offset,b[1],b[2]-offset],[b[0]+offset,b[1],b[2]+offset]]} color="#e0e0e0" lineWidth={1.5}/><Label p={m} text={text}/></>
}
function Dimensions({top}:{top:boolean}){
 return <group><Dim a={[0,.035,L+.43]} b={[W,.035,L+.43]} text="2,80 m"/><Dim a={[-.43,.035,0]} b={[-.43,.035,L]} text="4,92 m"/>
 <Dim a={[0,.035,-.42]} b={[N,.035,-.42]} text="2,173 m"/><Dim a={[N,.04,-.42]} b={[W,.04,-.42]} text="0,627 m"/><Dim a={[W+.43,.04,0]} b={[W+.43,.04,D]} text="0,60 m"/><Dim a={[W+.43,.04,D]} b={[W+.43,.04,L]} text="4,32 m"/>
 <Dim a={[WI.x,.035,-.13]} b={[WI.x+WI.width,.035,-.13]} text="Janela 1,55 m"/><Dim a={[DO.x,.035,L+.11]} b={[DO.x+DO.width,.035,L+.11]} text="Porta 0,95 m"/>
 {!top&&<><Dim a={[-.29,0,L+.32]} b={[-.29,H,L+.32]} text="2,586 m"/><Dim a={[.03,WI.bottom,.11]} b={[.03,WI.bottom+WI.height,.11]} text="1,40 m"/><Dim a={[N-.10,0,.11]} b={[N-.10,WI.bottom,.11]} text="0,906 m"/></>}</group>
}
function BrazilianSocket({geometry}:{geometry:ReturnType<typeof brazilianSocketGeometry>}){
 return <group name="Tomada brasileira 2P+T">
  <Box p={[0,0,-.001]} s={[.043,.033,.002]} c="#e4e4e1" r={.001}/>
  <mesh position={[0,0,.001]} geometry={geometry.face} receiveShadow><meshStandardMaterial color="#fafaf8" roughness={.68} side={THREE.DoubleSide}/></mesh>
  <mesh geometry={geometry.rim} castShadow receiveShadow><meshStandardMaterial color="#ffffff" roughness={.59}/></mesh>
 </group>
}
function Electrical({top,labels,visible}:{top:boolean,labels:boolean,visible:Record<Side,boolean>}){
 const geometry=useMemo(brazilianSocketGeometry,[]),scene=useInteractions()
 useEffect(()=>()=>{geometry.rim.dispose();geometry.face.dispose()},[geometry])
 return <group>{OUTLETS.map(o=>{const x=o.x+(o.side==='Oeste'?.018:o.side==='Leste'?-.018:0),z=o.z+(o.side==='Sul'?-.018:0),rotation=o.side==='Oeste'?Math.PI/2:o.side==='Leste'?-Math.PI/2:Math.PI
 return <group key={o.id}><CutawaySurface show={visible[o.side]}><group position={[x,o.h,z]} rotation={[0,rotation,0]}><Box p={[0,0,0]} s={[.073,.125,.016]} c="#f8f8f6" r={.004}/>
 {[.026,-.026].map((y,i)=><group key={y} position={[0,y,.009]}>
 {o.id==='T7'&&i===0?<group onClick={sceneClick(scene,'ceiling')}><Box p={[0,0,.001]} s={[.045,.035,.004]} c="#ffffff" r={.003}/><Box p={[0,0,.004]} s={[.035,.029,.004]} c="#f8f8f8" r={.002} rot={[scene.state.ceiling?.06:-.06,0,0]}/></group>:<BrazilianSocket geometry={geometry}/>}
 </group>)}</group></CutawaySurface>{labels&&<Label p={top?[x+(o.side==='Oeste'?.13:o.side==='Leste'?-.13:0),.25,z-(o.side==='Sul'?.15:0)]:[x,o.h+.13,z]} text={o.id+' · '+format(o.h,3)} kind="outlet"/>}</group>})}</group>
}
function Selection({id,p,top}:{id:ItemId,p:Pose,top:boolean}){
 const it=ITEMS.find(x=>x.id===id)!
 const d=clearances(id,p)
 return <group><group position={[p.x,.025,p.z]} rotation={[0,p.rotation*Math.PI/180,0]}><Line points={[[-it.width/2,0,-it.depth/2],[it.width/2,0,-it.depth/2],[it.width/2,0,it.depth/2],[-it.width/2,0,it.depth/2],[-it.width/2,0,-it.depth/2]]} color="#ffffff" lineWidth={3}/></group>
 {top&&<Label p={[p.x,.08,p.z]} text={it.name} kind="outlet"/>}
 <Label p={[p.x,top?.1:Math.min(it.height+.15,2.48),p.z+.22]} text={Object.entries(d).sort((a,b)=>a[1]-b[1]).slice(0,2).map(([s,v])=>s+' '+format(Math.max(0,v))).join(' · ')} kind="outlet"/></group>
}
function Movable({id,p,dragging,setDragging,seat}:{id:ItemId,p:SceneProps,dragging:boolean,setDragging:(x:boolean)=>void,seat:RefObject<Pose>}){
 const pos=p.layout[id], obj=useRef<THREE.Group>(null), start=useRef<{dx:number,dz:number}|null>(null)
 useFrame(()=>{if(!obj.current||id!=='chair')return;const q=p.view==='seat'?seat.current:pos,angle=q.rotation*Math.PI/180;if(obj.current.position.x!==q.x||obj.current.position.z!==q.z)obj.current.position.set(q.x,0,q.z);if(obj.current.rotation.y!==angle)obj.current.rotation.y=angle})

 function down(e:ThreeEvent<PointerEvent>){if(!p.edit||e.button!==0)return;e.stopPropagation();p.onSelect(id);const match=e.ray.intersectPlane(plane,new THREE.Vector3());if(!match)return;start.current={dx:pos.x-match.x,dz:pos.z-match.z};(e.target as unknown as Element).setPointerCapture(e.pointerId);setDragging(true)}
 function move(e:ThreeEvent<PointerEvent>){if(!start.current||!dragging)return;e.stopPropagation();const match=e.ray.intersectPlane(plane,new THREE.Vector3());if(match)p.onMove(id,fit(id,{...pos,x:snap(match.x+start.current.dx),z:snap(match.z+start.current.dz)}))}
 function up(e:ThreeEvent<PointerEvent>){if(!start.current)return;e.stopPropagation();start.current=null;(e.target as unknown as Element).releasePointerCapture(e.pointerId);setDragging(false)}
 return <group ref={obj} position={[pos.x,0,pos.z]} rotation={[0,pos.rotation*Math.PI/180,0]} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}><Furniture id={id} height={p.height} onHeight={p.onHeight} doors={p.doors} light={colors[p.light].warm} keyLightOn={p.keyLightOn} keyLightBrightness={p.keyLightBrightness} keyLightTemperature={p.keyLightTemperature}/></group>
}
function FirstPerson({onLookMode,gyroEnabled}:{onLookMode:(v:LookMode)=>void,gyroEnabled:boolean}){
 const {camera,gl}=useThree()
 const gyroActive=useRef(false);gyroActive.current=gyroEnabled
 const keys=useRef(new Set<string>()),look=useRef({yaw:0,pitch:0}),mode=useRef<LookMode>('idle'),cursor=useRef<{x:number,y:number}|null>(null)
 useEffect(()=>{
  camera.position.set(1.35,1.65,4.02);camera.rotation.order='YXZ';camera.rotation.set(0,0,0)
  look.current={yaw:0,pitch:0};keys.current.clear()
  const canvas=gl.domElement;canvas.tabIndex=0
  const previousTouch=canvas.style.touchAction;canvas.style.touchAction='none'
  canvas.focus({preventScroll:true})
  let last:{x:number,y:number}|null=null,dragging=false,timer:ReturnType<typeof setTimeout>|undefined
  const setMode=(v:LookMode)=>{mode.current=v;onLookMode(v);canvas.style.cursor=v==='idle'?'':'none';last=null;cursor.current=null}
  const validKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'])
  const key=(e:KeyboardEvent)=>e.key.toLowerCase()
  const locked=()=>document.pointerLockElement===canvas
  const stop=()=>{clearTimeout(timer);if(locked())document.exitPointerLock?.();setMode('idle');keys.current.clear();dragging=false}
  const down=(e:KeyboardEvent)=>{if(key(e)==='escape'){stop();return}if(!validKeys.has(key(e))||['INPUT','SELECT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName)||(e.target as HTMLElement)?.isContentEditable)return;e.preventDefault();keys.current.add(key(e))}
  const up=(e:KeyboardEvent)=>keys.current.delete(key(e))
  const blur=()=>{keys.current.clear();last=null;cursor.current=null;dragging=false}
  const turn=(dx:number,dy:number)=>{if(gyroActive.current||!Number.isFinite(dx)||!Number.isFinite(dy))return;look.current.yaw-=dx*.003;look.current.pitch=THREE.MathUtils.clamp(look.current.pitch-dy*.003,-Math.PI/2+.045,Math.PI/2-.045);camera.rotation.set(look.current.pitch,look.current.yaw,0,'YXZ')}
  const mouse=(e:MouseEvent)=>{if(locked()){turn(e.movementX,e.movementY);return}if(mode.current!=='fallback')return;const p={x:e.clientX,y:e.clientY};if(last)turn(p.x-last.x,p.y-last.y);last=p;cursor.current=p}
  const pointerDown=(e:PointerEvent)=>{if(e.button!==0&&e.pointerType!=='touch')return;canvas.focus({preventScroll:true});if(e.pointerType==='mouse')return;dragging=true;last={x:e.clientX,y:e.clientY};try{canvas.setPointerCapture(e.pointerId)}catch{}}
  const pointerMove=(e:PointerEvent)=>{if(locked()||e.pointerType==='mouse'||!dragging)return;if(last)turn(e.clientX-last.x,e.clientY-last.y);last={x:e.clientX,y:e.clientY}}
  const pointerUp=(e:PointerEvent)=>{dragging=false;last=null;try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}catch{}}
  const fallback=()=>{clearTimeout(timer);if(!locked()&&mode.current!=='idle')setMode('fallback')}
  const change=()=>{clearTimeout(timer);if(locked())setMode('locked');else if(mode.current==='locked')setMode('idle');else if(mode.current==='pending')fallback()}
  const start=()=>{canvas.focus({preventScroll:true});if(locked()||mode.current==='pending'||mode.current==='fallback')return;setMode('pending');if(typeof canvas.requestPointerLock==='function'){try{Promise.resolve(canvas.requestPointerLock()).catch(fallback);timer=setTimeout(()=>{if(!locked())fallback()},900)}catch{fallback()}}else fallback()}
  const click=(e:MouseEvent)=>{if(e.button===0&&mode.current==='idle'&&!gyroActive.current&&(navigator.maxTouchPoints===0||(e as PointerEvent).pointerType==='mouse'))start()}
  const button=document.getElementById('walk-start')
  // Browser capability, not user-agent sniffing, decides whether actual pointer confinement is possible.
  button?.addEventListener('click',start);canvas.addEventListener('click',click);window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('mousemove',mouse);document.addEventListener('pointerlockchange',change);document.addEventListener('pointerlockerror',fallback);window.addEventListener('room-exit-look',stop)
  canvas.addEventListener('pointerdown',pointerDown);canvas.addEventListener('pointermove',pointerMove);canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp)
  return()=>{button?.removeEventListener('click',start);canvas.removeEventListener('click',click);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('mousemove',mouse);document.removeEventListener('pointerlockchange',change);document.removeEventListener('pointerlockerror',fallback);window.removeEventListener('room-exit-look',stop);canvas.removeEventListener('pointerdown',pointerDown);canvas.removeEventListener('pointermove',pointerMove);canvas.removeEventListener('pointerup',pointerUp);canvas.removeEventListener('pointercancel',pointerUp);canvas.style.touchAction=previousTouch;stop()}
 },[camera,gl,onLookMode])
 useEffect(()=>{
  if(!gyroEnabled)return
  window.dispatchEvent(new Event('room-exit-look'))
  const q=new THREE.Quaternion(),device=new THREE.Euler(),screen=new THREE.Quaternion(),align=new THREE.Quaternion()
  const xCorrection=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2)
  const up=new THREE.Vector3(0,1,0),axis=new THREE.Vector3(0,0,1),forward=new THREE.Vector3()
  let calibrated=false
  const heading=(v:THREE.Vector3)=>Math.atan2(-v.x,-v.z)
  const initialHeading=heading(camera.getWorldDirection(new THREE.Vector3()))
  const update=(ev:DeviceOrientationEvent)=>{
   if(ev.alpha===null||ev.beta===null||ev.gamma===null)return
   const radians=THREE.MathUtils.degToRad,orientation=window.screen.orientation?.angle??(window as Window&{orientation?:number}).orientation??0
   device.set(radians(ev.beta),radians(ev.alpha),-radians(ev.gamma),'YXZ')
   q.setFromEuler(device).multiply(xCorrection).multiply(screen.setFromAxisAngle(axis,-radians(orientation)))
   if(!calibrated){forward.set(0,0,-1).applyQuaternion(q);align.setFromAxisAngle(up,initialHeading-heading(forward));calibrated=true}
   camera.quaternion.copy(align).multiply(q)
  }
  window.addEventListener('deviceorientation',update)
  return()=>{window.removeEventListener('deviceorientation',update);const e=new THREE.Euler().setFromQuaternion(camera.quaternion,'YXZ');look.current={yaw:e.y,pitch:e.x};camera.rotation.set(e.x,e.y,0,'YXZ')}
 },[camera,gyroEnabled])
 useFrame((_,dt)=>{
  // WebKit fallback: at the canvas edge keep turning while the mouse stays at the edge.
  // The OS cursor itself cannot be confined if Pointer Lock is missing.
  if(!gyroActive.current&&mode.current==='fallback'&&cursor.current){const r=gl.domElement.getBoundingClientRect(),p=cursor.current,edge=24;if(p.y>=r.top&&p.y<=r.bottom){const rate=p.x<r.left+edge?-1:p.x>r.right-edge?1:0;if(rate){look.current.yaw-=rate*Math.min(dt,.05)*1.65;camera.rotation.set(look.current.pitch,look.current.yaw,0,'YXZ')}}}
  const f=new THREE.Vector3();camera.getWorldDirection(f);f.y=0;f.normalize();const r=f.clone().cross(new THREE.Vector3(0,1,0));const v=new THREE.Vector3(),k=keys.current;if(k.has('w')||k.has('arrowup'))v.add(f);if(k.has('s')||k.has('arrowdown'))v.sub(f);if(k.has('d')||k.has('arrowright'))v.add(r);if(k.has('a')||k.has('arrowleft'))v.sub(r);if(v.lengthSq())v.normalize().multiplyScalar(Math.min(dt,.05)*1.35);const x=THREE.MathUtils.clamp(camera.position.x+v.x,.13,W-.13),z=THREE.MathUtils.clamp(camera.position.z+v.z,.13,L-.13);if(!(x>N-.13&&z<D+.13)){camera.position.x=x;camera.position.z=z}camera.position.y=1.65
 })
 return null
}
import {useEffect} from 'react'
const views:Record<Exclude<View,'top'|'first'|'webcam'|'seat'>,{pos:Vec,target:Vec}>={orbit:{pos:[6.8,6.6,-4.2],target:[1.4,1.0,2.46]},north:{pos:[1.38,1.65,4.15],target:[1.14,1.25,.65]},south:{pos:[1.22,1.65,.64],target:[1.43,1.2,4.4]}}
function VRRig(){
 const xr=useXR(s=>s.session), origin=useRef<THREE.Group>(null)
 useXRControllerLocomotion((velocity,turn,dt)=>{
  if(!xr||!origin.current)return
  const p=origin.current.position,x=THREE.MathUtils.clamp(p.x+velocity.x*Math.min(dt,.05),.16,W-.16),z=THREE.MathUtils.clamp(p.z+velocity.z*Math.min(dt,.05),.16,L-.16)
  if(!(x>N-.16&&z<D+.16)){p.x=x;p.z=z}origin.current.rotation.y+=turn
 },{speed:.8},{type:'snap',degrees:30})
 useEffect(()=>{if(xr&&origin.current){origin.current.position.set(1.4,0,3.92);origin.current.rotation.set(0,0,0)}},[xr])
 return <XROrigin ref={origin} disabled={!xr} position={[1.4,0,3.92]}/>
}
function localPoint(p:Pose,x:number,y:number,z:number):Vec{
 const a=p.rotation*Math.PI/180
 return [p.x+x*Math.cos(a)+z*Math.sin(a),y,p.z-x*Math.sin(a)+z*Math.cos(a)]
}
function SpatialAudioRig({graph,desk,height,view}:{graph:RefObject<SpatialAudioGraph|null>,desk:Pose,height:number,view:View}){
 const {gl,camera}=useThree(),xr=useXR(s=>s.session),pos=useMemo(()=>new THREE.Vector3(),[]),forward=useMemo(()=>new THREE.Vector3(),[]),up=useMemo(()=>new THREE.Vector3(),[]),rotation=useMemo(()=>new THREE.Quaternion(),[]),audioTick=useRef(0),previousHeight=useRef(height),deskSpeed=useRef(0)
 useFrame((_,dt)=>{
  audioTick.current+=dt;if(audioTick.current<1/30)return;const tick=audioTick.current;audioTick.current=0
  const audio=graph.current;const speed=(height-previousHeight.current)/Math.max(tick,.001);previousHeight.current=height;deskSpeed.current=deskSpeed.current*.58+speed*.42;if(!audio||audio.context.state!=='running')return
  audio.mechanical.position('desk',localPoint(desk,0,height-.16,-.17));audio.mechanical.motion('desk',deskSpeed.current,false)
  const cam=xr?gl.xr.getCamera():camera
  cam.getWorldPosition(pos);cam.getWorldDirection(forward);cam.getWorldQuaternion(rotation);up.set(0,1,0).applyQuaternion(rotation)
  // In overview views the virtual listener remains inside the room; in walk/seat/VR it follows the camera.
  if(!xr&&(view==='orbit'||view==='top'))pos.set(W/2,1.45,L/2)
  const [x,y,z]=localPoint(desk,.795,height+.044,-.235),t=audio.context.currentTime,l=audio.context.listener,p=audio.panner
  audio.reflections.update([x,y,z],[pos.x,pos.y,pos.z])
  if(p.positionX){p.positionX.setTargetAtTime(x,t,.03);p.positionY.setTargetAtTime(y,t,.03);p.positionZ.setTargetAtTime(z,t,.03)}else p.setPosition(x,y,z)
  if(l.positionX){
   l.positionX.setTargetAtTime(pos.x,t,.03);l.positionY.setTargetAtTime(pos.y,t,.03);l.positionZ.setTargetAtTime(pos.z,t,.03)
   l.forwardX.setTargetAtTime(forward.x,t,.03);l.forwardY.setTargetAtTime(forward.y,t,.03);l.forwardZ.setTargetAtTime(forward.z,t,.03)
   l.upX.setTargetAtTime(up.x,t,.03);l.upY.setTargetAtTime(up.y,t,.03);l.upZ.setTargetAtTime(up.z,t,.03)
  }else{l.setPosition(pos.x,pos.y,pos.z);l.setOrientation(forward.x,forward.y,forward.z,up.x,up.y,up.z)}
 })
 return null
}
/** Switch clicks reflect actual control transitions, never initial load. */
function LightFoley({p,desk}:{p:SceneProps,desk:Pose}){
 const previous=useRef(p.controls)
 useEffect(()=>{
  const old=previous.current;previous.current=p.controls
  const changed=(['ceiling','windowLamp','floorLamp','beforeLamp','keyLight'] as const).filter(k=>old[k]!==p.controls[k])
  if(!changed.length)return
  const g=p.spatialAudio.current;if(!g)return
  const play=()=>{for(const key of changed){
   const point:Vec=key==='ceiling'?[1.114,1.225,L-.02]:key==='windowLamp'?localPoint(p.layout.console,.75,.82,0):key==='floorLamp'?localPoint(p.layout.lamp,0,.07,0):key==='beforeLamp'?[1.924,.4,.183]:localPoint(desk,-.20,p.height+.84,-.295)
   g.mechanical.switchClick(point,p.controls[key])
  }}
  if(g.context.state==='running')play();else void g.context.resume().then(play).catch(()=>{})
 },[p.controls,p.spatialAudio,p.layout,desk,p.height])
 return null
}
function AirFoley({p}:{p:SceneProps}){
 const previous=useRef(p.controls.acOn)
 useEffect(()=>{
  const changed=previous.current!==p.controls.acOn;previous.current=p.controls.acOn
  const g=p.spatialAudio.current;if(!g)return
  const active=p.palette==='project'&&p.controls.acOn,point=localPoint(p.layout.ac,0,2.31,.07)
  const apply=()=>g.mechanical.airConditioner(point,active,changed&&p.palette==='project')
  if(g.context.state==='running')apply();else if(active||changed)void g.context.resume().then(apply).catch(()=>{})
 },[p.controls.acOn,p.palette,p.layout.ac,p.spatialAudio])
 return null
}
function WebcamAim({layout,height}:{layout:Layout,height:number}){
 const {camera}=useThree()
 useFrame(()=>{camera.position.set(...localPoint(layout.desk,-.20,height+.563,-.194));camera.lookAt(layout.chair.x,1.25,layout.chair.z)})
 return null
}
function SeatRig({layout,seat,height,before}:{layout:Layout,seat:RefObject<Pose>,height:number,before:boolean}){
 const xr=useXR(s=>s.session),{camera}=useThree(),controls=useRef<any>(null),keys=useRef(new Set<string>())
 useEffect(()=>{seat.current={...layout.chair};keys.current.clear();const k=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright']);const down=(e:KeyboardEvent)=>{const key=e.key.toLowerCase();if(k.has(key)&&!['INPUT','SELECT','TEXTAREA'].includes((e.target as HTMLElement)?.tagName)){e.preventDefault();keys.current.add(key)}};const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());const blur=()=>keys.current.clear();window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);seat.current={...layout.chair}}},[layout,seat])
 useFrame((_,dt)=>{
  const ctrl=controls.current;if(!ctrl||xr)return
  const p=seat.current,offset=camera.position.clone().sub(ctrl.target),h=Math.hypot(offset.x,offset.z)
  // Lock the chair AND the camera when the attempted rotation hits furniture.
  const yaw=h>.001?normalize(Math.atan2(-offset.x,-offset.z)*180/Math.PI):p.rotation
  let q=turnChair(layout,p,yaw,height,before)
  if(Math.abs(((yaw-q.rotation+540)%360)-180)>.01){const a=q.rotation*Math.PI/180;offset.x=-Math.sin(a)*h;offset.z=-Math.cos(a)*h;camera.position.copy(ctrl.target).add(offset);camera.lookAt(ctrl.target)}
  const a=q.rotation*Math.PI/180,f=new THREE.Vector2(Math.sin(a),Math.cos(a)),r=new THREE.Vector2(Math.cos(a),-Math.sin(a)),v=new THREE.Vector2(),k=keys.current
  if(k.has('w')||k.has('arrowup'))v.add(f);if(k.has('s')||k.has('arrowdown'))v.sub(f);if(k.has('d')||k.has('arrowright'))v.add(r);if(k.has('a')||k.has('arrowleft'))v.sub(r)
  if(v.lengthSq()){v.normalize().multiplyScalar(Math.min(dt,.05)*.92);q=moveChair(layout,q,v.x,v.y,height,before)}
  const dx=q.x-p.x,dz=q.z-p.z
  if(Math.abs(dx)+Math.abs(dz)>0){ctrl.target.x+=dx;ctrl.target.z+=dz;camera.position.x+=dx;camera.position.z+=dz;camera.lookAt(ctrl.target)}
  seat.current=q
 })
 return <><PerspectiveCamera makeDefault position={localPoint(layout.chair,0,1.25,-.13)} fov={76} near={.025} far={50}/><OrbitControls ref={controls} target={[layout.chair.x,1.25,layout.chair.z]} enabled={!xr} enablePan={false} minDistance={.13} maxDistance={2.5} enableDamping dampingFactor={.08}/></>
}
function CameraRig({view,dragging,layout,height,onLookMode,seat,gyroEnabled,before}:{view:View,dragging:boolean,layout:Layout,height:number,onLookMode:(v:LookMode)=>void,seat:RefObject<Pose>,gyroEnabled:boolean,before:boolean}){
 const xr=useXR(s=>s.session), {size}=useThree()

 if(view==='top')return <><OrthographicCamera makeDefault position={[W/2,10,L/2]} up={[0,0,-1]} zoom={Math.min(size.width/4.5,size.height/6.5)} near={.01} far={50}/><OrbitControls key="top" target={[W/2,0,L/2]} enabled={!xr} enableRotate={false} enablePan={!dragging} enableZoom={!dragging} minZoom={55} maxZoom={350}/></>
 if(view==='first')return <><PerspectiveCamera makeDefault position={[1.35,1.65,4.02]} fov={74} near={.035} far={100}/>{!xr&&<FirstPerson onLookMode={onLookMode} gyroEnabled={gyroEnabled}/>}</>
 if(view==='webcam')return <><PerspectiveCamera makeDefault position={localPoint(layout.desk,-.20,height+.563,-.194)} fov={65} near={.025} far={50}/>{!xr&&<WebcamAim layout={layout} height={height}/>}</>
 if(view==='seat')return <SeatRig layout={layout} seat={seat} height={height} before={before}/>
 const v=views[view]
 return <><PerspectiveCamera makeDefault position={v.pos} fov={view==='orbit'?Math.min(78,46*Math.max(1,1.05/(size.width/size.height))):73} near={.03} far={100}/><OrbitControls key={view} target={v.target} enabled={!dragging&&!xr} enableDamping dampingFactor={.08} minDistance={.15} maxDistance={20} maxPolarAngle={Math.PI/2-.005}/></>
}
function World(p:SceneProps){
 const [stage,setStage]=useState(0),[furnitureCount,setFurnitureCount]=useState(0),[floorDetailed,setFloorDetailed]=useState(false),[initialReady,setInitialReady]=useState(false)
 const initialDone=useRef(false)
 const [dragging,setDragging]=useState(false),xr=useXR(s=>s.session)
 const [dogInside,setDogInside]=useState(false)
 const before=p.palette==='original',cameraLayout=before?BEFORE_CAMERA_LAYOUT:p.layout
 const seat=useRef<Pose>({...cameraLayout.chair})
 const blindMotion=useRef<BlindMotion>({lift:p.blindHeight/100,tilt:p.blindHeight===0?1.46:0})
 const onDogOccupied=(v:boolean)=>{setDogInside(v);p.onDogOccupied(v)}
 const [hidden,setHidden]=useState({Norte:true,Sul:false,Oeste:false,Leste:true})
 const [roof,setRoof]=useState(false)
 useFrame(({camera})=>{if(xr||p.view==='first'||p.view==='webcam'||p.view==='seat'||p.view==='top')return;const x=camera.position.x-center.x,z=camera.position.z-center.z;const m=Math.max(Math.abs(x),Math.abs(z),.01)
 const next={Norte:z<-.27*m,Sul:z>.27*m,Oeste:x<-.27*m,Leste:x>.27*m}
 if(Object.keys(next).some(k=>hidden[k as Side]!==next[k as Side]))setHidden(next);const nr=camera.position.y<H+.12;if(roof!==nr)setRoof(nr)})
 const all=p.cutaway==='all'||p.view==='top', none=p.cutaway==='none'||p.view==='first'||p.view==='webcam'||p.view==='seat'||!!xr
 const visible:Record<Side,boolean>={Norte:none||(!all&&!hidden.Norte),Sul:none||(!all&&!hidden.Sul),Oeste:none||(!all&&!hidden.Oeste),Leste:none||(!all&&!hidden.Leste)}
 // Top view retains walls as the plan perimeter but hides roof and fixtures above the floor.
 if(p.view==='top'&&!xr)Object.assign(visible,{Norte:true,Sul:true,Oeste:true,Leste:true})
 // Manual cutaway hides all walls, except when entering VR or first person.
 const showRoof=!!xr||(p.view!=='top'&&(none||(!all&&roof)))
 const furniture=ITEMS
 const drawFurniture=(id:ItemId)=>!(id==='ac'||id==='picture')||!!xr||(p.edit&&p.selected===id)||(p.view!=='top'&&visible.Leste)
 // Stable order during initial loading, independent of automatic cutaway.
 const initialFurniture=ITEMS.filter(i=>i.id!=='picture'&&i.id!=='ac').concat(ITEMS.filter(i=>i.id==='picture'||i.id==='ac'))
 const raySignature=JSON.stringify([p.palette,p.layout,p.height,p.controls,p.light,p.blindHeight,p.door,dogInside])
 const advancing=stage===1,visibleFurniture=stage>=2?furniture:initialFurniture.slice(0,furnitureCount)
 const advanceFurniture=()=>{
  p.onFurnitureProgress(furnitureCount/initialFurniture.length)
  if(furnitureCount>=initialFurniture.length){p.onLoadStage('walls');setStage(2)}
  else setFurnitureCount(n=>n+1)
 }
 useEffect(()=>{if(stage===1&&furnitureCount===0&&!before)setFurnitureCount(1)},[stage,furnitureCount,before])
 const finishInitial=()=>{if(initialDone.current)return;initialDone.current=true;setInitialReady(true);p.onLoadStage('ready');p.onReady(true)}
 useEffect(()=>{if(floorDetailed&&(!p.rayTracing||xr))finishInitial()},[floorDetailed,p.rayTracing,xr])

 return <><VRRig/><CameraRig key={p.view+(p.view==='seat'||p.view==='webcam'?p.palette:'')} view={p.view} dragging={dragging} layout={cameraLayout} before={before} height={p.height} onLookMode={p.onLookMode} seat={seat} gyroEnabled={p.gyroEnabled}/><SpatialAudioRig graph={p.spatialAudio} desk={cameraLayout.desk} height={p.height} view={p.view}/><LightFoley p={p} desk={cameraLayout.desk}/><AirFoley p={p}/><Lighting mode={p.light} blindMotion={blindMotion} quality={stage>=3} mobile={p.mobile} renderMode={p.renderMode}/>
 <Box p={[N/2,-.127,D/2]} s={[N,.25,D]} c="#77746e"/><Box p={[W/2,-.127,(L+D)/2]} s={[W,.25,L-D]} c="#77746e"/>
 {!floorDetailed&&<Suspense fallback={<FloorSurface/>}><Floor/><StagePainted id="floor" onPaint={()=>{if(stage===0){setStage(1);p.onLoadStage('furniture')}}}/></Suspense>}
 {stage>=1&&(before?<Suspense fallback={null}><BeforeFurniture seat={seat} seatActive={p.view==='seat'} light={colors[p.light].warm} height={p.height} onHeight={p.onHeight} keyLightOn={p.keyLightOn} keyLightBrightness={p.keyLightBrightness} keyLightTemperature={p.keyLightTemperature}/>{advancing&&<StagePainted id="before-furniture" onPaint={()=>{p.onFurnitureProgress(1);p.onLoadStage('walls');setStage(2)}}/>}</Suspense>:visibleFurniture.map((i,index)=><Suspense key={i.id} fallback={null}><CutawaySurface show={drawFurniture(i.id)}><Movable id={i.id} p={p} dragging={dragging} setDragging={setDragging} seat={seat}/></CutawaySurface>{advancing&&index===visibleFurniture.length-1&&<StagePainted id={i.id} onPaint={advanceFurniture}/>}</Suspense>))}
 {stage>=2&&<Suspense fallback={null}><Architecture blindMotion={blindMotion} p={{...p,door:p.door||dogInside,view:xr?'first':p.view}} visible={visible} ceiling={showRoof}/><Electrical top={p.view==='top'&&!xr} labels={p.outlets&&!xr} visible={visible}/>{stage===2&&<StagePainted id="walls" onPaint={()=>{p.onLoadStage('detail');setStage(3)}}/>}</Suspense>}
 {stage>=3&&<Suspense fallback={null}><Floor detail/>{(p.door||dogInside)&&<CorridorFloor/>}<OfficeDog audio={p.spatialAudio} requested={p.door} sofa={p.palette==='original'?{x:1.90,z:3.00,rotation:0}:p.layout.sofa} desk={before?BEFORE_DESK:p.layout.desk} before={p.palette==='original'} onOccupied={onDogOccupied}/>{!floorDetailed&&<StagePainted id="detail" onPaint={()=>{setFloorDetailed(true);if(p.rayTracing&&!xr){p.onLoadStage('raytrace');p.onRayProgress(0)}else finishInitial()}}/>}</Suspense>}
 <AdaptivePerformance mobile={p.mobile} mode={p.renderMode} enabled={initialReady} xr={!!xr} onDpr={p.onDpr}/><ShadowScheduler signature={raySignature+':'+p.renderMode+':'+p.keyLightBrightness+':'+p.keyLightTemperature+':'+(p.view==='seat')} door={p.door} dogInside={dogInside} mobile={p.mobile} seat={seat} seated={p.view==='seat'} enabled={stage>=3}/>
 {floorDetailed&&p.rayTracing&&!xr&&<RayTraceRig signature={raySignature} windowPower={(p.light==='day'?1.3:p.light==='sunset'?.85:.05)*blindTransmission(p.blindHeight/100,p.blindHeight===0?1.46:0)} ceilingPower={p.controls.ceiling?1.6:0} onStatus={p.onRayStatus} onProgress={p.onRayProgress} onReady={finishInitial} initial={!initialReady}/>}
 {stage>=3&&!xr&&p.dimensions&&<Dimensions top={p.view==='top'}/>}
 {stage>=3&&!xr&&p.edit&&p.selected&&<Selection id={p.selected} p={p.layout[p.selected]} top={p.view==='top'}/>}
 </>

}
export default function Room(p:SceneProps){return <SceneInteractions.Provider value={{state:p.controls,enabled:!p.edit,toggle:p.toggleControl,onAlexa:p.onAlexa,alexaPlaying:p.alexaPlaying,alexaTitle:p.alexaTitle,audioElement:p.audioElement}}><XR store={xrStore}><World {...p}/></XR></SceneInteractions.Provider>}
