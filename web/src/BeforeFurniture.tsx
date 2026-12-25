import {useMemo} from 'react'
import {useGLTF,useTexture} from '@react-three/drei'
import * as THREE from 'three'
import {Box,Furniture} from './Furniture'
import type {Vec} from './geometry'

// Actor locations from Content/VRTemplate/Maps/NewRoom2.umap, converted from cm to m.
// The owner corrected the actual Before setup to the east wall; its desk group is mirrored from NewRoom2.
// Imported FBXs preserve source geometry; remaining unavailable UE meshes are approximated.
function SourceModel({name,position,rotation=0,center=false,color,scale=[1,1,1]}:{name:string,position:Vec,rotation?:number,center?:boolean,color:string,scale?:Vec}){
 const {scene}=useGLTF(import.meta.env.BASE_URL+'models/before-'+name+'.glb')
 const model=useMemo(()=>{const copy=scene.clone(true);copy.traverse(o=>{if(o instanceof THREE.Mesh){o.castShadow=true;o.receiveShadow=true;o.material=new THREE.MeshStandardMaterial({color,roughness:.72})}});if(center){const b=new THREE.Box3().setFromObject(copy),c=b.getCenter(new THREE.Vector3());copy.position.sub(new THREE.Vector3(c.x,b.min.y,c.z))}return copy},[scene,color,center])
 return <group position={position} rotation={[0,rotation,0]} scale={scale}><primitive object={model}/></group>
}
export default function BeforeFurniture({light}:{light:number}){
 const screen=useTexture(import.meta.env.BASE_URL+'textures/mac-desktop.jpg');screen.colorSpace=THREE.SRGBColorSpace
 return <group name="before-original-NewRoom2">
 <group position={[2.3455,0,1.6134]} rotation={[0,-Math.PI/2,0]}>
 <Box p={[0,.706,0]} s={[1.40,.048,.70]} c="#aa8564" surface="wood"/>
 {[-.61,.61].map(x=><group key={x}>{[-.28,.28].map(z=><Box key={z} p={[x,.35,z]} s={[.048,.70,.048]} c="#262626" surface="metal"/>)}</group>)}
 <Box p={[0,.735,.15]} s={[.73,.008,.29]} c="#252525" surface="fabric" r={.005}/>
 <Box p={[-.095,.75,.15]} s={[.43,.021,.125]} c="#2b2b2b" r={.005}/>
 <Box p={[.24,.752,.15]} s={[.065,.035,.10]} c="#313131" r={.025}/>
 </group>
 <SourceModel name="table-support" position={[2.4355,.745,1.5987]} rotation={0} color="#3a3a39"/>
 <group position={[2.4255,1.045,1.4887]} rotation={[0,-Math.PI/2,0]}>
 <Box p={[0,.04,0]} s={[.4697,.29,.054]} c="#191919" r={.008}/>
 <mesh position={[0,.045,.028]}><planeGeometry args={[.444,.257]}/><meshStandardMaterial map={screen} emissiveMap={screen} emissive="#ffffff" emissiveIntensity={.28}/></mesh>
 <Box p={[0,-.143,-.018]} s={[.038,.10,.042]} c="#202020"/>
 <Box p={[0,-.19,.015]} s={[.21,.018,.20]} c="#202020" r={.006}/>
 </group>
 <group position={[1.9426,0,1.5658]} rotation={[0,Math.PI/2,0]}><Furniture id="chair" height={.73} doors={false} light={light}/></group>
 <group position={[1.704,0,4.013]} rotation={[0,0,0]}>
 <Box p={[0,.16,0]} s={[1.18,.32,.67]} c="#a69c91" r={.08} surface="fabric"/>
 <Box p={[0,.36,.025]} s={[.96,.17,.52]} c="#b8aea0" r={.07} surface="fabric"/>
 <Box p={[0,.63,-.23]} s={[.95,.44,.20]} c="#b8aea0" r={.07} surface="fabric"/>
 {[-.53,.53].map(x=><Box key={x} p={[x,.36,0]} s={[.12,.50,.65]} c="#a69c91" r={.05} surface="fabric"/>)}
 </group>
 <SourceModel name="estante" position={[1.12,0,.30]} rotation={Math.PI/2} scale={[.46,.39,.83]} center color="#a9a49d"/>
 <SourceModel name="television-panel" position={[1.974,.845,4.703]} rotation={-Math.PI/2} color="#a8947e"/>
 <group position={[1.924,0,.183]}>
 {[-.14,.14].flatMap(x=>[-.115,.115].map(z=><Box key={x+','+z} p={[x,.61,z]} s={[.018,1.22,.018]} c="#353535"/>))}
 {[.035,.40,.77,1.22].map(y=><Box key={y} p={[0,y,0]} s={[.306,.025,.251]} c="#9a8069" surface="wood"/>)}
 <Box p={[0,1.10,0]} s={[.22,.20,.22]} c="#efe1c4" em={light*.9} r={.01}/>
 </group>
 </group>
}
