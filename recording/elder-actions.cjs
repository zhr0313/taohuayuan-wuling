// Real-time sound context with the same rendering loop exposed to tests.
// UI, actual audio time and the resulting joint are checked together.
const {run}=require('./room.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const mobile=!!process.env.MOBILE
const width=mobile?390:1176,height=mobile?844:715
const label='elder/'+(mobile?'touch':'mouse')
fs.mkdirSync('test/elder',{recursive:true})
run(async(p,snap,log)=>{
 const act=async id=>{const a=p.locator('#'+id);return mobile?a.tap():a.click()}
 const until=async cond=>p.waitForFunction(cond,null,{timeout:16000})
 const heard=async name=>p.waitForFunction(k=>hostVoice().state.name===k&&hostVoice().state.sec>.1,name,{timeout:14000})
 const read=()=>p.evaluate(()=>hostVoice().state)
 await p.evaluate(()=>{
    if(location.hash!=='#elder')throw Error('Chapter shortcut did not redirect')
    // Capturing disables hash navigation. Recreate the same chapter start.
    gotoLesson(10)
    take(0)
    const {actors}=inspectRenderer()
    const model=actors[0].avatar.bound
    window.stats=[]
    let stamp=performance.now()
    const tick=t=>{
       const dt=Math.min(.06,Math.max(0,(t-stamp)/1000));stamp=t
       if(!document.getElementById('panel').open)take(dt)
       const a=hostVoice().state
       const m=model.values
       const active=Object.values(model.bones)
       const allGood=active.length===26&&active.every(b=>b.matrixWorld.elements.every(Number.isFinite))
       stats.push({idx:stage()[5],word:a.name,t:a.sec,jaw:a.jaw,j:model.bones.Jaw.rotation.x,wide:m.Wide,eye:m.LookX,blink:m.BlinkL,allGood})
       window.nextPose=requestAnimationFrame(tick)
    }
    window.nextPose=requestAnimationFrame(tick)
 })
 await until(()=>document.body.classList.contains('ready')&&!document.getElementById('hostQuestion').hidden)
 await p.waitForTimeout(1300)
 await snap(label+'start')
 assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
 await act('playHost')
 await heard('ask')
 await act('portrait')
 await until(()=>portraitInfo()[0]===0)
 await p.waitForTimeout(670)
 await snap(label+'look')
 await act('chap')
 await until(()=>audioCheck()[0]==='suspended')
 const pause=await read()
 await p.waitForTimeout(600)
 assert.equal((await read()).sec,pause.sec)
 const close=p.getByRole('button',{name:'关闭',exact:true})
 mobile?await close.tap():await close.click()
 await until(()=>audioCheck()[0]==='running')
 await p.locator('#answerHost').waitFor({state:'visible',timeout:9500})
 await snap(label+'answer')
 await act('answerHost')
 await heard('reply')
 await heard('invite')
 await act('sound')
 await until(()=>!hostVoice().active)
 await until(()=>Math.abs(inspectRenderer().actors[0].avatar.bound.bones.Jaw.rotation.x)<1e-5)
 await act('playHost')
 await heard('ask')
 await act('next')
 await heard('lead')
 await act('next')
 await heard('drink')
 await act('next')
 await heard('history')
 await act('returnScene')
 await until(()=>hostVoice().state.name==='')
 await heard('history')
 await until(()=>hostVoice().state.sec>1.12)
 await snap(label+'indoor')
 await act('back')
 await heard('drink')
 await act('sound')
 await until(()=>!hostVoice().active)
 const check=await p.evaluate(()=>{
   cancelAnimationFrame(nextPose)
   const rows=stats.filter(r=>r.word==='ask')
   const guest=stats.filter(r=>r.word==='reply')
   return {samples:stats.length,speech:rows.length,reply:guest.length,
     clips:[...new Set(stats.map(r=>r.word))],maxJaw:Math.max(...rows.map(r=>r.j)),
     err:Math.max(...rows.map(r=>Math.abs(r.jaw-r.j))),
     quiet:Math.max(...guest.map(r=>Math.abs(r.j))),
     eyes:Math.max(...rows.map(r=>r.eye))-Math.min(...rows.map(r=>r.eye)),
     invalid:stats.filter(r=>!r.allGood).length,active:hostVoice().active}
 })
 log('input',mobile?'touch':'mouse',check)
 assert(check.speech>7&&check.reply>7)
 assert(check.maxJaw>.08&&check.err<.025&&check.quiet<.004&&check.eyes>.01)
 assert(!check.invalid&&!check.active)
},{width,height,mobile,fragment:process.env.FILE?'':'#elder',quality:96,init:()=>window.testAudio=true})
