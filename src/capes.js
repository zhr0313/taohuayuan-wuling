// Additional clothes are laid over the dressed mesh. At fit time a height
// field in cylindrical coordinates wraps from chest to shoulder to back.
// Curvature is limited over small hollows, so the cloth bridges a seam and
// hangs freely over the ribs. The outer vertices share the clavicle weights.
import {T,K,PI,TAU,v,rand,G,S,clamp,lerp,cos,sin,max,min,abs,sqrt} from './kit.js'
const A=-1.14,L=5.39,step=.003,rows=207,cols=90
const ox=-.011,oy=.355
function fitShoulder(list,side){
 let field=new Float32Array(cols*rows)
 let coarse=new Float32Array(cols*rows)
 const proj=(x,y,z)=>{
   let a=Math.atan2(y-oy,z-ox)
   if(a< -1.43)a+=TAU
   return [x*side/step,(a-A)*(rows-1)/L,Math.hypot(y-oy,z-ox)]
 }
 for(let j=0;j<list.length;j+=3){
    if(list[j]*side<-.001||list[j+1]<.157)continue
    let [u,t,h]=proj(list[j],list[j+1],list[j+2])
    let k=Math.round(u),m=Math.round(t)
    if(k<0||k>=cols||m<0||m>=rows)continue
    field[k+m*cols]=max(field[k+m*cols],h)
 }
 // Roll a soft, finite-radius envelope over the jacket.
 for(let j=0;j<field.length;j++){
    const h=field[j]
    if(h===0)continue
    const k=j%cols,l=(j/cols)|0
    for(let b=max(0,l-8);b<=min(l+8,rows-1);b++){
      const height=h-(b-l)**2*.000362
      for(let a=max(0,k-9);a<=min(k+9,cols-1);a++){
         const i=a+cols*b
         coarse[i]=max(coarse[i],height-(a-k)**2*.000246)
      }
    }
 }
 for(let t=0;t<5;t++){
    for(let j=cols+1;j<field.length-1-cols;j++){
      field[j]=.2*(coarse[j]+coarse[j-1]+coarse[j+1]+coarse[j-cols]+coarse[j+cols])
    }
    coarse.set(field)
 }
 function radius(x,a){
   let X=clamp(1,cols-3,x/step),Z=clamp(1,rows-3,(a-A)*(rows-1)/L)
   let i=X|0,k=Z|0,slot=i+cols*k
   let f=X-i,m=Z-k
   return lerp(lerp(coarse[slot],coarse[slot+1],f),lerp(coarse[slot+cols],coarse[slot+cols+1],f),m)
 }
 return {radius,proj}
}
function handTowel(s,cloth,extra,body,rescale){
 const side=s.id===17?1:-1
 const worn=s.id===17
 const {radius,proj}=fitShoulder(cloth.xyz,side)
 let R=rand(71913+s.id),colour=K(worn?0xb3a282:0x7f877c),tape=K(worn?0x4c594e:0x645547)
 let start=cloth.xyz.length
 const cuff=(u,t,amount=0)=>{
   const f=2*u-1,m=sin(PI*t)
   const l=(worn?-.515:-.671)-.061*sin(4.31*u+.711)-.077*u
   const r=PI+(worn?.731:.44)+.075*cos(u*3.11)-.06*f
   const a=lerp(l,r,t)+.014*sin(13.6*t+.346*f)
   const top=G(a-PI*.5,.786)
   const p=.0771+.0121*sin(a*.872+1.1)+.0071*sin(2.18*a)+.0064*(worn?1:-1)-.009*top
   const w=(worn?.044:.0437)-.011*top+.0022*cos(3*a+2.1*f)
   const x=p+f*w+.00274*sin(u*12.1+1.2*a)
   let reach=radius(x,a)
   const spine=radius(p,a)
   const hem=G(t-.020,.019)+G(t-.979,.016)
   const fold=sin(u*12.1-.932*a-.785*sin(a*2.7))+.51*cos(u*22.7+.81*a)
   let guard=.018*G(f-.981,.23)*G(a-.11,.363)
   let bias=.00325*fold+.0015*sin(a*4.91+1.7*f)+.0038*G(abs(f)-.95,.052)+guard
   const h=max(reach+.0069,.752*reach+.248*spine+.0121)+.00196*hem+bias+amount
   return v(x*side,oy+h*sin(a),ox+h*cos(a))
 }
 let mark=cloth.uv.length
 const stripe=(u,t)=>{
    let d=min(t,1-t)
    let border=G(d-.039,.013)+G(d-.067,.004)+G(d-.084,.004)
    let line=G(abs(u-.5)-.432,.019)+G(abs(u-.5)-.407,.012)
    return min(1,max(border,line)*.93)
 }
 cloth.grid(36,156,(u,t)=>{
   const crease=.752+.165*sin(u*12.1-.932*lerp(-.515,PI+.71,t))+.047*cos(24.93*u+t*2.89)
   return [cuff(u,t),colour.clone().lerp(tape,stripe(u,t)),crease*(.93+.095*sin(43*u+6*t))]
 },colour,side<0)
 rescale(cloth,.119,.635,mark)
 for(let u of [0,1]){
   mark=cloth.uv.length
   cloth.grid(6,156,(b,t)=>[cuff(lerp(u,.5,(1.-cos(b*PI))*.041),t,-.0062*b),colour,.843-.362*b],colour,(side>0)===(u===1))
   rescale(cloth,.01,.635,mark)
 }
 // Change the colour of the coat below this strip. The shadow belongs
 // to the actual shoulder and does not darken the neck or the hand.
 for(let j=0;j<start;j+=3){
   const x=cloth.xyz[j]*side,h=cloth.xyz[j+1]
   if(x<.02||x>.163||h<.225)continue
   const [u,t]=proj(cloth.xyz[j],h,cloth.xyz[j+2])
   const a=A+t*L/(rows-1)
   let reach=G(a-PI*.5,.786)
   const p=.0771+.0121*sin(a*.872+1.1)+.0071*sin(2.18*a)+.0064*(worn?1:-1)-.009*reach
   const shade=1-.47*(1-S(.031,.061,abs(x-p)+.008*reach))*S(-.86,-.463,a)*(1-S(3.59,3.914,a))
   for(let n=j;n<j+3;n++)cloth.rgb[n]*=shade
 }
 for(let w of [0,1]){
   const edge=Array.from({length:43},(_,i)=>cuff(i/42,w,.0008))
   // Bind the weft at the ends with an irregular cut of short yarns.
   cloth.tube(edge,.00147,colour,5)
   for(let i=0;i<39;i++){
     const u=(i+.6)/39.6,t=R(.0065,.0164),a=cuff(u,w,.0016)
     const drift=R(-.003,.003),tail=.008*sin(17*u+.33)
     cloth.tube(f=>a.clone().add(v(drift*f+tail*f*f*.369,-t*f,(w?-1:1)*.0053*f+.0013*sin(PI*f))),R(.00039,.00086),i%9?tape.clone().lerp(colour,.832):tape,3,5)
   }
 }
}
import {shoulders} from './warmth.js'
export function drapedLayers(s,cloth,extra,body,rescale){
 const start=cloth.xyz.length
 if(s.id===18)shoulders(s,cloth,extra,rescale)
 if([17,15].includes(s.id))handTowel(s,cloth,extra,body,rescale)
 return cloth.xyz.length>start?{start}:null
}
