// Drive the actual controls. No scripted position or camera override.
const {run}=require('./room.cjs'),assert=require('node:assert/strict')
run(async(p,snap,log)=>{
 const key=p.keyboard
 const next=()=>p.locator('#next').click()
 const sample=async n=>p.evaluate(n=>{
   const rows=[]
   for(let i=0;i<n;i++){take(.065);rows.push(info().slice(0,3))}
   return rows
 },n)
 await key.down('w')
 let afloat=await sample(380)
 await key.up('w')
 const nums=[...new Set(afloat.map(r=>r[0]))]
 log('sailing',nums,afloat.at(-1))
 assert.deepEqual(nums,[0,1,2,3,4])
 assert.equal(afloat.at(-1)[1],0)
 await next()
 await sample(1)
 const go=async end=>p.evaluate(end=>{
   const {path}=inspectRenderer()
   const down=code=>dispatchEvent(new KeyboardEvent('keydown',{code}))
   const up=code=>dispatchEvent(new KeyboardEvent('keyup',{code}))
   let prev=null,count=0,motion=0,hits=0,worst=0,steps=[],glow=1
   const previous=state()
   down('KeyW')
   while(count++<620){
      const [x,d,yaw]=state()
      if(d>=end)break
      const target=d+1.28
      const angle=Math.atan2(x-path(target),1.28)
      const spin=Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw))
      let arrow=spin>.037?'ArrowLeft':spin<-.037?'ArrowRight':''
      if(arrow)down(arrow)
      take(.064)
      if(arrow)up(arrow)
      let [X,D]=state(),[id]=info()
      if(id!==prev)steps.push([id,+D.toFixed(3),document.getElementById('verse').textContent])
      prev=id
      if(testFence(X,D))hits++
      worst=Math.max(worst,Math.hypot(X-x,D-d))
      if(Math.abs(D-d)<.001){if(++motion>7)break}else motion=0
      if(D>-.7&&D<1.9)glow=Math.min(glow,+getComputedStyle(document.getElementById('chapter')).opacity)
   }
   up('KeyW')
   return {count,steps,glow,motion,hits,worst,at:state(),from:previous}
 },end)
 const land=await go(54.6)
 log('ashore',JSON.stringify(land))
 await snap('control-elder')
 assert.deepEqual(land.steps.map(r=>r[0]),[5,6,7,8,9,10])
 assert(!land.steps[1][2].includes('豁然开朗'))
 assert.equal(land.hits,0)
 assert(land.worst<.23&&land.glow<.15&&land.at[1]>54.4)
 await key.down('s');await sample(22);await key.up('s')
 assert.equal(await p.evaluate(()=>info()[0]),10)
 for(let n of [2.394,4.946,5.954]){
   await p.locator('#outcrop').click()
   await p.evaluate(n=>{for(let i=0;i<60;i++)take(n/60)},n)
   await key.down('a');await sample(2);await key.up('a')
   const here=await p.evaluate(()=>state())
   assert.equal(await p.locator('#next').innerText(),'继续出洞')
   assert.equal(await p.locator('#verse').textContent(),'复行数十步，')
   await next()
   let result=await p.evaluate(here=>{
      let max=0,retreat=0,hits=0,count=0
      while(count++<260&&info()[4]){
         take(.042)
         const [x,d]=state()
         max=Math.max(max,Math.hypot(x-here[0],d-here[1]))
         retreat=Math.min(retreat,d-here[1])
         hits+=+testFence(x,d)
         here=[x,d]
      }
      return {count,max,retreat,hits,at:state()}
   },here)
   log('resume',n,here,JSON.stringify(result))
   assert.equal(result.hits,0)
   assert(result.retreat>=-1e-6&&result.max<.247)
   assert(Math.abs(result.at[1]-6)<.001)
   assert((await p.locator('#verse').textContent()).includes('豁然开朗'))
 }
 await snap('control-sky')
},{width:990,height:649})
