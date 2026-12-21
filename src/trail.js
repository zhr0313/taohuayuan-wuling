import {abs,max,min,clamp,PI,sin,cos,lerp,S} from './kit.js'
import {signs,carvings} from './scars.js'
import {bearing,shallow,split} from './confluence.js'

// Sides are stored in world coordinates. The helmsman's left and right
// reverse when he sails back. The saved lines never become screen pixels.
const examples=[1,-1,1]
const turn=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
const name=sign=>sign>0?'右':'左'
function stamp(lines){
 const icon=document.createElementNS('http://www.w3.org/2000/svg','svg')
 icon.setAttribute('viewBox','-1.39 -1.39 2.78 2.78')
 icon.setAttribute('aria-hidden','true')
 const path=document.createElementNS(icon.namespaceURI,'path')
 path.setAttribute('d',lines.map(curve=>'M'+curve.map(point=>point.join(' ')).join('L')).join(' '))
 icon.appendChild(path)
 return icon
}
export function followMarks(notch,$,onAct){
 let index=0,found=0,branch=0,phase='',wrong=false,editing=null,painting=false
 let worked=[],pending=null,chapter=0,atFork=false,visited=new Set(),abbreviated=false
 let memory=null
 const active=()=>chapter===16||phase==='pursuit'
 const bar=$('trail')
 function protect(){
    // Direct entry via the article or chapter selector must not invent
    // choices for the reader. Fill only the blanks and label those clues.
    for(let i=worked.length;i<3;i++)worked.push({side:examples[i],lines:signs[i],example:true})
 }
 function enter(i,prev){
    chapter=i
    found=branch=0
    wrong=atFork=abbreviated=false
    visited.clear()
    pending=editing=null
    phase=i===16?'home':i===18?'pier':''
    if(i===16||i===18)memory=null
    if(i===16){
      if(prev===17||prev===18)worked=worked.filter(mark=>!mark.example)
      else worked=[]
    }
    if(i===18)protect()
    index=i===16?worked.length:2
 }
 function launch(){
   phase='pursuit'
   index=2
 }
 function focus(id,side){
    if(!active()||index<0||index>2||editing)return
    const seek=chapter===18
    let sign=side||(seek?worked[index].side:examples[index])
    const node=notch.get(index,sign)
    if(!seek)pending={index,side:sign,lines:signs[index],amount:0}
    wrong=false
    return {tag:true,kind:seek?'look':id==='auto'?'auto':'etch',end:-node.z,node}
 }
 function command(id,side){
   if(id==='switch'&&editing){
     const side=-pending.side
     editing=pending=null
     return focus('shore',side)
   }
   if(id==='commit'){
     if(editing&&pending?.lines.length){worked.push({side:pending.side,lines:pending.lines});pending=editing=null;index++}
   }else if(id==='cancel'){editing=pending=null}
   else if(id==='backspace'&&editing){
     if(painting&&pending.lines.length>1)pending.lines=pending.lines.slice(0,-1)
     else {pending.lines=signs[index];painting=false}
   }else if(id==='sign'&&editing){pending.lines=signs[side];painting=false}
   else if(id==='cancelMove'){if(!editing)pending=null}
   else if(id==='skip'&&chapter===18){phase='lost';abbreviated=true;memory={found,abbreviated,arms:[...visited]}}
   else if(id==='shore'||id==='auto')return focus(id,side)
   else if(id==='fork'&&chapter===18){
     branch=side
     phase='pursuit'
     atFork=false
     return {tag:true,kind:'fork',end:shallow(branch)}
   }else if(id==='backwater'){
     phase='pursuit'
     return {tag:true,kind:'backwater',end:1.289}
   }else if(id==='channel'){
     return {tag:true,kind:'channel',end:1.289}
   }
 }
 function proceed(){
   if(chapter===16&&editing)return 'commit'
   if(chapter===16&&index<3)return 'auto'
   if(chapter===18){
     if(phase==='pier')return 'launch'
     if(phase==='pursuit'){
       if(index>=0)return 'auto'
       if(!atFork&&!branch)return 'channel'
       return 'fork'
     }
   }
 }
 function arrive(){
   phase='lost'
   if(branch)visited.add(branch)
   memory={found,abbreviated,arms:[...visited]}
 }
 function tick(m,u){
    const site=!!m.node,hand=m.kind==='auto',back=m.kind==='backwater'
    const focus=site?S(.307,hand?.705:.891,u):0
    const rest=1-S(0,site?.335:.41,u)
    const q=lerp(m.from,m.end,S(site?.082:back?.092:.0,hand?.708:site?.87:back?.928:1,u))
    const sign=m.node?.side||0
    const down=chapter===16,angle=bearing(q,branch)
    const target=sign*(down?1:-1)*PI*.5-angle
    const yaw=turn(m.start,0)*rest+target*focus+(back&&!m.calm?.899*PI*S(0,.284,u)*(1-S(.716,1,u)):0)
    const tilt=-.126+(site?.096*focus:.054*sin(PI*u))
    const drift=m.offset*rest+focus*sign*1.484
    const pitch=m.tilt*rest+(1-rest)*tilt
    const moor=m.lens*rest+focus*(m.kind==='etch'?2.013:1.69)
    if(pending)pending.amount=S(hand?.691:.708,hand?.963:.996,u)
    if(u>=1){
      if(m.kind==='look'){
        wrong=sign!==worked[index].side
        if(!wrong){found++;index--}
      }else if(m.kind==='auto'){
        worked.push({side:sign,lines:pending.lines})
        pending=null;index++
      }else if(m.kind==='etch'){editing=m.node;painting=false}
      else if(m.kind==='fork')arrive()
      else if(back||m.kind==='channel'){atFork=true;branch=0}
    }
    return {q,drift,yaw,pitch,moor}
 }
 function row(q,travel,slide){
   if(phase==='lost'&&travel<0&&!abbreviated){phase='pursuit';atFork=false}
   if(phase!=='pursuit')return {q:clamp(-42,branch?shallow(branch):split,q+travel)}
   // Optional free steering. Pause at each pair of trees so nobody misses
   // the last marker or gets projected sideways onto the fork's island.
   let limit=index>=0?max(...[-1,1].map(a=>-notch.get(index,a).z))+1.31:branch?shallow(branch):split
   let to=clamp(-42,limit,q+travel)
   if(index<0){
     if(branch&&to>=shallow(branch)-.001&&travel>0)arrive()
     if(to<=split&&branch&&travel<0)branch=0
     if(to>=split-.008&&!branch&&travel>0&&abs(slide)>.42)branch=Math.sign(slide)
     atFork=!branch&&to>=-.541
   }
   return {q:to}
 }
 function trace(cam,x,y){
    if(!editing||!pending)return
    const start=notch.point(cam,x,y,editing)
    if(!start)return
    return {start,points:[],saved:painting?pending.lines:[],target:pending}
 }
 function draw(cam,p,x,y){
    if(!editing||p.target!==pending||p.points.length>=64||p.saved.length>=5)return
    const end=notch.point(cam,x,y,editing)
    if(!end)return
    const last=p.points.at(-1)||p.start
    if(Math.hypot(end[0]-last[0],end[1]-last[1])<.05)return
    if(!p.points.length)p.points.push(p.start)
    p.points.push(end)
    pending.lines=[...p.saved,p.points.slice()]
    if(!painting||p.points.length===2){painting=true;onAct('refresh')}
 }
 function select(cam,x,y,coarse){
    if(!active()||editing)return
    return notch.hit(cam,x,y,index,coarse)
 }
 function render(moving,notes){
   const out={}
   const scene=phase!==''
   bar.replaceChildren()
   bar.hidden=!scene||!!moving||notes
   bar.dataset.phase=editing?'edit':phase
   if(!scene)return out
   const option=(text,id,side,icon,title)=>{
     const b=document.createElement('button')
     b.type='button'
     b.dataset.action=id
     if(side!==undefined)b.dataset.side=side
     if(icon)b.appendChild(stamp(icon))
     if(text)b.append(text)
     if(title){b.title=title;b.setAttribute('aria-label',title)}
     b.onclick=()=>onAct(id,side)
     bar.append(b)
     return b
   }
   const count=worked.filter(mark=>!mark.example).length
   const badge=lines=>{
     let a=document.createElement('span');a.className='seal';a.appendChild(stamp(lines));bar.append(a)
   }
   if(chapter===16){
     out.story='留记　'+count+' / 3'
     if(editing){
        out.story+=painting?'　已刻 '+pending.lines.length+' 笔，最多五笔':'　在树干中央划刻，或选一个图样'
        out.guide='手绘最多五笔 · 也可直接选图样'
        for(let i=0;i<3;i++){
            const b=option(carvings[i],'sign',i,signs[i])
            b.setAttribute('aria-pressed',String(!painting&&pending.lines===signs[i]))
        }
        option('撤一笔','backspace').disabled=!painting
        option('换岸','switch')
        out.next='刻好离岸'
     }else if(count<3){
       out.story+='　选岸靠近树桩，刻下记号'
       out.guide='情境演绎 · 点树桩也能靠岸'
       option('靠左岸','shore',1)
       option('靠右岸','shore',-1)
       out.next='自动留记'
     }else{
        out.story+='　再来时，你还认得吗？'
        worked.forEach(mark=>badge(mark.lines))
        out.next='去见太守 →'
     }
     return out
   }
   if(phase==='pier'){
     out.guide='情境演绎 · 也可先走近随行的人'
     out.quote='太守即遣人随其往，'
     out.translation='太守立即派人跟着渔人前往桃花源。'
     out.word='即｜立即。遣｜派遣。其｜指渔人。'
     out.story=count===3?'你留下的记号，还能指路吗？':count?'保留了你的 '+count+' 处记号，余下用示例补齐':'本次从渡口起行，沿途用三处示例记号'
     out.next='登舟寻路'
     bar.hidden=true
     return out
   }
   if(phase==='lost'){
     out.guide='情境演绎 · 原文只说迷路'
     out.story=abbreviated?'雾起溪深，再没有来时的路。':branch<0?'乱石封住了溪谷，前面已无路。':'搁浅了。芦苇深处，只有一株倒木。'
     if(!abbreviated)option(visited.size>1?'再到岔口':'回岔口，试另一条路','backwater')
     else bar.hidden=true
     out.next='南阳刘子骥 →'
     return out
   }
   out.quote='太守即遣人随其往，寻向所志，'
   out.translation='太守立即派人跟着渔人前往，寻找先前做的标记。'
   out.word='寻｜寻找。向｜先前。所志｜所做的标记。沿途“志之”是做标记，回来时要找的正是这些标记。'
   out.guide='情境演绎 · 顺着去时的记号寻路'
   if(index>=0){
      const clue=worked[index]
      out.story=wrong?'这棵树上没有刻痕，试试对岸。':(clue.example?'示例记号':'寻回')+'　'+found+' / 3　'+(found?'接着找这一处':'沿来路逆流而上，先找最后一处')
      option('找左岸','shore',-1)
      badge(clue.lines)
      option('找右岸','shore',1)
      out.next='循迹靠岸'
   }else if(atFork&&!branch){
      out.story='两汊都是水路，哪一条通往山口？'
      for(const a of [-1,1])option('入'+name(a)+'汊'+(visited.has(a)?' · 已探':''),'fork',a)
      out.next=visited.has(-1)&&!visited.has(1)?'试试右汊':'试试左汊'
   }else{
      out.story=branch?'正沿'+name(branch)+'汊溯溪。':'寻回　3 / 3　记号都在，山口呢？'
      out.next=branch?'继续前行':'驶向岔口'
   }
   option('略过寻路','skip').className='tertiary'
   return out
 }
 function state(){return {chapter,index,found,phase,branch,atFork,wrong,abbreviated,visited:[...visited],editing:!!editing,worked,pending}}
 return {enter,command,launch,proceed,select,trace,draw,render,row,tick,state,
   update:()=>notch.update(chapter,worked,pending),
   get bank(){return branch||(visited.has(-1)&&!visited.has(1)?1:-1)},
   get branch(){return branch},get editing(){return !!editing},
   get lost(){return phase==='lost'},get mode(){return phase+branch+atFork},
   recap(parent){
     if(!memory)return
     const n=worked.filter(m=>!m.example).length
     const block=document.createElement('article'),list=document.createElement('div')
     list.className='retraced'
     let reach=memory.arms.map(s=>name(s)+'汊').join('、')
     const line=document.createElement('b')
     line.textContent='沿溪留记　·　情境回顾'
     block.append(line,list)
     for(let i=0;i<worked.length;i++){
        const m=worked[i],a=document.createElement('span')
        a.append(stamp(m.lines),m.example?'示例':name(-m.side)+'岸',2-i<memory.found?' ✓':'')
        list.append(a)
     }
     const start=(n===0?'借用示例，':'顺流而下，留下 '+n+' 处记号。')+'折返认出 '+memory.found+' 处。'
     block.append(start+(reach?'你走过'+reach+'，仍没有找到山口。':'')+'  原文写了“寻向所志”，没有交代找到了几处，也没有说山口去了哪里。')
     parent.insertBefore(block,parent.querySelector('article'))
   },
   get count(){return worked.filter(mark=>!mark.example).length}}
}

