// Replay controls at a fixed cadence. Read the actual final skinned soles,
// not the IK hints, to measure stair contacts, scuffing and drift.
const {run}=require('./room.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const root=process.env.TARGET||'test/elder/motion'
const fps=+(process.env.RATE||30)
fs.mkdirSync('test/elder',{recursive:true})
run(async(p,snap,log)=>{
 const state=await p.evaluate(({fps})=>{
   const {T,actors,cam}=inspectRenderer(),host=actors[0]
   document.getElementById('meet').click()
   take(0)
   const {bound,legs}=host.avatar,b=bound.bones
   const cloth=bound.meshes.find(o=>o.name==='Garment')
   const g=cloth.geometry,position=g.attributes.position
   const foot=[[],[]],hand=[[],[]],sv=new T.Vector3()
   const minima=new Map()
   for(let j=0;j<position.count;j++){
     const x=position.getX(j),y=position.getY(j),z=position.getZ(j)
     if(y<.029){
       const tile=[Math.round(x*97),Math.round(z*128)].join('/')
       if(!minima.has(tile)||position.getY(minima.get(tile))>y)minima.set(tile,j)
     }
     if(y<.832&&y>.664&&Math.abs(x)>.231)hand[+(x>0)].push(j)
   }
   for(const j of minima.values())foot[+(position.getX(j)>0)].push(j)
   const data=[],frames=[],inc=1/fps
   const S=x=>Math.round(x*1e6)/1e6
   const snap=()=>{
     const {root:a,avatar:r}=host
     if(!a.visible||!r.rig.visible)throw Error('Host out of view '+stage())
     a.updateMatrixWorld(true)
     cloth.skeleton.update()
     const p=v=>v.toArray().map(S)
     const get=o=>p(o.getWorldPosition(sv))
     const full={t:S(stage()[6]),i:stage()[5],origin:p(a.position),yaw:S(a.rotation.y),
       bones:Object.fromEntries(Object.entries(b).map(([k,o])=>[k,[...p(o.position),...p(o.quaternion)]])),
       values:Object.fromEntries(Object.entries(bound.values).map(([k,x])=>[k,S(x)]))}
     if(!Object.values(full.bones).every(row=>row.every(Number.isFinite)))throw Error('Missing transform')
     frames.push(full)
     const soles=foot.map((set,i)=>{
        let gap=1,tx,ty,tz,low=100
        for(const id of set){
          cloth.getVertexPosition(id,sv)
          sv.applyMatrix4(cloth.matrixWorld)
          const {x,y,z}=sv
          const level=inspectPlace(x,-z)[0]
          if(y-level<gap){gap=y-level;tx=x;ty=y;tz=z}
          low=Math.min(low,y)
        }
        const suf=i?'L':'R',ankle=get(b['Foot'+suf])
        return {gap:S(gap),sole:[tx,ty,tz].map(S),low:S(low),ankle,pitch:S(legs[i].foot.rotation.x),knee:get(b['Shin'+suf]),wrist:get(b['Hand'+suf]),digit:get(b['Finger'+suf])}
     })
     data.push({t:full.t,scene:full.i,walk:S(r.walk),sit:S(r.seated),phase:S(r.phase),pos:full.origin,yaw:full.yaw,soles,pelvis:get(b.Pelvis),head:get(b.Head),word:hostVoice().playing,beat:earshot().elderStep})
   }
   function step(seconds){for(let f=0;f<Math.round(seconds*fps);f++){checkPose(inc);snap()}}
   snap()
   step(5.44)
   document.getElementById('answerHost').click()
   step(11.6)
   document.getElementById('next').click()
   step(22.90)
   for(const t of [10.37,5.07,5.79,9.88]){document.getElementById('next').click();step(t)}
   return {foot:foot.map(a=>a.length),fps,frames,data,journal:hostVoice().journal}
 },{fps})
 log('captured',state.frames.length,state.foot,state.journal.map(r=>r.name))
 fs.writeFileSync(root+'.json',JSON.stringify(state))
 assert.equal(state.journal.length,10)
},{width:840,height:528,fragment:'#elder'})
