// Walk each shortcut, let the guest reach speaking distance, then verify
// projection, gaze clearances, dialogue exclusivity, cut and exit.
const {run}=require('./room.cjs')
const fs=require('fs')
const strict=!!process.env.STRICT
const ids=process.argv.length>2?process.argv.slice(2).map(Number):Array.from({length:20},(_,j)=>j)
const opts={width:+process.env.W||896,height:+process.env.H||548,mobile:!!process.env.MOBILE,quality:94}
const folder=process.env.DIR||'cast'
fs.mkdirSync('test/'+folder,{recursive:true})
run(async(p,snap,log)=>{
 const results=[]
 for(const k of ids){
   const r=await p.evaluate(({k,say})=>{
      portraitVisit(k,!!say)
      take(.016)
      const {T,actors,cam}=inspectRenderer()
      const i=companyVoice().visit,a=actors[i]
      for(let j=0;j<12;j++)take(.132)
      const report=()=>{
        const h=a.avatar.head
        const l=h.eyes[0].pivot.getWorldPosition(new T.Vector3()),r=h.eyes[1].pivot.getWorldPosition(new T.Vector3())
        const mid=l.clone().lerp(r,.5),range=cam.position.distanceTo(mid)
        const axis=h.skull.getWorldDirection(new T.Vector3())
        const facing=axis.dot(cam.position.clone().sub(mid).normalize())
        const coords=mid.project(cam)
        const size=l.project(cam).distanceTo(r.project(cam))
        const boxes=[...document.querySelectorAll('button,#mast,#portrait,#quotation,#choir')].filter(a=>a.offsetWidth&&getComputedStyle(a).visibility==='visible'&&a.getBoundingClientRect().width>2&&!a.closest('dialog')).map(q=>({name:q.id,b:q.getBoundingClientRect()}))
        const out=boxes.filter(({b})=>b.x<-1||b.x+b.width>innerWidth+1||b.top<0||b.bottom>innerHeight+1).map(a=>a.name)
        const clip=companyVoice()
        return {view:portraitInfo()[0]??null,visible:a.root.visible&&a.avatar.rig.visible,x:coords.x,y:coords.y,size,range,facing,
          active:clip.playing,amp:clip.state.amp,mouth:h.face?.morphTargetInfluences?.[3],speaker:clip.speaker,host:hostVoice().playing,solid:testFence(...state().slice(0,2)),out}
      }
      return {k,i,revision:a.avatar.head.skull.userData.performer,first:report(),when:stage()[6],at:eye()}
   },{k,say:!!process.env.SAY})
   const label=folder+'/at'+String(k).padStart(2,'0')
   if(!process.env.NOIMAGE)await snap(label)
   if(process.env.LATE){
     r.late=await p.evaluate(()=>{
       for(let j=0;j<44;j++)checkPose(.078)
       for(let j=0;j<7;j++)take(.115)
       const id=companyVoice().visit
       return [portraitInfo()[0],id,...pixel(id,.56)]
     })
     if(!process.env.NOIMAGE)await snap(label+'b')
   }
   results.push(r)
   const m=r.first
   log('visit',k,r.i,m.view,m.facing.toFixed(2),m.x.toFixed(2),m.y.toFixed(2),m.range.toFixed(2),m.solid,m.active,m.host,...m.out)
   fs.writeFileSync('test/'+folder+'/results.json',JSON.stringify(results,null,1))
 }
 const errs=results.filter(r=>r.first.view!==r.i||!r.first.visible||r.first.facing<.50||Math.abs(r.first.x)>.32||Math.abs(r.first.y)>.355||r.first.out.length||r.first.solid||r.late&&r.late[0]!==r.i||strict&&r.i&&(!r.revision||process.env.SAY&&!r.first.active||r.first.host))
 log('needs inspection',errs.map(r=>r.k))
 if(strict&&errs.length)throw Error('check '+errs.map(r=>r.k))
},{...opts})
