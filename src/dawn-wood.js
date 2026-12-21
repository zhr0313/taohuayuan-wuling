import {T,v,K,group,mesh,rand,style,Shapes,sin,cos,PI,TAU,S,G,min,max,lerp,clamp,abs} from './kit.js'
import {stand,twigs} from './grove.js'
import {current,bed,bankX,outer,heading,reach,skylight} from './dawn-path.js'

// Actual, nested ridges ring the valley. Closed polar meshes keep the
// silhouette continuous when turning the boat, even in the reflection.
export function ranges(root,noise){
 const R=rand(835),face=new Shapes()
 for(let j=0;j<3;j++){
   const r=[105,156,229][j],n=1016
   const rock=K([0x53736c,0x819897,0xb5b9ab][j]),shade=K([0x324d50,0x5a7579,0x84989a][j])
   const crags=[]
   for(let i=0;i<19;i++)crags.push([R(0,TAU),R(.038,.16),R(.047,.198)])
   const crest=[]
   for(let i=0;i<n;i++){
      const a=i*TAU/n
      let f=0
      for(let [A,W,H] of crags)f=max(f,H*G(Math.atan2(sin(a-A),cos(a-A)),W))
      const gap=.177*G(sin(a-.319),.38)*S(.68,.96,cos(a))
      const crown=.041*sin(7*a+j*3.35)+.038*sin(13*a+1.73*j)+.02*sin(23*a+4.29*j)+.013*cos(39*a+j)+.009*cos(77*a+j)+R(-.011,.012)
      const spur=G(a-.419,.108)*(.043+.029*cos(71*a-2.326*j))*(j?1.:.573)
      crest[i]=r*(.113+j*.068+spur+f*.946+.719*crown+crown*min(.48,f*3.27)-gap*(1-j*.391))
   }
   face.grid(n,7,(u,t,i)=>{
      const a=TAU*u,h=crest[i%n]
      const radius=r*(.919+.106*t+.054*cos(a*5+6.4*j)+.026*sin(a*11-3.1*j)+.009*sin(a*19+.93*t)+.004*cos(37*a-1.57*t))
      const z=56.-radius*cos(a),x=5.+radius*sin(a)
      const y=-5.24+(h+5.24)*t+.419*sin(a*43+4.1*t)*sin(PI*t)
      const color=shade.clone().lerp(rock,S(.1,1,t))
      return [v(x,y,z),color,.916+.087*sin(a*36-1.28*t)+.064*cos(a*81+2.1*t)+.117*sin(a*17+3.18*t)+R(-.047,.037)]
   },rock)
 }
 const mat=new T.MeshBasicMaterial({vertexColors:true,fog:false,side:T.DoubleSide})
 mat.customProgramCacheKey=()=> 'Wu Ling: wooded ridges'
 mat.onBeforeCompile=sh=>{
   sh.uniforms.inletGrain={value:noise}
   sh.vertexShader='varying vec3 ridge;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nridge=position;')
   sh.fragmentShader='uniform sampler2D inletGrain; varying vec3 ridge;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=ridge.xz*vec2(.06,.047)+ridge.y*vec2(-.012,.066);
    float clump=texture2D(inletGrain,p*.49).r;
    float fine=texture2D(inletGrain,p*2.51+.19).r;
    diffuseColor.rgb*=.53+.46*clump+.42*fine;
    float back=smoothstep(85.,224.,length(ridge-cameraPosition));
    vec3 air=mix(vec3(.35,.488,.52),vec3(.787,.721,.582),back);
    diffuseColor.rgb=mix(diffuseColor.rgb,air,.18+.317*back+.283*(1.-smoothstep(-3.,33.,ridge.y+(clump-.5)*10.)));
   `)
 }
 const hill=face.bake(root,mat)
 hill.name='隔水远山';hill.userData.read='slate';hill.receiveShadow=false
}
export function forest(root,ledges,noise,wood,clock){
 const R=rand(282072),bark=new Shapes(),sprigs=new Shapes(),herb=new Shapes(),trail=new Shapes()
 const trees=stand(root,22917),hues=[0x385238,0x3f5d47,0x456140,0x476442,0x4d7147,0x657b42,0x576934,0x738847]
 const hue=(a=0,b=hues.length)=>hues[Math.floor(R(a,b))]
 for(let s of [-1,1]){
   for(let j=0;j<206;j++){
      const z=R(42.81,113.6),l=R(3.66,22.),x=bankX(z,l,s),y=bed(z,l,s)
      const h=R(3.03,7.92)*(.643+.399*S(2,9,l))*(1-.94*skylight(x,z))
      trees.tree(x,y-1.1,-z,h+1.27,R(.133,.307)*h+.38,hue(),.756)
   }
   for(let j=0;j<147;j++){
      const z=R(41.77,95.11),l=R(1.343,5.537),x=bankX(z,l,s),y=bed(z,l,s)
      const h=R(.588,2.266)*(.819-.21*G(z-65.4,6.7))
      trees.tree(x,y-.339,-z,h,R(.398,.836)*h,hue(2),.61)
   }
 }
 // The crown is grown around actual branches. A strand is a pliant stem
 // with individually tapered, alternately arranged leaves.
 function cluster(p,r,a,h,green){
    const f=cos(a),k=sin(a),u=R(-.94,.99)
    const q=R(.63,1.157)
    sprigs.grid(1,1,(s,t)=>{
       let i=(s*2-1)*r,j=(t*2-1)*h
       return [v(p.x+i*f-j*k*sin(u),p.y+j*cos(u),p.z+i*k+j*f*sin(u)),green,(.629+.577*t)*q]
    },green)
 }
 function strand(p,length,green,scale=1){
    const f=R(-.19,.19),g=R(-.21,.19),phase=R(0,6.28),arc=R(.061,.179)
    const legacy=length
    // Strands above the navigation channel must clear an upright rower.
    const bank=abs(p.x-current(p.z))/reach(p.z)
    length=min(length,max(.108,p.y-.517-1.933*S(4.023,2.737,bank)))
    const point=t=>v(p.x+t*f+arc*sin(t*3.19),p.y-length*t,p.z+t*g+arc*(cos(t*4.15+phase)-cos(phase)))
    trail.tube(point,t=>scale*(.0043-.003*t),0x605b35,3,4)
    const n=legacy*R(9.3,15.4)/scale
    for(let j=0;j<n;j++){
       const t=(j+R(.01,.83))/n,base=point(t)
       const a=phase+j*2.376,dx=cos(a),dz=sin(a),l=R(.086,.163)*scale,w=l*R(.067,.124)
       const c=green.clone().lerp(K(0xc1be58),R(.064,.317))
       trail.grid(1,4,(u,g)=>{
           const s=(2*u-1)*w*(.012+sin(PI*g)**.749),b=.44*g*l+.103*l*sin(g*PI)
           return [v(base.x+dx*b-dz*s,base.y-l*g*.886+.273*s,base.z+dz*b+dx*s),c,.56+.45*g+.39*u]
       },c)
    }
 }
 for(let ledge of ledges){
    const {z,h,point,side}=ledge
    for(let j=0;j<8;j++){
       const p=point(R(),R(.824,.991))
       const ht=R(1.33,3.731)*(.94-.74*skylight(p.x,p.z))
       const end=point(.5,.745)
       const edge=side*max(side*p.x,side*end.x+.276)
       trees.tree(edge+.417*side,p.y-.931,-p.z,ht,R(.221,.53)*ht,hue(),.81)
    }
    for(let i=0;i<28;i++){
       const u=R(.236,.763),t=R(.16,.98),p=point(u,t)
       if(p.y<.434)continue
       const f=R(.318,.714),green=K(hue(1))
       p.x-=side*.086
       for(let j=0;j<4;j++)cluster(p,f,R(0,PI*2),f*R(.51,1.11),green)
       if(i%4===0&&p.y>1.71&&p.y<7.27)for(let k=0;k<5;k++){
          strand(p.clone().add(v(-side*R(.12,.56),0,R(-.24,.24))),R(.32,1.647),green,.813)
       }
    }
 }
 function alder(z,side,l,h,sweep,willow=false){
    const y=bed(z,l,side)-.19,x=bankX(z,l,side)
    const a=R(0,TAU),dx=R(-.097,.097),dz=R(-.17,.17),color=K(0x716857)
    const stem=t=>v(x+h*dx*t-side*sweep*t*(1.-.39*t)+.23*sin(t*5.1)*sin(a),y-.26+h*t,z+h*dz*t+.28*sin(t*4.46))
    bark.tube(stem,t=>h*(.032*(1-t)**.641+.027*(1-t)**18+.0024),color,9,13)
    for(let i=0;i<8;i++){
       const a=R(0,TAU),p=stem(.11),b=R(.58,1.531)
       bark.tube(t=>v(p.x+cos(a)*t*b,p.y-.61*t-.838*(p.y-y+.54)*Math.pow(t,.61)-.78*t**3,p.z+sin(a)*t*b),t=>(.018-.015*t)*h,color,5,4)
    }
    const green=K(hue(2))
    for(let i=0;i<12;i++){
       const t0=.328+.57*i/11,branch=stem(t0),theta=a+2.4*i
       const reach=R(.183,.411)*h*(1.-.376*t0)
       const up=R(.11,.49)*h*(1.23-t0)
       const limb=t=>v(branch.x+cos(theta)*reach*t-side*1.12*t*t,branch.y+up*t+.174*sin(6.9*t),branch.z+sin(theta)*reach*t+.19*sin(3.51*t))
       bark.tube(limb,t=>h*(.012*(1.-t)**1.2+.0011),color,5,6)
       for(let j=0;j<5;j++){
         const start=limb(.482+.51*j/4),ang=theta+R(.61,1.48)*(j%2?-1:1),r=R(.441,1.234)
         const end=start.clone().add(v(r*cos(ang),R(.057,.812),r*sin(ang)))
         bark.tube(u=>start.clone().lerp(end,u),t=>.029-.026*t,color,4,1)
         const col=green.clone().lerp(K(0xc9be62),R(0,.209))
         for(let k=0;k<4;k++)cluster(end,r*(k===0?1.562:1.11),ang+k*1.82,r*R(.58,1.241),col)
         if(willow&&j>1&&end.y<6.2&&abs(end.x-current(end.z))>2.07){
           for(let k=0;k<6;k++){
              const d=end.clone().add(v(R(-.3,.31),0,R(-.29,.31)))
              strand(d,min(d.y-.476,R(1.135,3.92)),col,1.137)
           }
         }
       }
    }
 }
 for(let [z,s,l,h,c,w] of [[76.23,-1,1.8,6.51,1.5],[70.61,-1,1.42,8.02,2.34,1],[69.15,1,1.561,7.62,.863,1],
    [65.67,1,2.347,4.18,.974],[61.24,1,3.94,2.64,.77],[55.74,1,2.46,3.681,1.37],[51.43,-1,1.793,7.636,1.34,1],
    [47.51,-1,1.62,6.41,2.16],[43.58,-1,1.711,5.75,1.1],[39.5,-1,1.39,5.39,1.24,1],[81.635,1,1.57,8.936,1.621],[84.68,-1,1.449,8.662,1.886]])alder(z,s,l,h,c,w)
 // Narrow the sightline across the stream with a high bough on the
 // inside edge of the bend. Keep the crown above the boat.
 const veil=K(0x678247)
 const start=v(bankX(39.62,1.515,-1),.66,39.62)
 const trunk=t=>start.clone().add(v(t*(1.147+1.97*t),4.41*t+.55*sin(t*PI),.47*sin(4.15*t)+.4*t))
 bark.tube(trunk,t=>.296-.222*t,0x6b5e50,8,11)
 for(let j=0;j<28;j++){
    let t=.531+.447*j/27
    let a=R(-1.051,1.127),dest=trunk(t).add(v(R(.482,1.661),R(.102,1.67),sin(a)*R(.641,1.791)))
    bark.tube([trunk(t),dest],u=>.045-.043*u,0x685f53,4)
    for(let k=0;k<4;k++)cluster(dest,R(1.032,1.614),a+k*1.412,R(.712,1.427),veil)
    if(j%2===1){
       for(let k=0;k<4;k++){
          strand(dest.clone().add(v(R(-.41,.33),0,R(-.35,.371))),R(1.781,3.51),veil,1.171)
       }
    }
 }
 // A wind-bent alder roots in the right hand outcrop and overhangs
 // the turn. Its lower shoots clear the deck even on the tightest line.
 const arm=t=>v(-1.761-4.79*t,1.981+1.669*t+.277*sin(5.21*t),43.978+.49*sin(t*4.81))
 bark.tube(arm,t=>.212-.197*t,0x6c5641,8,9)
 const forestGreen=K(0x527545)
 for(let j=0;j<26;j++){
    const contact=.453+j*.543/25,p=arm(contact)
    const b=p.clone().add(v(-R(.27,.719),R(.237,1.526),R(-.969,.514)))
    bark.tube(u=>p.clone().lerp(b,u),u=>.032-.026*u,0x806752,5,1)
    for(let k=0;k<3;k++)cluster(b,R(.716,1.38),j+k*1.496,R(.851,1.054),forestGreen)
    if(j%2===1)for(let k=0;k<4;k++)strand(b.clone().add(v(R(-.22,.32),0,R(-.211,.264))),R(1.451,3.231),forestGreen,1.024)
 }
 const {tops}=trees.finish()
 const canopy=root.children.find(o=>o.geometry===tops)
 const distant=canopy.material
 distant.customProgramCacheKey=()=> 'before peach, woodland'
 distant.onBeforeCompile=sh=>{
   sh.uniforms.jade={value:noise}
   sh.vertexShader='varying vec3 crown;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncrown=position;')
   sh.fragmentShader='uniform sampler2D jade; varying vec3 crown;\n'+sh.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 loc=crown.xz+vec2(.283,1.17)*crown.y;
      float shade=texture2D(jade,vMapUv*1.51+.173*loc).r;
      float tip=texture2D(jade,vMapUv*4.67-.034).r;
      float sun=texture2D(jade,loc*.073+.371*vMapUv).r;
      float d=smoothstep(.367,.712,sun+.344*(shade-.534));
      diffuseColor.rgb*=(.261+.644*tip+.32*shade)*mix(vec3(.61,.78,.82),vec3(1.182,1.081,.566),d);
      diffuseColor.rgb+=vec3(.034,.026,.012)*d*shade;
      float along=abs(dot(normalize(cross(dFdx(crown),dFdy(crown))),normalize(cameraPosition-crown)));
      diffuseColor.a*=(.477+.742*tip+.228*shade)*smoothstep(.052,.369,along);
   `)
 }
 for(let side of [-1,1])for(let j=0;j<1381;j++){
    const z=R(40.23,88.38),l=R(.277,2.641)*reach(z),x=bankX(z,l,side),y=bed(z,l,side)
    const tall=R()>.924&&l<1.431
    const h=R(.184,.452)*(tall?2.711:1.)
    const color=K(hue(2)).lerp(K(0x959949),R(.14,.53)),n=tall?9:6
    for(let i=0;i<n;i++){
       const a=i*2.41+z,dx=cos(a),dz=sin(a),r=R(.166,.859)*h,width=R(.013,.034)
       const b=R(.56,1.257)*h
       herb.grid(1,2,(u,t)=>{
         let w=width*(2*u-1)*(1.-.992*t*t),spread=(.23+t*t)*r
         return [v(x+spread*dx-w*dz,y-.092+b*t-.497*r*(t*t*t),z+spread*dz+w*dx),color,.251+.923*t]
       },color)
    }
 }
 // Strands of sedge at the wet edge and new fern fronds among stone.
 // The seed heads interrupt the waterline at a different scale to the rocks.
 const stream=rand(2711)
 for(let side of [-1,1])for(let j=0;j<265;j++){
    const z=stream(35.21,89.1),l=reach(z)*stream(.544,1.551)
    const x=bankX(z,l,side),y=bed(z,l,side)
    const gap=abs(current(z)-x)/reach(z)
    if(gap<3.267||y<.07||y>2.931)continue
    const blade=K(0x699240).lerp(K(0xacb466),stream())
    const h=stream(.271,.739)
    if(j%3!==1){
       const a=stream(0.,TAU),dx=cos(a),dz=sin(a)
       const stem=t=>v(x+.173*t*t*dx,y-.043+h*t,z+.183*dz*t)
       herb.tube(stem,t=>.0051-.0037*t,blade,3,3)
       const base=stem(1.)
       const tip=v(.078*dx,.144*stream(.61,1.49),.081*dz).add(base)
       const col=K(0xb79c5b).lerp(K(0xf3dda7),stream())
       herb.tube(t=>base.clone().lerp(tip,t),t=>.0132*(.06+sin(t*PI)**.432),col,4,3)
       continue
    }
    for(let k=0;k<4;k++){
       const a=stream(.11,.48)+k*1.769,dx=cos(a),dz=sin(a),r=h*stream(.53,1.27)
       const stem=t=>v(x+dx*r*t,y-.07+.57*r*(1.-(1.-1.536*t)**2)+.116*t,z+dz*r*t)
       herb.tube(stem,.0033,blade,3,4)
       for(let i=0;i<8;i++){
          const q=i/8,base=stem(.219+q*.741),l=(.15-.11*q)*r
          for(let b of [-1,1]){
            herb.grid(1,2,(s,t)=>{
               const lat=b*l*t*1.357,d=l*t+(s-.5)*l*.447*(.009+sin(PI*t))
               return [v(base.x+dx*d+dz*lat,base.y-.016*t+.019*sin(PI*t)+.024*s,base.z+dz*d-dx*lat),blade,.271+.786*t+.173*q]
            },blade)
          }
       }
    }
 }
 let sticks=style('stream alder',{side:T.DoubleSide,vertexColors:true,roughness:.94},{wMap:{value:wood}},'',`
     vec3 grain=texture2D(wMap,vec2((vRest.x+.427*vRest.z)*.793,vRest.y*.236)).rgb;
     diffuseColor.rgb*=.353+1.9*grain;
 `,'uniform sampler2D wMap;')
 bark.bake(root,sticks).castShadow=true
 let m=style('spring leaves',{map:twigs(),alphaTest:.44,side:T.DoubleSide,vertexColors:true,roughness:1.},{},'',`
    float cut=smoothstep(.122,.45,abs(dot(normalize(vNormal),normalize(vViewPosition))));
    diffuseColor.a*=.216+.784*cut;
 `,'',`
    outgoingLight+=diffuseColor.rgb*.324;
 `)
 sprigs.bake(root,m).castShadow=true
 for(let fold of [herb,trail]){
    const m=style('morning green',{vertexColors:true,side:T.DoubleSide,roughness:1.},{time:clock},
       'transformed.x+=.043*smoothstep(.226,.897,vRest.y)*sin(vRest.z*1.23+.715*vRest.x+time*1.24)*sin(.413*time+vRest.z);','','','outgoingLight+=diffuseColor.rgb*.261;')
    const base=m.onBeforeCompile
    m.onBeforeCompile=sh=>{base(sh);sh.vertexShader='uniform float time;\n'+sh.vertexShader}
    const patch=fold.bake(root,m)
    patch.name=fold===herb?'水草':'垂枝';patch.userData.read='slate'
 }
}
