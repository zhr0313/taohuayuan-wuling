// Audit the playable first bend, including the frame the text changes.
// Query the same depth-tested scene as a tap. Do not read asset colours
// or count trees behind the cliff as a sighting.
const {run,target}=require('./room.cjs')
const assert=require('node:assert/strict')
const fs=require('node:fs'),crypto=require('node:crypto')
const mobile=process.env.MOBILE==='1',width=+process.env.W||(mobile?390:1344),height=+process.env.H||(mobile?844:756)
const fps=+process.env.FPS||16
const short=process.env.PREFIX||(mobile?'morningM':'morningD')
run(async(p,snap,log)=>{
 const click=id=>mobile?p.locator('#'+id).tap():p.locator('#'+id).click()
 const tick=t=>p.evaluate(dt=>{take(dt);return [...info(),...eye()]},t)
 log('source',crypto.createHash('sha256').update(fs.readFileSync(new URL(target))).digest('hex'),width,height,fps)
 const arr=await p.evaluate(()=>{
   const {cam,creek,T}=inspectRenderer()
   const {inlet}=channelAtlas()
   const flower=creek.getObjectByName('溪上落花')
   function pose(){
      const samples=[]
      for(let i=0;i<flower.count;i++){
         const transform=new T.Matrix4()
         flower.getMatrixAt(i,transform)
         const v=new T.Vector3().setFromMatrixPosition(transform).applyMatrix4(flower.matrixWorld)
         const {x,y,z}=v.clone().project(cam)
         if(Math.abs(x)<1&&Math.abs(y)<1&&Math.abs(z)<1)
           samples.push([x,y,v.z].map(n=>+n.toFixed(4)))
      }
      return samples
   }
   gotoLesson(0);take(0)
   const first=pose(),ready=inlet.root.visible, label=document.querySelector('#pos').textContent
   take(.881)
   const next=pose()
   const back=[]
   for(let i=0;i<8;i++){
      sailLook(i*Math.PI/4,-.104);take(0)
      back.push(placeMap(123,79).filter(x=>x==='桃枝').length)
   }
   gotoLesson(0);take(0)
   return {first,next,back,ready,label,now:pose()}
 })
 log('arrival',JSON.stringify(arr))
 assert(arr.ready&&arr.label.includes('缘溪行')&&!arr.label.includes('桃'))
 assert(arr.first.length>=1&&arr.first.length<=2&&arr.next.length>=1&&arr.next.length<=2)
 assert(arr.next[0][2]>arr.first[0][2])
 assert.deepEqual(arr.back,new Array(8).fill(0))
 const [u,v]=arr.now[0],cx=width*(1+u)*.5,cy=height*(1-v)*.5
 const aim=async(x,y)=>mobile?p.touchscreen.tap(x,y):p.mouse.click(x,y)
 for(let dy of [0,mobile?11:5,-4]){
   await aim(cx,cy+dy)
   log('petal',dy,await p.locator('#who').textContent(),await p.locator('#phrase').textContent())
   assert.equal(await p.locator('#who').textContent(),'浮花')
   assert.equal(await p.locator('#phrase').textContent(),'缘溪行')
 }
 assert.equal((await tick(.01))[0],0)
 await snap(short+'-petal')
 await click('dismiss')
 await click('returnScene')
 await tick(0)
 await click('next')
 const ob=await p.evaluate(({fps,mobile})=>{
   const {cam,gl,scene}=inspectRenderer(),read=id=>document.getElementById(id).textContent
   let i=0,prev=cam.rotation.y,x=cam.position.x,z=cam.position.z,id=-1
   let turn=0,step=0,least=Infinity
   const verses=[],views=[]
   while(info()[4]&&i<18*fps){
      take(1/fps)
      i++
      const now=i/fps,k=info()[0]
      const dist=Math.hypot(cam.position.x-x,cam.position.z-z)
      step=Math.max(step,dist*fps)
      turn=Math.max(turn,Math.abs(cam.rotation.y-prev)*fps)
      least=Math.min(least,z-cam.position.z)
      x=cam.position.x;z=cam.position.z;prev=cam.rotation.y
      if(k!==id){id=k;verses.push([now,id,read('track'),read('verse'),read('pos')])}
      if(i%Math.round(fps*(now<7?1:.5))===0||!info()[4]){
         const hits=placeMap(mobile?112:206,mobile?188:116)
         const n=hits.filter(v=>v==='桃枝').length
         views.push([now,+(n/hits.length).toFixed(4),+scene.fog.density.toFixed(5)])
      }
   }
   return {step,turn:turn*180/Math.PI,least,secs:i/fps,verses,views,end:info(),gl:gl.getContext().getError()}
 },{fps,mobile})
 log('passage',JSON.stringify(ob))
 assert.deepEqual(ob.verses.map(s=>s[1]),[0,1,2])
 assert.match(ob.verses[1][3],/忘路之远近/)
 assert.match(ob.verses[2][3],/^忽逢桃花林/)
 assert(ob.verses[1][0]>3&&ob.verses[2][0]>11&&ob.verses[2][0]<12)
 assert(ob.views.filter(s=>s[0]<=7.5).every(s=>!s[1]))
 assert(ob.views.some(s=>s[0]>=10&&s[0]<12.5&&s[1]>.1))
 assert(ob.views.at(-1)[1]>.15)
 assert.equal(ob.views[0][2],.0147)
 assert.equal(ob.views.at(-1)[2],.0066)
 assert(!ob.gl&&ob.step<5.4&&ob.turn<56&&ob.least>=-1e-5)
 assert(ob.secs>15&&ob.secs<15.4&&!ob.end[4]&&ob.end[1]===-29.26)
 await snap(short+'-bank')
 // A drag or the stick can stop the boat halfway round. The next
 // activation continues from that same position without a jump.
 await p.evaluate(()=>{gotoLesson(0);take(0)})
 await click('next');const mid=await tick(8.9)
 assert(mid[0]===1&&mid[4])
 if(mobile){
   const stick=p.locator('#stick'),rect=await stick.boundingBox()
   assert(rect)
   const X=rect.x+rect.width*.5,Y=rect.y+rect.height*.5
   const client=await p.context().newCDPSession(p)
   const touch=(type,x,y)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y,id:9}]})
   await touch('touchStart',X,Y);await touch('touchMove',X+17,Y+25)
   await tick(.16);await touch('touchEnd')
 }else{
   await p.mouse.move(width*.5,height*.36);await p.mouse.down()
   await p.mouse.move(width*.54,height*.35,{steps:5});await p.mouse.up()
   await p.keyboard.down('s');await p.keyboard.down('d');await tick(.16);await p.keyboard.up('s');await p.keyboard.up('d')
 }
 const held=await tick(.184)
 log('takeover',mid.slice(0,2),held.slice(0,2),held[4])
 assert(!held[4]&&held[1]<mid[1])
 assert.equal((await tick(.7))[1],held[1])
 await click('next')
 const resumed=await tick(.03)
 assert(resumed[4]&&Math.abs(held[1]-resumed[1])<.01)
 const arrived=await tick(17)
 assert.equal(arrived[0],2);assert.equal(arrived[1],ob.end[1]);assert.equal(arrived[4],false)
 await p.evaluate(()=>{gotoLesson(0);take(0)})
 await click('next');await tick(.041);await click('next')
 const skip=await tick(.036)
 assert(skip[0]===2&&skip[1]===arrived[1]&&!skip[4])
 await click('back')
 assert.equal((await tick(.036))[0],1)
 await click('back')
 assert.deepEqual((await tick(.04)).slice(0,2),[0,-74.3])
 await click('chap');await p.getByText('忽逢桃林',{exact:true}).click()
 const hold=await tick(1.49),departs=await tick(1.16)
 assert(hold[4]&&Math.abs(hold[1]+74.3)<.000001&&departs[1]>hold[1]+.5)
 assert.deepEqual((await tick(16)).slice(0,2),[2,-29.26])
 log('resumed, skipped, returned, replayed')
},{width,height,mobile})
