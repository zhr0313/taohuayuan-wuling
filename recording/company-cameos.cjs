// Generate the chooser atlas *only* from the WebGL scene that ships in the book.
const {run}=require('./room.cjs'),fs=require('node:fs')
const w=148
run(async (p,snap,log)=>{
 await p.evaluate(w=>{
    const sheet=window.contactSheet=document.createElement('canvas')
    sheet.width=4*w;sheet.height=5*w
 },w)
 for(let k=0;k<20;k++){
   const picked=await p.evaluate(({k,w})=>{
      const {actors,T,cam,gl}=inspectRenderer()
      portraitVisit(k);take(.017)
      const i=companyVoice().visit
      const a=actors[i]
      const ok=()=>{
         const h=a.avatar.head
         const L=h.eyes[0].pivot.getWorldPosition(new T.Vector3())
         const R=h.eyes[1].pivot.getWorldPosition(new T.Vector3())
         const mid=L.clone().lerp(R,.5)
         const axis=h.skull.getWorldDirection(new T.Vector3())
         const pose=axis.dot(cam.position.clone().sub(mid).normalize())
         const blink=h.face?.morphTargetInfluences?.[0]??0
         const pixel=u=>[(u.x+1)*gl.domElement.width/2,(1-u.y)*gl.domElement.height/2]
         const [x,y]=pixel(mid.project(cam))
         const range=cam.position.distanceTo(R)
         const [p,q]=pixel(L.project(cam)),[r,s]=pixel(R.project(cam))
         const d=Math.hypot(p-r,q-s)/Math.max(pose,.883)
         return {x,y,pose,blink,d}
      }
      let b
      const src=gl.domElement,ctx=contactSheet.getContext('2d')
      ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
      for(let t=0;t<45;t++){
         take(.092)
         if(t<(i===3&&k===10?19:i===13?21:i===17?23:i===1?22:16))continue
         b=ok()
         if(b.blink<.084&&b.pose>.912)break
      }
      const cx=b.x,cy=b.y
      const side=Math.min(cy/.512,(src.height-cy)/.488,b.d*(i===0?4.78:i===11||i===12?4.04:4.51))
      ctx.drawImage(src,cx-side*.5,cy-side*.512,side,side,k%4*w,Math.floor(k/4)*w,w,w)
      return [k,i,b.pose.toFixed(2),b.blink.toFixed(2),Math.round(side)]
   },{k,w})
   log('shot',...picked)
 }
 fs.writeFileSync(process.env.OUT||'assets/company/cameos.jpg',Buffer.from(await p.evaluate(()=>contactSheet.toDataURL('image/jpeg',.938).split(',')[1]),'base64'))
},{width:1000,height:640})
