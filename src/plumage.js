import {T,Shapes,v,K,TAU,PI,cos,sin,abs,min,max,G,S,rand,group,organic,paint,style,yarn} from './kit.js'
import {featherCoat} from './companions.js'

const rose=style('wattle',{side:T.DoubleSide,vertexColors:true,roughness:.738},{scaleF:{value:yarn}},'',`
 float grit=texture2D(scaleF,vec2(1.56*vRest.x+2.13*vRest.z,vRest.y*2.63)).g;
 diffuseColor.rgb*=.832+.361*grit;
`,'uniform sampler2D scaleF;',`
 float fuzz=1.-abs(dot(normal,normalize(vViewPosition)));
 outgoingLight+=vec3(.175,.013,.004)*fuzz*fuzz;
`)
export function crown(head,n,male,cap,cream,loft,gloss,plume){
 const R=rand(98561+63*n)
 const mask=new Shapes(),flesh=new Shapes(),eyes=new Shapes(),nape=new Shapes()
 const red=K(male?0xb72c1c:0x973223)
 const relief=K(0xe54a35)
 loft(mask,[[-.064,.006,.012,.019],[-.043,.004,.035,.039],[-.014,.007,.042,.049],[.012,.011,.041,.042],[.036,.017,.033,.029],[.056,.015,.021,.014]],(a,t,b)=>cap.clone().lerp(red,.37*S(.51,.92,t)),36,27)
 mask.ball(v(0,.002,-.045),[.034,.041,.024],cap,19,13)
 const root=(a,t)=>v(.043*cos(a)*(.936-.235*t),.007+.048*sin(a)-.014*t,-.008-.047*t)
 for(let i=0;i<49;i++){
   let a=(i+.32)*TAU/49,t=R(.58,.907)
   const c=cap.clone().lerp(cream,R(.04,.57)).multiplyScalar(R(.58,1.2))
   plume(nape,[root(a,0),root(a,.16*t).add(v(.0041*cos(a),.002*sin(a),0)),root(a,.88*t),root(a,1.04*t).add(v(.003*cos(a),-.017,-.014))],.0053,c,v(-sin(a),cos(a),0),5,i)
 }
 for(let s of [-1,1]){
    const f=male?1:.871
    flesh.ball(v(s*.028,.013,.023),[.016*f,.024,.03],red,16,12,new T.Euler(-.37,-s*.33,0))
    flesh.ball(v(.042*s,-.005,.009),[.005,.0098,.0086],K(male?0xe5af83:0xbb674e),14,9)
    for(let k=0;k<38;k++){
      const a=R(0,TAU),p=R(.4,.93)
      flesh.ball(v(s*(.029+.0142*Math.sqrt(1-p*p)),.013+.022*cos(a)*p,.024+.027*p*sin(a)),[.00159,.00203,.00146],red.clone().lerp(relief,R(.1,.62)),5,4)
    }
    const center=v(s*.0428,.0218,.0266)
    flesh.ball(center,[.003,.0096,.0099],0x612214,18,11)
    eyes.ball(center.clone().add(v(.00137*s,0,0)),[.0038,.0072,.0071],0xe49033,16,10)
    eyes.ball(center.clone().add(v(.00398*s,0,.001)),[.0023,.0037,.0041],0x181009,13,8)
    eyes.ball(center.clone().add(v(.0061*s,.0019,.0017)),[.00062,.0011,.00093],0xf4efd0,8,5)
    const arc=t=>v(s*(.0425+.0038*sin(PI*t)),.0212+.0088*sin(t*PI)+t*.002,.0167+.02*t)
    flesh.tube(arc,t=>.00127+.00147*sin(PI*t),red.clone().lerp(relief,.42),7,14)
    flesh.grid(16,19,(a,t)=>{
      const r=Math.pow(max(0,sin(PI*t)),.511)
      const h=male?.071:.041
      return [v(s*(.014+.007*t)+.009*r*cos(a*TAU)+.0012*sin(5.21*t),.008-h*t,.059+.0131*r*sin(a*TAU)+.01*t),
        red.clone().lerp(relief,.517*t),.837+.18*t+.082*sin(17*a+t)]
    },red)
 }
 // One fleshy fold with a notched edge, a heavier heel, and thinner tips.
 const teeth=male?6:5
 const height=male?.05:.026
 const ridge=t=>{
   let points=0
   for(let j=0;j<teeth;j++){
     let x=(j+.58)/teeth
     points+=G(t-x,.048+.013*cos(j*3.38))*(.314+.093*sin(4.17*j))
   }
   return points
 }
 flesh.grid(134,16,(u,t)=>{
    const a=TAU*t,p=(1+sin(a))*.5,peak=ridge(u)
    const w=(1.03-.91*p*p)*Math.pow(max(0,sin(PI*u)),.391)
    const z=.053-.096*u-.028*p*u**1.36-.003*sin(u*16)*p
    const y=.037-.023*u+.023*sin(u*PI)+height*p*(.402+.149*u+peak)*S(.0,.129,u)*(1-S(.83,1.,u))
    const x=w*(.0094+.00087*cos(u*54))*cos(a)+.007*sin(u*7.1+p)*p
    return [v(x,y,z),red.clone().lerp(relief,p*.63),.829+.155*p+.061*cos(u*79+t)]
 },red)
 const horn=K(0xf1b963),tip=K(0x754325)
 loft(mask,[[.034,.013,.014,.007],[.054,.016,.018,.012],[.072,.014,.012,.009],[.086,.011,.006,.006],[.094,.006,.001,.002]],(a,t,b)=>horn.clone().lerp(tip,.42*S(.36,.97,t)),22,18)
 for(let s of [-1,1]){
   mask.ball(v(s*.0128,.021,.061),[.002,.0025,.0045],0x35201b,11,6,new T.Euler(0,-s*.26,0))
   mask.tube(t=>v(s*(.016-.014*t),.004+.002*t,.051+.039*t),.00113,0x76512a,6,10)
 }
 const beak=group(head,0,.006,.039),bottom=new Shapes()
 loft(bottom,[[.003,-.002,.014,.005],[.018,-.001,.016,.006],[.041,.0003,.007,.0034],[.052,.0013,.001,.001]],()=>K(0xc48134),12,9)
 bottom.bake(beak,organic)
 mask.bake(head,organic);eyes.bake(head,gloss);flesh.bake(head,rose);nape.bake(head,featherCoat)
 return beak
}
export function sickles(batch,side,R,male,blue,cap,plume){
 const count=male?13:6
 for(let i=0;i<count;i++){
   const q=i/(count-1)
   const x=side*(.016+.074*q),high=(male?.235:.119)-q*(male?.152:.065)+R(-.009,.008)
   const z=(male?-.406:-.246)+(male?.217:.088)*q
   const hue=blue.clone().lerp(K(0x23584b),male?.27+.137*sin(i*3.):.028).multiplyScalar(R(.299,.737))
   const root=v(.004*side,.039-.049*q,-.092)
   const b=v(x*.35,.063+.269*high,-.154)
   const c=v(x*.78,high,z*.654-.031)
   const d=v(x,high*(male?.842:1.32),z*.901)
   const e=v(x*(1.1+.33*q),male?.086-.103*q+.044*sin(i*1.467):high*1.57,z)
   const axis=v(.32*side,.552+.179*sin(i*1.487),-.27)
   plume(batch,[root,b,c,d,e],(male?.021:.022)*(1-.37*q),hue,axis,18,i)
 }
 for(let j=0;j<29;j++){
    const x=side*R(.014,.067),y=R(.074,.13),z=R(-.25,-.153)
    const c=(male?cap:blue).clone().lerp(blue,j%4?.814:.189).multiplyScalar(R(.5,.991))
    const low=.04+.926*(y-.036)
    plume(batch,[v(x*.5,.039,-.081),v(x*.891,y,-.105),v(x,low,z*.74),v(x*1.46,low-R(.022,.128),z)],.0098,c,v(side*.321,.839,-.19),7,j)
 }
}
