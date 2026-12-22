import {v,K,cos,sin,PI,TAU,clamp,G,S,max,min,rand,lerp,hairGuide} from './kit.js'
const {abs,floor}=Math

// The guide is an angular set of sections through the final retopology.
// Hairs begin on exposed skin, follow the head's own silhouette, then lift.
// Only the fine, hanging tufts follow the secondary motion of the head.
function lookup(g){
 const row=(u,k)=>{
   const j=floor(u),m=j%320
   return lerp(g[k*320+m],g[k*320+(m+1)%320],u-j)/40
 }
 const wrap=a=>((a/TAU+1.5)%1)*320
 const hairline=a=>row(wrap(a),0)
 const point=(a,h,lift)=>{
   const u=wrap(a),z=clamp(0,49.9999,12+.5*(h-row(u,0)))
   const j=floor(z)
   const r=.001*(lerp(row(u,j+1),row(u,j+2),z-j)+lift)
   return v(r*sin(a),h*.001,r*cos(a)-.012)
 }
 return {hairline,point}
}
export function comb(s,detail,fall,Fibers,height){
 const {id,kid,female}=s,g=hairGuide(id)
 if(!g||g[320*14+160]<100)return
 const {hairline:H,point:p}=lookup(g)
 const R=rand(71217+id*6913),fine=new Fibers(),wisps=new Fibers()
 const cap=[2,5,6,7,9,10,17].includes(id)
 const grey=({4:.295,8:.323,9:.087,14:.14,15:.541,17:.132,18:.86})[id]||0
 const ash=K(id===18?0xdfdbcc:id===8?0x999088:0xb7afa4)
 const black=K(id===18?0x837b6d:id===8||id===4?0x4a4036:id===11?0x2c1f14:female?0x241c19:0x291d16)
 const dye=(x=1)=>(R()<grey?ash.clone().multiplyScalar(R(.476,1.059)):black.clone().multiplyScalar(R(.61,1.91))).multiplyScalar(x)
 const split=({1:.06,3:.043,8:-.158,12:-.081,13:.12,16:.263,18:.023})[id]||.021
 const roots=cap?496:id===15?589:1216
 // Short vellus hairs and overlapping, longer combed sections carry on over
 // the forehead. Jitter belongs to the lock, not to each vertex.
 for(let j=0;j<roots;j++){
   let a=j<roots*.838?R(-1.337,1.337):R(1.34,PI)*(R()<.5?1:-1)
   const side=a>split?1:-1
   const bangs=id===11&&abs(a)<.98
   if(cap&&abs(a)<1.053)continue
   if(abs(a)>1.28&&abs(a)<1.733&&H(a)<8)continue
   const early=R()<.24
   const start=H(a)+R(early?-8.4:-4.1,early?-.6:4.4)+.67*cos(a*56)
   const h1=min(height*1000+1.57,H(a)+(early?R(2,15):R(17,49)))
   const dir=side*(bangs?.29:.82+.185*cos(9*a))
   let turn=dir*(early?R(-.045,.147):R(.081,.35))*(1-S(1.19,1.85,abs(a)))
   if(bangs)turn=R(-.12,.076)
   const sway=R(-.034,.034),bend=R(.21,early?2.3:1.37)
   const offset=R(-.209,.43)
   const w=early?R(.000055,.00012):R(.000095,.000231)
   fine.add(early?6:11,w,dye(),t=>{
     const u=a+turn*(t+.136*sin(PI*t))+sway*sin(PI*t)
     const y=lerp(start,h1,t)-min(6.,9*abs(turn))*sin(PI*t)
     return p(u,y,offset+.181+bend*sin(PI*t)-.61*t*t)
   },true)
 }
 // A set of individual tresses instead of a scalloped edge across the boy's
 // forehead. Feather the centre part on the tied styles and the grey temples.
 if(!cap&&id!==15){
   const bangs=id===11
   const tips=bangs?26:female?15:11
   for(let j=0;j<tips;j++){
      const q=(j+.54)/tips*2-1
      const a=q*(bangs?.948:1.131)+R(-.039,.039)
      const side=a>split?1:-1
      const reach=(bangs?R(8.8,17.8)+7*G(a-.14,.31):R(4.5,10.4))
      const start=H(a)+R(12,26)
      const spread=bangs?R(-.118,.093):.116*side
      const retreat=bangs?R(-.14,.081):R(-.013,.068)*side
      const n=bangs?31:15
      const arch=R(.83,2.36)
      for(let k=0;k<n;k++){
         const r=R(-.065,.065)
         const wig=R(-.015,.015),tail=R(.026,.89)
         const base=reach*R(.43,1.1)
         const tip=max(bangs?16:5,H(a)-base)
         fine.add(10,R(.00007,bangs?.000265:.000159),dye(),t=>{
           const u=a+r*(1-t*.756)+spread*(1-t)+retreat*t+wig*sin(PI*t*1.72)
           return p(u,lerp(start,tip,t),.24+tail+arch*sin(PI*t)-.72*(1-t)**3)
         },true)
      }
   }
 }
 // A small, separately weighted fan at each temple, and longer loose
 // tendrils for people who have been working and moving in the breeze.
 for(let side of [-1,1]){
   const long=female&&!kid&&id!==18||id===8||id===9
   for(let lock=0;lock<(long?5:3);lock++){
     const a=side*R(1.061,1.223)
     const y0=H(a)+R(12,25)
     const y1=long&&lock===0?R(-67,-49):R(-28,-8)
     const p0=p(a,y0,.43),p1=p(a-side*.03,7.,1.16)
     const drift=R(-.005,.0045),lift=R(.00081,.0037),bow=R(-.008,.0025)
     for(let k=0;k<(long?26:19);k++){
       const d=R(-.003,.003),e=R(-.002,.002),w=R(.000072,.000157)
       const end=y1*R(.682,1.056),wave=R(-.00133,.00146)
       wisps.add(long?13:8,w,dye(.971),t=>{
         const w=t*t*(2-t)
         const X=lerp(p0.x,p1.x,1-(1-t)**3)+side*(lift*sin(t*PI)+drift*w)+e
         const Z=lerp(p0.z,p1.z,1-(1-t)**3)+bow*w+d+sin(t*7.367)*wave
         return v(X,.001*lerp(y0,end,t),Z)
       },true)
     }
   }
 }
 if(fine.p.length)fine.make(detail)
 if(wisps.p.length)wisps.make(fall)
}
