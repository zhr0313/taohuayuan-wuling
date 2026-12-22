import {assemblePattern,recoverGeometry} from './sewing.js'

export function makeWardrobe(source,encoded,small,hasElder=false){
 const prepared=new Map(),claimed=new Set()
 const priority=[17,0,1,2,16,15,12,11,14,13,18,3,4,5,6,7,9,10,8]
 if(hasElder)priority.splice(priority.indexOf(0),1)
 const threads=small||navigator.hardwareConcurrency<7?1:2
 const pending=new Set()
 const stats={expected:priority.length,packed:0,misses:[],assembled:[],timing:[],reason:null,start:performance.now()}
 const workers=[]
 let resolved
 const all=new Promise(ok=>resolved=ok)
 let url,land,unpacked=false
 function finish(){
    if(url){URL.revokeObjectURL(url);url=null}
    resolved()
 }
 if(!source||!window.Worker||window.noTailors){
   stats.reason='synchronous';finish()
 }else try{
   url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
   for(let i=0;i<threads;i++){
     const worker=new Worker(url,{name:'桃源衣作 '+i})
     workers.push(worker)
     const ids=priority.filter((_,j)=>j%threads===i)
     for(const id of ids)pending.add(id)
     function close(){
       for(const id of ids)pending.delete(id)
       worker.terminate()
       if(!pending.size)finish()
     }
     worker.onerror=e=>{
       e.preventDefault()
       stats.reason=String(e.message||'No worker available')
       console.warn('人物将直接在页面生成',stats.reason);close()
     }
     worker.onmessage=({data})=>{
       if(!data){close();return}
       if(data.land){
         if(!unpacked)land=data.land
         stats.bank=+(performance.now()-stats.start).toFixed(1)
         return
       }
       stats.packed++
       stats.timing.push([data.id,+(performance.now()-stats.start).toFixed(1)])
       if(!claimed.has(data.id))prepared.set(data.id,data)
     }
     worker.postMessage({encoded,ids,ford:i===threads-1?(location.hash==='#ford'?'first':'last'):null})
   }
 }catch(e){
   for(const w of workers)w.terminate()
   stats.reason=e.message
   pending.clear()
   finish()
 }
 return {
   all,stats,
   shore(){
      unpacked=true
      const parts=land
      land=null
      if(parts)for(const set of parts)for(const key in set)if(set[key])set[key]=recoverGeometry(set[key])
      return parts
   },
   hasShore(){return !!land},
   ready(id){return id===0&&hasElder&&!claimed.has(0)||prepared.has(id)},
   exists(id){return prepared.has(id)||pending.has(id)},
   id(){return priority.find(id=>prepared.has(id))},
   claim(id){
     claimed.add(id)
     if(id===0&&hasElder)return null
     let cut=prepared.get(id)
     if(cut){
        prepared.delete(id)
        return assemblePattern(cut)
     }
     stats.misses.push(id)
   }
 }
}
