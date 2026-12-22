import {T} from './kit.js'

// The large pauses on first entering the cave, on looking across the bridge,
// and at the last ferry are mostly *first* draws (compilation and texture
// uploads). Stage those draws in a 4px target, on spare frames. Reuse actual
// materials, transforms and geometry without attaching a node to two parents.
export function prepareLight(gl,world,halfFloat){
 const eye=new T.PerspectiveCamera(35,1,.01,1)
 eye.position.set(0,1201,0);eye.updateMatrixWorld()
 // Use the same sample count as the real half-float colour target.
 // Metal also keys the pipeline by sample count, including for hair alpha.
 const dry=new T.WebGLRenderTarget(4,4,{type:halfFloat,samples:0})
 const scene=new T.Scene()
 scene.matrixWorldAutoUpdate=false;scene.fog=world.fog
 const town=[],waiting=[]
 world.traverse(o=>{
    if(o.isLight){
       const lamp=Object.create(o)
       lamp.visible=true
       town.push(lamp)
    }
 })
 const secondary=new Map(),renew=new Set()
 const batches=[],stats={attempted:0,batches:0,largest:0,late:0}
 const canParallel=gl.extensions.has('KHR_parallel_shader_compile')
 const listed=new Map()
 let failed=false
 function draw(items,compile){
    // Do not touch the cached shadow map or the visible camera's pose.
    const last=gl.getRenderTarget(),auto=gl.shadowMap.autoUpdate,need=gl.shadowMap.needsUpdate
    try{
      scene.children=town.concat(items)
      gl.shadowMap.autoUpdate=gl.shadowMap.needsUpdate=false
      gl.setRenderTarget(dry)
      if(compile){
        gl.compile(scene,eye)
      }else gl.render(scene,eye)
    }finally{
      scene.children=[]
      gl.setRenderTarget(last)
      gl.shadowMap.autoUpdate=auto;gl.shadowMap.needsUpdate=need
    }
 }
 function submit(nodes,cast=false){
   if(failed)return
   const objects=[]
   for(const root of nodes)root.traverse(o=>{
      if(!(o.isMesh||o.isSprite||o.isPoints||o.isLine)||!o.material||Array.isArray(o.material))return
      if(cast&&(o.material.userData.wisp||o.material.transparent))return
      const key=o.geometry.id+'/'+o.material.id+'/'+(o.isInstancedMesh?1:0)
      if(listed.has(key))return
      const proxy=Object.create(o)
      proxy.children=[]
      proxy.visible=true;proxy.frustumCulled=false
      if(o.isInstancedMesh)proxy.count=1
      // The original may change its LOD between scheduling and submission.
      proxy.material=o.material;proxy.geometry=o.geometry
      // Link one representative of each expensive variant a second time
      // after texture upload. On some ANGLE / Metal drivers the initial
      // pipeline for a cold-linked, long fragment shader is much slower.
      const signature=proxy.material.customProgramCacheKey()
      if(/^(skin|tripo-skin|homespun) \/(actor|stage)$/.test(signature)){
        if(!secondary.has(signature))secondary.set(signature,proxy)
        renew.add(proxy.material)
      }
      objects.push(proxy)
      listed.set(key,true)
   })
   if(!objects.length)return
   {
      // Ask the driver for future programs first. Keep the first real
      // buffer uploads small even when the browser cannot compile in parallel.
      if(canParallel)for(let i=0;i<objects.length;i+=24)waiting.push([objects.slice(i,i+24),true])
      for(let i=0;i<objects.length;){
        let j=i,budget=66500
        while(j<objects.length&&j<i+9&&budget>0){
           const g=objects[j++].geometry
           budget-=(g.attributes.position?.count||0)*(1+.87*(g.morphAttributes.position?.length||0))
        }
        batches.push([objects.slice(i,j),false])
        i=j
      }
   }
 }
 function one(){
    if(failed||!waiting.length&&!batches.length)return
    const start=performance.now(),job=waiting.shift()||batches.shift()
    try{draw(...job)}
    catch(e){
      failed=true;stats.error=e.message
      batches.length=waiting.length=0
      console.warn('材质将在切换场景时准备',e.message)
    }
    stats.attempted+=job[0].length
    const dt=performance.now()-start
    stats.batches++;stats.largest=Math.max(stats.largest,+dt.toFixed(1))
    if(dt>14)stats.late++
 }
 function relink(use){
   use()
   for(const m of renew)m.needsUpdate=true
   for(const proxy of secondary.values())draw([proxy],false)
   secondary.clear();renew.clear()
 }
 return {submit,one,relink,stats,pending:()=>waiting.length+batches.length,
   finish(){listed.clear();dry.dispose()}}
}
