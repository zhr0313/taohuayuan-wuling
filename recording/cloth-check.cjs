const {run}=require('./room.cjs')
const args=process.argv.slice(2)
const fs=require('fs')
run(async(p,snap,log)=>{
 const ticks=+process.env.STEPS||180
 const ids=process.env.IDS?.split(',').map(Number)||[17,14,16,13,15,11,12,18,0,1,2,8,9,10]
 const results=await p.evaluate(({ids,ticks})=>{
   window.hemCheck=id=>{
     const data=hemData(id)
     if(!data)return null
     const [P,B,phase]=data
     let top=-.16,record=null
     const S=(a,b,x)=>{let u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)}
     for(let {j,r,M} of B){
       const test=(i,x,y,z)=>{
         const dy=-(M[1]*x+M[5]*y+M[9]*z+M[13])
         if(dy<(r?.0001:.196)||dy>(r?.416:.439))return
         const dx=M[0]*x+M[4]*y+M[8]*z+M[12],dz=M[2]*x+M[6]*y+M[10]*z+M[14]
         if(dx*dx+dz*dz>.046)return
         const w=dy/(r?.416:.439),a=Math.atan2(dx,dz)
         let radius=r?.061-.017*w+.013*Math.exp(-(((w-.29)/.14)**2))+.004*Math.sin(27*w)*Math.exp(-(((w-.25)/.22)**2)):(.075-.01*w+.003*Math.sin(w*31))*S(.45,.78,w)
         radius+=.002*Math.cos(7*a+w*11)+.004*Math.sin(3*a-w*18)*Math.sin(Math.PI*w)
         if(r&&dy>.166&&dy<.392)radius=Math.max(radius,.068-.021*w+.0055*(dy<.207)+.003)
         const gap=radius-Math.sqrt(dx*dx+dz*dz)
         if(gap>top){
           top=gap;record=[gap,j,r,i%80,Math.floor(i/80),x,y,z,dx,dy,dz,phase]
         }
       }
       for(let k=0;k<P.length;k+=3){
         test(k/3,P[k],P[k+1],P[k+2])
         const m=(k/3)%80===79?k-237:k+3
         test(k/3,(P[k]+P[m])*.5,(P[k+1]+P[m+1])*.5,(P[k+2]+P[m+2])*.5)
       }
     }
     return record
   }
   const out={},worst={},pokes={}
   for(let id of ids){
   window.noHead=true;window.sensor=id
     if(id===17)document.getElementById('cross').click()
     else if(id===14)doorstep(4)
     else if(id===16)doorstep(3)
     else if(id===13)doorstep(5)
     else if(id===15)doorstep(2)
     else if(id===18)doorstep(0)
     else if(id===0||id===1||id===2)gotoLesson(10)
     else if(id===8)gotoLesson(19)
     else if(id===9||id===10)gotoLesson(18)
     else if(id===12||id===11)doorstep(1)
     let pts=[],bad=[],w=-.1,neg=null,count=0
     take(1/90)
     for(let i=0;i<ticks;i++){
       if(id===0&&i===83)document.getElementById('next').click()
       if(id===17&&i===111)visit(-1,44)
       if(id===8&&i<77)take(1/30)
       else checkPose(1/30)
       const k=hemCheck(id)
       if(!k)continue
       count++
       if(k[0]>.00001){bad.push(i);pts.push([i,...k])}
       if(k[0]>w){w=k[0];neg=[i,...k]}
     }
     out[id]=[count,bad.length,neg];pokes[id]=pts
   }
   return {out,pokes}
 },{ids,ticks})
 fs.writeFileSync('test/'+(args[0]||'pants')+'.json',JSON.stringify(results))
 for(let [k,[tested,n,w]] of Object.entries(results.out)){
   log('actor',k,'tested',tested,'hits',n,'worst',w?.map(e=>+e.toFixed(4)).join(' '))
 }
},{width:876,height:640})
