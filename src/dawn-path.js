import {max,min,cos,sin,sqrt,lerp,abs,clamp,PI,S,G} from './kit.js'
import {channel,terrace,bankEdge} from './headwaters.js'

// Z increases downstream. A pebble in the current travels towards increasing
// Z, whereas the boat rows towards the spring. The lower reach joins the
// old orchard at full scale with matching bank heights and tangents.
export const embark=74.3, bendText=60.85, sight=39.82, clearing=29.26, furthest=78.4
const curve=(a,b,x)=>{
  const u=clamp(0,1,(x-a)/(b-a))
  return u*u*u*(10+u*(-15+6*u))
}
export function current(z){
  if(z<=32.42)return channel(z)
  const x=-3.49+18.39*curve(39.14,63.37,z)-6.53*curve(59.1,82.5,z)+9.49*curve(79,104,z)-18.4*curve(96,123,z)
  return lerp(channel(z),x,S(38.45,40.76,z))-5.482*G(z-45.31,6.074)*S(32.42,37.12,z)
}
export const heading=z=>{const k=.271+3.175*S(28.46,40.91,z)+1.197*G(z-44.23,5.55);return Math.atan((current(z+k)-current(z-k))/(2*k))}
export const reach=z=>Math.hypot(1,(current(z+.012)-current(z-.012))/.024)
export const outer=(z,side)=>{
 const shelf=3.23+.33*cos(.52*z+side)+.141*sin(1.393*z)+.076*cos(.844*z+side*2)+.53*G(z-71.6,6.94)
 const inner=(side>0?.69:.08)*G(z-43.8,2.47)
 return lerp(bankEdge(z,side),(shelf-inner)*reach(z),S(34.8,42.3,z))
}
// Leave a clear line to the hills above the outer bank at daybreak.
export function skylight(x,z){
 return S(9.,16.5,x)*S(32.1,44.8,z)*S(70.,62.,z)*G(x-(11.07+.416*(74.3-z)),8.17)
}
export function bed(z,l,side){
 const u=max(0,l)
 const shelf=-.352+.86*min(1.621,l)-.335*S(.69,1.8,l)
 const f=(.098*sin(1.144*z+1.67*l+side)+.067*sin(z*1.7+side*.5)*cos(.584*l)+.261*cos(z*.392-l*.199))*S(0,1.94,l)
 const spur=side<0?G(z-59.7,6.06)*6.71+G(z-80.13,5.23)*3.18:G(z-45.42,6.07)*6.32+G(z-69.5,6.15)*2.3
 const back=S(2.65,12.3,l)*u*max(.169,.422+.14*sin(.316*z+side*2.3)+.121*sin(.566*z+.286*l)+.072*cos(.473*l-.21*z))
 const y=shelf+f+back+spur*S(.644,7.3,l)+S(1,9,l)*(.672*sin(z*.71-.42*l)+.367*sin(.636*z+.86*l))
 const gap=skylight(bankX(z,l,side),z)
 return lerp(terrace(z,l,side),y*(1.-.94*gap*S(1.51,5.6,l)),S(34.9,43,z))
}
export function bankX(z,l,side){return current(z)+side*(outer(z,side)+l)}
export function crossSection(z){
 const angle=heading(z)
 return {X:current(z),island:0,rot:angle,limit:1.74-.719*S(32.4,40.7,z)}
}

// A constant screen-Z step accelerates sharply in the bends. Row and
// animate floating petals in metres of river instead.
const N=2240,s=new Float32Array(N+1),glide=new Float32Array(N+1),hz=20
const caution=z=>.897*G(z-43.62,3.042)+.134*G(z-61.38,2.63)
for(let j=1;j<=N;j++){
 const z=(j-.5)/hz,r=reach(z)/hz
 s[j]=s[j-1]+r
 glide[j]=glide[j-1]+r*(1+caution(z))
}
export function distance(z,table=s){
 const t=clamp(0,N-.001,z*hz),i=Math.floor(t)
 return lerp(table[i],table[i+1],t-i)
}
export function station(d,table=s){
 let l=0,r=N
 while(l+1<r){const j=(l+r)>>1;if(table[j]<=d)l=j;else r=j}
 return (l+clamp(0,1,(d-table[l])/(table[r]-table[l])))/hz
}
export function advance(z,step){
 if(!step)return z
 return station(clamp(0,distance(furthest),distance(z)-step/(1+.468*caution(z))))
}
// Soft acceleration and a long glide into the first pool of blossoms.
export function newVoyage(z,end,yaw,pitch,drift){
 const from=distance(z,glide),to=distance(end,glide)
 const dur=max(1.38,(from-to)/(end===clearing?4.4:4.13))
 return {brook:true,from:-z,end:-end,s0:from,s1:to,age:0,dur,yaw,pitch,drift}
}
export function rowTo(m,u){
 const ramp=.107,brake=.195
 const scale=1-(ramp+brake)/2
 const x=u<ramp?.5*u*u/ramp:u<1-brake?u-.5*ramp:scale-.5*(1-u)*(1-u)/brake
 return station(lerp(m.s0,m.s1,x/scale),glide)
}
export function framing(z,portrait){
 const atPetals=G(z-67.47,4.97), wide=G(z-33.4,5.7)
 const tilt=-.104+S(20.21,31.1,z)*(.131-.076*atPetals+.062*wide-.076*G(z-49.,5.21))
 const fov=62+S(20.21,31.1,z)*(portrait*8.7-1.66-5.89*G(z-48.5,4.86)+5.11*wide)
 const gaze=(.156*G(z-48.79,3.528)-.036*G(z-42.061,2.816))*(1.-.876*portrait)
 return {tilt,fov,gaze}
}
