// Offline interactive reader. Live animation clock and actual decoded Web Audio.
const {run}=require('./room.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const phone=!!process.env.MOBILE,dir=process.env.DIR||'street'
fs.mkdirSync('test/'+dir,{recursive:true})
const width=+process.env.W||(phone?390:1440),height=+process.env.H||(phone?844:845)
const init=()=>{
 const a=window.soundProbe=[]
 let serial=0
 const decode=AudioContext.prototype.decodeAudioData
 const orig=AudioBufferSourceNode.prototype.start
 AudioContext.prototype.decodeAudioData=function(...args){
   const promise=decode.apply(this,args)
   promise.then(b=>b.bookDecoded=true,()=>a.push({decodeFailed:true}))
   return promise
 }
 AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer?.bookDecoded&&!this.loop){
      const item={n:++serial,duration:this.buffer.duration,at:performance.now(),t:args[0],rate:this.buffer.sampleRate}
      a.push(item)
      this.addEventListener('ended',()=>item.end=performance.now())
   }
   return orig.apply(this,args)
 }
 window.deltas=[];window.readyFrames=[]
 let last=0,readyAt=null
 function log(t){
    if(last){
      window.deltas.push(t-last)
      if(document.body?.classList.contains('ready')){
        if(readyAt===null)readyAt=window.pageReadyAt=t
        else window.readyFrames.push(t-last)
      }
    }
    last=t
    requestAnimationFrame(log)
 }
 requestAnimationFrame(log)
}
run(async(p,snap,log)=>{
 p.setDefaultTimeout(14500)
 const capture=async name=>snap(dir+'/'+name)
 const press=async key=>p.keyboard.press(key)
 const btn=async sel=>{if(phone)await p.locator(sel).tap();else await p.locator(sel).click()}
 const ready=async cond=>p.waitForFunction(cond)
 const isPlaying=()=>ready(()=>!document.querySelector('#captionHere').hidden&&document.querySelector('#sayHere').classList.contains('talking'))
 const silent=()=>ready(()=>document.querySelector('#captionHere').hidden&&!document.querySelector('#sayHere').classList.contains('talking'))
 const title=()=>p.locator('#nameHere').innerText()
 const choose=async j=>{await btn('#choir');const group=p.locator('.visitors button');assert.equal(await group.count(),20);if(phone)await group.nth(j).tap();else await group.nth(j).click();await ready(()=>!document.querySelector('#panel').open)}
 const report=async s=>{const r=await p.evaluate(()=>({sec:performance.now()/1000,n:soundProbe.length,tail:soundProbe.slice(-1)[0],title:document.querySelector('#nameHere').textContent,caption:document.querySelector('#captionHere').textContent}));log('event',s,r.title,r.n,r.tail?.duration,r.caption)}
 try{
   await p.locator('#visit').waitFor()
   await ready(()=>document.querySelector('#portrait').getAttribute('aria-pressed')==='true')
   assert.equal(await title(),'纺妇')
   await p.waitForTimeout(1021)
   await capture('first')
   await btn('#sayHere');await isPlaying()
   await p.waitForTimeout(530)
   await report('first')
   await capture('asking')
   await btn('#moveOn');await isPlaying();assert.equal(await title(),'村中青年')
   await report('next')
   await p.waitForTimeout(314)
   await btn('#sound');await silent()
   await btn('#moveOn');await p.waitForTimeout(1692)
   assert.equal(await title(),'过桥的菜农')
   assert.equal(await p.locator('#captionHere').isVisible(),false)
   await capture('muted')
   if(phone)await btn('#sayHere');else await press('e')
   await isPlaying();await p.waitForTimeout(289);await report('user')
   await btn('#people')
   await p.locator('.visitors').waitFor()
   await capture('directory')
   await p.locator('.visitors button').nth(11).click()
   await isPlaying()
   await report('host')
   await silent()
   await ready(()=>document.querySelector('#sayHere').textContent.includes('说明来意'))
   await btn('#sayHere');await isPlaying()
   await report('answer')
   await choose(4);await isPlaying();assert.equal(await title(),'垂髫女童')
   await report('child')
   await silent()
   await btn('#sceneHere')
   assert.match(await p.locator('#tabs .active').textContent(),/精读/)
   await capture('read')
   await p.locator('#tabs').getByText('关闭').click()
   await choose(0);await isPlaying()
   await p.waitForTimeout(266)
   await btn('#releaseFace')
   await ready(()=>document.querySelector('#visit').hidden)
   await p.waitForTimeout(1148);await capture('exit')
   if(phone)await p.touchscreen.tap(width*.444,height*.401)
   else await p.mouse.click(width*(.5-.045*height/width),height*.399)
   await p.waitForTimeout(528)
   if(!await p.locator('#streetLine').isVisible()&&!phone)await press('e')
   await capture('street')
   assert.equal(await p.locator('#streetLine').isVisible(),true)
   assert.equal(await p.locator('#who').innerText(),'纺妇')
   await btn('#streetVoice')
   await p.waitForTimeout(222);await report('street')
   await btn('#people');await p.locator('.visitors button').nth(19).click()
   await isPlaying();assert.equal(await title(),'刘子骥')
   await report('last')
   await btn('#moveOn');await isPlaying();assert.equal(await title(),'纺妇')
   if(!phone)await press('Escape')
   else await btn('#releaseFace')
   await ready(()=>document.querySelector('#visit').hidden)
   const r=await p.evaluate(()=>({sound:soundProbe,deltas:readyFrames,load:deltas.slice(0,deltas.length-readyFrames.length),ready:pageReadyAt}))
   fs.writeFileSync('test/'+dir+'/live.json',JSON.stringify(r))
   const f=r.deltas.slice().sort((a,b)=>a-b)
   log('frame ms',...[.5,.9,.98,1].map(k=>f[Math.floor((f.length-1)*k)]?.toFixed(1)),'count',f.length)
   assert(!r.sound.some(a=>a.decodeFailed))
   assert(r.sound.filter(a=>a.duration>2.1).length>=7)
 }catch(e){await capture('failure');throw e}
},{width,height,mobile:phone,live:true,quality:95,fragment:process.env.FILE?'':'#people',init})
