// Work at the actual doorway. X is across the threshold, Y up, Z faces
// the visitor. All the furniture stays behind the existing door jambs.
import {T,Shapes,K,v,cos,sin,min,max,abs,PI,TAU,rand,G,S,style,group,mesh,textile} from './kit.js'
const cedar=0x603927,trim=0x4c2a1c,ebony=0x362118,board=0x70432b,pitch=0x493025
const brass=0x996537,straw=0xb48646,red=0x823821,ink=0x3b3b36
export function woodenScreen(b,s){
 const x=s*2.741,z=3.143
 // The wall is open between the two rails. Slots let the outdoor light
 // into the room, so people remain visible even from a side approach.
 b(board,x,.408,z,2.536,.814,.109)
 b(cedar,x,2.866,z,2.571,.431,.114)
 for(let k=0;k<12;k++){
    const u=s*(1.534+k*.214)
    b(k%2?0x68432f:0x543324,u,.404,z+.057,.202,.743,.048)
    b(ebony,u-.107,.441,z+.064,.013,.76,.036)
 }
 for(let u of [1.45,1.582,2.718,3.888,4.016])b(u===2.718?trim:cedar,u*s,1.556,z+.081,.109,3.082,.168)
 for(let y of [.12,.793,2.611,2.708,2.976])b(y<1.?trim:cedar,x,y,z+.093,2.603,.118,.234)
 b(board,x,.881,z+.104,2.713,.079,.327)
 for(let k of [0,1]){
   const q=(2.153+1.139*k)*s
   for(let j=-3;j<=3;j++){
     const u=q+j*.148
     b(ebony,u,1.738,z+.061,.039,1.696,.055)
     for(let t of [1.147,2.345])b(cedar,u,t,z+.068,.071,.077,.057)
   }
   for(let y of [1.016,1.159,1.319,2.177,2.351,2.492])b(y>2.29?pitch:trim,q,y,z+.07,1.141,.046,.068)
   for(let j of [-1,0,1])for(let l of [-1,1])for(let d of [-1,1]){
      const u=q+j*.296+.073*l
      const cross=b(cedar,u,1.749+.189*d,z+.066,.037,.487,.041)
      cross.rotation.z=l*d*.381
   }
 }
 // A tangible stone sill under the front, with a joint at each riser.
 for(let j=0;j<6;j++)b(j%2?0x635c4c:0x706656,s*(1.737+j*.498),-.208,3.729,.492,.351,.062)
 b(0x544337,x,-.045,3.742,2.611,.084,.11)
 for(let y of [.087,.711]){
   b(0x977654,1.515*s,y,3.29,.115,.049,.037)
 }
}
function rib(batch,start,end,r,c,n=6){
 const p=v(...start),q=v(...end)
 batch.tube(t=>p.clone().lerp(q,t),r,c,n,1)
}
function lamp(root,s,texture){
 const fixture=group(root,s*1.921,3.107,3.769)
 const cage=new Shapes(),shade=new Shapes()
 const r=t=>.167*(1.-.339*t*t-.132*t**4)
 rib(cage,[0,0,0],[0,-.328,0],.012,ebony)
 const c=K(0xea9547)
 shade.grid(34,28,(u,t)=>{
   const w=2*t-1,a=TAU*u,f=r(w)*(.99+.012*sin(t*PI*12))
   return [v(f*sin(a),-.603+.293*w,f*cos(a)),c,.861+.069*cos(19*a)+.061*sin(12*PI*t)]
 },c)
 for(let j=-5;j<=5;j++){
   const h=j/6
   cage.tube(t=>v((.0028+r(h))*sin(t*TAU),-.603+.293*h,(.0028+r(h))*cos(t*TAU)),.0032,red,4,32)
 }
 for(let k=0;k<8;k++){
   const a=TAU*k/8
   cage.tube(t=>v((.0031+r(t*2-1))*sin(a),-.896+.586*t,(.0031+r(t*2-1))*cos(a)),.00257,0xab5526,4,18)
 }
 for(let k of [-1,1]){
   let h=-.603+.299*k
   rib(cage,[0,h-.023,0],[0,h+.023,0],.093,trim,20)
   rib(cage,[0,h-.004,0],[0,h+.004,0],.094,brass,20)
 }
 cage.ball(v(0,-.307,0),[.034,.066,.034],brass,12,8)
 rib(cage,[0,-.916,0],[0,-1.076,0],.005,red)
 cage.ball(v(0,-1.043,0),[.023,.027,.023],brass,13,7)
 const rng=rand(405)
 for(let i=0;i<24;i++){
   const yaw=i*2.39996,r0=rng(.011,.026),l=rng(.142,.189)
   cage.tube(t=>v(r0*(.53+.62*t)*cos(yaw)+.007*t*t,-1.051-l*t,r0*(.53+.62*t)*sin(yaw)),.0047,i%6?red:0xbe632d,3,4)
 }
 shade.bake(fixture,texture)
 return {fixture,cage}
}
export function porch(base,kind,b,grain,plank){
 const s=new Shapes(),leaves=new Shapes(),rng=rand(395791),lamps=[]
 const mat=style('windowBeam',{vertexColors:true,roughness:.862,side:T.DoubleSide},{noise:{value:grain},grain:{value:plank}},'',`
    vec2 p=vec2(vRest.x+vRest.z*.73,vRest.y+vRest.z*.3);
    float n=texture2D(noise,p*vec2(1.76,.047)).r-.5;
    float d=texture2D(noise,p*3.687).r-.5;
    vec3 grain1=texture2D(grain,p.yx*vec2(.395,1.438)).rgb;
    diffuseColor.rgb*=clamp(.884+.821*grain1+.536*n+.237*d,vec3(.621),vec3(1.398));
 `,'uniform sampler2D noise,grain;')
 const lampPaper=style('paperLantern',{vertexColors:true,roughness:.927,side:T.DoubleSide},{noise:{value:grain}},'',`
    float dust=texture2D(noise,vec2(vRest.x+vRest.z,vRest.y)*2.613).x;
    float glow=(.19+.81*exp(-18.4*pow(abs(vRest.y+.603),2.)))*(.473+.527*dust);
    diffuseColor.rgb*=.53+.47*dust;
 `,'uniform sampler2D noise;','outgoingLight+=vec3(.53,.183,.034)*glow;')
 // Lintel, paired brackets and tiled edge visible from the lower field.
 const main=kind===0
 for(let sign of [-1,1]){
   for(let i=0;i<2;i++){
      let x=sign*(i?3.916:1.966)
      rib(s,[x,2.762,3.192],[x,3.182,4.013],.071,cedar,7)
      b(board,x,3.098,3.663,.134,.178,1.11)
      b(trim,x,3.168,3.512,.513,.147,.893)
      b(0x865534,x,3.107,3.839,.231,.071,.127)
      s.ball(v(x,3.095,3.916),[.057,.041,.028],brass,10,5)
   }
   // Rounded, projecting ridge tile and upturned end of the barge board.
   for(let q of [-1,1]){
     const corner=t=>v(sign*(4.67+.332*t),3.124+.071*t+.257*t*t,q*(4.014+.232*t))
     s.tube(corner,t=>.079-.039*t,ink,8,15)
     rib(s,[4.63*sign,3.168,q*4.19],[4.63*sign,4.91,0],.118,trim,8)
   }
   s.tube(t=>v(sign*(4.438+.79*t),4.945+.35*t*t,.002),t=>.164-.108*t,ink,10,15)
   if(!main)continue
   const x=sign*2.728
   // A rolled reed mat shows a few open slats and then a thick core.
   for(let k=0;k<23;k++){
      const h=2.933-k*.027
      const z=3.463+.016*cos(k*.381)
      const col=rng()>.6?0x977349:rng()>.4?0xba9057:0xa47a47
      rib(s,[x-1.186,h+.013*sign,z],[x+1.186,h-.013*sign,z],.0133,col,6)
   }
   rib(s,[x-1.209,2.317+.013*sign,3.503],[x+1.209,2.317-.013*sign,3.503],.074,0x956636,18)
   for(let j=-4;j<=4;j++){
     const u=x+j*.255
     const h=2.317-.013*j*sign/4
     const col=abs(j)===3?0x73502c:0x705136
     rib(s,[u,h,3.491],[u,2.969,3.491],.0064,col,4)
     s.tube(t=>v(u,h+.0761*sin(t*TAU),3.503+.0761*cos(t*TAU)),.0063,col,4,20)
     if(abs(j)===3)for(let a of [-1,1]){
         let l=.142+.039*a
         s.tube(t=>v(u+a*t*.031,h-.067-t*l,3.507+.038*sin(t*PI)),.0061,col,4,9)
     }
   }
   // A pair of small, low-lit lamps by the open doorway.
   const {fixture,cage}=lamp(base,sign,lampPaper)
   cage.bake(fixture,mat);lamps.push(fixture)
   // Several jars are used to dry mugwort and rushes.
   for(let j=0;j<13;j++){
     const a=j*2.4,p=v(sign*3.528,.476,3.469)
     const sway=rng(.041,.33),h=rng(.172,.482),col=K(j%3?0x657035:0x938c44)
     const stem=t=>p.clone().add(v(sway*t**1.3*sin(a),t*h-.07*t*t,sway*t**1.3*cos(a)))
     s.tube(stem,.0036,0x697031,4,6)
     for(let k=0;k<8;k++){
       let t=.22+.092*k,theta=a+k*2.291,spread=rng(.061,.103)*(1.-.3*t)
       let p0=stem(t)
       leaves.grid(3,7,(u,w)=>{
          let r=(u-.5)*.043*sin(w*PI)**.36
          return [p0.clone().add(v(spread*w*sin(theta)+r*cos(theta),.052*sin(w*2.732)-.036*w+.012*abs(2*u-1),spread*w*cos(theta)-r*sin(theta))),col,.81+.21*w]
       },col)
     }
   }
 }
 b(trim,0,3.165,4.083,9.544,.157,.186)
 b(cedar,0,2.96,3.371,3.34,.198,.195)
 for(let i=0;i<3;i++)b(i===0?0x715336:board,0,2.806+i*.067,3.387,2.961+i*.081,.044,.117)
 for(let i=-24;i<=24;i++){
    let x=i*.197
    rib(s,[x,3.187,4.216],[x,3.146,4.32],.092,0x444442,12)
    rib(s,[x,3.146,4.316],[x,3.143,4.335],.066,0x53514b,12)
    for(let k=0;k<4;k++){
       let p=v(x+.035*sin(k*PI/2),3.143+.035*cos(k*PI/2),4.337)
       s.ball(p,[.013,.013,.006],0x71664c,6,4)
    }
 }
 const cover=s.bake(base,mat)
 cover.castShadow=true
 if(leaves.xyz.length)leaves.bake(base,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.821}))
 return (time,distance)=>{
    for(let j=0;j<lamps.length;j++){
       const lamp=lamps[j]
       lamp.rotation.z=.037*sin(time*1.671+.648*j)+.017*sin(.718*time+1.72)
       lamp.rotation.x=.024*sin(.937*time+.851*j)
    }
 }
}
