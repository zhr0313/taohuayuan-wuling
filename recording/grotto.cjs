// Walk both edges of the cave as well as the automatic centreline.
// The crown check includes triangles in the empty parts of alpha cards.
const {run}=require('./room.cjs')
const assert=require('node:assert/strict')
run(async(p,snap,log)=>{
 const report=await p.evaluate(()=>{
   gotoLesson(5);take(.01)
   let {scene,T,corridor,path}=inspectRenderer(),near=999,leaf=999,count=0
   const trees=scene.getObjectByName('桑竹之属')
   const point=new T.Vector3()
   for(let o of trees.children){
      if(!o.isMesh||o.isInstancedMesh||!o.material.map)continue
      const a=o.geometry.attributes.position
      for(let i=0;i<a.count;i++){
         point.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
         if(point.z<-.5||point.z>16||point.y<12.7||point.y>17)continue
         leaf=Math.min(leaf,Math.abs(point.x-path(-point.z)))
         count++
      }
   }
   const errors=[]
   for(let j=-1900;j<150;j++){
      const d=j/100,x=path(d),[a,b]=corridor(d)
      near=Math.min(near,x-a,b-x)
      if(x<a||x>b||testFence(x,d))errors.push([x,d,a,b])
   }
   let edge=0
   for(let j=-181;j<13;j++){
     const d=j/10,[a,b]=corridor(d)
     if(b-a>10)continue
     if(!testFence(a-.025,d)||!testFence(b+.025,d))edge++
   }
   return {near,leaf,count,errors:errors.length,first:errors.slice(0,3),edge}
 })
 log('passage',JSON.stringify(report))
 assert.equal(report.errors,0);assert.equal(report.edge,0);assert(report.near>.12)
 assert(report.leaf>1.2&&report.count>0)
 await p.evaluate(()=>document.getElementById('outcrop').click())
 let track=[],last
 for(const [end,name] of [[3.5,'bend'],[5.43,'glow'],[6.53,'flight'],[7.6,'verse'],[9.03,'hill']]){
   const frames=await p.evaluate(({start,end})=>{
     const list=[],n=Math.ceil((end-start)*20)
     for(let i=0;i<n;i++){
       take((end-start)/n)
       const [x,d,yaw]=state()
       list.push([x,d,yaw,+testFence(x,d)])
     }
     return list
   },{start:last||0,end})
   track.push(...frames);last=end
   const [line,dim]=await p.evaluate(()=>[document.querySelector('#verse').textContent,+getComputedStyle(document.querySelector('#chapter')).opacity])
   if(name==='glow'||name==='flight')assert(dim<.11)
   if(name==='hill')assert.equal(dim,1)
   assert.equal(line.includes('豁然开朗'),end>=7)
   if(process.env.SHOTS)await snap('walk-'+name)
 }
 let peak=0
 for(let j=1;j<track.length;j++){
    const [x,d,y,hit]=track[j],q=track[j-1]
    assert(!hit,JSON.stringify(track[j]))
    assert(d>=q[1]-.001)
    peak=Math.max(peak,Math.abs(y-q[2]))
 }
 assert(peak<.131)
 log('automatic',track.length,'max turn per 50 ms',peak,'rad')
 // Manual movement recovers the whole interface and permits turning back.
 await p.evaluate(()=>{document.getElementById('outcrop').click();take(4.9)})
 await p.keyboard.down('a')
 const x=await p.evaluate(()=>{for(let j=0;j<18;j++)take(.034);return [...state(),+getComputedStyle(document.querySelector('#chapter')).opacity,info()[4]]})
 await p.keyboard.up('a')
 assert.equal(x[4],1);assert.equal(x[5],false)
 assert.equal(await p.evaluate(()=>testFence(...state().slice(0,2))),false)
 log('manual stop',x)
},{width:1264,height:734})
