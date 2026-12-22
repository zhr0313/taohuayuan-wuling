// A chaptered screen recording of the same 20 visits as the offline copy.
// The camera, performance scores, cloth, speech, light and sound are the
// reader's. Cut between visits; never substitute a studio camera or a still.
const {run}=require('./room.cjs'),{once}=require('node:events')
const {spawn}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict')
const probe=!!process.env.PROBE
const width=+(process.env.W||(probe?928:1920)),height=+(process.env.H||(probe?522:1080)),rate=+(process.env.RATE||(probe?8:30))
const dir='test/'+(process.env.DIR||(probe?'company-story':'company-reel'))
fs.mkdirSync(dir,{recursive:true})
const base=dir+'/visit',casts={...require('../assets/company/dialogue.json'),...require('../assets/elder/dialogue.json')}
// slot, in point after chapter change, seconds of action after speech, C-key
// beats measured from the chapter start (the first syllable starts at 1.14).
const cut=[
 [7,.09,2.64,4.48], [2,.77,2.84,4.11],
 [10,.655,.57,.196,1.943], [3,.82,3.94,4.921], [4,.633,.973],
 [5,.74,1.19], [6,.685,.86], [8,.75,.737],
 [9,.794,3.92,2.33], [0,.569,.55], [1,.741,.72,.21,1.93],
 [11,.063,.84], [12,.835,.58], [13,.776,.79],
 [14,.734,.66], [15,.519,.46], [16,.709,.539,.161,1.49],
 [17,.736,.95], [18,.638,.75], [19,.325,1.879]
]
const frames=[],journal=[],audit=[],stamp=Date.now()
run(async (p,snap,log)=>{
 const pixels=await p.evaluate(()=>{
    const pick=label=>[...document.querySelectorAll('#panel button')].find(o=>o.textContent===label).click()
    document.getElementById('chap').click()
    pick('高清');pick('关闭')
    take(0)
    return frameReport().pixels
 })
 assert.equal(pixels[2],4)
 log('quality',pixels)
 let mux,done
 if(!probe){
    mux=spawn('ffmpeg',['-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate',String(rate),'-vcodec','mjpeg','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','fast','-crf','16','-threads','5','-movflags','+faststart',base+'-silent.mp4'],{stdio:['pipe','ignore','inherit']})
    done=once(mux,'exit')
 }
 try{
   for(const [idx,[k,trim,tail,...switches]] of cut.entries()){
     const info=await p.evaluate(k=>{
        portraitVisit(k,true)
        take(.001)
        const i=companyVoice().visit
        const el=id=>document.getElementById(id).textContent
        return {k,i,role:el('nameHere'),place:el('placeHere')}
     },k)
     const name=info.i===0?'ask':k===10?'v23':'v'+info.i
     const clip=casts[name]
     const start=frames.length,begin=Math.round(rate*trim)
     const toggles=switches.map(t=>Math.round(rate*t))
     let end=Math.ceil(rate*(1.14+clip.duration+tail))
     if(idx===cut.length-1)end+=((rate-(start+end-begin)%rate)%rate)
     const review=[begin,Math.round(1.69*rate),Math.round((1.13+.61*clip.duration)*rate),end-1]
     let heard=false,active=0,lost=0,seen=0,drift=0,look=1,lo=1,hi=-1,peak=0,travel=0,last
     const chapter={...info,name,start,end:start+end-begin}
     for(let f=0;f<end;f++){
       const index=review.indexOf(f)
       const r=await p.evaluate(({toggle,rate,record,i,emit})=>{
          if(toggle)document.getElementById('portrait').click()
          take(1/rate)
          if(!record)return null
          const {actors,cam,T,gl}=inspectRenderer()
          const r=actors[i],h=r.avatar.head
          const clip=i===0?hostVoice():companyVoice()
          const a=h.eyes[0].pivot.getWorldPosition(new T.Vector3()),b=h.eyes[1].pivot.getWorldPosition(new T.Vector3())
          const mid=a.clone().lerp(b,.5)
          const forward=h.skull.getWorldDirection(new T.Vector3()).dot(cam.position.clone().sub(mid).normalize())
          mid.project(cam)
          const state={...earshot(),type:clip.playing,sec:clip.state.sec,caption:clip.playing?document.getElementById('captionHere').textContent:'',lens:portraitInfo(),pos:r.root.position.toArray(),shown:r.root.visible&&r.avatar.rig.visible,mid:mid.toArray(),forward,jaw:i===0?clip.state.jaw:h.face.morphTargetInfluences[3]}
          const shot=emit?gl.domElement.toDataURL('image/jpeg',.976).split(',')[1]:null
          return {shot,state}
       },{toggle:toggles.includes(f),rate,record:f>=begin,i:info.i,emit:f>=begin&&(!probe||index>=0)})
       if(!r)continue
       const data=r.state,frame=frames.length
       const q=data.mid,visible=data.shown&&Math.max(Math.abs(q[0]),Math.abs(q[1]))<.995
       if(visible)seen++
       if(f>.63*rate&&data.lens[0]!==info.i)lost++
       if(last)travel+=Math.hypot(data.pos[0]-last[0],data.pos[2]-last[2])
       last=data.pos
       if(data.type){
         assert.equal(data.type,name,'Unexpected speaker '+data.type+' when visiting '+k)
         const t=frame/rate-data.sec
         if(!heard){chapter.t=t;heard=true}
         drift=Math.max(drift,Math.abs(t-chapter.t))
         active++;look=Math.min(look,data.forward)
         lo=Math.min(lo,q[1]);hi=Math.max(hi,q[1])
         peak=Math.max(peak,data.jaw)
       }
       frames.push({...data,k})
       if(r.shot){
         const buf=Buffer.from(r.shot,'base64')
         if(index>=0)fs.writeFileSync(dir+'/v'+String(idx).padStart(2,'0')+'-'+index+'.jpg',buf)
         if(!probe&&!mux.stdin.write(buf))await once(mux.stdin,'drain')
       }
     }
     assert(heard&&active>=Math.floor((clip.duration-.13)*rate),name+' missing line '+active)
     assert(drift<.2/rate,'clock drift '+drift)
     const report={...chapter,lost,seen,count:end-begin,active,drift,look,lo,hi,peak,travel}
     log('visit',k,name,info.role,'len',active,'off',report.count-seen,'lost',lost,'look',look.toFixed(2),'y',lo.toFixed(2),hi.toFixed(2),'walk',travel.toFixed(2),'at',+(frames.length/rate).toFixed(2),'elapsed',Math.round((Date.now()-stamp)/1000))
     audit.push(report);journal.push(chapter)
     fs.writeFileSync(base+'-report.json',JSON.stringify(audit,null,2))
   }
   const seconds=frames.length/rate
   assert(Number.isInteger(seconds))
   assert.equal(new Set(journal.map(r=>r.name)).size,20)
   fs.writeFileSync(base+'.json',JSON.stringify({seconds,rate,audit,frames,journal}))
   log('duration',seconds,'frames',frames.length)
   if(!probe||process.env.SOUND){
      const result=await p.evaluate(([states,fps])=>fieldTrack(states,fps),[frames,rate])
      fs.writeFileSync(base+'.pcm',Buffer.from(result.base64,'base64'))
      log('signal',result.peak,result.rms)
   }
 }finally{
   if(mux){mux.stdin.end();const [code]=await done;assert.equal(code,0,'ffmpeg capture')}
 }
},{width,height,fragment:'#people',quality:96})
