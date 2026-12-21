import {T} from './kit.js'
// A strand is a curve with a radius in metres. We rasterise a slightly
// wider view-aligned ribbon, then integrate its coverage within the pixel.
// The surface behind the hair still provides the depth and focus layer.
const height={value:850}
export function silk(face=false){
 const m=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,
   blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
   blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,depthWrite:false})
 m.name='filaments'
 m.forceSinglePass=true
 m.userData.wisp=true
 m.customProgramCacheKey=()=> face?'brow':'fibre'
 m.onBeforeCompile=s=>{
   s.uniforms.screenLines=height
   s.vertexShader='attribute vec4 curve;uniform float screenLines;centroid varying vec2 strand;centroid varying vec4 glint;\n'+
   s.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec3 t=mat3(modelViewMatrix)*curve.xyz;
    vec2 dir=t.xy+t.z*mvPosition.xy/max(.01,-mvPosition.z);
    float scale=projectionMatrix[1][1]*screenLines*.5/max(.01,-mvPosition.z);
    float size=abs(curve.w)*length(t)*scale;
    vec2 U=vec2(-dir.y,dir.x)*inversesqrt(max(1.e-12,dot(dir,dir)));
    float w=sign(curve.w)*(.629+size);
    mvPosition.xy+=U*(w/max(scale,.1));
    gl_Position=projectionMatrix*mvPosition;
    strand=vec2(size,w);
    // A soft cylinder around the strand replaces illumination from the
    // two sides of the ribbon, which used to flip as it crossed the view.
    vec3 Tn=t*inversesqrt(max(1.e-14,dot(t,t)));
    vec3 V=normalize(-mvPosition.xyz);
    vec3 L=mat3(viewMatrix)*normalize(vec3(-.79,.64,.64));
    vec3 S=mat3(viewMatrix)*normalize(vec3(.68,.443,-.74));
    vec3 H=normalize(V*.83+L+vec3(.056,.15,.041));
    float tilt=dot(Tn,H)+.071;
    float secondary=dot(Tn,normalize(V+vec3(-.421,.664,.522)))-.102;
    float wet=exp(-55.*tilt*tilt)+.48*exp(-36.*secondary*secondary);
    float sky=dot(Tn,L);
    float downy=.38+.39*sqrt(max(0.,1.-sky*sky))+.144*max(0.,dot(S,V));
    float bright=clamp(1.41*vColor.g,.0,.438);
    glint=vec4(downy,wet,bright,1.);
   `)
   s.fragmentShader='centroid varying vec2 strand;centroid varying vec4 glint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    float rad=max(strand.x,.0);
    float edge=abs(strand.y);
    float coverage=clamp(min(rad*2.,rad+.557-edge),0.,1.);
    outgoingLight*=vec3(1.,.976,.93)*glint.x;
    outgoingLight+=vec3(1.,.934,.869)*glint.y*${face?'(.0027+.029*glint.z)':'(.0094+.038*glint.z)'};
    #include <opaque_fragment>
    gl_FragColor.a=coverage;
   `)
 }
 return m
}
export function filaments(o,p,w){
 const n=p.length/3
 const curve=new Float32Array(n*4),pos=o.geometry.getAttribute('position')
 for(let k=0;k<n;k+=2){
   const i=k*3
   const a=(w[k/2]<0||k===0)?i:i-6
   const b=k+2===n||w[(k>>1)+1]<0?i:i+6
   let x=p[b]+p[b+3]-p[a]-p[a+3],y=p[b+1]+p[b+4]-p[a+1]-p[a+4],z=p[b+2]+p[b+5]-p[a+2]-p[a+5]
   let l=1/(Math.hypot(x,y,z)||1)
   for(let s=0;s<2;s++){
     const j=(k+s)*4
     curve[j]=x*l;curve[j+1]=y*l;curve[j+2]=z*l;curve[j+3]=Math.abs(w[k>>1])*(s?1:-1)
     pos.setXYZ(k+s,(p[i]+p[i+3])*.5,(p[i+1]+p[i+4])*.5,(p[i+2]+p[i+5])*.5)
   }
 }
 o.geometry.setAttribute('curve',new T.BufferAttribute(curve,4))
 return hookFibers(o)
}
export function hookFibers(o){
 o.onBeforeRender=renderer=>{height.value=renderer.getRenderTarget()?.height||renderer.domElement.height}
 o.castShadow=false
 return o
}
