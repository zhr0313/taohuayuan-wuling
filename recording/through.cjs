const {run}=require('./room.cjs')
const assert=require('assert').strict,fs=require('fs')
const prefix=process.env.PREFIX||'pass'
run(async(p,snap,log)=>{
 let stages=[]
 let n=24,k=0
 for(;k<n;k++){
   if(k)await p.locator('#next').click()
   let status=await p.evaluate(()=>info())
   let m=!!status[4]
   let j=0
   const preview=new Set([2,4,6,7,8,9,11,17,18,19])
   while(status[4]&&j<95){
    status=await p.evaluate(()=>{take(.201);return info()})
    j++
    if(preview.has(k)&&j%9===0)await snap(prefix+k+'_'+j)
   }
   if(status[4])throw Error('stuck '+k)
   await p.evaluate(()=>take(.046))
   let row=await p.evaluate(()=>[...info(),document.getElementById('verse').innerText,document.getElementById('next').innerText])
   assert.equal(row[0],k<17?k:Math.max(16,k-3))
   if(k>=16&&k<=19)assert.equal(row[3],k-16)
   stages.push(row)
   log('stop',k,row[5],row[6])
   await snap(prefix+k)
   if([9,10,11,12,13,14,15,20,21,22,23].includes(k)){
    for(let period=1;period<=3;period++){
     await p.evaluate(()=>{for(let j=0;j<10;j++)take(.135)})
     await snap(prefix+k+'p'+period)
    }
   }
 }
 assert.equal(new Set(stages.map(r=>r[5])).size,21)
 await p.locator('#next').click()
 assert(await p.locator('dialog').isVisible())
 assert(await p.locator('dialog').innerText().then(t=>t.includes('后遂无问津者')))
 await snap(prefix+'review')
 await p.getByText('从头探索',{exact:true}).click()
 await p.evaluate(()=>take())
 assert.equal(await p.evaluate(()=>info()[0]),0)
 log('complete',k,'stops',new Set(stages.map(r=>r[5])).size,'verses')
 fs.writeFileSync('test/'+prefix+'.json',JSON.stringify(stages,null,1))
},{width:+process.env.W||980,height:+process.env.H||680})
