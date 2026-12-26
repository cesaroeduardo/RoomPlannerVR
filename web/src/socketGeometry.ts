import * as THREE from 'three'
/** Visual representation of the Brazilian three-round-hole socket.
 * The actual current rating of the user's outlets is not inferred. */
export const BR_SOCKET_HOLES=[[-.0095,-.0015],[.0095,-.0015],[0,.0015]] as const
export const BR_SOCKET_RADIUS=.002
function roundedRect(w:number,h:number,r:number){
 const s=new THREE.Shape(),x=w/2,y=h/2
 s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y)
 return s
}
function recess(path:THREE.Path){
 const x=.0165,y=.0104,corner=.0055
 path.moveTo(-x+corner,-y);path.lineTo(x-corner,-y);path.lineTo(x,-.0035);path.lineTo(x,.0035);path.lineTo(x-corner,y);path.lineTo(-x+corner,y);path.lineTo(-x,.0035);path.lineTo(-x,-.0035);path.closePath()
 return path
}
export function brazilianSocketGeometry(){
 const rim=roundedRect(.045,.035,.0035)
 rim.holes.push(recess(new THREE.Path()))
 const face=recess(new THREE.Shape()) as THREE.Shape
 for(const [x,y] of BR_SOCKET_HOLES){const hole=new THREE.Path();hole.absarc(x,y,BR_SOCKET_RADIUS,0,Math.PI*2,true);face.holes.push(hole)}
 return {rim:new THREE.ExtrudeGeometry(rim,{depth:.004,bevelEnabled:true,bevelThickness:.00045,bevelSize:.00045,bevelSegments:2,curveSegments:8}),face:new THREE.ShapeGeometry(face,20)}
}
