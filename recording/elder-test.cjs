const {run}=require('./room.cjs')
const fs=require('node:fs'),assert=require('node:assert/strict')
const w=+(process.env.W||1200),h=+(process.env.H||732),mobile=w<650
const live=!!process.env.LIVE
const key=process.env.Q||''
const path='elder/'+key
fs.mkdirSync('test/elder',{recursive:true})
run(async(p,snap,log)=>{
 const shot=async n=>snap(path+n)
 if(live){
   await p.locator('#playHost').waitFor({state:'visible',timeout:12000})
   await shot('entry')
   await p.locator('#playHost').click()
   await p.waitForFunction(()=>document.getElementById('voiceLine').innerText.includes('客从'))
   await shot('question')
   await p.locator('#answerHost').click({timeout:15000})
   await p.waitForFunction(()=>document.getElementById('voiceLine').innerText.includes('武陵'))
   await shot('guest')
   await p.waitForFunction(()=>document.getElementById('voiceLine').innerText.includes('家中'))
   await shot('come')
   return
 }
 await p.evaluate(()=>{
   document.getElementById('meet').click()
   window.slide=(sec,render=true)=>{
      const n=Math.round(sec*48)
      for(let i=0;i<n;i++)checkPose(1/48)
      if(render)take(1/120)
      const a=inspectRenderer().actors[0],b=a.avatar
      const V=hostVoice()
      return [stage()[5],stage()[6].toFixed(2),a.root.position.x.toFixed(2),(-a.root.position.z).toFixed(2),a.turn.toFixed(2),b?.seated?.toFixed(2),V.last,V.state.sec.toFixed(2),V.state.jaw.toFixed(3),portraitInfo()[0],document.getElementById('voiceLine').textContent]
   }
 })
 const wait=async(sec,n,act=null)=>{
    if(act==='C'){await p.keyboard.press('c');await p.evaluate(()=>{for(let i=0;i<10;i++)take(.09)})}
    else if(act!=null)await p.evaluate(v=>typeof v==='string'?document.getElementById(v).click():gotoLesson(v),act)
    const report=await p.evaluate(sec=>slide(sec),sec)
    log(n,report.join(' '))
    await shot(n)
 }
 await wait(.12,'initial')
 await wait(1.45,'arrive')
 await wait(.63,'firstspeech')
 await p.keyboard.press('c')
 await p.evaluate(()=>{for(let i=0;i<8;i++)take(.134)})
 await wait(.59,'look')
 await wait(1.49,'asked')
 await wait(1.77,'listen','answerHost')
 await wait(2.58,'invite')
 await wait(2.17,'hand','C')
 await wait(1.76,'open')
 await wait(1.76,'hold')
 if(process.env.FAST)return
 await wait(.76,'turn','next')
 await wait(1.86,'back')
 await wait(3.363,'threshold')
 await wait(2.18,'inside')
 await wait(2.86,'left')
 await wait(3.67,'behind')
 await wait(2.46,'sit')
 await wait(1.42,'serve')
 await wait(2.97,'dinner')
 for(let idx of [12,13,14,15])await wait(1.22,'scene'+idx,idx)
 console.log('voice',await p.evaluate(()=>hostVoice().journal))
},{width:w,height:h,mobile,quality:96,live,fragment:process.env.FILE?'':'#elder'})
