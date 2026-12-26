import type {Object3D,Mesh,Material} from 'three'
/**
 * The cutaway is a view operation only. Three's shadow pass checks
 * object.visible and material.visible, but uses a separate depth material.
 * Keep both visible to that pass; suppress color/depth writes in the main
 * camera pass and remove picking. Restore the exact original settings.
 */
export function hideFromCamera(group:Object3D):()=>void{
 const restore:(()=>void)[]=[],seen=new Set<Material>()
 group.traverse(obj=>{
  if(!(obj as Mesh).isMesh)return
  const mesh=obj as Mesh,raycast=mesh.raycast
  mesh.raycast=()=>{}
  restore.push(()=>{mesh.raycast=raycast})
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(seen.has(material))continue
   seen.add(material)
   const colorWrite=material.colorWrite,depthWrite=material.depthWrite
   material.colorWrite=false;material.depthWrite=false
   restore.push(()=>{material.colorWrite=colorWrite;material.depthWrite=depthWrite})
  }
 })
 return ()=>{for(const reset of restore.reverse())reset()}
}
