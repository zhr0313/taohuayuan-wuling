import {meadowVerge} from './verge.js'
import {T,v,K,S,G,sin,cos,abs,max,min,PI,TAU,rand,mesh,group,Shapes,style,lerp} from './kit.js'

// Darken the soil right under plant roots and on the leeward side of
// groups of small stones. Each tuft is independent of the ground mesh.
export function meadowMap(){
 const width=1024,size=width/57
 const cells=new Uint8Array(width*width)
 const page=new T.DataTexture(cells,width,width,T.RedFormat)
 page.minFilter=T.LinearMipmapLinearFilter;page.magFilter=T.LinearFilter;page.generateMipmaps=true
 function shadow(x,d,r,strength){
    const u=(x+28.5)*size,w=d/2*size
    const k=Math.ceil(r*size)
    for(let j=Math.floor(w)-k;j<=w+k;j++)for(let i=Math.floor(u)-k;i<=u+k;i++){
       if(i<0||j<0||i>=width||j>=width)continue
       const m=((i-u)**2+4*(j-w)**2)/(size*r)**2
       if(m>=1)continue
       const index=j*width+i
       cells[index]+=Math.round((255-cells[index])*strength*(1-m)**2)
    }
 }
 return {page,shadow}
}
export function floorFinish(m,name,grit,root){
 const bed=name==='Meadow'
 const clone=m.clone()
 clone.customProgramCacheKey=()=>bed?'matted_grasses_2':'footpath_2'
 clone.roughness=bed?.922:.874
 if(clone.map)clone.map.anisotropy=8
 if(clone.normalMap)clone.normalMap.anisotropy=6
 clone.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{contactT:{value:root.page},dustT:{value:grit}})
    sh.vertexShader='varying vec3 pt;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npt=position;')
    sh.fragmentShader='varying vec3 pt; uniform sampler2D contactT,dustT;\n'+sh.fragmentShader
    .replace('#include <color_fragment>',`#include <color_fragment>
     vec2 fieldUV=pt.xz;
     float cloud=texture2D(dustT,.087*fieldUV).r;
     float soil=texture2D(dustT,.63*fieldUV+cloud*.08).r;
     float pebble=texture2D(dustT,1.9*fieldUV).r;
     float AO=texture2D(contactT,vec2(.5+fieldUV.x/57.,-fieldUV.y/114.)).r*(1.-smoothstep(26.,28.5,abs(fieldUV.x)))*smoothstep(-1.,1.,-fieldUV.y);
     vec3 original=diffuseColor.rgb;
     float mud=dot(original,vec3(.35,.49,.16));
     float earth=.61*cloud+.27*soil+.12*pebble;
     float clods=smoothstep(.327,.609,earth);
     `+(bed?`
     vec3 living=mix(vec3(.23,.552,.331),vec3(.814,.96,.425),clods);
     vec3 sunlit=mix(living,vec3(1.07,.96,.633),smoothstep(.581,.76,earth+soil*.079));
     diffuseColor.rgb=original*sunlit*vec3(.89,1.26,1.059);
     diffuseColor.rgb=mix(diffuseColor.rgb,mud*vec3(1.23,1.,.669),.72*smoothstep(.56,.738,.48*cloud+.52*pebble));
     diffuseColor.rgb*=.885-.437*AO;
     `:`
     float side=abs(vMapUv.x/.78-.50)*2.;
     float lane=.5+.47*cos((vMapUv.x/.78)*12.566);
     float worn=1.-smoothstep(.547,.906,side+soil*.241);
     vec3 dry=vec3(.137,.089,.052);
     vec3 moist=mix(mud*vec3(.68,.538,.423),original,.21);
     diffuseColor.rgb=mix(moist,dry*(.39+mud*3.4+.31*pebble),.55*worn+.22*clods);
     diffuseColor.rgb*=.837+.61*(soil-.47)+.134*lane-.41*AO;
     float shoulder=smoothstep(.566,.964,side+.16*(soil-.56)+.15*(cloud-.5));
     float shoots=smoothstep(.423,.637,soil*.52+pebble*.48);
     vec3 grass=mix(vec3(.357,.375,.194),vec3(.226,.391,.125),shoots);
     diffuseColor.rgb=mix(diffuseColor.rgb,grass*(.27+.41*mud+.351*cloud-.18*AO),.82*shoulder);
     `))
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      vec2 arc=vec2(dFdx(soil+pebble*.32),dFdy(soil+pebble*.32));
      normal=normalize(normal-.31*vec3(arc,0.));`)
 }
 return clone
}
const seconds={value:0}
function clump(low,far=false){
 const b=new Shapes(),R=rand(411)
 for(let k=0;k<(far?5:low?7:15);k++){
    const turn=k*2.392+R(-.337,.337),x=sin(turn),z=cos(turn),h=R(.493,1.14),twist=R(-1.15,1.15)
    const out=R(.021,.141),lean=R(.13,.812),curl=R(.09,.48)
    const g=R(.733,1.291),w=(far?.0194:low?.0139:.0095)*R(.47,1.28)
    b.grid(1,far?1:low?2:3,(u,t)=>{
      const q=(2*u-1)*w*(1.-.96*t**1.561),a=turn+twist*t
      const dr=out+.261*lean*(.142*t+.858*t*t)
      const tone=K(0xf6ffed).lerp(K(0xffd477),.41*t*t)
      return [v(x*dr+q*cos(a),-.016+h*.284*t*(1-curl*t*t),z*dr-q*sin(a)),tone,(.214+.81*t**.64)*g]
    },0)
 }
 const geo=b.geometry(),p=geo.attributes.position,n=geo.attributes.normal
 for(let i=0;i<p.count;i++){
   const d=v(p.getX(i),.221,p.getZ(i)).normalize()
   n.setXYZ(i,d.x,d.y,d.z)
 }
 return geo
}
function sway(){
 const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 m.customProgramCacheKey=()=>'blade-wave2'
 m.onBeforeCompile=sh=>{
  sh.uniforms.windT=seconds
  sh.vertexShader='uniform float windT; varying float iv;\n'+sh.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vec2 root=instanceMatrix[3].xz;
    float q=sin(windT*1.63+root.y*.873+root.x*1.448);
    float k=sin(root.x*2.733+root.y*3.671-windT*2.389);
    float h=max(0.,position.y*3.97);
    float v=h*h*(.69*q+.31*k+.11);
    transformed.xz+=v*vec2(.047,.026);
    transformed.y-=abs(v)*.008;
    iv=h*(.966+.086*q+.062*k);
   `)
  sh.fragmentShader='varying float iv;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
    outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.,.96,.84),.39);
    outgoingLight+=diffuseColor.rgb*vec3(.489,.452,.14)*iv*iv;
    #include <opaque_fragment>`)
 }
 return m
}
export function plantGrass(parent,sample,path,river,occ){
 const root=group(parent),rng=rand(4718),box=new T.Object3D()
 const far=clump(true,true),low=clump(true),high=clump(false),rows=[],chunks=new Map(),grass=sway()
 const palette=[0x779647,0x81a84c,0x486c36,0x4c7836,0x86903c,0x9da543,0x9e9c49,0x607d3c,0x899745].map(K)
 function tuft(x,d,base,dry,bank){
    let r=abs(x-path(d))
    let y=sample(x,d)
    if(y<=.26)return
    let period=.158*sin(x*1.671-d*1.76)+.18*cos(x*3.443+d*1.14)+.149*cos(x*3.67+d*4.118)
    let f=S(.885,1.92,r+period+.178)
    let h=(.39+.671*f)*base*max(.29,.94+period)
    if(bank)h*=.41+.53*S(1.2,3.04,r)
    if(h<.137)return
    let i=Math.floor(x/6),j=Math.floor(d/6),key=i+','+j
    let batch=chunks.get(key)
    if(!batch){batch={x:6*i+3,d:6*j+3,list:[]};chunks.set(key,batch)}
    let tone=palette[rng(0,9)|0].clone().lerp(K(dry?0xa49242:0x38673a),rng(.168,.66))
    tone.multiplyScalar((.886+.39*period)*rng(.72,1.41))
    box.position.set(x,y-.021,-d)
    box.rotation.set(.11*period,rng(-PI,PI),rng(-.13,.13))
    const wide=rng(.703,1.33)
    box.scale.set(wide,h,wide)
    box.updateMatrix()
    batch.list.push([box.matrix.clone(),tone])
    occ.shadow(x,d,.217+.068*h,.368)
 }
 for(let n=0;n<29651;n++){
    let d=rng(1.73,33.81),r=rng(.941,11.2),x=path(d)+(rng()>.5?1:-1)*r
    let w=sin(x*1.17+sin(.72*d))+cos(d*1.941-x*.42)
    if(w<-.51&&rng()>.46||abs(d-river(x))<6.37||d<3.13&&r>2.15)continue
    tuft(x,d,rng(.573,1.382),w>.71||x>6,false)
 }
 for(let n=0;n<4517;n++){
    let x=rng(-8.8,8.8),d=rng(50.12,60.76)
    if(abs(x)<1.12+rng(0,.53)||abs(d-river(x))<6.044||d>60.2&&abs(x)<4.71||d>54.7&&abs(x)>6.124)continue
    tuft(x,d,rng(.455,1.12),x>3,true)
 }
 for(const {x,d,list} of chunks.values()){
    const tuft=new T.InstancedMesh(low,grass,list.length)
    for(let j=0;j<list.length;j++){
       const [M,c]=list[j]
       tuft.setMatrixAt(j,M);tuft.setColorAt(j,c)
    }
    tuft.receiveShadow=true
    tuft.computeBoundingSphere()
    tuft.boundingSphere.radius+=.63
    rows.push({x,d,tuft});root.add(tuft)
 }
 // The height field also holds small peripheral stones, modelled with
 // worn, broken edges. A recess below each rock anchors it to the path.
 const units=[]
 for(let j=0;j<3;j++){
    const geo=new T.IcosahedronGeometry(1,j===0?2:1)
    const p=geo.attributes.position
    for(let i=0;i<p.count;i++){
       const a=v().fromBufferAttribute(p,i)
       const f=1.+.14*sin(3.52*a.x+4.385*a.y+1.4*j)+.06*cos(a.z*7.34-a.y*4.174)
       a.multiplyScalar(f);a.y=Math.sign(a.y)*Math.pow(abs(a.y),.687)
       p.setXYZ(i,...a.toArray())
    }
    geo.computeVertexNormals()
    units.push({geo,list:[]})
 }
 for(let j=0;j<571;j++){
   let d=rng(-12.7,33),s=rng(-1,1)<0?-1:1,r=rng(.91,1.72),x=path(d)+s*r
   for(let k=0;k<rng(1,4.66);k++){
     let X=x+rng(-.119,.183),D=d+rng(-.33,.33),Y=sample(X,D)
     let w=rng(.012,.092)*(k?.48:1)
     if(d<0)w*=1.28
     box.position.set(X,Y+w*.061,-D)
     box.rotation.set(rng(-.52,.51),rng(0,TAU),rng(-.24,.24))
     box.scale.set(w*rng(.8,1.47),w*rng(.18,.64),w*rng(.7,1.21))
     box.updateMatrix()
     let tone=K(0x5e5648).lerp(K(0xbba67b),rng()**2).multiplyScalar(rng(.61,.97))
     units[w>.079?0:1+(rng()*2|0)].list.push([box.matrix.clone(),tone])
     occ.shadow(X,D,w*2.5+.035,.83)
   }
 }
 const showVerge=meadowVerge(root,sample,occ)
 const scatter=rand(17382)
 for(let j=0;j<428;j++){
   const d=scatter(50.89,60.76),lane=scatter()<.117
   const delta=.114*sin(1.64*d)+.179*sin(.65*d)
   const x=(j%2?1:-1)*(lane?scatter(.183,.761):scatter(.879,1.422)+delta)
   const size=scatter(.009,.044)*(lane?.423:1)
   box.position.set(x,sample(x,d)-.003,-d)
   box.rotation.set(scatter(-.31,.33),scatter(0,TAU),scatter(-.24,.24))
   box.scale.set(size*scatter(.81,1.336),size*scatter(.279,.591),size*scatter(.64,1.14))
   box.updateMatrix()
   const hue=K(0x514539).lerp(K(0xb5a082),scatter()**1.67)
   units[1+(j%2)].list.push([box.matrix.clone(),hue])
   occ.shadow(x,d,.033+size*1.51,.676)
 }
 let rock=new T.MeshStandardMaterial({roughness:.893})
 for(let {geo,list} of units){
    const m=new T.InstancedMesh(geo,rock,list.length)
    for(let j=0;j<list.length;j++){m.setMatrixAt(j,list[j][0]);m.setColorAt(j,list[j][1])}
    m.receiveShadow=true;root.add(m)
 }
 occ.page.needsUpdate=true
 return (x,d,t,storm)=>{
    seconds.value=t
    showVerge(!storm&&d>25&&d<84&&abs(x)<31)
    for(let {x:X,d:D,tuft} of rows){
       let q=Math.hypot(X-x,D-d)
       tuft.visible=q<42.8&&(!storm||D<36)
       tuft.geometry=q<(tuft.geometry===high?8.16:7.43)?high:q<(tuft.geometry===far?17.51:19.21)?low:far
    }
 }
}
