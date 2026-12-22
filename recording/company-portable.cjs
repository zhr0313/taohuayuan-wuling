// Reuse the real screen recording. The only new pixels in this edition
// are typeset names and an open-caption track for silent phone playback.
const {run}=require('./room.cjs'),{once}=require('node:events'),fs=require('node:fs'),assert=require('node:assert/strict')
const {spawn}=require('node:child_process')
const data=require('../test/company-reel/visit.json')
const folder='test/company-reel',source='成品/武陵春·寻访桃源人·实机.mp4'
const output=process.env.OUT||'成品/武陵春·寻访桃源人·字幕版.mp4'
const fps=data.rate
assert.equal(fps,30)
const cues=data.journal.map(({start,end,t,role,name})=>{
 const line=data.frames.slice(start,end).find(q=>q.caption)?.caption
 assert(line)
 let a=start,b=end-1
 while(a<end&&data.frames[a].type!==name)a++
 while(b>start&&data.frames[b].type!==name)b--
 return {start:a,end:Math.min(end,b+6),role,line}
})
run(async(p,snap,log)=>{
 const layers=await p.evaluate(async texts=>{
   await document.fonts.ready
   const c=document.createElement('canvas')
   c.width=1280;c.height=206
   const ctx=c.getContext('2d')
   const png=()=>c.toDataURL('image/png').split(',')[1]
   const blank=png()
   const song='"Songti SC",STSong,"Noto Serif CJK SC",serif'
   const sans='"PingFang SC","Noto Sans CJK SC",sans-serif'
   const plates=texts.map(({role,line})=>{
      ctx.clearRect(0,0,1280,206)
      const grad=ctx.createLinearGradient(0,0,0,206)
      for(let [k,a] of [[0,0],[.17,.047],[.39,.291],[.67,.558],[1,.685]])grad.addColorStop(k,'rgba(6,13,12,'+a+')')
      ctx.fillStyle=grad;ctx.fillRect(0,0,1280,206)
      ctx.textBaseline='middle'
      ctx.textAlign='center'
      ctx.font='600 20px '+sans
      ctx.letterSpacing='4px'
      const pad=ctx.measureText(role).width/2+15
      ctx.fillStyle='#f7deb1'
      ctx.shadowColor='rgba(0,0,0,.76)';ctx.shadowBlur=5;ctx.shadowOffsetY=1
      ctx.fillText(role,642,94)
      for(let d of [-1,1]){
        const m=640+pad*d
        const line=ctx.createLinearGradient(m,0,m+60*d,0)
        line.addColorStop(0,'#eccf98cc');line.addColorStop(1,'#eccf9800')
        ctx.fillStyle=line;ctx.fillRect(m,93,60*d,1.6)
      }
      ctx.font='600 35px '+song
      ctx.letterSpacing='1.5px'
      ctx.fillStyle='#fffaf0'
      if(ctx.measureText(line).width>1090)throw Error('long caption')
      ctx.shadowColor='rgba(5,7,6,.85)';ctx.shadowBlur=5;ctx.shadowOffsetY=2
      ctx.fillText(line,647,141)
      ctx.shadowBlur=0;ctx.shadowOffsetY=0
      return png()
   })
   return [blank,...plates]
 },cues)
 const cards=layers.map(s=>Buffer.from(s,'base64'))
 const mux=spawn('ffmpeg',['-y','-loglevel','error','-threads','4','-i',source,
   '-threads','2','-f','image2pipe','-framerate',String(fps),'-vcodec','png','-i','-',
   '-filter_complex_threads','3','-filter_complex','[0:v]scale=1280:720:flags=lanczos[image];[image][1:v]overlay=0:H-h:format=yuv420:shortest=1[view]',
   '-map','[view]','-map','0:a:0','-map_chapters','0','-map_metadata','0','-c:v','libx264','-preset','medium',
   '-threads','5','-crf','20','-maxrate','1700k','-bufsize','3500k','-pix_fmt','yuv420p',
   '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','copy',
   '-metadata','title=桃花源记 · 武陵春 | 寻访桃源人 · 中文字幕','-movflags','+faststart',output],
    {stdio:['pipe','ignore','inherit']})
 const finish=once(mux,'exit')
 for(let k=0;k<data.frames.length;k++){
   const idx=cues.findIndex(c=>k>=c.start&&k<c.end)
   if(!mux.stdin.write(cards[idx+1]))await once(mux.stdin,'drain')
   if(k%(fps*10)===0)log('seconds',k/fps)
 }
 mux.stdin.end()
 const [code]=await finish
 assert.equal(code,0)
 log('portable',output,fs.statSync(output).size)
},{width:512,height:316,fragment:'#people'})
