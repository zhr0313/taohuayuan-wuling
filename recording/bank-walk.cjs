const {run}=require('./room.cjs')
const assert=require('assert').strict
run(async(p,snap,log)=>{
 const k=p.keyboard
 const nav=(n)=>p.evaluate(i=>{gotoLesson(i);take(.04)},n)
 const stride=async(key,n)=>{await k.down(key);await p.evaluate(n=>{for(let i=0;i<n;i++)take(1/13)},n);await k.up(key)}
 const where=()=>p.evaluate(()=>[...state(),...eye()])
 const shot=async name=>{await p.evaluate(()=>take(.01));await snap('fordcheck-'+name)}
 for(const i of [20,18]){
   await nav(i)
   const test=await p.evaluate(()=>{
     let hit=0,lowest=10,steps=0,high=0,far=0,behind=0
     for(let ix=-269;ix<=26;ix++)for(let id=181;id<=380;id++){
       let x=ix/10,d=id/10,[y,b]=inspectPlace(x,d)
       if(b)continue
       steps++;lowest=Math.min(y,lowest);high=Math.max(y,high)
       if(y<.332)hit++
       for(let [u,f] of [[x+.1,d],[x,d+.1]]){
          let [z,c]=inspectPlace(u,f)
          if(!c&&Math.abs(y-z)>.291)far++
       }
     }
     return {hit,lowest,steps,high,far}
   })
   log('bank',i,test)
   assert.equal(test.hit,0)
   assert.equal(test.far,0)
   if(i===20){
     await stride('w',56)
     let [x,d]=await where();log('end',x,d);assert(d>36.982&&d<=37.194)
     await stride('a',10);[x,d]=await where();assert(x>=-17.625&&x<-17.29)
     await stride('d',13);[x,d]=await where();assert(x<=-16.375&&x>-16.652)
     await shot('mooring')
     await stride('s',53);[x,d]=await where();log('return',x,d);assert(d<28.216)
     await stride('a',123);[x,d]=await where();log('left bank',x,d);assert(x>=-26.711&&x<-25.73)
   }else{
     await stride('w',43)
     await shot('party')
     const [x,d]=await where();log('search',x,d)
     assert(d<33.71)
   }
 }
 await nav(6);await shot('return')
},{width:1016,height:693})
