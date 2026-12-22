// A cast member is made by a web worker during the GLB decode and the
// first stretch on the river. Buffers travel by ownership transfer. Only
// the local joint controllers and shared materials stay on the main thread.
import {T,v,group,mesh,paint,textile,scanned} from './kit.js'
import {roles} from './roles.js'
import {horn,petal,tipsSwing} from './fringe.js'
import {tresses,glints,rushes} from './hair.js'
import {endSwing} from './wrap.js'
import {beardRig,beardSwing} from './beard.js'
import {hookFibers} from './filament.js'

const materials=[tresses,glints,textile,paint,horn,petal,rushes]

export function packGeometry(g,target,except){
 function attr(a){
   if(!a)return null
   // A few face attributes reference the shared MPFB bank. Never detach it.
   const data=a.array.buffer===except?a.array.slice():a.array
   target.add(data.buffer)
   return [data,a.itemSize,a.normalized]
 }
 const a={},m={}
 for(let key in g.attributes)a[key]=attr(g.attributes[key])
 for(let key in g.morphAttributes)m[key]=g.morphAttributes[key].map(attr)
 if(!g.boundingSphere)g.computeBoundingSphere()
 const {center,radius}=g.boundingSphere
 return {a,m,i:attr(g.index),cage:g.userData.cage,extent:[center.x,center.y,center.z,radius]}
}
export function recoverGeometry({a,m,i,cage,extent}){
 const g=new T.BufferGeometry()
 function attr(row){return new T.BufferAttribute(...row)}
 for(let key in a)g.setAttribute(key,attr(a[key]))
 if(i)g.setIndex(attr(i))
 for(let key in m)g.morphAttributes[key]=m[key].map(attr)
 if(extent)g.boundingSphere=new T.Sphere(v(...extent),extent[3])
 if(cage){g.userData.cage=cage;g.morphTargetsRelative=true}
 return g
}

export function packPattern(head,coat,buffers,base){
 const {spec,up,g,skull}=head
 const pack=g=>packGeometry(g,buffers,base)
 function item(obj){
   const data={flags:obj.userData,pose:[...obj.position.toArray(),...obj.quaternion.toArray(),...obj.scale.toArray()]}
   if(obj.isMesh){
     let mat=obj.material
     if(data.flags.whisker)mat=obj.geometry.attributes.curve?glints:tresses
     data.mat=materials.indexOf(mat)
     if(data.mat<0)throw Error('Unregistered head material '+mat.name)
     data.geo=pack(obj.geometry)
   }
   if(obj.children.length)data.parts=obj.children.map(item)
   return data
 }
 const {nose,lip,lipAnchor,id}=spec
 const {fabric,details,seam,knot,...rest}=coat
 return {id,head:{up,nose,lip,anchor:lipAnchor.toArray(),g:pack(g),parts:skull.children.map(item)},coat:{...rest,fabric:pack(fabric),details:pack(details),knot:knot.toArray(),seam:seam.map(r=>r.map(p=>[p.x,p.y,p.z,p.slot]))}}
}
export function assemblePattern({id,head,coat}){
 const {up,nose,lip,anchor,g,parts}=head
 const spec={...roles[id],articulate:scanned(id),nose,lip,lipAnchor:new T.Vector2(...anchor),faceCue:new T.Vector4(),still:new T.Matrix3()}
 const skull=new T.Group(),state=new T.Vector4()
 let fall,detail,charm,tail
 function add(parent,d){
   const obj=d.geo?mesh(parent,recoverGeometry(d.geo),materials[d.mat]):group(parent)
   obj.position.fromArray(d.pose);obj.quaternion.fromArray(d.pose,3);obj.scale.fromArray(d.pose,7)
   obj.userData=d.flags
   if(d.flags.strands)detail=obj
   if(d.flags.tuft)fall=obj
   if(d.flags.drop)charm=obj
   if(d.flags.tie)tail=obj
   if(d.mat===1)hookFibers(obj)
   if(d.flags.whisker)beardRig(obj,spec,state)
   d.parts?.forEach(data=>add(obj,data))
 }
 parts.forEach(d=>add(skull,d))
 const settle=spec.beard?beardSwing(spec,state):null
 const swing=tipsSwing(spec,fall,charm)
 const flutter=tail?endSwing(skull,spec,tail):null
 const groom={detail,nod(t,smile,talk,turn){
    settle?.(t,smile,talk,turn)
    swing(t,turn);flutter?.(t,turn)
 }}
 const pattern={...coat,knot:v().fromArray(coat.knot),fabric:recoverGeometry(coat.fabric),details:recoverGeometry(coat.details)}
 pattern.seam=coat.seam.map(row=>row.map(([x,y,z,slot])=>Object.assign(v(x,y,z),{slot})))
 return {head:{up,spec,skull,g:recoverGeometry(g),groom},coat:pattern}
}
