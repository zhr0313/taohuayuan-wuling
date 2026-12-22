import {integrate} from './distance.js'
import {receiveLight} from './keylight.js'
import {T,min,max} from './kit.js'
// Index-only simplifications. The original animated attributes are reused by every level.
const cache=new WeakMap()
function reduced(src,level){
 if(level===0||!src.index||src.index.count<420||src.attributes.position.usage===T.DynamicDrawUsage&&!src.userData.tube)return src
 let levels=cache.get(src)
 if(!levels)cache.set(src,levels=[src])
 if(levels[level])return levels[level]
 if(src.userData.cage&&level===2&&levels[1])return levels[1]
 if(src.userData.cage&&level===1&&levels[2])return levels[2]
 const g=new T.BufferGeometry()
 g.attributes=src.attributes
 g.morphAttributes=src.morphAttributes
 g.morphTargetsRelative=src.morphTargetsRelative
 const p=src.attributes.position.array,old=src.index.array,n=p.length/3
 const {cage,grid,tube}=src.userData
 if(src.attributes.curve){
    // At conversational distance a flyaway is a fraction of a pixel.
    // Resample complete curves. Never jump from one hair to its neighbour.
    // Leave blinking eyelashes and eyebrows at their authored resolution.
    if(old.length<12000||src.morphAttributes.position)return src
    let n=0,j=0,strand=0
    const tapered=new old.constructor(old.length)
    const curve=src.attributes.curve.clone()
    const w=curve.array
    while(j<old.length){
       const first=j
       j+=6
       while(j<old.length&&old[j]===old[j-6]+2)j+=6
       const count=(j-first)/6
       const keep=count<6||((strand++*0.61803398875)%1)<.617
       if(!keep)continue
       const step=count<6?1:count<14?2:3
       const weight=count<6?1:1.49
       let k=0,a=old[first]
       w[4*a+3]*=weight;w[4*a+7]*=weight
       for(;k<count;k+=step){
          const b=old[first]+2*min(k+step,count)
          w[4*b+3]*=weight;w[4*b+7]*=weight
          tapered[n++]=a;tapered[n++]=a+1;tapered[n++]=b
          tapered[n++]=b;tapered[n++]=a+1;tapered[n++]=b+1
          a=b
       }
    }
    g.attributes={...src.attributes,curve}
    g.setIndex(new T.BufferAttribute(tapered.slice(0,n),1))
 }else if(cage&&level<=2){
  // The original quad corners are every sixth index of each group of
  // Catmull-Clark subfaces. Retaining them keeps the eyelids, nostrils,
  // fingers and UV seams intact without a second set of morph textures.
  const base=new old.constructor(old.length/4)
  let b=0
  for(let k=0;k<old.length;k+=24){
    const A=old[k],B=old[k+6],C=old[k+12],D=old[k+18]
    base[b++]=A;base[b++]=B;base[b++]=C
    base[b++]=A;base[b++]=C;base[b++]=D
  }
  g.setIndex(new T.BufferAttribute(base,1))
 }else if(tube){
   const {n:cols,m:height}=tube,ix=[]
   const sx=height===32?(level>1?2:1):level>=3?4:2
   const sy=height===32?(level>1?2:1):level>2?4:2
   if(sx===1&&sy===1)return src
   g.userData.fabricStep=level>=2?2:1
   // All 64 vertices on a sewn edge remain shared with the bodice.
   // Between the first ring and the next ring reduce in a triangle fan.
   let k=0
   while(k<height){
    const next=min(height,k+(k>=54?1:sy))
    const first=k===0&&height===62
    const stride=first?1:sx
    for(let i=0;i<cols;i+=sx){
      const u=cols*k,v=cols*next,a=(i+sx)%cols
      for(let q=i;q<i+sx;q+=stride)ix.push(u+q,u+(q+stride)%cols,v+i)
      ix.push(u+a,v+a,v+i)
    }
    k=next
   }
   g.setIndex(ix)
 }else{
  // Reserve the armhole boundary and do not pick isolated vertices from
  // the unused panels inside it (their normals are zero).
  const used=new Uint8Array(n),keep=src.userData.fixed
  for(let i=0;i<old.length;i++)used[old[i]]=1
  const cell=cage?.0114:level===1?.0047:level===2?.0096:.0211
  const hash=new Map(),near=new Uint32Array(n)
  const inv=1/cell
  for(let i=0;i<n;i++){
   near[i]=i
   if(!used[i]||keep?.[i])continue
   if(grid&&i<grid.w*grid.h){
    const col=i%grid.w,row=Math.floor(i/grid.w)
    const index=(row&~1)*grid.w+(col&~1)
    if(used[index])near[i]=index
    continue
   }
   if(grid&&level<2)continue
   let x=p[3*i]*inv,y=p[3*i+1]*inv,z=p[3*i+2]*inv
   let key=Math.round(x)+Math.round(y)*1024+Math.round(z)*1048576
   let id=hash.get(key)
   if(id===undefined)hash.set(key,i)
   else near[i]=id
  }
  let faces=new old.constructor(old.length),j=0
  for(let i=0;i<old.length;i+=3){
   let a=near[old[i]],b=near[old[i+1]],c=near[old[i+2]]
   if(a===b||b===c||c===a)continue
   faces[j++]=a;faces[j++]=b;faces[j++]=c
  }
  g.setIndex(new T.BufferAttribute(faces.slice(0,j),1))
 }
 g.boundingSphere=src.boundingSphere
 levels[level]=g
 return g
}
// Encode actor coverage in the offscreen alpha channel so the floor's
// directional shadow doesn't suppress the diffuse bounce off skin and cloth.
let ready=false
export const surfaceReady=()=>{ready=true}
const marked=new WeakMap()
function mark(mat){
 if(marked.has(mat))return marked.get(mat)
 const program=mat.customProgramCacheKey()
 let stage=mat
 if(mat.isMeshStandardMaterial){
   stage=mat.clone()
   stage.userData=mat.userData
   stage.onBeforeCompile=mat.onBeforeCompile
   tag(stage,program,true)
 }
 tag(mat,program,false)
 marked.set(mat,stage)
 return stage
}
function tag(mat,program,distant){
 const patch=mat.onBeforeCompile
 const tissue=program==='skin'||program==='tripo-skin'||program==='palm'
 const coverage=tissue?'.386':'.57'
 const complex=program==='skin'||program==='tripo-skin'||program==='homespun'
 mat.customProgramCacheKey=()=>program+(distant?' /stage':' /actor')+(complex&&ready?' /ready':'')
 mat.onBeforeCompile=(shader,renderer)=>{
  patch.call(mat,shader,renderer)
  if(mat.isMeshStandardMaterial){
   if(distant)integrate(shader,program)
   receiveLight(shader,tissue,distant)
   // Compress only the pale, nearly uncoloured sky highlight on dark
   // hair. Keep cloth, silk ties, silver hair and the separately drawn
   // fine strands independent of this correction.
   if(program==='coiffure'){
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       float shine=dot(outgoingLight,vec3(.2126,.7152,.0722));
       vec3 warm=outgoingLight/(1.+max(0.,shine-.033)*9.8);
       vec3 strands=diffuseColor.rgb*(.84+.48*clamp(shine*4.,0.,1.))+.009*edge;
       outgoingLight=mix(outgoingLight,mix(warm,strands,.726),dark*smoothstep(.027,.129,shine));
       #include <opaque_fragment>`)
   }
   // MSAA can shade the centre of an uncovered pixel on a subpixel
   // pleat. Interpolate colour and cloth coordinates on the triangle.
   if(program==='homespun'){
    for(const pass of ['vertex','fragment']){
     const chunk='color_pars_'+pass
     const name=pass+'Shader'
     shader[name]=shader[name].replace('#include <'+chunk+'>',T.ShaderChunk[chunk])
       .replace(/varying (vec[234]) (loom|vColor);/g,'centroid varying $1 $2;')
    }
   }
   // Keep bad samples out of the floating-point depth of field pass,
   // including tiny edge-on triangles at the very edge of the frustum.
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(any(isnan(outgoingLight))||any(isinf(outgoingLight)))outgoingLight=diffuseColor.rgb*.77;
    outgoingLight=clamp(outgoingLight,vec3(0.),vec3(12.));
    #include <opaque_fragment>`)
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <dithering_fragment>','#include <dithering_fragment>\ngl_FragColor.a='+coverage+';')
 }
}
export function measure(rig){
 const items=[]
 rig.traverse(o=>{
  if(!o.isMesh)return
  if(o.material.userData.wisp){items.push({o,original:o.geometry,hair:true});return}
  if(o.material.transparent)return
  const stage=mark(o.material)
  if(o.material.isMeshLambertMaterial){
   // Strand details disappear before the silhouette or skin mesh.
   items.push({o,original:o.geometry,hair:true});return
  }
  o.layers.enable(2)
  const face=o.geometry.userData.cage==='face'
  // Three builds the morph atlas per geometry. Replacing the head for
  // every LOD used to upload the same seven expression layers up to 4x.
  // Keep one live geometry per face and exchange only its index buffer.
  const original=face?Object.assign(Object.create(o.geometry),{index:o.geometry.index}):o.geometry
  items.push({o,original,face,full:o.material,stage,embroidery:o.material.customProgramCacheKey().startsWith('homespun')})
 })
 let current=-1
 const setLevel=dist=>{
  const tier=dist<1.231+(current===0?.116:0)?0:dist<3.477+(current===1?.281:0)?1:dist<8.61+(current===2?.62:0)?2:3
  if(tier===current)return
  current=tier
  for(let {o,original,hair,full,stage,embroidery,face} of items){
    if(hair){
       o.visible=tier<2
       if(o.visible&&original.attributes.curve)o.geometry=reduced(original,tier)
    }else{
      const detail=reduced(original,tier)
      if(face)o.geometry.setIndex(detail.index)
      else o.geometry=detail
      o.material=tier>0?stage:full
    }
  }
 }
 setLevel.reset=()=>{current=-1}
 setLevel.prepare=function*(){
    // Build commonly used index ranges in small slices. The camera
    // can interrupt at any time without changing the live pose or tier.
    let start=performance.now()
    for(const tier of [2,3,1])for(const {original,hair} of items){
       if(!hair||tier===1&&original.attributes.curve)reduced(original,tier)
       if(performance.now()-start>2.55){yield;start=performance.now()}
    }
 }
 return setLevel
}
