const {run}=require('./room.cjs')
const fs=require('fs')
run(async(p,snap,log)=>{
 let details=await p.evaluate(()=>{
    const {creek}=inspectRenderer()
    const results=[]
    for(const o of creek.children){
      if(o.userData.read!=='peach'||!o.isInstancedMesh)continue
      const g=o.geometry,m=o.material
      if(!g.boundingBox)g.computeBoundingBox()
      const result={name:m.name,program:m.customProgramCacheKey().slice(0,24),n:g.index?.count,vertices:g.attributes.position.count,bb:[...g.boundingBox.min.toArray(),...g.boundingBox.max.toArray()].map(n=>+n.toFixed(2)),instances:o.instanceMatrix.count}
      if(m.name==='Cedar'){
        result.pos=Array.from(g.attributes.position.array)
        result.ids=Array.from(g.index.array)
        result.placement=Array.from(o.instanceMatrix.array)
      }
      results.push(result)
    }
    return results
 })
 fs.writeFileSync('test/tree-check.json',JSON.stringify(details))
 for(const {pos,ids,placement,...item} of details)log(JSON.stringify(item))
},{width:964,height:533})
