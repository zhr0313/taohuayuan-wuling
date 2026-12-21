// Record a non-preset two-stroke mark using actual pointer input. Follow
// the same trees upstream, try a blank trunk, and travel both waterways.
const {run}=require('./room.cjs'),assert=require('node:assert/strict')
const mobile=process.env.MOBILE==='1'
const width=+process.env.W||(mobile?390:1024),height=+process.env.H||(mobile?844:641)
const prefix=process.env.PREFIX||'clue'
run(async(p,snap,log)=>{
 const beat=dt=>p.evaluate(dt=>take(dt),dt)
 const tap=selector=>mobile?p.locator(selector).tap():p.locator(selector).click()
 const button=(id,side)=>side!==undefined?'#trail [data-action="'+id+'"][data-side="'+side+'"]':id==='next'||id==='note'?'#'+id:'#trail [data-action="'+id+'"]'
 const frame=()=>p.evaluate(()=>({...wayfinding(),game:info(),verse:document.getElementById('verse').textContent,story:document.getElementById('story').textContent}))
 const event=async(id='next',side,dt=13)=>{
   await tap(button(id,side));await beat(dt)
   return frame()
 }
 const validate=(test,message)=>assert(test,message)
 const point=(i,a,u,v)=>p.evaluate(([i,a,u,v])=>surfacePoint(i,a,[u,v]),[i,a,u,v])
 const draw=async(path,i=0,a=-1)=>{
   const points=[]
   for(let k=1;k<path.length;k++){
     const [x,y]=path[k-1],[X,Y]=path[k]
     for(let j=k===1?0:1;j<=7;j++)points.push(await point(i,a,x+(X-x)*j/7,y+(Y-y)*j/7))
   }
   if(mobile){
     const client=await p.context().newCDPSession(p)
     for(let j=0;j<points.length;j++){
       const [x,y]=points[j]
       await client.send('Input.dispatchTouchEvent',{type:j===0?'touchStart':'touchMove',touchPoints:[{x,y,id:1}]})
     }
     await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
     await client.detach()
   }else{
     await p.mouse.move(points[0][0],points[0][1]);await p.mouse.down()
     for(let [x,y] of points.slice(1))await p.mouse.move(x,y)
     await p.mouse.up()
   }
   await beat(.081)
 }
 const input=async(keys,time)=>{
   for(let k of keys)await p.keyboard.down(k)
   await beat(time)
   for(let k of keys)await p.keyboard.up(k)
   return frame()
 }
 const start=i=>p.evaluate(i=>{gotoLesson(i);take(.033)},i)
 await start(16)
 await snap(prefix+'-home')
 let state=await frame()
 const trunk=state.trees.find(o=>o.index===0&&o.side===-1)
 if(trunk.center[0]>14&&trunk.center[0]<width-14&&trunk.center[1]>82&&trunk.center[1]<height*.62){
   log('pick',trunk.center)
   const [x,y]=trunk.center
   if(mobile)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await beat(12);state=await frame()
 }else state=await event('shore',-1)
 validate(state.editing&&state.pending.side===-1,'trunk picking')
 let before=state.pending.lines
 state=await event('switch')
 validate(state.pending.side===1&&state.editing,'switch sides')
 state=await event('switch')
 assert.equal(state.pending.side,-1)
 await draw([[-.636,.432],[-.153,-.541],[.712,.376],[-.636,.432]])
 let first=(await frame()).pending.lines
 validate(first.length===1&&first[0].length>10&&JSON.stringify(first)!==JSON.stringify(before),'own outline')
 await draw([[.516,-.419],[.586,-.586]])
 state=await frame()
 assert.equal(state.pending.lines.length,2)
 state=await event('backspace')
 assert.deepEqual(first,state.pending.lines)
 await draw([[-.104,-.19],[.008,.157]])
 state=await frame()
 assert.equal(state.pending.lines.length,2)
 let saved=state.pending.lines
 await snap(prefix+'-etched')
 state=await event()
 validate(state.worked[0].side===-1&&!state.editing&&state.worked.length===1,'confirm')
 assert.deepEqual(state.worked[0].lines,saved)
 await event('shore',1,.62)
 state=await input(['w'],.09)
 validate(!state.motion&&!state.pending&&state.worked.length===1,'interrupt without saving')
 await event('shore',1)
 state=await event('sign',2)
 assert.equal(state.pending.lines.length,4)
 await event()
 state=await event()
 validate(state.worked.length===3&&state.worked[1].side===1&&state.worked[2].side===1,'3 saved')
 const diary=state.worked
 await event()
 state=await event()
 validate(state.phase==='pier'&&!state.verse.includes('遂迷'),'delayed reveal')
 await snap(prefix+'-pier')
 await event('note')
 const comment=()=>p.locator('#explain').innerText()
 assert.match(await comment(),/立即派人/)
 assert.doesNotMatch(await comment(),/迷路|不复|所志/)
 await event('note')
 state=await event()
 validate(state.phase==='pursuit'&&state.index===2&&!state.verse.includes('遂迷'),'launch')
 assert.deepEqual(state.worked,diary)
 await snap(prefix+'-sail')
 await event('note')
 assert.match(await comment(),/所志/)
 assert.doesNotMatch(await comment(),/迷路|不复/)
 await event('note')
 state=await event('shore',-1)
 validate(state.wrong&&!state.trees.find(o=>o.index===2&&o.side===-1).cut&&state.found===0,'empty bank')
 await snap(prefix+'-wrong')
 for(let i=2;i>=0;i--){
    state=await event('shore',diary[i].side)
    const tree=state.trees.find(o=>o.index===i&&o.side===diary[i].side)
    assert.deepEqual(tree.lines,diary[i].lines)
    assert.equal(state.found,3-i)
    assert(Math.abs(tree.z+state.dist)<1e-5&&tree.cut>70&&Math.abs(tree.center[0]-.5*width)<.155*height)
    validate(!state.verse.includes('遂迷'),'early text')
    log('found',i,'strokes',tree.lines.length,'indices',tree.cut,'eye',tree.center.slice(0,2).map(Math.round))
 }
 await snap(prefix+'-match')
 state=await event()
 validate(state.atFork&&state.branch===0,'choice point')
 await snap(prefix+'-fork')
 state=await event('fork',-1,2.4)
 validate(state.branch===-1&&state.motion==='fork','left selected')
 state=await input(['w'],.029)
 validate(!state.motion&&state.phase==='pursuit'&&!state.verse.includes('遂迷'),'interrupt pilot')
 for(let j=0;j<33&&state.phase!=='lost';j++)state=await input(['w'],.49)
 validate(state.phase==='lost'&&state.verse.endsWith('遂迷，不复得路。')&&state.branch===-1,'reach left')
 await snap(prefix+'-left')
 await event('note')
 assert.match(await comment(),/迷路/)
 await event('note')
 state=await event('backwater')
 validate(state.branch===0&&state.visited[0]===-1,'backtrack')
 state=await input(['d','w'],.385)
 validate(state.branch===1,'manual rudder')
 state=await event()
 validate(state.phase==='lost'&&state.branch===1&&state.visited.length===2,'reach right')
 await snap(prefix+'-right')
 state=await event()
 assert.equal(state.chapter,19)
 state=await event()
 assert.equal(state.chapter,20)
 await snap(prefix+'-last')
 await tap('#next')
 const card=await p.locator('#body .retraced').innerText()
 assert(card.includes('右岸')&&card.includes('左岸'))
 assert.equal(await p.locator('#body .retraced svg').count(),3)
 await snap(prefix+'-again')
 await start(18);await event();await event('skip')
 state=await frame()
 validate(state.phase==='lost'&&state.abbreviated&&state.found===0,'optional skip')
 await start(16)
 await p.keyboard.press('r');await beat(.06)
 state=await frame()
 assert.equal(state.index,0)
 await start(18);await event()
 state=await frame()
 assert.equal(state.worked.filter(e=>e.example).length,3)
 for(let j=0;j<5;j++)state=await event()
 validate(state.phase==='lost'&&state.visited.length===1&&state.found===3,'guided / direct entry')
 await start(0)
 const firstScene=await p.evaluate(()=>{
    const {scene,creek,cam,pool}=inspectRenderer()
    return {fork:creek.getObjectByName('迷津 · 双汊').visible,fog:scene.fog.density,
     rain:channelAtlas().pool.material.uniforms.rainAmount.value,source:channelAtlas().sourceBank.visible}
 })
 assert.deepEqual(firstScene,{fork:false,fog:.0147,rain:0,source:true})
 await snap(prefix+'-restore')
 // Leaving the new misty reach must restore the original dry visibility.
 await start(3)
 assert.deepEqual(await p.evaluate(()=>[inspectRenderer().scene.fog.density,channelAtlas().pool.material.uniforms.rainAmount.value]),[.0066,0])
 log('trail OK',width,height,mobile?'touch':'mouse',diary.map(m=>[m.side,m.lines.length]))
},{width,height,mobile})

