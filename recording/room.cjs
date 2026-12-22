const {chromium}=require('playwright-core')
const {pathToFileURL}=require('url')
const {resolve}=require('path')
const fs=require('fs')
const target=pathToFileURL(resolve(process.env.FILE||'桃花源记·武陵春.html')).href
const log=(...s)=>console.log(...s)
fs.mkdirSync('test',{recursive:true})
const file=name=>'test/'+name+'.jpg'
module.exports={target,file,run:async(fn,settings={})=>{
const {width=1120,height=738,live=false,fragment='',quality=94,mobile=false}=settings
let b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']})
try{
let p=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:settings.dpr||1})
p.setDefaultTimeout(76000)
let errors=[],network=[],warnings=[]
p.on('pageerror',e=>{let msg=String(e.stack||e).slice(0,600);errors.push(msg);console.log('EXCEPTION',msg)})
p.on('console',m=>{
 const msg=m.type()==='error'?m.text().slice(0,2000):m.text().slice(-900)
 if(m.type()==='warning'&&!msg.includes('GPU stall')&&!msg.includes('GroupMarkerNotSet')){if(!warnings.includes(msg))console.log('warning',msg);warnings.push(msg)}
 if(m.type()==='error'){console.log('ERROR',msg);errors.push(msg)}
})
p.on('request',r=>{if(r.url().startsWith('http'))network.push(r.url().slice(0,120))})
if(settings.init)await p.addInitScript(settings.init)
if(process.env.SERIAL)await p.addInitScript(()=>window.noTailors=true)
if(process.env.WARM)await p.addInitScript(()=>window.testPrelight=true)
if(!live)await p.addInitScript(()=>window.capture=true)
let clock=Date.now()
await p.goto(target+fragment,{waitUntil:'load'})
await p.waitForFunction(live=>document.getElementById('loading')?.innerText?.includes('未能载入')||(live?!document.querySelector('#next').disabled:!!window.info),live)
if(errors.length)throw Error(errors[0])
log('load',Date.now()-clock)
let snap=async name=>{
 await p.screenshot({path:file(name),quality,type:'jpeg',timeout:50000})
 if(!live)log('shot',name,Date.now()-clock,...await p.evaluate(()=>[...info(),...eye().map(s=>+s.toFixed(2))]))
}
await fn(p,snap,log)
if(network.length)throw new Error('external requests '+JSON.stringify(network))
if(errors.length)throw new Error('errors '+errors.length)
log('verified',Date.now()-clock+'ms')
} catch(e){console.error(String(e.stack||e).slice(0,1300));process.exitCode=1}
finally{await b.close()}
}}
