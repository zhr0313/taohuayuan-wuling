// Test the real retargeted heads under the extreme aperture of each line.
// No DOM screenshots or alternative materials in the measurement.
const {run}=require('./room.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const keys=process.argv.slice(2).length?process.argv.slice(2).map(Number):Array.from({length:20},(_,j)=>j).filter(j=>j!==11)
const folder='test/'+(process.env.DIR||'peak'),rate=24
const lines=require('../assets/company/dialogue.json')
fs.mkdirSync(folder,{recursive:true})
run(async (p,snap,log)=>{
 const out=[]
 for(const j of keys){
   const r=await p.evaluate(({j,lines,rate})=>{
     portraitVisit(j,true)
     take(.013)
     const {T,actors,cam}=inspectRenderer()
     const id=companyVoice().visit,a=actors[id],h=a.avatar.head,face=h.face
     const name='v'+(j===10?23:id)
     const src=lines[name],table=[]
     const axis=new T.Vector3(),mid=new T.Vector3()
     let peak=-1,shot,worst=1,maxRound=0,maxJaw=0,blink=0,visible=true,alignment=true
     const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
     const fr=face.geometry.attributes.position
     const distances=[...h.skull.children].filter(k=>k.name==='上齿与口腔'||k.name==='舌尖')
     const check=()=>{
       // Depth of the front face at 4 samples per mm, in head space.
       const size=240,depth=new Float32Array(size*size)
       const proj=i=>{
         face.getVertexPosition(i,x)
         return [(x.x*1000+30)*4,120+(x.y-fr.getY(550))*4000,x.z*1000]
       }
       const ind=face.geometry.index.array
       const pts=Array.from({length:fr.count},(_,i)=>proj(i))
       for(let i=0;i<ind.length;i+=3){
         const [A,B,C]=[pts[ind[i]],pts[ind[i+1]],pts[ind[i+2]]]
         if(A[2]<35||A[1]<-51||A[1]>298)continue
         let u=B[0]-A[0],v=B[1]-A[1],w=C[0]-A[0],q=C[1]-A[1]
         const area=u*q-v*w
         if(Math.abs(area)<1e-6)continue
         const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(239,Math.ceil(Math.max(A[0],B[0],C[0])))
         const y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(239,Math.ceil(Math.max(A[1],B[1],C[1])))
         for(let r=y0;r<=y1;r++)for(let c=x0;c<=x1;c++){
           const s=((c-A[0])*q-(r-A[1])*w)/area,t=((r-A[1])*u-(c-A[0])*v)/area
           if(s<-.0001||t<-.0001||s+t>1.0001)continue
           const l=r*240+c
           depth[l]=Math.max(depth[l],A[2]*(1-s-t)+B[2]*s+C[2]*t)
         }
       }
       const visible=[]
       for(const m of distances){
          const g=m.geometry.getAttribute('position')
          for(let k=0;k<g.count;k++){
            const u=g.getX(k)*1000,v=(g.getY(k)+m.position.y-fr.getY(550))*1000,d=(g.getZ(k)+m.position.z)*1000
            const dist=depth[Math.round((u+30)*4)+Math.round((v+30)*4)*240]
            if(d>dist+.03)visible.push([u,v,d])
          }
       }
       return {n:visible.length,left:Math.min(0,...visible.map(r=>r[0])),right:Math.max(0,...visible.map(r=>r[0])),low:Math.min(0,...visible.map(r=>r[1])),high:Math.max(0,...visible.map(r=>r[1]))}
     }
     const raw=src.motion
     let imax=0
     for(let q=8;q<raw.length;q+=8)if(raw[q]+.29*raw[q+1] > raw[imax]+.29*raw[imax+1])imax=q
     let read=false,calm=null,wide=null
     const end=Math.ceil((src.duration+2)*rate)
     for(let k=1;k<=end;k++){
       // Inside the first second we let the lens approach the subject.
       // The dialogue is always timed against take(), not checkPose().
       take(1/rate)
       const now=companyVoice(),v=now.state,f=face.morphTargetInfluences
       const active=now.playing
       if(active&&active!==name||hostVoice().playing)alignment=false
       if(active){
          read=true
          const direction=h.skull.getWorldDirection(axis)
          const view=cam.position.clone().sub(h.eyes[0].pivot.getWorldPosition(mid)).normalize()
          const facing=direction.dot(view)
          worst=Math.min(facing,worst)
          visible=visible&&a.root.visible&&a.avatar.rig.visible&&portraitInfo()[0]===id
          blink=Math.max(blink,f[0]);maxJaw=Math.max(maxJaw,f[3]);maxRound=Math.max(maxRound,f[4])
          table.push([v.sec,facing,...f])
          if(!wide&&v.sec+1/(2*rate)>=imax/480){
             wide=check()
             shot=document.querySelector('canvas').toDataURL('image/jpeg',.963).split(',')[1]
          }
       }
     }
     calm=check()
     return {j,id,name,read,visible,worst,maxJaw,maxRound,blink,alignment,wide,calm,shot,closed:face.morphTargetInfluences[3],stopped:!companyVoice().playing,channels:face.morphTargetInfluences.length,trace:table}
   },{j,lines,rate})
   const {shot,trace,...info}=r
   if(shot)fs.writeFileSync(folder+'/peak'+String(j).padStart(2,'0')+'.jpg',Buffer.from(shot,'base64'))
   log('peak',j,r.id,...[r.worst,r.maxJaw,r.maxRound,r.blink,r.wide?.low,r.calm.low,r.calm.n].map(k=>k?.toFixed(2)),r.stopped,r.channels,r.visible)
   out.push({...info,trace})
   fs.writeFileSync(folder+'/report.json',JSON.stringify(out))
 }
 const fails=out.filter(v=>!(v.stopped&&v.channels===10&&v.worst>.52&&v.maxJaw>.49&&v.maxRound>.07&&v.alignment&&v.visible&&v.read&&v.closed<.03))
 if(fails.length){log('check',fails.map(r=>r.j));if(process.env.STRICT)assert.equal(fails.length,0)}
},{width:+process.env.W||1280,height:+process.env.H||800})
