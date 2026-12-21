// A triangular shoulder wrap. Trace the upper half of the dressed
// figure in polar coordinates, then fit the outside to the rounded shoulder.
import {K,v,PI,TAU,clamp,lerp,abs,max,min,sin,cos,S,G,rand} from './kit.js'
const cols=185,rows=92,oy=.351,oz=-.011
const az=a=>a*cols/TAU,el=a=>(a+.848)*rows/2.39
const index=(x,y)=>((x+cols)%cols)+cols*y
const polar=(x,y,z)=>[Math.atan2(x,z-oz),Math.atan2(y-oy,Math.hypot(x,z-oz)),Math.hypot(x,z-oz,y-oy)]
function shoulderMap(points){
 const shell=new Float32Array(cols*rows),temp=shell.slice()
 for(let j=0;j<points.length;j+=3){
   const [a,b,h]=polar(points[j],points[j+1],points[j+2])
   const k=Math.round(az(a)),l=Math.round(el(b))
   if(l<0||l>=rows)continue
   const i=index(k,l)
   shell[i]=max(h,shell[i])
 }
 for(let j=0;j<shell.length;j++){
   const h=shell[j]
   if(!h)continue
   const a=j%cols,b=(j/cols)|0
   for(let dy=-7;dy<=7;dy++){
     const y=b+dy
     if(y<0||y>=rows)continue
     for(let dx=-7;dx<=7;dx++){
       const i=index(a+dx,y)
       temp[i]=max(temp[i],h-.00076*(dx*dx+.773*dy*dy))
     }
   }
 }
 for(let t=0;t<5;t++){
   for(let j=cols;j<shell.length-cols;j++){
     const a=j%cols,b=(j/cols)|0
     shell[j]=.2*(temp[index(a-1,b)]+temp[index(a+1,b)]+temp[j-cols]+temp[j+cols]+temp[j])
   }
   temp.set(shell)
 }
 return (a,b)=>{
   const y=clamp(1,rows-3,el(b)),x=az(a)+cols
   const u=Math.floor(x),w=Math.floor(y),dx=x-u,dy=y-w
   return lerp(lerp(shell[index(u,w)],shell[index(u+1,w)],dx),lerp(shell[index(u,w+1)],shell[index(u+1,w+1)],dx),dy)
 }
}
export function shoulders(s,cloth,extra,rescale){
 const radius=shoulderMap(cloth.xyz)
 const grandma=s.id===18
 const hue=K(grandma?0x503540:0x413e36),hem=K(grandma?0xb59269:0x927958)
 const inner=K(grandma?0x773e3a:0x584439)
 const stance=s.build
 const mark=cloth.xyz.length
 const angle=(a,t)=>lerp(1.163-.156*G(a,.84),-.149+.592*G(abs(a)-1.53,.771)-.067*G(abs(a)-3.12,.569)+.031*sin(a*2.0)+.077*G(a,.41),t)
 function wrap(u,t,off=0){
   let q=2*u-1,f=sin(PI*t)
   let a=TAU*u+.469*(1-2*u)*(1.-S(.012,.762,t))-.013*G(q,.76)+.049*sin(PI*u)*sin(3.41*t)
   a+=.119*t*t*(.4+.6*q*q)+.137*q*G(t-.809,.286)
   let dir=Math.atan2(sin(a),cos(a))
   let b=angle(dir,t)+.016*sin(a*5.0+.649)+.027*sin(a*2.+.41)*f
   const h=radius(a,b)
   const side=G(abs(dir)-1.54,.673)
   const ridge=G(abs(dir)-1.57,.546)
   let front=G(dir,.86)
   // A raised ridge bridges the sleeve head, between collar and arm.
   const dist=max(h,side*(.101+.086*S(.13,.967,t))+.018*ridge,front*(.121+.048*S(.716,.218,t)))
   const fold=.0043*sin(t*24.37+3.3*a+.822*sin(4.*a))+.00216*sin(45.*t+8.*a)
   const hanging=.0045*cos(a*16.14+3.61*t)+.0026*cos(a*23.2-1.41*t)+.0019*sin(a*34.+2.*t)
   const r=dist+.010+fold+.0029*G(t-.932,.083)+hanging*S(.328,.946,t)+.013*G(u-.017,.057)+off
   let x=r*sin(a)*cos(b),y=oy+r*sin(b),z=oz+r*cos(a)*cos(b)
   const atShoulder=G(dir<0?dir+1.555:dir-1.555,.6)
   const fall=atShoulder*S(.061,.81,t)
   const rest=.543-.596*(abs(x)-.063)-.43*abs(z-oz)-.016*S(.682,.981,t)+fold*.832+off
   y=lerp(y,rest,fall*.906)
   x*=1.-.088*atShoulder*G(t-.98,.13)
   // A turned edge catches against the upper sleeve.
   y-=.011*atShoulder*S(.857,1,t)
   z-=Math.sign(z-oz)*.006*G(t-.977,.133)*(1.-atShoulder)
   return v(x,y,z)
 }
 let m=cloth.uv.length
 cloth.grid(158,49,(u,t)=>{
    const stripe=G(t-.957,.018)+G(t-.899,.012)+G(t-.134,.012)+.37*G(t-.791,.021)
    let c=hue.clone().lerp(inner,.221+.18*sin(PI*t)+.294*G(t-.859,.041))
    const drift=.35*G(t-.852-.036*sin(29*TAU*u),.015)
    c.lerp(hem,min(1,.755*stripe+drift))
    const shadow=.91+.102*cos(24.37*t+TAU*u*3.3)+.09*sin(47.41*u+2.16*t)+.067*cos(71.742*u-3.69*t)
    return [wrap(u,t),c,shadow]
 },hue,true)
 rescale(cloth,.893,.272,m)
 for(let t of [0,1]){
    m=cloth.uv.length
    cloth.grid(158,6,(u,k)=>[wrap(u,lerp(t,.5,.093*k*k),-.011*k),hue,.873-.247*k],hue,t===0)
    rescale(cloth,.893,.017,m)
    cloth.tube(u=>wrap(u,t),.0023,inner,6,154)
 }
 for(let side of [0,1])cloth.tube(t=>wrap(side,t),.0039,inner,6,62)
 // Cast contact shade onto the fabric under the wrap.
 for(let i=0;i<mark;i+=3){
   const [a,b]=polar(cloth.xyz[i],cloth.xyz[i+1],cloth.xyz[i+2])
   const edge=angle(a,1)
   const shade=1.-.53*S(edge-.163,edge+.147,b)*(1-S(.91,1.32,b))*(1-G(a,.177)*S(.17,.71,b))
   for(let j=i;j<i+3;j++)cloth.rgb[j]*=shade
 }
 const left=wrap(.003,.743),right=wrap(.997,.753),clasp=left.clone().lerp(right,.5)
 clasp.z+=.008
 let amber=K(0xad7f47),thread=K(0x794439)
 for(let k of [-1,1]){
    const p=k<0?left:right
    cloth.tube(t=>p.clone().lerp(clasp,t).add(v(.015*k*sin(2*PI*t),-.009*sin(PI*t),.005*sin(t*TAU))),.0037,thread,6,23)
 }
 cloth.ball(clasp,[.0136,.0094,.0087],amber,16,10)
 cloth.ball(clasp.clone().add(v(0,0,.006)),[.0088,.0057,.0053],0x81978a,13,10)
}

