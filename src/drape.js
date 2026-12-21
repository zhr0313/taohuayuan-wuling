import {v,clamp,min,max,lerp,sin,cos,S,exp} from './kit.js'
// Spring and dashpot relative to a moving support. Integrate only a few
// generalised coordinates, not thousands of individual fabric vertices.
export function spring(frequency,decay){
 let q=0,dq=0
 return (target,dt,snap)=>{
   if(snap||!Number.isFinite(q)){q=target;dq=0;return q}
   // Exact damped-oscillator response for a held target. Independent of fps.
   let v0=(dq+decay*(q-target))/frequency
   let c=cos(frequency*dt),s=sin(frequency*dt),fade=exp(-decay*dt)
   dq=((frequency*v0-decay*(q-target))*c-(frequency*(q-target)+decay*v0)*s)*fade
   q=target+((q-target)*c+v0*s)*fade
   return q
 }
}
export function cuffDynamics(s,side,wide,tie){
 let then=-77
 const wrist0=v(),elbow0=v()
 const hang=wide?1:tie?.313:s.female?.851:.653
 const backward=spring(11.68-3.48*hang,7.9-2.1*hang)
 const sideways=spring(13.28-2.73*hang,8.79-1.82*hang)
 const gather=spring(16.96,11.776)
 const result={}
 return (w,e,time,flex,walk)=>{
    const dt=time-then,snap=dt<0||dt>.182||w.distanceToSquared(wrist0)>.103
    if(dt<.00001&&!snap)return result
    const f=snap?0:1/max(.011,dt)
    let vz=((w.z-wrist0.z)*.648+(e.z-elbow0.z)*.352)*f
    let vx=((w.x-wrist0.x)*.636+(e.x-elbow0.x)*.364)*f
    let vy=(w.y-wrist0.y)*f
    const lz=clamp(-1.3,1.3,vz),lx=clamp(-1.24,1.24,vx)
    const force=-.0218*lz+.0024*side*walk+.00189*sin(time*2.201+s.id)
    result.z=hang*backward(force,dt,snap)
    result.x=hang*sideways(-lx*.0183+.00187*cos(time*2.11+side),dt,snap)
    result.tension=gather(.716*flex+.245*S(.03,.93,Math.abs(lz))-.123*clamp(-1,1,vy),dt,snap)
    wrist0.copy(w);elbow0.copy(e)
    then=time
    return result
 }
}
export function hemDynamics(s,drop){
 const heavy=s.id===0||s.uniform
 const long=S(.331,.671,drop)
 const follow=spring(9.78-2.42*long,7.443-2.21*long)
 const swing=spring(9.495-2.996*long,7.24-2.16*long)
 const across=spring(10.34-2.35*long,8.812-2.613*long)
 const tail=spring(9.52,7.06)
 const result={}
 let last=-73,turn0=0,move0=0,y0=0
 return (chest,position,sit,walk,angle,time,twist)=>{
   const dt=time-last,snap=dt>.273||dt<0
   if(dt<.00001&&!snap)return result
   const turn=chest.rotation.y
   const rate=clamp(-2.16,2.16,snap?0:(turn-turn0)/max(dt,.01))
   const stop=clamp(-2.7,2.7,snap?0:(walk-move0)/max(dt,.01))
   const bounce=clamp(-.39,.39,snap?0:(position.y-y0)/max(dt,.01))
   const float=(heavy?.869:1.048)*(.781+.363*long)*(1-sit)
   const heading=walk*sin(angle+.04)
   result.twist=float*follow(-.032*rate-.046*heading-.116*twist,dt,snap)
   result.dx=float*swing(.0122*heading-.0069*rate+.00578*sin(time*1.615+s.id),dt,snap)
   result.dy=float*across(-.038*bounce+.0022*cos(2.35*time+s.id),dt,snap)
   result.dz=float*tail(-.0091*stop-.0112*walk+.0038*sin(time*2.117+s.id*.47),dt,snap)
   last=time;turn0=turn;move0=walk;y0=position.y
   return result
 }
}
