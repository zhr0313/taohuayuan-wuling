// Exercise the authored encounters in the main file. Use small time
// steps for the actual poses, foot locks, avoidance and hand constraints.
const {run}=require('./room.cjs'),assert=require('node:assert/strict')
const prefix=process.env.PREFIX||'life'
const mobile=process.env.MOBILE==='1'
const width=+process.env.W||(mobile?393:989),height=+process.env.H||(mobile?852:673)
run(async(p,snap,log)=>{
 await p.evaluate(()=>{
    const {actors:a,animals:b,T,laundry}=inspectRenderer()
    const delta=1/40,walk=n=>{for(let j=0;j<Math.round(n/delta);j++)checkPose(delta);take(.0)}
    const at=id=>a[id].root.position
    const fmt=o=>o.map(x=>+x.toFixed(3))
    const photo=(id)=>pixel(id,.34)
    const tag=()=>(document.querySelector('#hostQuestion').hidden?'':document.querySelector('#voiceLine').textContent)
    window.review={delta,walk,at,fmt,photo,tag}
    window.bridgeRun=()=>{
       const n=17,row=[]
       gotoLesson(8);take(.041)
       document.querySelector('#next').click()
       for(let j=0;j<620;j++){
         checkPose(delta)
         const {spokenAt,passedAt,t}=encounterState()
         if(j%6===0&&at(n)&&a[n].root.visible)row.push({t:t-spokenAt,x:at(n).x,gap:Math.hypot(at(n).x-state()[0],-at(n).z-state()[1]),turn:a[n].turn,past:t-passedAt})
       }
       const say=row.filter(k=>k.t>1.3&&k.t<2.21)
       const glance=row.filter(k=>k.past>.44&&k.past<1.35)
       const peak=max=>Math.max(...max.map(x=>Math.abs(x.turn)))
       return {steps:row.length,initial:Math.abs(row[2].x),stop:Math.max(...say.map(k=>Math.abs(k.x))),distance:Math.min(...row.map(k=>k.gap)),
        start:say.length,pass:glance.length,look:peak(glance),last:row.at(-1)}
    }
    window.race=()=>{
       doorstep(7);take(.018)
       let L=0,M=0,low=10,high=0,samples=0,on=0,free=0,boots=0
       const first=at(11).clone(),p=at(11).clone(),r=b[6].root.position.clone()
       for(let j=0;j<378;j++){
          checkPose(delta)
          const gap=at(11).distanceTo(b[6].root.position)
          low=Math.min(low,gap);high=Math.max(high,gap)
          const d=p.distanceTo(at(11))
          on+=Number(encounterState().actions[11]==='run')
          free+=Number(d/delta>.86)
          M+=r.distanceTo(b[6].root.position);L+=d;samples++
          p.copy(at(11));r.copy(b[6].root.position)
          if(a[11].avatar?.walk>.7)boots++
       }
       return {on,free,samples,boy:L,dog:M,low,high,boots,first:first.toArray(),last:p.toArray()}
    }
    window.rinseTest=()=>{
       doorstep(6);take(.05)
       const o=laundry.wet
       if(!o)throw Error('no linen')
       const positions=o.geometry.attributes.position,pt=new T.Vector3()
       let lowest=1e4,highest=-1e4,drift=0,replies=0,samples=0
       for(let j=0;j<364;j++){
         if(j===145){take(.02);replies+=Number(hailActor(3,.325)===3)}
         checkPose(delta)
         for(let i of [0,1]){
           const tip=laundry.tips[i]
           pt.fromBufferAttribute(positions,21*i)
           lowest=Math.min(lowest,tip.y);highest=Math.max(highest,tip.y)
           drift=Math.max(drift,Math.hypot(tip.y-pt.y,tip.z-pt.z,tip.x-pt.x+.0345*(2*i-1)))
           samples++
         }
       }
       return {samples,replies,lowest,highest,drift}
    }
 })
 const bridge=await p.evaluate(()=>bridgeRun())
 log('crossing',JSON.stringify(bridge))
 const race=await p.evaluate(()=>race())
 log('chase',JSON.stringify(race))
 const wash=await p.evaluate(()=>rinseTest())
 log('grips',JSON.stringify(wash))
 const action=async(code,delay=0)=>p.evaluate(([act,n])=>{
   if(act==='reset'){gotoLesson(9);take(.02)}
   else if(act==='close'){gotoLesson(10);take(.016)}
   else if(act==='walk'){document.querySelector('#next').click()}
   else if(act==='bridge')document.querySelector('#cross').click()
   else if(act==='wash'){doorstep(6);take(.018)}
   else if(act==='play'){doorstep(7);take(.018)}
   else if(act==='turn'){visit(-8,47,-1.25,-.32)}
   else if(act==='clear')document.getElementById('dismiss').click()
   review.walk(n)
   const e=encounterState()
   return {tasks:[11,13,14,18].map(i=>e.actions[i]),p:e.gathering,tag:review.tag(),t:e.t}
 },[code,delay])
 for(let [act,dt,name] of [['bridge',2.411,'basket'],['wash',1.496,'water'],['turn',.61,'seat'],['play',.16,'boy'],['',2.03,'dog']]){
    await action(act,dt)
    await snap(prefix+'-'+name)
 }
 await action('reset',.3)
 for(const [dt,name] of [[1.512,'knock'],[2.09,'guest'],[2.738,'surprise'],[2.46,'invite']]){
   let event=await action(name==='knock'?'walk':'',dt)
   log(name,event.t.toFixed(1),event.tasks,event.tag)
   await snap(prefix+'-'+name)
 }
 const host=await action('close',.27)
 const waiting=await action('',3.07)
 await snap(prefix+'-ask')
 const answer=p.locator('#answerHost')
 mobile?await answer.tap():await answer.click()
 const guest=await action('',1.5)
 await snap(prefix+'-answer')
 const returned=await action('',2.775)
 await snap(prefix+'-talk')
 const later=await action('',2.67)
 log('exchange',host.tasks,waiting.tag,guest.tag,returned.tag,later.tasks)
 await snap(prefix+'-neighbours')
 assert(bridge.start>0&&bridge.pass>0&&bridge.stop-bridge.initial>.11&&bridge.look>.18&&bridge.distance>.57)
 assert(race.on===race.samples&&race.boy>4.36&&race.dog>4.15&&race.low>.60&&race.boots>24)
 assert(wash.replies===1&&wash.drift<.001&&wash.highest-wash.lowest>.158)
 assert.equal(host.tasks[0],'shelter')
 assert.deepEqual(later.tasks,['peek','gather','gather','gather'])
 assert.match(waiting.tag,/何来/)
 assert.match(guest.tag,/武陵/)
 assert.match(returned.tag,/家中/)
 assert.equal(later.tag,'')
 log('life OK',mobile?'touch':'mouse')
},{width,height,mobile})

