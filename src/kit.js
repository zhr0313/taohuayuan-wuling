import * as T from 'three'
import {unzlibSync} from 'three/examples/jsm/libs/fflate.module.js'
import catalog from './faces.json'
export {T,catalog}
export const {cos,sin,min,max,PI,abs,pow,exp,sqrt}=Math,TAU=2*PI,v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),K=c=>new T.Color(c),clamp=(a,b,x)=>max(a,min(b,x)),sat=x=>clamp(0,1,x),lerp=(a,b,u)=>a+(b-a)*u,G=(x,w)=>exp(-x*x/(w*w)),S=(a,b,x)=>{let k=sat((x-a)/(b-a));return k*k*(3-2*k)}
export function rand(seed){return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}}
export const add=(p,o,x=0,y=0,z=0)=>{p.add(o);o.position.set(x,y,z);return o}
export const group=(p,...q)=>add(p,new T.Group,...q),mesh=(p,g,m,...q)=>{let o=add(p,new T.Mesh(g,m),...q);o.receiveShadow=true;return o}
export function decode(key){
 let str=window.payload[key];delete window.payload[key]
 if(typeof Uint8Array.fromBase64==='function')return unzlibSync(Uint8Array.fromBase64(str))
 let a=atob(str),out=new Uint8Array(a.length)
 for(let i=0;i<a.length;i++)out[i]=a.charCodeAt(i)
 return unzlibSync(out)
}
let raw
export const maps={}
export function loadShapes(buffer){raw=buffer}
export async function loadCast(){
 if(raw)return
 raw=decode('heads')
 await Promise.all(['young','old','spring','autumn'].map(async name=>{
  const t=await new T.TextureLoader().loadAsync('data:image/jpeg;base64,'+window.payload[name])
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;maps[name]=t
  delete window.payload[name]
 }))
}
export function scanned(id){
 const [at,size]=catalog.index.SSPalm,k=at+size
 return !!(raw&&raw.length>=k+4&&(raw[k+(id>>3)]&(1<<(id&7))))
}
// Heights and 2 mm samples of the actual surface under the hair ribbons.
export function hairGuide(id){
 const [at,size]=catalog.index.SSPalm,k=at+size+4,n=320*52
 if(!scanned(id)||raw.length<k+id*n*2)return null
 return new Int16Array(raw.buffer,raw.byteOffset+k+(id-1)*n*2,n)
}
export function field(name){
 const [start,n,fmt]=catalog.index[name],type=fmt==='<i2'?Int16Array:fmt==='<u2'?Uint16Array:Uint8Array
 return new type(raw.buffer,raw.byteOffset+start,n)
}
export const attr=(a,n=3)=>new T.BufferAttribute(a,n),posAttr=a=>attr(Float32Array.from(a,x=>x/125000))
export const skinGeo=(type,pos,ao)=>{
 let g=new T.BufferGeometry()
 g.setAttribute('position',posAttr(field(pos)))
 g.setAttribute('uv',new T.BufferAttribute(field(type+'Uv'),2,true))
 g.setAttribute('color',attr(new Float32Array(field(ao).length*3)))
 const col=g.attributes.color.array,A=field(ao)
 for(let i=0;i<A.length;i++){let n=A[i]/255;col[3*i]=.16+.84*n;col[3*i+1]=n;col[3*i+2]=n}
 g.setIndex(attr(field(type+'F'),1));g.computeVertexNormals()
 return g
}
export function style(name,params,uniforms={},vertex='',fragment='',extras='',light=''){
 const mat=new T.MeshStandardMaterial(params)
 mat.customProgramCacheKey=()=>name
 mat.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,uniforms)
  sh.vertexShader='varying vec3 vRest;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;'+vertex+'\n')
  sh.fragmentShader='varying vec3 vRest;\n'+extras+'\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+fragment+'\n').replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
 }
 return mat
}
// For accessories: append surfaces to one draw batch.
export class Shapes {
 constructor(){this.xyz=[];this.rgb=[];this.idx=[];this.uv=[]}
 grid(n,m,fn,col,flip=false,cut=false){
  let start=this.xyz.length/3,base=typeof col==='number'?K(col):col
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   let u=i/n,w=j/m,r=fn(u,w,i,j),p=r.isVector3?r:r[0],raw=r.isVector3?base:(r[1]??base),c=typeof raw==="number"?K(raw):raw,s=r.isVector3?1:(r[2]??1)
   this.xyz.push(p.x,p.y,p.z);this.rgb.push(c.r*s,c.g*s,c.b*s)
   this.uv.push(u,w)
   if(i<n&&j<m&&!(cut&&cut(u,w))){
    let k=start+i+j*(n+1),b=k+n+1
    if(flip)this.idx.push(k,b,k+1,k+1,b,b+1)
    else this.idx.push(k,k+1,b,k+1,b+1,b)
   }
  }
  return this
 }
 ball(center,scale,col,n=22,m=14,rot=null){
  return this.grid(n,m,(u,w)=>{
   let a=u*TAU,b=(w-.5)*PI,p=v(sin(a)*cos(b)*scale[0],sin(b)*scale[1],cos(a)*cos(b)*scale[2])
   if(rot)p.applyEuler(rot)
   return p.add(center)
  },col)
 }
 tube(path,radius,col,n=8,m=12,axis=null){
  let samples=typeof path==='function'?Array.from({length:m+1},(_,i)=>path(i/m)):path
  m=samples.length-1
  let basis=[],ref=axis||v(0,1,0)
  for(let j=0;j<=m;j++){
   let t=samples[min(m,j+1)].clone().sub(samples[max(0,j-1)]).normalize()
   if(abs(ref.dot(t))>.97)ref=abs(t.z)<.93?v(0,0,1):v(1,0,0)
   let x=ref.clone().cross(t).normalize(),y=t.clone().cross(x)
   basis.push([x,y]);ref=y
  }
  return this.grid(n,m,(u,w,i,j)=>{
   let r=typeof radius==='function'?radius(w):radius,a=TAU*u
   return samples[j].clone().addScaledVector(basis[j][0],cos(a)*r).addScaledVector(basis[j][1],sin(a)*r)
  },col)
 }
 geometry(){
  let geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  geo.setIndex(this.idx);geo.computeVertexNormals();return geo
 }
 bake(parent,mat=paint){return mesh(parent,this.geometry(),mat)}
}
export const paint=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.72})
export const organic=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.92})
export function fabricMap(){
 const size=256,buf=new Uint8Array(size*size*4),r=rand(77),warp=Array.from({length:size},()=>r(-.095,.095)),weft=Array.from({length:size},()=>r(-.098,.098))
 for(let i=0;i<size*size;i++){
  let x=i%size,y=i>>8,a=sin(x*PI*.5),b=sin(y*PI*.5),q=.5+warp[x]+weft[y]+r(-.05,.05)+.136*(a*b)
  buf[i*4]=255*q;buf[i*4+1]=r(0,255);buf[i*4+2]=255*(.5+.5*sin((x+y)*.7854));buf[i*4+3]=255
 }
 const t=new T.DataTexture(buf,size,size)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipMapLinearFilter;t.needsUpdate=true
 return t
}
export const yarn=fabricMap()
import {textileDeclarations,threadColor,grainNormal,textileLight} from './loom.js'
export const textile=style('homespun',{color:0xffffff,vertexColors:true,roughness:.826,side:T.DoubleSide},{yarn:{value:yarn}},'loom=uv;',threadColor,textileDeclarations,textileLight)
const baseCompile=textile.onBeforeCompile
textile.onBeforeCompile=sh=>{
 baseCompile(sh);sh.vertexShader='varying vec2 loom;\n'+sh.vertexShader
 sh.fragmentShader=sh.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+grainNormal)
}
