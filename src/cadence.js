// Use the interval between animation callbacks. A single cold frame
// or a hidden tab must not permanently reduce the image resolution.
export function cadence(){
 let choice=0,tier=0,good=0,ignore=5,elapsed=0,hold=0
 const scales=[1,.92,.84,.76,.68,.605]
 const sizes=[2090000,2090000,1166400]
 const headings=['自动','高清','流畅']
 const help=['按帧率自动调节清晰度和光影。','保留四倍多重采样与细节，适合驻足看景。','降低渲染像素与光影采样，适合连续行走。']
 const intervals=[],record={choice:'自动',fps:0,scale:1,changes:0,load:0}
 function clear(delay=5){
    ignore=delay;elapsed=0;intervals.length=0
 }
 function choose(i){
    if(i===choice)return
    choice=i;record.choice=headings[i];tier=0;good=0;hold=0;record.load=i===2?2:0
    clear()
 }
 function tick(ms){
    if(ms<=0||ms>180){clear(4);return}
    if(ignore>0){ignore--;return}
    intervals.push(ms);elapsed+=ms
    if(intervals.length<16||elapsed<730&&intervals.length<66)return
    intervals.sort((a,b)=>a-b)
    // Discard a cold shader or interrupted input. A sustained 30 Hz
    // compositor cap gets one adjustment, never an endless resolution drop.
    const n=intervals.length,count=n-Math.max(1,Math.floor(n*.08))
    let mean=0
    for(let j=0;j<count;j++)mean+=intervals[j]
    mean/=count
    record.fps=Math.round(1000*n/elapsed)
    const steady=intervals[Math.floor(n*.1)]>31&&intervals[Math.floor(n*.9)]<35
    clear(0)
    if(choice)return
    if(hold>0){hold--;return}
    if(mean>20.7&&tier<scales.length-1){
       good=0
       if(steady&&tier>0)return
       if(tier>=2&&mean<22.4)return
       tier=Math.min(scales.length-1,tier+(mean>42?2:1))
       hold=1
    }else if(tier&&mean<17.75){
       if(++good<4)return
       tier--;good=0;hold=2
    }else{good=0;return}
    record.load=Math.min(2,tier)
    record.changes++;clear(4)
 }
 function size(w,h,rt){
    const limit=Math.min(1,Math.sqrt(sizes[choice]/(w*h)))
    const scale=choice===2?Math.min(.94,limit):choice===1?limit:Math.min(limit,Math.max(Math.min(1,540/Math.min(w,h)),scales[tier]))
    const samples=choice===1?4:0
    record.scale=+scale.toFixed(3)
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    if(rt.samples!==samples){
       rt.samples=samples
       if(rt.width===width&&rt.height===height)rt.dispose()
    }
    if(rt.width!==width||rt.height!==height)rt.setSize(width,height)
 }
 function controls(body,button){
    const line=document.createElement('div'),group=document.createElement('div')
    line.className='graphics'
    const title=document.createElement('strong'),sub=document.createElement('small')
    title.innerText='画面'
    group.setAttribute('role','group');group.setAttribute('aria-label','画面设置')
    line.append(title,group,sub);body.append(line)
    const keys=headings.map((name,i)=>button(group,name,()=>{choose(i);update()}))
    function update(){
       keys.forEach((el,i)=>{
          el.classList.toggle('active',i===choice)
          el.setAttribute('aria-pressed',i===choice?'true':'false')
       })
       sub.innerText=help[choice]
    }
    update()
 }
 return {record,size,choose,tick,clear,controls}
}
