// Technical orthogonality check in the finished scene, never used by the movie.
const {run}=require('./room.cjs'),fs=require('node:fs')
const dir='test/'+(process.env.DIR||'profiles')
const list=process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5,6,7,8,9,10,13,14,15,16,17,18,19]
fs.mkdirSync(dir,{recursive:true})
run(async(p,snap,log)=>{
 for(const k of list){
   const info=await p.evaluate(k=>{
      portraitVisit(k)
      take(.01)
      for(let i=0;i<21;i++)take(.094)
      const {cam,T,gl,actors,scene}=inspectRenderer()
      const id=companyVoice().visit,a=actors[id],h=a.avatar.head
      const eye=n=>h.eyes[n].pivot.getWorldPosition(new T.Vector3())
      const mid=eye(0).lerp(eye(1),.5)
      const head=h.skull.getWorldQuaternion(new T.Quaternion())
      const shot=cam.clone()
      shot.fov=33
      shot.aspect=1
      shot.near=.035
      shot.zoom=1
      shot.updateProjectionMatrix()
      const outer=id===9||id===10
      const conceal=outer?scene.children.filter(o=>o!==a.root.parent&&!o.isLight&&o.visible):[]
      if(outer){for(let obj of conceal)obj.visible=false;a.root.parent.visible=true}
      const plate=document.createElement('canvas')
      plate.width=4*288;plate.height=288
      const ctx=plate.getContext('2d')
      ctx.imageSmoothingQuality='high'
      for(let [j,q] of [0,76,166,254].entries()){
        const r=a.size*(id===15?1.02:.697)*(id===12||id===11?1.38:1)
        const dir=q*Math.PI/180
        const vec=new T.Vector3(Math.sin(dir),j===2?.324:.026,Math.cos(dir)).applyQuaternion(head)
        shot.position.copy(mid).addScaledVector(vec,r)
        shot.up.set(0,1,0).applyQuaternion(head)
        shot.lookAt(mid.clone().add(new T.Vector3(0,-.012,0)))
        gl.setRenderTarget(null);gl.render(scene,shot)
        ctx.drawImage(gl.domElement,j*288,0,288,288)
      }
      if(outer){a.root.parent.visible=false;for(let obj of conceal)obj.visible=true}
      return {id,img:plate.toDataURL('image/jpeg',.958).split(',')[1]}
   },k)
   fs.writeFileSync(dir+'/p'+String(info.id).padStart(2,'0')+'.jpg',Buffer.from(info.img,'base64'))
   log('profile',info.id)
 }
},{width:608,height:608})
