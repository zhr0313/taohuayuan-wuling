const {run}=require('./room.cjs')
const fs=require('fs')
const {STEPS,IDS,ALL,FRAME,TEST}=process.env
run(async(p,snap,log)=>{
 const samples=await p.evaluate(({steps,ids,frame,all,visits})=>{
  const {actors}=inspectRenderer()
  let data={}
  function torsoGap(b,hand,relative){
    const chest=b.chest,inv=chest.matrix.clone().invert()
    const geo=hand.geometry,pos=geo.attributes.position
    let skirt=b.rig.children.find(o=>o.isMesh&&o.geometry.attributes.position?.count===80*33).geometry.attributes.position.array
    let result=[.18],q=b.hip.clone(),c=q.clone()
    const hy=b.hip.y
    // fine horizontal sections through the front, side or back panels
    let table={}
    const slice=t=>{
      if(table[t])return table[t]
      let out=[],y=t/450
      for(let i=0;i<80;i++){
        let a=i*3,d=0
        while(d<32&&skirt[a+241]>y){d++;a+=240}
        if(y<skirt[a+1]&&d===32||y>skirt[a+1]&&d===0){table[t]=null;return null}
        const pct=(y-skirt[a+1])/(skirt[a+241]-skirt[a+1])
        out.push([skirt[a]+(skirt[a+240]-skirt[a])*pct,skirt[a+2]+(skirt[a+242]-skirt[a+2])*pct])
      }
      return table[t]=out
    }
    function gap(x,z,row){
      let nearest=.06,cross=false
      for(let i=0;i<80;i++){
        let [ax,az]=row[i],[bx,bz]=row[(i+1)%80]
        let dx=bx-ax,dz=bz-az,rx=x-ax,rz=z-az
        if((az>z)!==(bz>z)&&rx<dx*rz/dz)cross=!cross
        let t=Math.max(0,Math.min(1,(rx*dx+rz*dz)/Math.max(.0000001,dx*dx+dz*dz)))
        nearest=Math.min(nearest,(rx-t*dx)**2+(rz-t*dz)**2)
      }
      return Math.sqrt(nearest)*(cross?-1:1)
    }
    for(let i=0;i<pos.count;i+=frame){
      if(pos.getY(i)>-.005)continue
      hand.getVertexPosition(i,q).applyMatrix4(relative)
      c.copy(q).applyMatrix4(inv)
      let duty=0,d=.18
      if(c.y>.075&&c.y<.48){
        let x=.168*b.spec.build,z=.128*b.spec.build
        if(b.spec.female&&c.y>.21)z+=.014
        if(c.y<.16){x=.169*b.spec.build;z=.139*b.spec.build}
        const shrink=c.y>.428?(c.y-.428)*.53:0
        d=(Math.hypot(c.x/(x-shrink),(c.z-.006)/(z-shrink))-1)*.144
        duty=1
      }
      if(!b.seated&&q.y<hy+.08&&q.y>hy-.289&&Math.hypot(q.x,q.z)<.415){
        let row=slice(Math.round(q.y*450))
        if(row){
          let cloth=gap(q.x,q.z,row)
          if(cloth<d){duty=2;d=cloth}
        }
      }
      if(d<result[0])result=[d,duty,i,...q.toArray(),...c.toArray()]
    }
    return result
  }
  function update(id,n,record){
    const a=actors[id],b=a.avatar
    if(!b||!a.root.visible||!b.rig.visible)return
    b.aTime=a.renderTime; a.root.updateMatrixWorld(true)
    const inv=b.rig.matrixWorld.clone().invert()
    record.n++
    for(let [i,arm] of b.arms.entries()){
     const {upper,elbow,wrist,pivot,hand}=arm
     const high=elbow.clone().sub(upper),low=wrist.clone().sub(elbow)
     const delta=(low.length()-.248)*1e3
     let rise=upper.y-.398
     const wristF=low.clone().set(0,-1,0).applyQuaternion(pivot.quaternion)
     let lean=low.angleTo(wristF),flex=low.angleTo(high)
     const local=inv.clone().multiply(hand.matrixWorld)
     const collision=torsoGap(b,hand,local)
     const keep=(key,v,more=[])=>{
       const r=record[key]
       if(!r||r[0]<v)record[key]=[v,i,n,...more]
     }
     if(all&&visits){
       const rows=(record.joints??=[[],[]])[i]
       const p=b.lastPose
       rows.push([n,p.wave,p.action.show?.prepare||0,a.work||0,a.talkUntil-encounterState().t,lean*180/Math.PI,...wrist.toArray(),...pivot.quaternion.toArray(),...(b.carry?.quaternion?.toArray()||[])].map(q=>+q.toFixed(5)))
     }
     let hist=record.last||(record.last=[null,null])
     const at=hist[i]
     if(at){
       const prev=at.f
       let dt=b.aTime!=null?b.aTime-prev:0
       if(dt>.0001&&dt<.3){
         keep('rot',at.q.angleTo(pivot.quaternion)*57.2958/dt)
         keep('arm',low.angleTo(at.low)*57.2958/dt)
         keep('u',high.angleTo(at.high)*57.2958/dt)
         keep('jump',elbow.distanceTo(at.elbow)/dt)
         keep('hand',wrist.distanceTo(at.wrist)/dt)
         if(all&&low.angleTo(at.low)*57.2958/dt>350)record.turns.push([i,n,...[at.low,low].map(q=>q.toArray())])
       }
     }
     hist[i]={f:b.aTime,q:pivot.quaternion.clone(),low,high,elbow:elbow.clone(),wrist:wrist.clone()}
     if(collision.length>1){
       keep('touch',-collision[0]*1000,collision.slice(1))
       if(collision[0]<-.006){
         record.hits++
         if(all)record.contacts.push([n,i,-collision[0]*1000,...collision.slice(1)])
       }
     }
     keep('stretch',delta);keep('compression',-delta);keep('flex',flex*180/Math.PI)
     keep('wrist',lean*180/Math.PI)
     keep('short',(1e3*(.292-high.length())))
     keep('shift',Math.abs(rise)*1e3)
    }
  }
  for(let id of ids){
   window.noHead=true;window.sensor=id
   let records={n:0,hits:0,contacts:[],turns:[]}
   if(visits){
     if(id===0)continue // the guest host has an independent armature
     const slot=[11,0,1,12,13,14,15,16,19,17,18,3,4,8,9,7,6,2,5][id]
     portraitVisit(slot,true)
     take(.013)
     for(let i=0;i<steps;i++){
        if(i===16)document.getElementById('portrait').click()
        take(1/24)
        update(id,i,records)
     }
     data[id]=records
     continue
   }
   if(id===17)document.getElementById('cross').click()
   else if(id===14)doorstep(4)
   else if(id===16)doorstep(3)
   else if(id===13)doorstep(5)
   else if(id===15)doorstep(2)
   else if(id===18)doorstep(0)
   else if(id===0||id===1||id===2)gotoLesson(10)
   else if(id===8)gotoLesson(19)
   else if(id===5||id===6||id===7)gotoLesson(17)
   else if(id===9||id===10)gotoLesson(18)
   else if(id===12||id===11)doorstep(1)
   else if(id===3)gotoLesson(12)
   else if(id===4)gotoLesson(14)
   take(.01)
   for(let i=0;i<steps;i++){
    if(id===0&&i===184)document.getElementById('next').click()
    if(i%10===9&&id===0&&i>=184)take(1/24)
    else if(i%7===0||!i)take(1/24)
    else checkPose(1/24)
    update(id,i,records)
   }
   data[id]=records
  }
  return data
 },{visits:!!process.env.VISITS,steps:+STEPS||194,ids:IDS?.split(',').map(Number)||Array.from({length:19},(_,i)=>i),frame:+FRAME||26,all:!!ALL})
 fs.writeFileSync('test/'+(TEST||'touch1')+'.json',JSON.stringify(samples))
 const reduce=(e,k)=>e[k]?[Math.round(e[k][0]*10)/10,...e[k].slice(1,3)].join('/'):'-'
 log('actor frames hits gap length elbow wrist wristVel elbowVel armVel elbowLin wristLin. Entries are value/side/frame, in mm and degrees.')
 for(const [i,s] of Object.entries(samples))log(i,s.n,s.hits,...['touch','stretch','flex','wrist','rot','arm','u','jump','hand'].map(k=>reduce(s,k)))
},{width:684,height:450})
