// One continuous play-through of the shipped application. No waypoint
// jumps, scene substitutions, skipped rows, external images or sound beds.
// The game's own capture clock advances one frame for each output frame.
// Both the DOM recording and the optional clean WebGL feed use that frame.
const {run,target}=require('./room.cjs')
const assert=require('node:assert/strict'),fs=require('node:fs')
const {spawn}=require('node:child_process'),{once}=require('node:events')
const crypto=require('node:crypto')
const dry=process.env.DRY==='1'
const fps=Number(process.env.FPS||30),w=+(process.env.W||1920),h=+(process.env.H||1080)
const name=process.env.PREFIX||'full',out='test/'+name
fs.mkdirSync('test',{recursive:true})
const sha=crypto.createHash('sha256').update(fs.readFileSync(new URL(target))).digest('hex')
const paths=[
 [[-.133,0],[-.106,-.032],[-.071,-.054],[-.03,-.061],[.007,-.054],[.039,-.036],[.071,-.008],[.111,-.041],[.137,-.051],[.126,-.02],[.124,.008],[.134,.054],[.106,.043],[.071,.011],[.036,.039],[-.002,.058],[-.042,.063],[-.083,.053],[-.116,.032],[-.133,0]],
 [[-.059,-.055],[-.048,-.026],[-.046,.004],[-.051,.035],[-.062,.057]],
 [[-.093,-.013],[-.086,-.022],[-.079,-.015],[-.085,-.008],[-.093,-.013]]
]
// No still frames. Paint strokes on the real tree with mouse events.
function encoder(suffix){
 const pipe=spawn('ffmpeg',['-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-vcodec','mjpeg','-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4','-preset','fast','-crf','18','-maxrate','16M','-bufsize','20M','-g',String(fps*2),'-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-an','-movflags','+faststart',out+suffix+'.mp4'],{stdio:['pipe','ignore','inherit']})
 const done=once(pipe,'exit')
 return {
   async send(buf){if(!pipe.stdin.write(buf))await once(pipe.stdin,'drain')},
   async close(){pipe.stdin.end();const [c]=await done;assert.equal(c,0,'ffmpeg exit')}
 }
}
run(async(p,snap,log)=>{
  const cdp=await p.context().newCDPSession(p)
  const manifest={sha,fps,w,h,rows:[],actions:[],words:[],speech:[],count:0}
  const lines=require('../assets/elder/dialogue.json')
  const frames=[]
  const write=()=>fs.writeFileSync(out+'.json',JSON.stringify(manifest,null,2))
  const print=(...str)=>log(new Date().toISOString().slice(11,19),(manifest.count/fps).toFixed(2),...str)
  let pending='',last='',lastWord='',lastPlace=-1
  await p.evaluate(()=>{
    // Select the same four-sample high quality preset a reader can choose.
    const button=t=>[...document.querySelectorAll('#panel button')].find(x=>x.textContent===t).click()
    document.getElementById('chap').click()
    button('高清');button('关闭')
    take(0)
    if(frameReport().pixels[2]!==4)throw Error('high detail unavailable')
    const times=new WeakMap()
    window.cinemaClock=ms=>{
       // CSS transitions should also follow media time, even when the
       // host takes longer than 33ms to submit a high resolution frame.
       for(const a of document.getAnimations()){
          if(!times.has(a)){times.set(a,ms);a.pause()}
          const end=a.effect.getComputedTiming().endTime
          if(ms-times.get(a)>=end){a.finish();continue}
          a.currentTime=ms-times.get(a)
       }
    }
    for(const a of document.getAnimations())if(Number.isFinite(a.effect.getComputedTiming().endTime))a.finish()
  })
  const ui=dry?null:encoder('_ui'),land=dry?null:encoder('_land')
  const loc=id=>p.locator('#'+id)
  const shot=async()=>Buffer.from((await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true})).data,'base64')
  const tick=async()=>{
    const i=manifest.count,emit=!dry||(i%Math.max(1,Math.round(fps*1.5))===0)
    const s=await p.evaluate(([i,fps,canvas])=>{
      const $=id=>document.getElementById(id)
      take(1/fps);cinemaClock(i*1000/fps)
      const [id,dist,pos,count,mov]=info()
      const row=$('verse').textContent,face=$('portrait').getAttribute('aria-pressed')==='true'
      const ear=earshot(),host=hostVoice(),hostPos=inspectRenderer().actors[0].root.position
      ear.distance=Math.hypot(ear.x-hostPos.x,ear.d+hostPos.z)
      if(host.playing)ear.speech=[host.playing,host.state.sec]
      return {id,mov,count,face,row,ear,voice:$('hostQuestion').hidden?'':$('voiceLine').textContent,story:$('story').textContent,next:$('next').textContent,buf:canvas?document.querySelector('canvas').toDataURL('image/jpeg',.965).split(',')[1]:null}
    },[i,fps,!dry])
    if(lastPlace!==s.id){
       print('row',s.id+1,s.row)
       assert.equal(s.id,lastPlace+1,'unexpected navigation')
       manifest.rows.push([i,s.id,s.row]);lastPlace=s.id
       write()
    }
    if(lastWord!==s.row){
      manifest.words.push([i,s.id,s.row]);lastWord=s.row
    }
    for(let v of [s.ear.x,s.ear.d,s.ear.yaw])assert(Number.isFinite(v))
    if(s.ear.speech){
       const [name,elapsed]=s.ear.speech
       const start=i/fps-elapsed
       let cue=manifest.speech.at(-1)
       if(!cue||cue.name!==name){
          cue={name,start,frame:i,end:i}
          manifest.speech.push(cue)
          print('sound',name,start.toFixed(3))
       }
       assert(Math.abs(cue.start-start)<.51/fps,'dialogue clock')
       cue.end=i+1
    }
    frames.push(s.ear)
    if(emit){
       const jpg=await shot()
       if(!dry){
          const plain=Buffer.from(s.buf,'base64')
          if(i%(fps*2)===0||pending)fs.writeFileSync(out+'_land_'+i+'.jpg',plain)
          await Promise.all([ui.send(jpg),land.send(plain)])
       }
       if(dry||i%fps===0||pending)fs.writeFileSync(out+'_ui_'+i+'.jpg',jpg)
    }
    pending=''
    if(s.voice!==last){if(s.voice)print('dialogue',s.voice);last=s.voice}
    manifest.count++
    return s
  }
  let state
  const hold=async sec=>{
     for(let i=0;i<Math.round(sec*fps);i++)state=await tick()
  }
  const mark=(act,title)=>{
    print(act,title||'')
    pending=act
    manifest.actions.push([manifest.count,act,title||''])
  }
  const tap=async id=>{
     const l=loc(id)
     await l.waitFor({state:'visible',timeout:2300})
     assert(await l.isEnabled(),'disabled '+id)
     mark(id,(await l.innerText()).trim())
     await l.evaluate(e=>e.click())
     state=await tick()
  }
  const settle=async()=>{
     const start=manifest.count
     while(state.mov){
        if(manifest.count-start>fps*24)throw Error('stalled '+state.id)
        state=await tick()
     }
  }
  const go=async(id,sec)=>{
     assert(!state.mov,'do not skip')
     await tap('next');await settle()
     assert.equal(state.id,id)
     await hold(sec)
  }
  const side=async(act,n)=>{
     const leaf=loc('trail').locator('[data-action="'+act+'"][data-side="'+n+'"]')
     assert.equal(await leaf.count(),1,'action '+act)
     mark(act,await leaf.innerText());await leaf.evaluate(e=>e.click())
     state=await tick();await settle()
  }
  const face=async(seconds)=>{
     await tap('portrait');await hold(seconds)
     assert(state.face)
     await tap('portrait');await hold(1.18)
     assert(!state.face)
  }
  const carve=async()=>{
    for(const [k,line] of paths.entries()){
       mark('draw',String(k+1))
       for(let j=0;j<line.length;j++){
         const [x,y]=line[j], [px,py]=line[Math.max(0,j-1)]
         const count=j===0?1:Math.max(1,Math.round(Math.hypot(x-px,y-py)*fps*1.8))
         for(let q=1;q<=count;q++){
           await p.mouse.move(w*.511+h*(px+(x-px)*q/count),h*(.48+py+(y-py)*q/count))
           if(j===0)await p.mouse.down()
           if(j>0||k>0)state=await tick()
         }
       }
       await p.mouse.up();await hold(.18)
    }
    await p.mouse.move(w-4,h*.65)
    assert(state.story.includes('已刻 3 笔'))
  }
  try{
    log('source',sha,w,h,fps)
    // Enable the visible sound control. Re-render its Web Audio model
    // from the exact same listener path at the end for sample accuracy.
    await loc('sound').click()
    await p.mouse.move(w-4,h*.53)
    await hold(2.38)
    await go(2,2.02)
    assert.match(state.row,/忽逢桃花林/)
    await go(3,.65);await go(4,1.38)
    await go(5,2.58);await go(6,2.94)
    assert.match(state.row,/豁然开朗/)
    // Reading a scene, passing the bridge, and talking by the village.
    await go(7,1.05);await tap('note');await hold(4.74);await tap('note');await hold(.6)
    await go(8,2.26);await go(9,3.27)
    // Let each line reach its end, including the reply that cues the invitation.
    await go(10,1.54);await tap('portrait');await hold(3.99)
    assert.match(state.voice,/客从何来/)
    await tap('answerHost');await hold(6.48)
    await tap('portrait');await hold(2.24)
    assert.match(state.voice,/家中/)
    await hold(3.08)
    await go(11,5.12)
    await go(12,.82);await face(7.74);await hold(.84)
    await go(13,5.13)
    await go(14,.73);await face(3.75)
    await go(15,3.62);await face(5.28)
    assert.deepEqual(manifest.speech.map(q=>q.name),['ask','reply','invite','lead','threshold','drink','history','when','sigh','farewell'])
    for(const cue of manifest.speech){
      assert(cue.end/fps>=cue.start+lines[cue.name].duration-.51/fps,'truncated '+cue.name)
    }
    // Do not jump to a preset. Leave three distinct marks with the
    // normal controls, including a hand-drawn three-stroke fish.
    await go(16,2.5)
    await side('shore',1);await hold(.85);await carve();await hold(1.06)
    await go(16,.83);assert.equal(state.count,1)
    await side('shore',-1);await hold(.62);await side('sign',0);await hold(1.11)
    await go(16,.81);assert.equal(state.count,2)
    await side('shore',1);await hold(.64);await side('sign',1);await hold(1.07)
    await go(16,1.32);assert.equal(state.count,3)
    await go(17,1.31);await face(2.4)
    await go(18,2.25)
    await go(18,1.12)
    for(let k=1;k<=3;k++){
      await go(18,k===3?1.86:1.15)
      const [found,real]=await p.evaluate(()=>[wayfinding().found,wayfinding().worked.every(x=>!x.example)])
      assert.equal(found,k);assert(real)
    }
    await go(18,1.74)
    assert(!state.row.includes('遂迷'))
    await go(18,2.04)
    assert.match(state.row,/遂迷，不复得路/)
    const trail=await p.evaluate(()=>{
      let {worked,found,visited,abbreviated}=wayfinding()
      return {found,visited,abbreviated,strokes:worked.map(x=>x.lines.length)}
    })
    assert(!trail.abbreviated&&trail.found===3&&trail.strokes[0]===3)
    manifest.trail=trail
    await go(19,2.6);await face(2.73)
    await go(20,9.54)
    assert.match(state.row,/后遂无问津者/)
    assert.equal(manifest.rows.length,21)
    assert.equal(frames.length,manifest.count)
    log('completed',manifest.count,'frames',manifest.count/fps,'seconds',JSON.stringify(trail))
    write()
    if(!dry){
      fs.writeFileSync(out+'_listener.json',JSON.stringify(frames))
      const audio=await p.evaluate(([frames,fps])=>fieldTrack(frames,fps),[frames,fps])
      log('field recording',audio.peak,audio.rms)
      assert(audio.peak>.03&&audio.peak<.96)
      fs.writeFileSync(out+'_field.pcm',Buffer.from(audio.base64,'base64'))
      manifest.sound={fieldPeak:audio.peak,fieldRms:audio.rms}
      write()
      const mix=spawn('python3',['-B','recording/mix_walk.py',out],{stdio:'inherit'})
      assert.equal((await once(mix,'exit'))[0],0,'mix failed')
      manifest.sound=JSON.parse(fs.readFileSync(out+'.json','utf8')).sound
      assert.equal(manifest.sound.voices,10)
      assert(manifest.sound.peak>0&&manifest.sound.peak<1)
    }
  }finally{
    write()
    if(!dry)await Promise.all([ui.close(),land.close()])
  }
},{width:w,height:h})
