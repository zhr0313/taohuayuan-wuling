import {T} from './kit.js'

// Three frustum-tests a whole InstancedMesh as a single sphere. Keep the
// matching material batch but compact its transform list for EACH camera.
// Objects may be visible only in the water, and a tree behind the player
// can still be a shadow caster. Leave the original geometry untouched.
export function onInlet(tag,m,i){
 const z=m[16*i+14]
 return tag==='peach'?z<(m[16*i+12]<-4?30.37:35.64):z<=34.84
}
export function visibilityList(){
 let morning=false
 const list=[],memo=new WeakMap(),banks=[]
 // A few indexed strips keep long river meshes in a single draw.
 // A whole strip is excluded only when its expanded bounds miss the
 // viewing frustum. Use the same test for the oblique water camera.
 function reach(g,orchard=false){
    const p=g.attributes.position.array,src=g.index.array
    const cells=new Map()
    for(let i=0;i<src.length;i+=3){
       const a=src[i],b=src[i+1],c=src[i+2]
       const k=Math.floor((p[3*a+2]+p[3*b+2]+p[3*c+2])/18)
       let cell=cells.get(k)
       if(!cell)cells.set(k,cell={row:k,box:new T.Box3(),size:0})
       cell.size+=3
       for(let j=i;j<i+3;j++){
          const n=src[j]*3,lo=cell.box.min,hi=cell.box.max
          lo.x=Math.min(lo.x,p[n]);lo.y=Math.min(lo.y,p[n+1]);lo.z=Math.min(lo.z,p[n+2])
          hi.x=Math.max(hi.x,p[n]);hi.y=Math.max(hi.y,p[n+1]);hi.z=Math.max(hi.z,p[n+2])
       }
    }
    const bands=Array.from(cells.values()).sort((a,b)=>a.row-b.row)
    let end=0
    for(const q of bands){
      q.box.expandByScalar(.256)
      q.begin=q.cursor=end
      end+=q.size
    }
    const packed=new src.constructor(src.length)
    for(let i=0;i<src.length;i+=3){
       const a=src[i],b=src[i+1],c=src[i+2]
       const q=cells.get(Math.floor((p[3*a+2]+p[3*b+2]+p[3*c+2])/18))
       packed[q.cursor++]=a;packed[q.cursor++]=b;packed[q.cursor++]=c
    }
    g.setIndex(new T.BufferAttribute(packed,1))
    banks.push({g,bands,orchard})
 }
 const frustum=new T.Frustum(),clip=new T.Matrix4()
 const m=new T.Matrix4()
 function track(mesh,zone,wind=.23){
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
   const n=mesh.instanceMatrix.count
   const entry={mesh,zone,wind,box:mesh.geometry.boundingBox,rest:new Float32Array(n*16),
      blocks:Array.from({length:n},()=>new T.Box3()),ids:new Int32Array(n),length:0}
   mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   list.push(entry);memo.set(mesh,entry)
   if(zone==='stream'||zone==='slope')cache(mesh)
 }
 function cache(mesh){
    const batch=memo.get(mesh)
    if(!batch)return
    const {rest,blocks,box,wind,ids}=batch
    mesh.instanceMatrix.clearUpdateRanges()
    batch.length=mesh.count
    rest.set(mesh.instanceMatrix.array)
    for(let i=0;i<mesh.count;i++){
      m.fromArray(rest,i*16)
      blocks[i].copy(box).applyMatrix4(m).expandByScalar(wind)
      ids[i]=i
    }
 }
 function prepare(cam){
    cam.updateMatrixWorld()
    clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
    frustum.setFromProjectionMatrix(clip)
    return frustum
 }
 function draw(cam,onWater,full,fork=false){
    prepare(cam)
    const hiddenBend=onWater&&morning&&!full&&cam.position.z>55.63
    if(onWater&&morning)for(const {g,bands,orchard} of banks){
      if(full){g.setDrawRange(0,g.index.count);continue}
      let start=-1,end=0
      if(!orchard||!hiddenBend)for(let j=0;j<bands.length;j++){
          const q=bands[j]
          if(!frustum.intersectsBox(q.box))continue
          if(start===-1)start=q.begin
          end=q.begin+q.size
      }
      if(start===-1)start=0
      g.setDrawRange(start,end-start)
    }
    for(const {mesh,zone,length,blocks,ids,rest} of list){
      if(onWater!==(zone==='stream')||!mesh.visible)continue
      if(!morning&&mesh.userData.terrace)continue
      if(hiddenBend){mesh.count=0;continue}
      const attr=mesh.instanceMatrix,a=attr.array
      let count=0,changed=false
      for(let i=0;i<length;i++){
        if(morning&&onWater&&!onInlet(mesh.userData.read,rest,i))continue
        if(morning&&onWater&&!full&&mesh.material.name.startsWith('Petal')&&Math.abs(rest[16*i+14]-cam.position.z)>31.73)continue
        if(fork&&mesh.userData.read==='shoreRock'&&rest[16*i+14]<-5)continue
        if(!full&&!frustum.intersectsBox(blocks[i]))continue
        if(ids[count]!==i){
          for(let n=0;n<16;n++)a[16*count+n]=rest[16*i+n]
          ids[count]=i
          changed=true
        }
        count++
      }
      mesh.count=count
      if(changed){
        // A culled parent may skip this upload. Keeping the whole compact
        // list dirty prevents stale transforms when a later view expands it.
        attr.clearUpdateRanges()
        attr.needsUpdate=true
      }
    }
 }
 return {track,cache,draw,prepare,reach,opening:flag=>{morning=flag},transforms:mesh=>memo.get(mesh)?.rest}
}

// Bound every water triangle rather than using an estimated distance to
// the river. On dry land the entire reflection can often be skipped.
export function visibleRiver(geometry,lists){
 const p=geometry.attributes.position,ix=geometry.index
 const sections=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 const read=(pt,j)=>pt.fromBufferAttribute(p,ix?ix.getX(j):j)
 for(let i=0;i<(ix?.count??p.count);i+=3){
   read(a,i);read(b,i+1);read(c,i+2)
   const k=Math.floor((a.x+b.x+c.x)/6)
   if(!sections.has(k))sections.set(k,new T.Box3())
   sections.get(k).expandByPoint(a).expandByPoint(b).expandByPoint(c)
 }
 for(const box of sections.values())box.expandByScalar(.18)
 return cam=>{
    const f=lists.prepare(cam)
    for(const box of sections.values())if(f.intersectsBox(box))return true
    return false
 }
}

// Reflections, actor depth and the final view all use the same pose.
// The sky is the only object that follows the reflected eye separately.
export function updateVisible(root){
 if(!root.visible)return
 if(root.matrixWorldAutoUpdate)root.updateWorldMatrix(false,false)
 for(const child of root.children)updateVisible(child)
}
