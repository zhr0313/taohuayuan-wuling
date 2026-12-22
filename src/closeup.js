import {T,v,min,max,PI,exp,sin,cos,S,clamp,lerp} from './kit.js'
// A telephoto view from the player's actual eye point. Both eyes, the
// bridge, the house and the other residents remain in the same 3D scene.
const direction=v(),nose=v(),left=v(),right=v(),heading=v()
const check=new T.Raycaster()
const arc=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
function center(a){
 const eyes=a.avatar.head.eyes
 eyes[0].pivot.getWorldPosition(left)
 eyes[1].pivot.getWorldPosition(right)
 return nose.lerpVectors(left,right,.5)
}
export function clear(camera,a,rooms,actors){
 const p=center(a)
 direction.subVectors(p,camera.position)
 const d=direction.length()
 if(d<.438||d>6.396)return false
 check.camera=camera;check.set(camera.position,direction.normalize())
 check.near=.05;check.far=d-.097
 for(const h of rooms){
   if(!h.base.visible||h.base.position.distanceTo(camera.position)>12)continue
   if(check.intersectObject(h.base,true).some(q=>q.object.visible&&!q.object.material.transparent))return false
 }
 for(const b of actors){
   if(b===a||!b.root.visible||!b.avatar?.rig.visible)continue
   const y=b.avatar.hip.y
   left.copy(b.root.position);left.y+=b.size*(y+.061)
   right.copy(left);right.y+=.619*b.size
   if(left.distanceToSquared(camera.position)>(d-.048)**2)continue
   if(check.ray.distanceSqToSegment(left,right)<(.172*b.size)**2)return false
 }
 return true
}
export function candidate(camera,actors,rooms,preferred){
 const choices=[]
 for(const a of actors){
  if(!a.root.visible||!a.avatar?.rig.visible)continue
  const p=center(a),d=p.distanceTo(camera.position)
  if(d>5.77||d<.562)continue
  p.y-=.12*a.size
  p.project(camera)
  const offset=Math.hypot(p.x,p.y*.563),asked=preferred===a.id
  if(offset>(asked?1.147:.706)||p.z>1||p.z< -1)continue
  const rank=offset+.036*d-(asked?.799:0)
  choices.push({a,rank})
 }
 choices.sort((a,b)=>a.rank-b.rank)
 for(const {a} of choices)if(clear(camera,a,rooms,actors))return a
 return null
}
export function lens(camera,actors,rooms,a,yaw,pitch,magnification){
 const x0=yaw,y0=pitch
 let elapsed=0,checkAt=.188,bad=0,initialized=false,breadth=0
 const aim=v()
 function lost(reason){
   if(window.capture&&window.inspectLens)window.inspectLens.push({id:a.id,elapsed,reason})
   return null
 }
 function follow(dt,angle,activity=false,selected=false){
   breadth=clamp(0,1,breadth+(activity?1:-1)*dt/.859)
   const wide=S(0,1,breadth)
   if(!a.root.visible||!a.avatar?.rig.visible)return lost('hidden')
   elapsed+=dt
   const p=center(a),d=p.distanceTo(camera.position)
   if(d>6.396||d<.464)return lost('distance '+d)
   if(checkAt<=elapsed){
     bad=clear(camera,a,rooms,actors)?0:bad+1
     checkAt=elapsed+.212
     if(bad>(selected?3:1))return lost('blocked')
   }
   const child=a.avatar.spec.kid,elder=a.id===0||a.id===5||a.id===8
   const room=selected?(a.phrase?.room||0):0
   const intro=(child?.534:elder?.489:.451)*a.size*max(1,.749/camera.aspect)
   // Let a held flower or a pair of hands enter the shot before the
   // corresponding syllable. Count the full reach even on portrait phones.
   const hands=(a.id===11?.932:a.id===13?1.072:a.id===16?.807:.853)*a.size*max(1,min(3.5,(a.id===11?1.362:a.id===13?.886:.811)/camera.aspect))
   const portrait=lerp(intro,max(intro,hands),room)
   const seated=a.avatar.seated>.62||[3,4,5].includes(a.id)
   const cap=1.969*d*Math.tan(angle*PI/360)
   const wideHeight=min(cap,(seated?1.47:child?2.813:2.386)*a.size)
   // Focal length and aim move together. The player's eye stays put.
   const vertical=Math.exp(lerp(Math.log(portrait),Math.log(max(portrait,wideHeight)),wide))
   // Compose a little breathing room on the gazing side. This is a
   // change of framing only; the eye point stays where the player stood.
   const offAxis=.061*Math.sin(2.62*(a.id+1))*(1-S(1.214,1.762,1/camera.aspect))
   const dxFrame=offAxis*vertical*camera.aspect*(1-.576*wide)
   p.x+=Math.cos(x0)*dxFrame
   p.z-=Math.sin(x0)*dxFrame
   p.y-=vertical*lerp(.078+(a.id===11?.179:a.id===13?.222:a.id===16?.083:.187)*room,seated?.209:.286,wide)
   if(!initialized)aim.copy(p)
   else aim.lerp(p,1-exp(-(15.73-wide*7.328)*dt))
   initialized=true
   heading.subVectors(aim,camera.position)
   const h=Math.hypot(heading.z,heading.x),dx=arc(Math.atan2(-heading.x,-heading.z),x0)
   const dy=Math.atan2(heading.y,h)-y0
   if(h<.387||Math.abs(dx)>1.32||Math.abs(dy)>.916)return lost('axis '+h+' '+dx+' '+dy)
   const fov=360/PI*Math.atan(vertical*.5/heading.length())
   const target=clamp(1.16-.16*wide,13.2,angle/fov)
   const turn=S(0,.756,elapsed),push=S(.129,.964,elapsed)
   const zoom=Math.exp(lerp(Math.log(magnification),Math.log(target),push))
   return [x0+dx*turn,y0+dy*turn,zoom,d]
 }
 return {a,follow}
}
