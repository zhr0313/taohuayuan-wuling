// Review the hands at the actual Mandarin vowel peaks and on release.
const {run}=require('./room.cjs'),fs=require('node:fs'),assert=require('node:assert/strict')
const dir='test/'+(process.env.DIR||'hands'),rate=+(process.env.RATE||24)
const width=+process.env.W||1056,height=+process.env.H||594
fs.mkdirSync(dir,{recursive:true})
const sections=[[3,[1.84,2.7,3.37,4.32]],[4,[.87,1.71,2.52,3.63]],[6,[.84,1.32,2.35,3.5]],[8,[.95,1.73,2.42,3.926]]]
run(async(p,snap,log)=>{
 const reports=[]
 for(const [k,beats] of sections){
    const result=await p.evaluate(({k,beats,rate})=>{
      const pic=[],rows=[]
      portraitVisit(k,true);take(.001)
      const {actors,cam,gl,T}=inspectRenderer(),i=companyVoice().visit
      const a=actors[i],h=a.avatar.head
      for(let f=1;f<=rate*(beats.at(-1)+1.54);f++){
         take(1/rate)
         const s=companyVoice().state
         const mid=h.eyes[0].pivot.getWorldPosition(new T.Vector3()).lerp(h.eyes[1].pivot.getWorldPosition(new T.Vector3()),.5)
         mid.project(cam)
         const entry=[s.sec,portraitInfo()[2],mid.x,mid.y,a.phrase.prepare,a.phrase.stretch,a.phrase.room]
         rows.push(entry)
         if(beats.some(t=>Math.round((t+1.14)*rate)===f))pic.push(gl.domElement.toDataURL('image/jpeg',.955).split(',')[1])
      }
      return {k,i,rows,pic}
    },{k,beats,rate})
    result.pic.forEach((d,n)=>fs.writeFileSync(dir+'/p'+k+'-'+n+'.jpg',Buffer.from(d,'base64')))
    assert.equal(result.pic.length,beats.length)
    if(process.env.HUD){
      await p.evaluate(({k,rate,at})=>{portraitVisit(k,true);take(.001);for(let f=0;f<Math.round((1.14+at)*rate);f++)take(1/rate)},{k,rate,at:k===6?beats[0]:beats[2]})
      await snap(dir.slice(5)+'/hud'+k)
    }
    const data=result.rows.slice(Math.ceil(rate*1.05))
    const maxLift=Math.max(...data.map(r=>r[3])),maxHand=Math.max(...data.map(r=>r[4]))
    assert(maxHand>.91&&maxLift<.706)
    log(k,'dy',maxLift.toFixed(3),'gesture',maxHand.toFixed(3),'room',Math.max(...data.map(r=>r[6])).toFixed(2))
    reports.push({...result,pic:undefined})
 }
 fs.writeFileSync(dir+'/reports.json',JSON.stringify(reports))
},{width,height,mobile:!!process.env.MOBILE})
