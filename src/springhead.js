import {T,Shapes,K,group,mesh,rand,v,cos,sin,S,TAU,PI,G,abs,min,max,lerp} from './kit.js'

// The water stops at a gravel bar. Beyond it, two opposing rock shelves
// overlap, so approaching from across the stream reveals a narrow recess.
export function springhead(creek,bend,material){
 const c=bend(-7),root=group(creek),stone=new Shapes(),R=rand(75187)
 root.name='林尽水源';root.userData.read='source'
 // Ground in world space. A wet fringe below the first ledge catches
 // the warm reflection in front of the dark, partially flooded entrance.
 function lip(x,d){
   const X=x-c
   const curve=5.687+.242*sin(X*2.645)+.471*cos(1.659*X)+.152*sin(X*6.31)-.113*X*X
   const step=d-curve
   const finish=.285+.64*S(6.653,10.23,d)+.064*sin(x*2.733+d*4.117)+.078*cos(3.37*x-d)+.028*sin(d*12.56+1.77*x)+.032*sin(x*10.-d*3.764)+.019*sin(23*x+3.21*d)
   const channel=.175*G(X+.46+.286*sin(2.1*d),.28)
   return lerp(-.273,finish-channel,S(-.78,.74,step))
 }
 stone.grid(87,84,(u,t)=>{
   const x=c+8*(u-.5),d=3.56+10*t
   return v(x,lip(x,d),-d)
 },0xffffff)
 for(let i=0;i<245;i++){
   let x=c+R(-2.76,2.68),d=R(4.316,9.19)
   let y=lip(x,d),r=R(.041,.171)*(.68+.93*S(.63,2.1,abs(x-c)))+.011
   if(y<-.016)d+=.739
   y=lip(x,d)
   if(y<.062)continue
   const s=R(.4,.87),k=R(.56,1.43),rot=R(-.54,.34)
   stone.grid(10,6,(a,b)=>{
     let theta=a*TAU,lat=(b-.5)*PI,w=.91+.059*sin(theta*3+1.23*i)+.07*sin(7.93*b+i)
     const dx=r*w*cos(theta)*cos(lat)
     return v(x+dx,y+r*s*sin(lat)+dx*rot,-d+r*k*w*sin(theta)*cos(lat))
   },0xffffff)
 }
 for(let side of [-1,1]){
   stone.grid(40,66,(a,b,i,j)=>{
     const y=.173+b*4.43
     const z=6.143+a*3.123
     const fold=.19*sin(4.306*y+1.663*z)+.178*cos(3.17*z-2.77*y)+.131*sin(9.79*y-2.14*z)+.038*sin(27.13*y+.41*z)
     const core=-.066-.35*S(6.2,9.2,z)+.121*sin(2.776*y-.91*z)
     const w=1.532-1.288*S(6.546,9.174,z)-.146*S(1.963,2.84,y)+.09*sin(7.228*y+side*3.415)+.127*(1-S(1.17,1.88,y))
     const x=c+core+side*(w+fold*(.387+.254*sin(2.56*y+side))+.046*sin(j*.92+1.63*i))
     return v(x,y,-z)
   },0xffffff,side<0)
   const first=stone.xyz.length-41*67*3
   // Close the rear of each shelf to the mountain, including undercuts.
   stone.grid(18,66,(a,b,i,j)=>{
      const k=first+(41*j+40)*3
      return v(stone.xyz[k]+side*3.12*a,stone.xyz[k+1],stone.xyz[k+2]+a*(.612+.219*cos(1.271*j)))
   },0xffffff,side<0)
 }
 // A left-hand shoulder screens the second bend on the approach.
 // As the boat moves sideways the gap widens and the far face slides.
 stone.grid(43,81,(u,w)=>{
   const angle=(u-.5)*PI*1.69,y=3.83*w
   const fold=.075*sin(y*4.176+2.7*angle)+.062*sin(y*8.05-1.932*angle)+.039*cos(21.13*y+4.*angle)+.023*cos(33.74*y-.126*angle)
   const x=c-1.294+.26*(y-1.45)+.121*sin(1.93*y)+(.994+fold)*cos(angle)
   return v(x,y,-7.483+.671*sin(angle)+.082*cos(angle*3.2-4.37*y))
 },0xffffff)
 const rise=new T.Mesh(stone.geometry(),material)
 rise.receiveShadow=true;root.add(rise)
 // Diffuse sky at the far bend. No luminous surface on the visible face.
 const light=mesh(root,new T.PlaneGeometry(10,9),new T.ShaderMaterial({
  side:T.DoubleSide,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:`varying vec2 st;
  void main(){
   vec2 a=(st-.5)*vec2(10.,9.);
   float m=smoothstep(-.99,.247,a.y+.051*sin(a.x*5.32)+a.x*.473);
   float sky=1.-smoothstep(.343,2.,abs(a.x-.127*a.y));
   gl_FragColor=vec4(mix(vec3(.038,.05,.048),vec3(1.522,1.319,.847),.014+m*.986)*(.26+.74*sky),1.);
  }`
 })),spray=new Shapes()
 light.position.set(c-.432,1.731,-9.457)
 for(let k=0;k<37;k++){
   const side=k%2?1:-1
   const x=c+R(.761,2.371)*side,d=R(4.47,7.31),y=lip(x,d)
   if(y<.142)continue
   const h=R(.141,.489),w=R(.074,.272)
   const green=K(0x455d23).lerp(K(0xa7ab4b),R(.03,.74))
   for(let j=0;j<8;j++){
      let a=j*2.406+k,r=w*R(.53,1.229)
      spray.grid(2,6,(u,t)=>{
        const width=.016*sin(t*PI)**.675*(u-.5)*2
        return [v(x+cos(a)*t*r-sin(a)*width,y+h*t*(1-.52*t)+.037*(j-4)*t,-d+sin(a)*t*r+cos(a)*width),green,.391+t*.91]
      },green)
   }
 }
 spray.bake(root)
 return root
}
