const {run}=require('./room.cjs')
const assert=require('assert').strict
const prefix=process.env.PREFIX||'fullstory'
const fs=require('fs')
const width=+process.env.W||1200,height=+process.env.H||780
run(async(p,snap,log)=>{
 const loc=id=>p.locator('#'+id)
 const now=()=>new Date().toISOString().slice(11,19)
 const click=id=>loc(id).click()
 const txt=id=>loc(id).innerText()
 const wait=ms=>p.waitForTimeout(ms)
 const by=label=>p.getByText(label,{exact:true}).click()
 const play=async name=>{await snap(prefix+name); log('shot',now(),name,(await txt('track')).slice(0,2))}
 const stable=()=>p.waitForFunction(()=>document.getElementById('next').textContent!=='跳过行进'&&!document.getElementById('next').disabled,undefined,{timeout:65000})
 const hold=async (key,ms)=>{await p.keyboard.down(key);await wait(ms);await p.keyboard.up(key)}
 const track=async x=>assert.equal(await txt('track'),String(x).padStart(2,'0')+' / 21')
 const look=async (dx,dy)=>{
  await p.mouse.move(.61*width,.35*height)
  await p.mouse.down()
  await p.mouse.move(.61*width+dx,.35*height+dy,{steps:11})
  await p.mouse.up()
 }
 await p.waitForFunction(()=>document.body.classList.contains('ready'))
 await stable()
 await track(1);await play('start')
 await hold('w',537)
 await look(65,-19);await play('paddle')
 await click('returnScene')
 await click('note')
 assert(await loc('explain').isVisible())
 await click('note')
 await click('book')
 assert.equal(await p.locator('#body p span,#body p mark').count(),21)
 await by('背诵练习 · 遮住后半句')
 let first=p.locator('#body p mark')
 assert((await first.textContent()).includes('……'))
 await first.click()
 assert((await first.textContent()).includes('武陵人'))
 await by('退出背诵练习')
 await first.click();await track(1)
 await click('sound')
 assert.equal(await loc('sound').getAttribute('aria-pressed'),'true')
 let stops=[]
 for(let k=0;k<24;k++){
   const i=(k<=16?k:Math.max(16,k-3))
   if(k&&k!==2)await click('next')
   if(k===1){await p.waitForFunction(()=>document.getElementById('track').textContent==='02 / 21');assert.equal(await txt('next'),'跳过行进');await play('along')}
   if([2,4,6,8,9,10,11,17].includes(k)){
    let at=Date.now()
    const times=({6:[2000,3850,5200,6400,7370,8160],9:[2290,4260,5920,7430,9170],11:[950,2560,3890,5080,6700,9240,10900,13200]})[k]||[1600]
    for(const t of times){await wait(Math.max(0,t+at-Date.now()));await play(k+'t'+t)}
   }
   if(k!==1)await stable()
   await track(i+1)
   if(k===21){
     assert(!(await txt('verse')).includes('遂迷'))
     await play('settingOut')
     const path=['登舟寻路','循迹靠岸','循迹靠岸','循迹靠岸','驶向岔口','试试左汊']
     for(const [j,label] of path.entries()){
        assert.equal(await txt('next'),label)
        await click('next')
        await stable()
        await track(19)
        if(j<5)assert(!(await txt('verse')).includes('遂迷'))
        await wait(387)
        await play('clue'+j)
     }
     assert((await txt('verse')).includes('遂迷，不复得路。'))
   }
   const row=[k,await txt('track'),await txt('verse'),await txt('story')]
   log('stop',now(),k,row[2],row[3])
   if(i===16)assert(row[3].includes((k-16)+' / 3'))
   stops.push(row)
   await wait(i===20?6730:i===10?2030:[9,12,13,14,15,17,18,19].includes(i)?1780:520)
   await snap(prefix+k)
   if(k===7){
    await hold('a',525);await hold('w',850);await look(-179,20)
    await play('fields')
    await p.keyboard.press('r');await wait(201);await track(8)
   }
   if(k===10){
    await loc('answerHost').waitFor({state:'visible'})
    await click('answerHost');await wait(860)
    assert((await txt('voiceLine')).includes('武陵'))
    await play('salute')
    await p.waitForFunction(()=>document.getElementById('voiceLine').textContent.includes('家中'),null,{timeout:15000})
    assert((await txt('voiceLine')).includes('家中'))
    await p.keyboard.press('e');await wait(521)
    log('talk',await txt('who'),await txt('phrase'))
    assert((await txt('who')).length>0)
    await p.keyboard.press('z');await wait(852);await play('close')
    await p.keyboard.press('h');await wait(690);await play('alone')
    await p.keyboard.press('h');await p.keyboard.press('c')
    await wait(1468);assert.equal(await loc('portrait').getAttribute('aria-pressed'),'true')
    await play('gaze')
    await p.keyboard.press('Escape');await wait(1203)
    assert.equal(await loc('portrait').getAttribute('aria-pressed'),'false')
   }
   if([12,14,15,20,22].includes(k)){
    await click('portrait');await wait(1542)
    assert.equal(await loc('portrait').getAttribute('aria-pressed'),'true')
    await play('near'+k)
    await click('portrait');await wait(959)
    assert.equal(await loc('portrait').getAttribute('aria-pressed'),'false')
   }
   if(k===14){
    await click('back');await track(14)
    await click('next');await stable();await track(15)
   }
 }
 assert.equal(new Set(stops.map(r=>r[2])).size,21)
 await click('next');assert((await txt('body')).includes('后遂无问津者'))
 assert.equal(await p.locator('.retraced svg').count(),3)
 await play('review')
 await by('从头探索');await track(1)
 await click('quiz')
 for(let [i,answer] of [0,1,2,1,0].entries()){
   if(i===1){
    await p.locator('#body .opt').first().click()
    assert((await txt('body')).includes('再想想'))
   }
   await p.locator('#body .opt').nth(answer).click()
   assert((await txt('body')).includes('答对了'))
   await by(i===4?'查看回顾':'下一题')
 }
 assert((await txt('body')).includes('5 / 5'))
 await play('done')
 await by('从头探索')
 await track(1)
 await click('sound')
 assert.equal(await loc('sound').getAttribute('aria-pressed'),'false')
 log('complete',stops.length,'stops',new Set(stops.map(a=>a[2])).size,'unique verses',now())
 fs.writeFileSync('test/'+prefix+'.json',JSON.stringify(stops,null,1))
},{width,height,live:true})
