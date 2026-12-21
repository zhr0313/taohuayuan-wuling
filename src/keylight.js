import {T,v,min,max,S,clamp} from './kit.js'
// The main sun map has to cover the whole basin. This small second light
// covers the people within talking distance, down to the lips and seams.
const matrix=new T.Matrix4()
const direction=v(.694,.757,.51).normalize()
const uniforms={
 lightSoft:{value:null},lightBeam:{value:direction},lightBox:{value:matrix},lightArea:{value:new T.Vector4(0,0,0,0)}
}
export function nearLight(renderer,scene,camera,mobile,select){
 const resolution=mobile?1024:1536
 const rt=new T.WebGLRenderTarget(resolution,resolution,{
   minFilter:T.NearestFilter,magFilter:T.NearestFilter,
   depthTexture:new T.DepthTexture(resolution,resolution,T.UnsignedIntType)
 })
 rt.texture.generateMipmaps=false
 uniforms.lightSoft.value=rt.depthTexture
 const light=new T.OrthographicCamera(-1,1,1,-1,.1,10.1)
 light.layers.set(2)
 const depth=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
 const left=v(-.991,.618,.513).normalize(),day=v(-.906,.67,.654).normalize()
 const forward=v(),center=v(),right=v(),heading=v()
 return (focus,indoor,dim,nearActor,active)=>{
   uniforms.lightArea.value.x=0
   if(!active||!nearActor)return
   camera.getWorldDirection(forward)
   const d=clamp(.45,5.37,focus||3.3)
   const narrow=1-S(1.16,3.51,d)
   const zoom=1-S(30,54,camera.fov)
   const span=2.836-1.164*narrow-(.531+.862*(1.-narrow))*zoom
   // Camera-relative bounce from the open courtyard stays coherent when
   // the guest walks around. In the house use the direction of the window.
   right.set(-forward.z,0,forward.x).normalize()
   heading.copy(forward);heading.y=0;heading.normalize()
   const soft=new T.Vector3(0,.686,0).addScaledVector(right,-.92).addScaledVector(heading,-.682).normalize()
   direction.copy(day).lerp(soft,.567)
   direction.lerp(left,indoor).normalize()
   center.copy(camera.position).addScaledVector(forward,d)
   center.y-=.28*(1-.761*narrow)*(1-.861*zoom)
   light.left=light.bottom=-span*.5
   light.right=light.top=span*.5
   light.updateProjectionMatrix()
   light.position.copy(center).addScaledVector(direction,5.1)
   light.lookAt(center)
   light.updateMatrixWorld(true)
   matrix.multiplyMatrices(light.projectionMatrix,light.matrixWorldInverse)
   // Snap the light's origin to a texel to suppress shimmer in the cloth.
   for(let j of [12,13]){
     const old=matrix.elements[j],fixed=Math.round(old*resolution*.5)*2/resolution
     light.projectionMatrix.elements[j]+=fixed-old
     matrix.elements[j]=fixed
   }
   select(matrix)
   const prior=scene.overrideMaterial,auto=renderer.shadowMap.autoUpdate,need=renderer.shadowMap.needsUpdate
   renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
   scene.overrideMaterial=depth
   renderer.setRenderTarget(rt)
   renderer.render(scene,light)
   renderer.setRenderTarget(null)
   scene.overrideMaterial=prior;renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=need
   uniforms.lightArea.value.set(dim?.686:1.,span/resolution,1/resolution,indoor)
 }
}
function feather(find,average){
 return `
uniform sampler2D lightSoft;
uniform vec3 lightBeam;
uniform vec4 lightArea;
varying vec3 keyClip;
float sampleBlock(vec3 c,vec2 dp,float padding){
 float v=texture2D(lightSoft,c.xy+dp*lightArea.z).x;
 return (c.z-v)*10.-padding;
}
float softShadow(float nl){
 if(lightArea.x<.001||nl<-.38)return 0.;
 vec3 c=keyClip*.5+.5;
 float r=max(abs(c.x-.5),abs(c.y-.5));
 if(r>.495||c.z<.02||c.z>.98)return 0.;
 float edge=1.-smoothstep(.34,.495,r);
 float texel=lightArea.y;
 float grazing=1.-clamp(nl,0.,1.);
 float pad=texel*(.794+3.66*grazing*grazing+.56*grazing);
 float blocked=0.,size=0.;
 ${taps(find,true)}
 if(blocked<.003)return 0.;
 float reach=clamp(1.33+.228*size/max(1.,blocked)/texel,.84,13.);
 float shade=0.;
 ${taps(average,false)}
 return shade*(edge/${average}.)*smoothstep(-.362,.336,nl)*lightArea.x;
}
`
}
const contrast=`
 vec3 keyL=normalize(mat3(viewMatrix)*lightBeam);
 float keyNDL=dot(KEY_NORMAL,keyL);
 float keyOccluded=softShadow(keyNDL);
 float keyDiffuse01=clamp(.115+.787*keyNDL,0.,1.);

 vec3 cool=mix(vec3(.723,.785,.832),vec3(1.,.984,.963),smoothstep(-.344,.713,keyNDL));
 outgoingLight*=mix(vec3(1.),cool,lightArea.x);
 outgoingLight*=1.-keyOccluded*SHADOW_COLOR;
 vec3 boxLight=mix(vec3(.162,.17,.174),vec3(.195,.183,.163),lightArea.w);
 outgoingLight+=boxLight*diffuseColor.rgb*lightArea.x*keyDiffuse01*(1.-keyOccluded);
 // The pool of daylight beyond the eaves is a large soft source. A
 // narrower backlight breaks up the contour of a cheek, braid or fold.
 vec3 actorV=normalize(vViewPosition);
 vec3 actorN=normalize(KEY_NORMAL_2);
 vec3 sheet=normalize(mix(keyL,vec3(-.782,.488,.371),.326));
 vec3 edgeKey=normalize(vec3(.78,.381,-.537));
 float windowKey=smoothstep(-.16,1.,dot(sheet,actorN));
 float reverseKey=max(0.,dot(edgeKey,actorN));
 float lobe=pow(clamp(dot(actorN,normalize(sheet+actorV)),.0001,1.),24.);
 float rollOff=1.-smoothstep(4.61,11.42,length(vViewPosition));
 float fresEdge=1.-clamp(dot(actorV,actorN),0.,1.);
 float bounce=clamp(fresEdge*1.2+.056,.0,1.);
 float sculpt=lightArea.x*(.82+.18*rollOff);
 vec3 lowFill=mix(vec3(.804,.846,.902),vec3(.926,.871,.866),lightArea.w);
 vec3 highFill=vec3(1.189,1.138,1.094);
 vec3 edgeHue=mix(vec3(1.,.758,.477),vec3(1.,.611,.268),lightArea.w);
 vec3 lightRatio=mix(lowFill,highFill,windowKey);
 vec3 skim=edgeHue*reverseKey*reverseKey*bounce;
 vec3 transmission=skim*(.18+.82*sqrt(clamp(diffuseColor.rgb,vec3(0.),vec3(1.))));
 outgoingLight=mix(outgoingLight,outgoingLight*lightRatio+transmission*EDGE_GAIN+vec3(.98,.842,.674)*lobe*FACE_GAIN*(1.-.762*keyOccluded),sculpt);
`
// Unroll the sample positions on the CPU. No per-fragment rotation
// or square root is needed for a stationary, texel-aligned pattern.
function taps(count,find){
 let code=''
 for(let i=0;i<count;i++){
   const a=i*2.39996+(find?0:.718)
   const radius=find?.643+6.146*i/(count-1):Math.sqrt((i+.122)/count)
   const offsets=[Math.cos(a)*radius,Math.sin(a)*radius].map(k=>k.toFixed(7))
   code+='{float z=sampleBlock(c,vec2('+offsets+')'+(find?'':'*reach')+',pad);'
   code+=find?'float o=smoothstep(.0007,.0058,z);blocked+=o;size+=o*clamp(z,.0,.124);':'shade+=smoothstep(-texel*.25,texel*1.31,z);'
   code+='}\n'
 }
 return code
}
const portraitShadow=feather(6,12),stageShadow=feather(3,5)
// Finite point lights have no influence outside their measured radius.
// Skip the full GGX and subsurface lobes for every unlit point instead
// of evaluating them and multiplying the result by a zero light colour.
const nearby=T.ShaderChunk.lights_fragment_begin.replace(
 'getPointLightInfo( pointLight, geometryPosition, directLight );',
 `{ vec3 toBulb=pointLight.position-geometryPosition;
  if((pointLight.distance==0.||dot(toBulb,toBulb)<pointLight.distance*pointLight.distance)&&any(greaterThan(pointLight.color,vec3(0.)))){
    getPointLightInfo( pointLight, geometryPosition, directLight );`
).replace('reflectedLight );','reflectedLight );\n  }}')

export function receiveLight(shader,face,distant){
 Object.assign(shader.uniforms,uniforms)
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',nearby)
 shader.vertexShader='uniform mat4 lightBox; varying vec3 keyClip;\n'+shader.vertexShader
   .replace('#include <project_vertex>',`
     keyClip=(lightBox*modelMatrix*vec4(transformed,1.)).xyz;
     #include <project_vertex>
   `)
 shader.fragmentShader=(distant?stageShadow:portraitShadow)+'\n'+shader.fragmentShader
   .replace('#include <opaque_fragment>',contrast
       .replace('KEY_NORMAL',face?'baseSkinNormal':'normal')
       .replace('KEY_NORMAL_2',face?'mix(baseSkinNormal,normal,.44)':'normal')
       .replace('EDGE_GAIN',face?'1.039':'.394')
       .replace('FACE_GAIN',face?'.0283':'.0021')
       .replace('SHADOW_COLOR',face?'vec3(.333,.397,.452)':'vec3(.497,.524,.554)')+
       '\n#include <opaque_fragment>')
}

