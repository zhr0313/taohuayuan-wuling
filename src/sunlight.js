import {nearLight} from './keylight.js'
import {T,v,clamp,S,exp} from './kit.js'
// A second, short-range depth map keeps the animated cast in contact with the
// riverbank, individual wooden planks and the floor of each house. Only layer 2
// participates in this pass. The landscape's wider shadow map remains cached.
export function movingShade(renderer,camera,fx) {
 // Depth-only pass. Reuse the character transforms published by updateVisible
 // without visiting every roof, field and branch twice per frame. The draw
 // list borrows visible roots only, leaving their parent and pose intact.
 const scene=new T.Scene()
 scene.matrixWorldAutoUpdate=false
 const bounds=new T.Sphere(),frustum=new T.Frustum(),casters=[]
 function select(project){
    frustum.setFromProjectionMatrix(project)
    scene.children.length=0
    for(let a of casters){
       bounds.center.copy(a.root.position)
       bounds.center.y+=a.avatar?.89*a.size:a.tail?.38:.236
       bounds.radius=a.avatar?1.54*Math.max(.78,a.size):a.tail?.854:.583
       if(frustum.intersectsSphere(bounds))scene.children.push(a.root)
    }
 }
 const renderClose=nearLight(renderer,scene,camera,matchMedia('(pointer:coarse)').matches,select)
 const size=1024
 const target=new T.WebGLRenderTarget(size,size,{
  minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthTexture:new T.DepthTexture(size,size,T.UnsignedIntType)
 })
 const lightView=new T.OrthographicCamera(-6.5,6.5,6.5,-6.5,.1,34)
 lightView.layers.set(2)
 const depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const matrix=new T.Matrix4()
 const forward=v(),center=v(),dayDir=v(-.46,.91,-.83).normalize(),houseDir=v(.06,1,-.18).normalize()
 const U=fx.uniforms
 Object.assign(U,{movingDepth:{value:target.depthTexture},lightFromClip:{value:matrix},movingStrength:{value:0},portrait:{value:0},subjectWeight:{value:0}})
 let priorFocus=0,previous=null
 return function draw(actors,animals,indoor,dim,dt,active=true,portraitRange=0){
  camera.updateMatrixWorld(true)
  camera.getWorldDirection(forward)
  let depthAt=0,best=0,cast=0,bestSubject=null
  casters.length=0
  if(active)for(let a of actors){
   if(!a.root.visible||!a.avatar?.rig.visible)continue
   const trace=a.root.position.clone().sub(camera.position)
   let d=trace.length()
   casters.push(a)
   if(d<11)cast++
   if(d>6.5)continue
   trace.y+=a.avatar.hip.y*a.size+.37*a.size
   const z=trace.dot(forward)
   if(z<.24)continue
   const aim=trace.add(camera.position).project(camera)
   const miss=Math.hypot(aim.x,aim.y*.589)
   const confidence=(1-S(.135,.946,miss))*S(.21,.46,z)*(1-S(4.16,6.11,z))
   if(confidence>best){best=confidence;depthAt=z;bestSubject=a}
  }
  if(active)for(let a of animals){
     if(!a.root.visible)continue
     casters.push(a)
     if(!cast&&camera.position.distanceTo(a.root.position)<8)cast++
  }
  const aim=best>.18?depthAt:0
  priorFocus=previous!==bestSubject||aim<=0||!priorFocus||Math.abs(aim-priorFocus)>1.25?aim:priorFocus+(aim-priorFocus)*(1-exp(-11*dt))
  previous=bestSubject
  U.portrait.value=portraitRange||priorFocus
  // Keep the group legible when a child cuts across the lower corner.
  // Open the lens on a deliberate centre-frame portrait. In free look
  // take a moment to open, and close promptly as the subject passes.
  const strength=portraitRange?1:S(.621,.967,best)
  const aperture=U.subjectWeight
  const speed=strength>aperture.value?5.48:13.27
  aperture.value+=(strength-aperture.value)*(dt>=.218||dt<0||!active||portraitRange?1:1-exp(-speed*dt))
  U.movingStrength.value=0
  renderClose(U.portrait.value,fx.uniforms.inside.value,dim,cast,active)
  if(!cast||!active)return
  center.copy(camera.position).addScaledVector(forward,2.55)
  center.y=camera.position.y-.99
  lightView.position.copy(center).addScaledVector(indoor?houseDir:dayDir,16.8)
  lightView.lookAt(center)
  lightView.updateMatrixWorld(true)
  matrix.multiplyMatrices(lightView.projectionMatrix,lightView.matrixWorldInverse)
  select(matrix)
  matrix.multiply(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
  U.movingStrength.value=indoor?.29:dim?.26:.59
  const base=scene.overrideMaterial,auto=renderer.shadowMap.autoUpdate,need=renderer.shadowMap.needsUpdate
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false
  scene.overrideMaterial=depth
  renderer.setRenderTarget(target)
  renderer.render(scene,lightView)
  renderer.setRenderTarget(null)
  scene.overrideMaterial=base;renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=need
 }
}
export const shadowSampler=`
uniform sampler2D movingDepth;
uniform mat4 lightFromClip;
uniform float movingStrength,portrait,subjectWeight;
float nearShade(vec2 uv,float z,float noise){
 if(movingStrength<=.001||z>13.)return 0.;
 vec4 p=lightFromClip*vec4(uv*2.-1.,texture2D(depthT,uv).x*2.-1.,1.);
 vec3 q=p.xyz/p.w*.5+.5;
 float r=max(abs(q.x-.5),abs(q.y-.5));
 if(r>.49||q.z<=0.||q.z>=1.)return .0;
 float diff=q.z-texture2D(movingDepth,q.xy).x;
 float pen=mix(1.07,3.36,smoothstep(.001,.066,diff))/1024.;
 float strength=0.;
 int count=speed>1.5?5:speed>.5?7:12;
 for(int i=0;i<12;i++){
   if(i>=count)break;
   float a=float(i)*2.399+noise*.82;
   vec2 tap=q.xy+vec2(cos(a),sin(a))*sqrt((float(i)+.23)/float(count))*pen;
   float dz=q.z-texture2D(movingDepth,tap).x;
   strength+=smoothstep(.00076,.00171,dz);
 }
 return strength*(1.-smoothstep(.36,.48,r))*movingStrength/float(count);
}
`
