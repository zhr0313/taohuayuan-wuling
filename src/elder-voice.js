import elderLines from '../assets/elder/dialogue.json'
import {min,max,lerp,clamp,S} from './kit.js'

// Decompressed AudioBuffers live across chapter changes. We deliberately
// schedule only the current line. Skipping a scene cannot leave a timeout
// or source that starts in a different room.
export function performanceTrack(encoded,virtual=false,clips=elderLines){
 let context,buffers,loading,current=null,channel,source,muted=false,clock=0
 let last=null,queued=null,fail=false
 const journal=[]
 const blank={name:'',sec:0,jaw:0,part:0,round:0,wide:0,press:0,lift:0,tuck:0,amp:0}
 function end(clear=true){
    if(source){
       try{source.stop()}catch{}
       source.disconnect()
    }
    source=current=null
    if(clear)last=queued=null
 }
 function attach(ctx){
    if(virtual)return
    context=ctx
    muted=false
    channel=context.createGain()
    channel.gain.value=.95
    channel.connect(context.destination)
    if(!loading){
      loading=Promise.all(Object.entries(encoded).map(async([key,str])=>{
        const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(str):Uint8Array.from(atob(str),c=>c.charCodeAt(0))
        return [key,await ctx.decodeAudioData(bytes.buffer)]
      })).then(a=>{buffers=Object.fromEntries(a);encoded=null}).catch(err=>{
        console.warn('对白语音不可用，改用无声演绎',err)
        loading=null;fail=true
      })
    }
 }
 function detach(){
    end();context=null;muted=true
    if(channel)channel.disconnect()
    channel=null
 }
 const enabled=()=>!!(virtual||context&&context.state==='running'&&(buffers||fail))
 function begin(name,t){
    if(!name||!enabled()){queued=name;return}
    end(false)
    clock=t
    const clip=clips[name]
    let start=t
    if(!virtual&&!fail){
       const buffer=buffers[name]
       const node=context.createBufferSource()
       node.buffer=buffer
       node.connect(channel)
       const at=context.currentTime+.026
       node.start(at)
       source=node
       start=at+min(.139,(context.outputLatency||0)+(context.baseLatency||0))
    }
    queued=null;last=name
    current={name,start,clip,elapsed:0}
    if(virtual)journal.push({name,t})
 }
 function sample(){
    if(!current)return blank
    const {clip,name,elapsed:sec}=current
    const a=clip.motion
    if(!a.length)return {...blank,name,sec}
    const frame=clamp(0,a.length/8-1,sec*60),i=Math.floor(frame),k=min(a.length/8-1,i+1)
    const read=j=>lerp(a[i*8+j],a[k*8+j],frame-i)/(j===0?1560:220)
    return {name,sec,jaw:read(0),part:read(1),round:read(2),wide:read(3),press:read(4),lift:read(5),tuck:read(6),amp:read(7)}
 }
 function tick(t,distance){
    clock=t
    if(channel&&context?.state==='running'){
      const level=current?.name==='reply'?.85:.965-.778*S(2.35,10.5,distance)
      channel.gain.setTargetAtTime(level,context.currentTime,.12)
    }
    if(queued&&enabled()){begin(queued,t)}
    if(!current)return
    const stamp=virtual||fail?t:context.currentTime
    current.elapsed=max(0,stamp-current.start)
    if(current.elapsed>current.clip.duration+.049){
      const was=current.name
      end(false)
      if(was==='reply')begin('invite',t)
    }
 }
 function caption(name){
   const u=current?.elapsed||0
   if(name==='history')return u<1.91?'咱们的先祖啊，':u<4.64?'为了躲避秦时的战乱，':'才带着家人和乡亲们，来到这里。'
   if(name==='invite')return u<4.194?'哦，原来如此啊。':'来，请到家中一叙。'
   if(name==='farewell')return u<3.15?'客人，请留步。':u<5.4?'此间的事啊，':'不足为外人道也。'
   if(name==='threshold')return u<2.06?'小心脚下。':'里边请。'
   return clips[name]?.text||''
 }
 return {begin,sample,tick,end,attach,detach,enabled,caption,journal,
    get last(){return last},get playing(){return current?.name||queued||''},
    get time(){return current?.elapsed||0},get muted(){return muted},get failed(){return fail},get active(){return !!context||virtual}}
}