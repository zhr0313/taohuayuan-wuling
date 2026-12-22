const {run}=require('./room.cjs')
const fs=require('fs')
run(async(p,snap,log)=>{
 const pre=process.env.PREFIX||'paths'
 let bank={}
 for(let i of [9,7,10]){
  const q=await p.evaluate(([idx,dt,sec])=>{
   gotoLesson(idx)
   if(idx===7)visit(-1.7,28,-.5,-.3)
   return testLanes(dt,sec)
  },[i,1/(+process.env.FPS||60),+process.env.SECONDS_N||39])
  bank[i]=q;log(i,q.length)
 }
 fs.writeFileSync('test/'+pre+'.json',JSON.stringify(bank))
},{width:392,height:293})
