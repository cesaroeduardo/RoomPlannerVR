import {createContext,useContext} from 'react'
import type {ThreeEvent} from '@react-three/fiber'
import {newSceneStates,type SceneControl,type SceneStates} from './sceneControls'
type Interaction={state:SceneStates,enabled:boolean,toggle:(id:SceneControl)=>void,onAlexa:()=>void,alexaPlaying:boolean}
export const SceneInteractions=createContext<Interaction>({state:newSceneStates(),enabled:false,toggle:()=>{},onAlexa:()=>{},alexaPlaying:false})
export function useInteractions(){return useContext(SceneInteractions)}
export function sceneClick(scene:Interaction,id:SceneControl){
 if(!scene.enabled)return undefined
 return (e:ThreeEvent<MouseEvent>)=>{if(e.delta>5)return;e.stopPropagation();scene.toggle(id)}
}
