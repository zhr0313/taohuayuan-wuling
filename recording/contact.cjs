const {run}=require('./room.cjs')
const fs=require('fs')
run(async(p,snap,log)=>{
 let list=[]
 for(const row of [[10,0,1,2],[11,0,3],[13,0],[15,0],[19,8],[9,18,12,13,14],[8,17]]){
   const [s,...ids]=row
   if(s===8)await p.locator('#cross').click()
   else await p.evaluate(i=>gotoLesson(i),s)
   const records=await p.evaluate(ids=>{
     let bank=[]
     for(let f=0;f<60;f++){
       take(.086)
       for(let id of ids)if(cast()[id][6])bank.push({...metrics(id),sec:f*.086+.086})
     }
     return bank
   },ids)
   list.push(records.map(r=>({...r,scene:s})))
   log('scene',s,records.length)
 }
 fs.writeFileSync('test/'+(process.env.PREFIX||'tactile')+'.json',JSON.stringify(list.flat()))
},{width:362,height:293})
