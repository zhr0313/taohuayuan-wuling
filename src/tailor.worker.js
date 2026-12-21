import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'
import {loadShapes} from './kit.js'
import {roles} from './roles.js'
import {coatPattern} from './cloth.js'
import {facePattern} from './skin.js'
import {fordGeometry} from './ford.js'
import {packPattern,packGeometry} from './sewing.js'

self.onmessage=e=>{
 const {encoded,ids,ford}=e.data
 function riverbank(){
    const buffers=new Set(),land=fordGeometry()
    for(const set of land)for(const name in set)if(set[name])set[name]=packGeometry(set[name],buffers)
    self.postMessage({land},[...buffers])
 }
 if(ford==='first')riverbank()
 let raw=unzlibSync(Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)))
 loadShapes(raw)
 for(const id of ids){
   const buffers=new Set()
   const shape=packPattern(facePattern(roles[id]),coatPattern(roles[id]),buffers,raw.buffer)
   self.postMessage(shape,[...buffers])
 }
 if(ford==='last')riverbank()
 self.postMessage(null)
 self.close()
}
