// Open the relative entry pages from a fresh extraction and check the live UI.
const {run,target}=require('./room.cjs'),assert=require('assert').strict
run(async(p,snap,log)=>{
  const launches=[['忽逢桃林','mist',1,'武陵人捕鱼为业'],['开篇回望','upstream',1,'武陵人捕鱼为业'],['先看出洞','cave',7,'复行数十步'],['桥上相逢','bridge',9,'阡陌交通'],['拜访村老','elder',11,'见渔人'],['寻访桃源人','people',11,'见渔人'],['溪畔浣衣','wash',9,'阡陌交通'],['童子追犬','chase',10,'其中往来种作'],
    ['沿溪留记','marks',17,'处处志之'],['雾中寻路','seek',19,'遣人随其往'],['雨中渡口','ford',21,'后遂无问津者']]
  for(const [name,key,n,caption] of launches){
     const url=new URL(encodeURIComponent(name)+'.html',target).href
     const at=Date.now()
     await p.goto(url,{waitUntil:'commit'})
     await p.waitForURL(target+'#'+key,{waitUntil:'domcontentloaded'})
     await p.waitForFunction(hash=>location.hash===hash&&document.body?.classList.contains('ready'),'#'+key)
     const text=id=>p.locator('#'+id).textContent()
     assert.equal(await text('track'),String(n).padStart(2,'0')+' / 21')
     assert.ok((await text('verse')).includes(caption))
     assert.equal(await p.locator('#sound').getAttribute('aria-pressed'),'false')
     log(name,await text('track'),Date.now()-at)
     await p.waitForTimeout(key==='cave'?6150:key==='ford'?6100:1420)
     await snap('zip-'+key)
     if(key==='mist'){
       assert.equal(await text('next'),'跳过行进')
       await p.waitForFunction(()=>document.getElementById('track').textContent==='02 / 21')
       assert.match(await text('verse'),/忘路之远近/)
       await p.waitForFunction(()=>document.getElementById('next').textContent!=='跳过行进')
       assert.equal(await text('track'),'03 / 21')
       assert.match(await text('verse'),/忽逢桃花林/)
       await snap('zip-blossom')
     }
     if(key==='marks'){
       await p.locator('#trail [data-action="shore"]').first().click()
       await p.waitForFunction(()=>document.body.classList.contains('engraving'))
       assert.equal(await text('next'),'刻好离岸')
       await p.locator('#next').click()
       assert.match(await text('story'),/1 \/ 3/)
     }
     if(key==='seek'){
       await p.locator('#next').click();await p.waitForTimeout(1200)
       assert.match(await text('story'),/示例记号/)
       await p.locator('#trail [data-action="skip"]').click()
       assert.match(await text('verse'),/不复得路/)
     }
     if(key==='people'){
       assert.equal(await text('nameHere'),'纺妇')
       assert(await p.locator('#visit').isVisible())
       await p.locator('#sayHere').click()
       await p.locator('#captionHere').waitFor()
       assert.match(await text('captionHere'),/哪儿来/)
       await p.locator('#people').click()
       assert.equal(await p.locator('.cameo').count(),20)
       await p.locator('#tabs').getByText('关闭').click()
     }
     if(key==='elder'||key==='bridge'){
       await p.keyboard.press('c')
       await p.waitForTimeout(1200)
       assert.equal(await p.locator('#portrait').getAttribute('aria-pressed'),'true')
       await snap('zip-near-'+key)
       await p.keyboard.press('c')
     }
     await p.locator('#chap').click()
     const credits=p.locator('details')
     await credits.locator('summary').click()
     assert((await credits.innerText()).includes('MPFB'))
     await p.getByText('关闭',{exact:true}).click()
  }
},{width:1380,height:820,live:true})
