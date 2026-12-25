import {useMemo,useRef,type RefObject} from 'react'
import {useFrame} from '@react-three/fiber'
import {useGLTF} from '@react-three/drei'
import * as THREE from 'three'
import {Box,Furniture} from './Furniture'
import {useInteractions,sceneClick} from './SceneInteractions'
import {BEFORE_DESK,BEFORE_CHAIR,type Vec,type Pose} from './geometry'

// Actor locations from Content/VRTemplate/Maps/NewRoom2.umap, converted from cm to m.
// The owner corrected the actual Before setup to the east wall; its desk group is mirrored from NewRoom2.
// Imported FBXs preserve source geometry; remaining unavailable UE meshes are approximated.
function SourceModel({name,position,rotation=0,center=false,color,scale=[1,1,1]}:{name:string,position:Vec,rotation?:number,center?:boolean,color:string,scale?:Vec}){
 const {scene}=useGLTF(import.meta.env.BASE_URL+'models/before-'+name+'.glb')
 const model=useMemo(()=>{const copy=scene.clone(true);copy.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.material=new THREE.MeshStandardMaterial({color,roughness:.72})}});if(center){const b=new THREE.Box3().setFromObject(copy),c=b.getCenter(new THREE.Vector3());copy.position.sub(new THREE.Vector3(c.x,b.min.y,c.z))}return copy},[scene,color,center])
 return <group position={position} rotation={[0,rotation,0]} scale={scale}><primitive object={model}/></group>
}
export default function BeforeFurniture({light,height,onHeight,keyLightOn,keyLightBrightness,keyLightTemperature,seat,seatActive}:{light:number,height:number,onHeight:(n:number)=>void,keyLightOn:boolean,keyLightBrightness:number,keyLightTemperature:number,seat:RefObject<Pose>,seatActive:boolean}){
 const scene=useInteractions(),chair=useRef<THREE.Group>(null)
 useFrame(()=>{const q=seatActive?seat.current:BEFORE_CHAIR;if(chair.current){chair.current.position.set(q.x,0,q.z);chair.current.rotation.y=q.rotation*Math.PI/180}})
 return <group name="before-original-NewRoom2">
 {/* Owner confirmed that the equipment is identical, only relocated to the east wall. */}
 <group position={[BEFORE_DESK.x,0,BEFORE_DESK.z]} rotation={[0,BEFORE_DESK.rotation*Math.PI/180,0]}>
 <Furniture id="desk" height={height} onHeight={onHeight} doors={false} light={light} keyLightOn={keyLightOn} keyLightBrightness={keyLightBrightness} keyLightTemperature={keyLightTemperature}/>
 </group>
 <group ref={chair} position={[BEFORE_CHAIR.x,0,BEFORE_CHAIR.z]} rotation={[0,BEFORE_CHAIR.rotation*Math.PI/180,0]}><Furniture id="chair" height={height} doors={false} light={light}/></group>
 {/* Original living-room layout: compact L-shaped chaise facing the rack/TV. */}
 <group name="Sofá em L original" position={[1.90,0,3.00]}>
 <Box p={[0,.17,0]} s={[1.62,.34,.74]} c="#706052" r={.075} surface="fabric"/>
 <Box p={[.49,.17,.51]} s={[.64,.34,.83]} c="#706052" r={.075} surface="fabric"/>
 <Box p={[-.37,.37,.045]} s={[.66,.17,.56]} c="#827164" r={.065} surface="fabric"/>
 <Box p={[.13,.37,.045]} s={[.32,.17,.56]} c="#827164" r={.06} surface="fabric"/>
 <Box p={[.49,.37,.43]} s={[.58,.17,1.21]} c="#827164" r={.065} surface="fabric"/>
 {[-.47,.02,.49].map(x=><Box key={x} p={[x,.64,-.27]} s={[.49,.43,.19]} c="#827164" r={.075} surface="fabric"/>)}
 <Box p={[-.755,.37,0]} s={[.11,.49,.71]} c="#706052" r={.05} surface="fabric"/>
 <Box p={[.755,.37,.23]} s={[.11,.49,1.17]} c="#706052" r={.05} surface="fabric"/>
 </group>
 <group name="Luminária original no canto da janela" position={[1.924,0,.183]} onClick={sceneClick(scene,'beforeLamp')}>
 {[-.14,.14].flatMap(x=>[-.115,.115].map(z=><Box key={x+','+z} p={[x,.61,z]} s={[.018,1.22,.018]} c="#353535"/>))}
 {[.035,.40,.77,1.22].map(y=><Box key={y} p={[0,y,0]} s={[.306,.025,.251]} c="#9a8069" surface="wood"/>)}
 <Box p={[0,1.10,0]} s={[.22,.20,.22]} c="#efe1c4" em={scene.state.beforeLamp?light*.9:0} r={.01}/>
 <pointLight position={[0,1.12,0]} color="#ffd3a2" intensity={scene.state.beforeLamp?light*3.5:0} distance={2.5}/></group>
 <SourceModel name="television-panel" position={[1.974,.845,4.703]} rotation={-Math.PI/2} color="#a8947e"/>
 <group name="TV original no rack" onClick={sceneClick(scene,'tv')} position={[1.974,1.54,4.643]} rotation={[0,Math.PI,0]}>
 <Box p={[0,0,0]} s={[1.06,.608,.046]} c="#1d1e20" r={.007}/>
 <Box p={[0,.002,.025]} s={[1.025,.574,.004]} c={scene.state.tv?"#303a43":"#08090a"} em={scene.state.tv?.35:0} r={.002}/>
 <Box p={[0,-.294,.028]} s={[.018,.002,.001]} c="#808387"/>
 </group>
 </group>
}