// Refit the top centimetres of the shawl after the sleeve has moved. The
// support surface is the actual moving sleeve cap sampled on a 6 mm grid.
export function easeShawl(start,xyz,fixed){
 const side=[[],[]],size=.006,N=48,H=50
 for(let i=start;i<xyz.length;i+=3){
    if(abs(xyz[i])<.091||xyz[i+1]<.315)continue
    side[xyz[i]>0?1:0].push(i)
 }
 const height=new Float32Array(N*H)
 const smooth=new Float32Array(N*H)
 return (dir,sleeve)=>{
   height.fill(.247)
   for(let k=0;k<3*64*20;k+=3){
      const h=sleeve[k+1]
      if(h<.341)continue
      const x=dir*sleeve[k]/size,z=sleeve[k+2]/size+25
      const ix=Math.round(x),iz=Math.round(z)
      for(let j=max(0,iz-5);j<=min(iz+5,H-1);j++){
          const top=h-.00065*(z-j)**2
          for(let l=max(0,ix-5);l<=min(ix+5,N-1);l++){
             const a=l+j*N
             height[a]=max(height[a],top-(x-l)**2*.000465)
          }
      }
   }
   for(let k=N+1;k<N*(H-1)-1;k++){
      smooth[k]=.2*(height[k]+height[k+1]+height[k-1]+height[k+N]+height[k-N])
   }
   for(let i of side[dir>0?1:0]){
     const X=xyz[i]*dir,Z=xyz[i+2]
     const x=X/size,z=Z/size+25
     if(x>=N-2||z<2||z>=H-3)continue
     const a=x|0,b=z|0,q=a+b*N,w=z-b,h=x-a
     const top=lerp(lerp(smooth[q],smooth[q+1],h),lerp(smooth[q+N],smooth[q+N+1],h),w)
     const y=fixed[i+1]>.522?fixed[i+1]:xyz[i+1]
     const dy=(top+.0091-y)
     const settle=.5*(dy+Math.sqrt(dy*dy+.000018))
     xyz[i+1]=y+settle*S(.091,.139,X)*(1-S(.083,.14,abs(Z)))*S(.305,.391,y)
   }
 }
}
