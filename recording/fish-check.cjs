// Draw a fish on the left bank using only a real-time browser's public
// controls. The same browser later approaches the tree from the other end.
const {run} = require('./room.cjs')
const assert = require('node:assert/strict')
const width=1360,height=850
const prefix=process.env.PREFIX||'fish'
run(async(p,snap,log)=>{
 const read=id=>p.locator('#'+id).innerText()
 const wait=ms=>p.waitForTimeout(ms)
 const stable=()=>p.waitForFunction(()=>{
    const key=document.getElementById('next')
    return !key.disabled && key.textContent!=='跳过行进'
 },undefined,{timeout:30000})
 const step=async(label)=>{
    const b=label?p.locator('#trail').getByText(label,{exact:true}):p.locator('#next')
    const order=await b.innerText()
    await b.click();await stable();await wait(180)
    log(order,(await read('track')).split(' ')[0],await read('story'))
 }
 const marks=selector=>p.locator(selector).evaluateAll(nodes=>nodes.map(path=>path.getAttribute('d')))
 const draw=async points=>{
    for(let i=0;i<points.length;i++){
       const [x,y]=points[i]
       await p.mouse.move(Math.round(width*.511+x*height),Math.round((.48+y)*height),{steps:i?3:1})
       if(!i)await p.mouse.down()
    }
    await p.mouse.up()
    await wait(170)
 }
 await p.waitForFunction(()=>document.body.classList.contains('ready'))
 assert.equal(await read('track'),'17 / 21')
 await step('靠左岸');await snap(prefix+'-blank')
 await draw([[-.133,0],[-.106,-.032],[-.071,-.054],[-.03,-.061],[.007,-.054],[.039,-.036],[.071,-.008],[.111,-.041],[.137,-.051],[.126,-.02],[.124,.008],[.134,.054],[.106,.043],[.071,.011],[.036,.039],[-.002,.058],[-.042,.063],[-.083,.053],[-.116,.032],[-.133,0]])
 await draw([[-.059,-.055],[-.048,-.026],[-.046,.004],[-.051,.035],[-.062,.057]])
 await draw([[-.093,-.013],[-.086,-.022],[-.079,-.015],[-.085,-.008],[-.093,-.013]])
 assert.match(await read('story'),/已刻 3 笔/)
 await snap(prefix+'-drawn')
 await step()
 await step('靠右岸')
 await step('山'); await step()
 await step('靠左岸')
 await step('水'); await step()
 const diary=await marks('#trail .seal path')
 assert.equal(diary.length,3)
 assert.equal(diary[0].split('M').length-1,3)
 await snap(prefix+'-set')
 await step();await step();await step()
 assert.equal(await read('track'),'19 / 21')
 for(const [i,action] of ['找右岸','找左岸','找右岸'].entries()){
    assert.deepEqual(await marks('#trail .seal path'),[diary[2-i]])
    if(i===2){
       await step('找左岸')
       assert.match(await read('story'),/没有刻痕/)
       await snap(prefix+'-empty')
    }
    await step(action)
    assert.match(await read('story'),new RegExp((i+1)+' / 3'))
 }
 await snap(prefix+'-found')
 await step()
 assert(!(await read('verse')).includes('遂迷'))
 await snap(prefix+'-fork')
 await p.keyboard.down('d');await wait(468)
 await p.keyboard.down('w');await wait(335)
 await p.keyboard.up('d')
 try{
   await p.waitForFunction(()=>document.getElementById('verse').textContent.includes('不复得路'),undefined,{timeout:15500})
 } finally {await p.keyboard.up('w')}
 assert.match(await read('story'),/芦苇/)
 await snap(prefix+'-reeds')
 await step();await step();await wait(5900);await step()
 assert.deepEqual(await marks('.retraced path'),diary)
 const review=await read('body')
 assert.match(review,/左岸.*✓/s)
 assert.match(review,/右汊/)
 await snap(prefix+'-recap')
 log('Three hand-drawn strokes recovered from the opposite side, right channel by keyboard, matched review')
},{width,height,fragment:'#marks',live:true})
