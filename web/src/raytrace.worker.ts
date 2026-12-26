import {traceProbes} from './raytraceCore'
import type {ProbeInput} from './raytraceModel'
self.onmessage=(event:MessageEvent<ProbeInput>)=>{
 try{const rgba=traceProbes(event.data,progress=>self.postMessage({progress}));self.postMessage({ok:true,rgba},[rgba.buffer] as any)}
 catch(error){self.postMessage({ok:false,error:error instanceof Error?error.message:String(error)})}
}
