// Long, silent wide visits, and returning to the same person afterwards.
const {run}=require('./room.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const slots=process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:20},(_,k)=>k)
const folder='test/'+(process.env.DIR||'watch')
fs.mkdirSync(folder,{recursive:true})
run(async(p,snap,log)=>{
 const all=[]
 for(const k of slots){
    const r=await p.evaluate(({k,talk,pre})=>{
      window.inspectLens=[]
      if(pre)for(let t=0;t<pre;t+=.073)checkPose(.073)
      portraitVisit(k,talk)
      take(.013)
      const {T,actors,cam}=inspectRenderer(),i=companyVoice().visit,a=actors[i]
      const samples=[],jump=[]
      let lx=null,ld=0,travel=0,worst=0,miss=0
      for(let n=1;n<=153;n++){
         if(n===12||n===118)document.getElementById('portrait').click()
         take(.08)
         const [au,ne,zoom]=portraitInfo(),root=a.root.position,contact=companyVoice().playing
         if(lx!==null){
           const step=Math.hypot(lx-root.x,ld-root.z)
           travel+=step
           worst=Math.max(step,worst)
         }
         lx=root.x;ld=root.z
         const mid=a.avatar.head.eyes[0].pivot.getWorldPosition(new T.Vector3()).lerp(a.avatar.head.eyes[1].pivot.getWorldPosition(new T.Vector3()),.5)
         const r=cam.position.distanceTo(mid)
         const face=a.avatar.head.skull.getWorldDirection(new T.Vector3()).dot(cam.position.clone().sub(mid).normalize())
         mid.project(cam)
         if(n>15&&au!==i)miss++
         if(n%4===0||n===153)samples.push([n,au,zoom,mid.x,mid.y,r,face,lx,ld,contact].map(v=>Number.isFinite(v)?+v.toFixed(3):v))
      }
      return {k,i,samples,miss,trouble:inspectLens,travel,worst}
    },{k,talk:!!process.env.SAY,pre:+process.env.PRE||0})
    all.push(r)
    const late=r.samples.at(-1)
    log('watch',k,r.i,r.miss,r.travel.toFixed(2),r.worst.toFixed(2),...late.slice(1,7),r.trouble.map(g=>g.reason).join(' / '))
    if(r.miss||Math.abs(late[3])>.29||late[6]<.7||process.env.SNAP)await snap(folder.slice(5)+'/late'+k)
    fs.writeFileSync(folder+'/reports.json',JSON.stringify(all))
 }
 const fails=all.filter(r=>r.miss>5||r.samples.at(-1)[1]!==r.i||r.samples.at(-1)[6]<.6||r.worst>.35)
 if(fails.length){log('inspect',fails.map(r=>r.k));if(process.env.STRICT)assert.equal(fails.length,0)}
},{width:+process.env.W||716,height:+process.env.H||482,mobile:!!process.env.MOBILE})
