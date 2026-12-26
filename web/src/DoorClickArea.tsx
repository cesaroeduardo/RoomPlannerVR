import * as THREE from 'three'
import type {Vec} from './geometry'
import {sceneClick,useInteractions} from './SceneInteractions'
import type {SceneControl} from './sceneControls'
/** A full-size transparent picking plane for the original doorway / cabinet
 * opening. It contributes no color, depth, lights or shadows. */
export default function DoorClickArea({control,position,width,height}:{control:SceneControl,position:Vec,width:number,height:number}){
 const scene=useInteractions()
 if(!scene.enabled)return null
 return <mesh name={'Área de clique '+control} position={position} onClick={sceneClick(scene,control)} castShadow={false} receiveShadow={false}>
  <planeGeometry args={[width,height]}/><meshBasicMaterial side={THREE.DoubleSide} transparent opacity={0} colorWrite={false} depthWrite={false}/>
 </mesh>
}
