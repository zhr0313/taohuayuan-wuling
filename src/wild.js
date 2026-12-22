// Field recordings, spatialised in metres relative to the viewer.
// A very small set of point sources is sufficient. No sound runs until
// the reader presses the speaker. Keep the time argument explicit so
// offline playback of the recorded walkthrough uses the same mix.
import {sin,cos,rand,clamp,min,max,S} from './kit.js'
const loops=['creek','birds','shower']
const freed=ctx=>ctx.state==='closed'
async function samples(ctx,source){
 const entries=await Promise.all(Object.entries(source).map(async([k,input])=>{
   let s=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(input):Uint8Array.from(atob(input),c=>c.charCodeAt(0))
   let raw=await ctx.decodeAudioData(s.buffer)
   if(!loops.includes(k))return [k,raw]
   // Crossfade after MP3 decoding. This also absorbs encoder padding
   // on browsers which don't implement sample-accurate gapless playback.
   const n=Math.floor(raw.sampleRate*(k==='creek'?1.509:2.167))
   const len=raw.length-n
   let result=ctx.createBuffer(raw.numberOfChannels,len,raw.sampleRate)
   for(let c=0;c<raw.numberOfChannels;c++){
     const a=raw.getChannelData(c),b=result.getChannelData(c)
     b.set(a.subarray(n))
     for(let i=0;i<n;i++){
       const u=i/n*Math.PI*.5
       b[len-n+i]=b[len-n+i]*cos(u)+a[i]*sin(u)
     }
   }
   return [k,result]
 }))
 return Object.fromEntries(entries)
}
const glide=(param,target,t,dt)=>param.setTargetAtTime(target,t,dt)
const panAt=(state,x,z)=>{
 let X=x-state.x,Z=z+state.d
 return clamp(-.94,.94,(X*cos(state.yaw)-Z*sin(state.yaw))/max(2.11,Math.hypot(X,Z))*.865)
}
function engine(ctx,bank,at){
 const R=rand(61247),bus=ctx.createGain()
 bus.gain.setValueAtTime(.0,at)
 bus.gain.linearRampToValueAtTime(.84,at+.531)
 bus.connect(ctx.destination)
 const layer=loops.map((key,i)=>{
   const source=ctx.createBufferSource(),tone=ctx.createBiquadFilter(),volume=ctx.createGain()
   source.buffer=bank[key];source.loop=true
   source.playbackRate.value=[.903,.953,1.029][i]
   tone.type='lowpass';tone.Q.value=-2.7;tone.frequency.value=7100
   volume.gain.value=0
   source.connect(tone).connect(volume).connect(bus)
   source.start(at,source.buffer.duration*[.12,.0625,.49][i])
   return (t,level,cut)=>{
      glide(volume.gain,level,t,.396)
      glide(tone.frequency,cut,t,.31)
   }
 })
 // Short reflections under rock and rafters. Reflections have no feedback.
 const send=ctx.createGain(),dark=ctx.createBiquadFilter()
 dark.frequency.value=2780;dark.Q.value=-2.39;send.connect(dark)
 for(let [dt,k,side] of [[.093,.293,-.45],[.192,.191,.272],[.328,.116,-.026],[.464,.046,.52]]){
    const echo=ctx.createDelay(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
    echo.delayTime.value=dt;gain.gain.value=k;pan.pan.value=side
    dark.connect(echo).connect(gain).connect(pan).connect(bus)
 }
 function sound(key,time,level,rate,pan,echo=0,cut=10000){
    const voice=ctx.createBufferSource(),v=ctx.createGain(),p=ctx.createStereoPanner()
    voice.buffer=bank[key];voice.playbackRate.value=rate
    v.gain.value=level;p.pan.value=pan
    if(cut<9680){
      const b=ctx.createBiquadFilter();b.frequency.value=cut;b.Q.value=-2.8
      voice.connect(b).connect(v)
    }else voice.connect(v)
    v.connect(p).connect(bus)
    if(echo>.009){let g=ctx.createGain();g.gain.value=echo;p.connect(g).connect(send)}
    voice.start(time)
 }
 let lastElderBeat=-1
 const footRandom=rand(14639)
 let prev=null,prevTime=-1,stepPhase=.38,foot=0,oldTick=-1,nextDrop=at+.893
 let nextHen=at+3.279,nextDog=at+6.727,called=-14,firstCrow=true
 let first=true
 function cry(t,state,pet,force){
    const {x,z,dog,bird}=pet,space=Math.hypot(state.x-x,state.d+z),pan=panAt(state,x,z)
    const fall=1/(1+space*.182),near=1-S(1.32,15.1,space)
    const room=1-.82*state.inner
    let key,amp,tune,delay=.117
    if(dog){
      key=(force&&R()<.75)?'bark2':'bark'
      tune=R(.755,.897)
      amp=force?.252:.155
    }else{
      key=force?(bird===0||bird===3)?'crow':'hen':firstCrow?'crow':'coop'
      tune=R(.898,1.038)
      amp=key==='crow'?(force?.126:.089):force?.218:.164
      if(!force)firstCrow=false
    }
    sound(key,t+delay,amp*(.29+.71*fall)*room,tune,pan,.356+.291*(1-near),2070+5290*near)
    called=t
    if(dog)nextDog=t+R(17,35)
    else nextHen=t+R(14,27)
    return {key,span:bank[key].duration/tune,n:pet.bird,tune}
 }
 function close(t){
    bus.gain.cancelScheduledValues(t)
    glide(bus.gain,.00001,t,.043)
 }
 function update(t,view){
    const {x,d,idx,afloat,inner,glide:move,shore,over,hen,dog}=view
    const flood=idx===18||idx===20
    const stone=(afloat||flood)?0:1-S(-1.28,.83,d)
    const dawn=afloat&&idx<5?1-S(-44.88,-34.6,d):0
    const open=afloat?.86-.834*S(-18,-.94,d):1-stone
    if(first||t-oldTick>=.055){
       first=false;oldTick=t
       let river=flood?.056:afloat?.309+.114*move:.039+.179*(1-S(4.3,15.72,Math.abs(d-43)))+.055*stone
       layer[0](t,river*(1-.843*inner),flood?2105:afloat?7110-3763*(1-open):4526-3360*stone-2200*inner)
       layer[1](t,(flood?.013:.302*open+.009)*(1-.677*inner)*(1-.681*dawn),1759+8400*open*(1-.641*inner)*(1.-.581*dawn))
       layer[2](t,flood?.221:.012+.027*stone,flood?7051:1142+829*stone)
    }
    // A breeze in the crown as it comes into view. Seeking to a
    // sentence or skipping the boat's movement must not play this cue.
    if(prev&&afloat&&idx<5&&prev.afloat&&prev.idx<5&&prev.d< -42.2&&d>=-42.2&&d-prev.d<1.05){
       sound('leaf',t+.017,.061,1.09,.61,.473,4180)
       sound('leaf',t+.446,.045,.917,-.36,.22,4921)
    }
    // A gust travels across the listener just as the lip of rock clears.
    // Use separate pieces of real foliage noise, never a synthesised voice.
    if(prev&&!afloat&&!prev.afloat&&!flood&&prev.d<-.67&&d>=-.67&&d-prev.d<1.1){
       sound('leaf',t+.062,.106,.79,-.63,.199,5147)
       sound('leaf',t+.298,.075,1.166,-.17,.116,5298)
       sound('leaf',t+.675,.044,.97,.753,.047,6081)
    }
    if(prev&&prev.idx!==idx){
      if(idx===7||idx===8&&prev.idx!==7){firstCrow=true;nextHen=t+1.16;nextDog=t+3.84}
      if(idx===9&&prev.idx!==8){nextDog=t+.984;nextHen=t+2.73;firstCrow=false}
      if(idx===0){firstCrow=true;nextHen=t+2;nextDog=t+5}
    }
    let answer
    if(hen&&!flood&&!afloat&&inner<.41&&t>=nextHen&&t-called>2.84){
      answer=cry(t,view,hen,false)
    }else if(dog&&!flood&&!afloat&&inner<.41&&t>=nextDog&&t-called>2.58){
      answer=cry(t,view,dog,false)
    }
    const drop=stone>.61||flood
    if(drop&&t>nextDrop){
       sound('drop',t,flood?R(.056,.101):R(.091,.133),flood?R(1.11,1.72):R(1.14,1.94),R(-.78,.78),flood?.164:.556,4507)
       nextDrop=t+(flood?R(1.3,3.09):R(1.85,4.72))
    }else if(!drop)nextDrop=t+.816
    const beat=view.elderStep
    if(beat&&beat.t!==lastElderBeat&&!afloat){
       lastElderBeat=beat.t
       const {x:u,z,force,side}=beat
       const range=Math.hypot(u-x,z+d)
       const weight=(.58+.42*force)*(1-S(2.04,8.12,range))
       if(weight>.004){
          const room=-z>60.97,az=panAt(view,u,z)
          const sample=room?'deck'+Math.floor(footRandom(0,3)):'grit'+Math.floor(footRandom(0,4))
          const pitch=(side<0?.904:.973)*footRandom(.964,1.073)
          sound(sample,t,weight*(room?.116:.154),pitch,az,room?.326:.064,room?3612:4426)
       }
    }
    if(prev&&!afloat&&!prev.afloat){
       const walked=Math.hypot(x-prev.x,d-prev.d),elapsed=Math.max(.01,t-prevTime)
       if(walked<.121+min(.708,elapsed*6.096)){
          let stride=clamp(.587,1.157,.567+.121*walked/elapsed)
          stepPhase+=walked/stride
          if(stepPhase>1){
             stepPhase-=1;foot++
             const side=foot%2?.141:-.141
             const grains='grit'+Math.floor(R(0,4)),gain=R(.143,.21)*(stone>.3?.857:1)
             let echo=stone*.831+inner*.438
             const boards=inner>.43||over||shore
             if(boards)sound('deck'+foot%3,t,R(.096,.119),R(1.13,1.31),side,echo,3240)
             sound(grains,t,gain*(boards?.49:1),R(.841,1.065),side,echo,boards?2588:4230)
             if(!boards&&stone<.35&&!flood&&(foot%4===3||Math.abs(x)>3.12))sound('leaf',t+.051,R(.048,.084),R(.83,1.17),side,.052,5931)
          }
       }else stepPhase=.23
    }
    prev=view;prevTime=t;return answer
 }
 function call(t,view,pet){
   if(t-called<.573)return
   return cry(t,view,pet,true)
 }
 return {update,close,call}
}

export async function ambient(ctx){
 const bank=await samples(ctx,window.payload.wild)
 if(freed(ctx))return
 const bed=engine(ctx,bank,ctx.currentTime)
 return {
   update(view){return bed.update(ctx.currentTime,view)},
   call(view,pet){return bed.call(ctx.currentTime,view,pet)},
   close(){bed.close(ctx.currentTime)}
 }
}
// This is reachable only from the local capture harness. Use the same
// listener states, spatial cues, gain and filtering in the silent-UI reel.
export async function fieldTrack(frames,fps){
 const rate=44100,duration=frames.length/fps
 const ctx=new OfflineAudioContext(2,Math.ceil(duration*rate),rate)
 const bank=await samples(ctx,window.payload.wild)
 const bed=engine(ctx,bank,0)
 frames.forEach((f,i)=>{
   bed.update(i/fps,f)
   if(f.call)bed.call(i/fps,f,f.call)
 })
 bed.close(max(.241,duration-.493))
 const b=await ctx.startRendering()
 let a=b.getChannelData(0),c=b.getChannelData(1)
 let buffer=new Int16Array(b.length*2),peak=0,rms=0
 for(let i=0;i<a.length;i++){
   peak=max(peak,Math.abs(a[i]),Math.abs(c[i]));rms+=a[i]**2+c[i]**2
   buffer[i*2]=clamp(-1,1,a[i])*32766
   buffer[i*2+1]=clamp(-1,1,c[i])*32766
 }
 const q=new Uint8Array(buffer.buffer)
 let result=[]
 for(let j=0;j<q.length;j+=12288)result.push(btoa(String.fromCharCode(...q.subarray(j,j+12288))))
 return {base64:result.join(''),peak,rms:Math.sqrt(rms/(b.length*2))}
}
