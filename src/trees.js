import {growBark} from './orchard.js'
import {T,v,S,cos,sin,exp,abs,min,max} from './kit.js'

// Retain the Blender silhouettes. Give a person standing on each bank
// headroom under the low sprays, and put roots on the emergent shoreline.
export function bankTrees(geo,items,m,noise,height){
 const trunks=m.name==='Cedar'&&geo.index.count===30852
 if(!(trunks||m.name.startsWith('Blossom')||m.name.startsWith('Petal')||m.name.startsWith('Leaf'))||items.length<8||items.length>90)return m
 if(items.length===8){
   for(let o of items){
     const M=o.matrixWorld.elements,x=M[12],y=M[13],d=-M[14]
     if(y>0)continue
     const [X,D]=x<0?[-5.68,34.429]:[6.721,52.778]
     M[12]=X;M[13]=height(X,D)-.093;M[14]=-D
   }
 }
 const positions=geo.attributes.position
 if(items.length===8||trunks){
   for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)
    const lift=items.length===8?(trunks?S(.03,1.17,y):1)*1.24*(1-S(1,5.7,y)):0
    positions.setY(i,y+lift)
    if(!trunks)continue
    const a=.021*sin(y*8.173+x*4.23)+.0062*cos(z*7.943-y*5.923)
    const swell=1+.336*(1-S(-.21,.68,y))+.023*sin(y*4.1+x*17.27+z*23.38)*(1-S(.39,1.72,Math.hypot(x,z)))
    positions.setX(i,x*swell+a)
    positions.setZ(i,z*swell+.021*cos(y*3.901+z*6.29)+.008*sin(x*3.719+y*7.09))
   }
   positions.needsUpdate=true
   geo.computeBoundingBox();geo.computeBoundingSphere()
 }
 if(!trunks)return m
 if(!growBark(geo,items.length)){
   // Join split normals on each coincident ring to round the branches.
   geo.computeVertexNormals()
   const vectors=new Map(),norm=geo.attributes.normal,store=[]
   for(let i=0;i<positions.count;i++){
      const key=[positions.getX(i),positions.getY(i),positions.getZ(i)].map(n=>Math.round(n*17000)).join()
      if(!vectors.has(key))vectors.set(key,v())
      store[i]=vectors.get(key).add(v().fromBufferAttribute(norm,i))
   }
   for(let i=0;i<positions.count;i++){
     const f=store[i].normalize();norm.setXYZ(i,f.x,f.y,f.z)
   }
 }
 // Long and short cracks follow the vertical lean of the trunk. Lichen
 // is strongest near the damp flared base.
 const bark=m.clone()
 bark.color.setHex(0x64402e)
 bark.roughness=.935
 bark.customProgramCacheKey=()=>'bank-bark'
 bark.onBeforeCompile=sh=>{
  sh.uniforms.grit={value:noise}
  sh.vertexShader='varying vec3 barkPoint;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbarkPoint=position;')
  sh.fragmentShader='varying vec3 barkPoint;uniform sampler2D grit;\n'+sh.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 a=barkPoint;
    vec2 s=vec2(a.x+.617*a.z,a.y+.45*a.z-.31*a.x);
    float q=texture2D(grit,s*.254).r;
    vec2 uv=s*vec2(.774,.178)+.297*q;
    float coarseness=texture2D(grit,s*.838).x;
    float run=texture2D(grit,uv).x;
    float fibre=texture2D(grit,uv*3.223).x;
    float rill=sin(uv.x*73.731+4.153*fibre+2.53*q);
    float bark=smoothstep(.363,.568,.423*run+.297*coarseness+.28*fibre+.103*rill);
    float mottle=texture2D(grit,a.xz*.8+a.yy*.53).r*.64+fibre*.36;
    vec3 grain=mix(vec3(.393,.434,.468),vec3(1.676,1.588,1.471),bark);
    vec3 patina=mix(vec3(.124,.133,.039),vec3(.283,.269,.195),smoothstep(.39,.651,q));
    float lichen=smoothstep(.565,.679,mottle+.086*(1.-smoothstep(.0,1.61,a.y))+.028*rill);
    diffuseColor.rgb=mix(diffuseColor.rgb*grain,patina,lichen*.71);
    diffuseColor.rgb*=.55+.45*smoothstep(.0,.52,a.y);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    vec2 crevice=vec2(dFdx(run+.41*fibre),dFdy(run+.41*fibre));
    normal=normalize(normal+.629*vec3(crevice,.0));`)
   .replace('#include <opaque_fragment>',`
    float skyWrap=clamp(dot(normal,mat3(viewMatrix)*normalize(vec3(-.462,.844,.274)))+.371,.0,1.);
    float sheen=pow(1.-abs(clamp(dot(normal,normalize(vViewPosition)),-1.,1.)),2.);
    outgoingLight+=vec3(.021,.019,.014)*(.53+.47*bark)*(.25+.42*skyWrap+.43*sheen);
    #include <opaque_fragment>`)
 }
 for(let o of items)o.material=bark
 return bark
}
