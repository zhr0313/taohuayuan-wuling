import {T,v,rand,K,sin,cos,PI,TAU,clamp,lerp} from './kit.js'

// Each exported flowering spray consists of four quads with a 3 × 3
// control net. Weld only the normals along the interior edges. Leave the
// individual UV islands in place for the old blossom and petal materials.
export function peachSurface(g,m,noise,source){
 const paint=m.clone()
 const {normal:n,position:p,uv}=g.attributes
 const wind=source
 if(n.count%16===0&&p.count===4096){
   const R=rand(4217)
   const clusters=[[1,2],[4,5],[6,7,8,9],[10,11],[13,14]]
   for(let j=0;j<p.count;j+=16){
     const mid=v().fromBufferAttribute(p,j+6)
     const size=mid.distanceTo(v().fromBufferAttribute(p,j))
     const a=R(-.13,.11),b=R(-.13,.11)
     for(const row of clusters){
        const normal=v()
        for(const k of row)normal.add(v().fromBufferAttribute(n,j+k))
        normal.normalize()
        for(let k of row)n.setXYZ(j+k,...normal.toArray())
     }
     for(let i=j;i<j+16;i++){
        const u=uv.getX(i)-.5,w=uv.getY(i)-.5
        const point=v().fromBufferAttribute(p,i)
        const h=(.114-.286*(u*u+w*w)+a*u+b*w)*size
        point.addScaledVector(v().fromBufferAttribute(n,i),h)
        p.setXYZ(i,point.x,point.y,point.z)
     }
   }
   p.needsUpdate=n.needsUpdate=true
 }
 paint.onBeforeCompile=sh=>{
   sh.uniforms.ageOfBranch=wind
   sh.uniforms.petals0={value:noise}
   sh.vertexShader='uniform float ageOfBranch;varying vec3 peachLoc;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vec3 h=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     float gust=sin(1.101*ageOfBranch+.57*h.x+.281*h.z)+.27*sin(ageOfBranch*2.317-h.z*.51+h.y*1.98);
     float leaf=sin(2.864*ageOfBranch+3.86*h.x+4.32*h.z);
     vec2 shift=vec2(gust*.019+leaf*.0042,.0067*gust+.0037*leaf);
     transformed.xy+=shift;
     peachLoc=h;`)
   sh.fragmentShader='uniform sampler2D petals0;varying vec3 peachLoc;\n'+sh.fragmentShader
     .replace('#include <map_fragment>',`#include <map_fragment>
       // At a grazing angle more space opens up between the outer florets.
       float along=abs(dot(normalize(vNormal),normalize(vViewPosition)));
       float near=1.-smoothstep(8.53,19.7,length(vViewPosition));
       vec2 q=vMapUv-.5;
       float rim=dot(q,q);
       float holes=texture2D(petals0,vMapUv*2.072+.33).r;
       float light=texture2D(petals0,peachLoc.xz*.228+peachLoc.y*.146).r;
       float breakUp=smoothstep(.065,.403,along+.502*(holes-.5)+.073*(light-.488));
       float edge=smoothstep(.087,.224,rim+.094*(holes-.5));
       diffuseColor.a*=mix(1.,breakUp*(1.-.741*edge)+.13*(1.-edge),near);
       diffuseColor.rgb*=mix(vec3(.619,.429,.491),vec3(1.36,1.33,1.218),smoothstep(.23,.801,light));
     `)
     .replace('#include <opaque_fragment>',`
       vec3 skyLight=mat3(viewMatrix)*normalize(vec3(-.473,.781,-1.147));
       float wrap=smoothstep(-.24,.762,dot(normal,-skyLight));
       outgoingLight+=vec3(.247,.151,.13)*wrap*diffuseColor.rgb;
       outgoingLight+=vec3(.019,.014,.013)*(1.-along);
       #include <opaque_fragment>`)
 }
 paint.customProgramCacheKey=()=>'mixed peach blossoms'
 return paint
}
