import {traceProbes} from './raytraceCore'
import type {ProbeInput} from './raytraceModel'
self.onmessage=(event:MessageEvent<ProbeInput>)=>{
 try{let last=0;const rgba=traceProbes(event.data,progress=>{if(progress-last>=.025||progress===1){last=progress;self.postMessage({progress})}});self.postMessage({ok:true,rgba},[rgba.buffer] as any)}
 catch(error){self.postMessage({ok:false,error:error instanceof Error?error.message:String(error)})}
}
