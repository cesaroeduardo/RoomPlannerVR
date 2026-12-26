export const SCENE_DEFAULTS={roomDoor:false,cabinet0:false,cabinet1:false,cabinet2:false,cabinet3:false,keyLight:true,ceiling:true,windowLamp:true,floorLamp:true,beforeLamp:true,pcLeds:true,acOn:false,monitorMain:true,monitorSecondary:true,tv:true} as const
export type SceneControl=keyof typeof SCENE_DEFAULTS
export type SceneStates=Record<SceneControl,boolean>
export const CABINET_KEYS=['cabinet0','cabinet1','cabinet2','cabinet3'] as const
export const newSceneStates=():SceneStates=>({...SCENE_DEFAULTS})
export function changeSceneControl(state:SceneStates,key:SceneControl,value?:boolean):SceneStates{return {...state,[key]:value??!state[key]}}
export function allCabinetDoors(state:SceneStates,value:boolean):SceneStates{return {...state,cabinet0:value,cabinet1:value,cabinet2:value,cabinet3:value}}
