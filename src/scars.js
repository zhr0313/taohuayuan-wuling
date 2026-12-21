import {T,v,Shapes,S,sin,cos,PI,min,max,clamp,abs,lerp,style} from './kit.js'

// Coordinates describe the bark, not the screen. The same relief can be
// examined on the outward and return trips from any angle or viewport.
export const signs=[
  [[[-.84,.55],[-.47,-.11],[-.126,.224],[.218,-.633],[.821,.484]]],
  [[[-.843,-.369],[-.441,-.114],[.052,-.39],[.473,-.124],[.814,-.321]],
   [[-.852,.258],[-.455,.519],[.039,.245],[.468,.477],[.823,.269]]],
  [[[-.765,-.126],[-.16,-.184],[.739,-.224]],
   [[.044,-.871],[.033,-.335],[-.015,.857]],
   [[-.021,-.165],[-.278,.159],[-.501,.362],[-.821,.554]],
   [[.08,-.149],[.367,.187],[.573,.358],[.806,.501]]]
]
export const carvings=['山','水','木']
export const landingSites=[[6.04,7.281],[17.15,18.23],[31.07,32.634]]
const span=.927,half=.214,at=1.263
function relief(edge,lines){
  const tool=new Shapes()
  let length=0
  for(let line of lines){
    if(line.length<2)continue
    const corners=[0]
    for(let j=1;j<line.length;j++)corners.push(corners.at(-1)+Math.hypot(line[j][0]-line[j-1][0],line[j][1]-line[j-1][1]))
    const run=corners.at(-1)
    if(run<.044)continue
    let count=min(166,max(line.length*2,Math.ceil(run*25)))
    const get=f=>{
      const d=clamp(0,1,f)*run
      let k=0
      while(k<line.length-2&&corners[k+1]<d)k++
      const part=(d-corners[k])/max(.0001,corners[k+1]-corners[k])
      return [lerp(line[k][0],line[k+1][0],part),lerp(line[k][1],line[k+1][1],part)]
    }
    const tones=[0x4c2d1b,0x4f2c19,0xad6b39,0xd89a61,0xebb97c,0xe5ad70,0x74411e]
    tool.grid(6,count,(w,u,i,j)=>{
       const [x,y]=get(u),[a,b]=get(u-1/count),[l,h]=get(u+1/count)
       const width=.052*(1+.053*sin(u*118+4.3)+.133*cos(37*u+3*length))*(.175+.825*S(0,.113,min(1-u,u)*run))
       const off=width*(2*w-1)/max(.001,Math.hypot(l-a,h-b))
       const angle=span*(x+(b-h)*off)
       const cut=at-half*(y+(l-a)*off+.013*cos(49*u))
       const contour=.0036+.0029*abs(2*w-1)+.00031*cos(PI*w)+.00083*length
       return [edge(angle,cut,contour),tones[i],.912+.135*sin(j*.611)+.099*cos(j*2.471+i*.729)]
    },0xe0ad67)
    length+=1
  }
  return tool.geometry()
}
export function sculpt(set,noise){
  const ray=new T.Raycaster(),ndc=new T.Vector2()
  const mat=style('sapwood',{side:T.DoubleSide,roughness:.969,vertexColors:true,emissive:0x100804},{barkSample:{value:noise}},'',`
    vec2 grain=vec2(vRest.x*4.1+vRest.z*3.222,vRest.y*.656+vRest.x*.228);
    float vein=texture2D(barkSample,grain).r;
    float gouge=texture2D(barkSample,grain*3.201+vec2(.081*vein)).r;
    float curls=.07*sin(grain.x*421.+vein*4.131);
    diffuseColor.rgb*=.673+vein*.303+gouge*.322+curls;
  `,'uniform sampler2D barkSample;')
  const get=(i,side)=>set.find(o=>o.index===i&&o.side===side)
  const change=(node,lines)=>{
    if(!node)return
    if(node.lines===lines)return
    const prev=node.scar
    if(prev){node.snag.remove(prev);prev.geometry.dispose()}
    node.lines=lines;node.scar=null
    if(!lines?.length)return
    const shape=relief(node.edge,lines)
    if(!shape.index.count){shape.dispose();return}
    const o=new T.Mesh(shape,mat)
    node.snag.add(o);node.scar=o
    o.userData.read='mark';o.receiveShadow=true
    node.count=shape.index.count
  }
  function project(cam,x,y){
     cam.updateMatrixWorld(true)
     ndc.set(2*x/innerWidth-1,1-2*y/innerHeight)
     ray.setFromCamera(ndc,cam)
  }
  function hit(cam,x,y,index,coarse){
     if(index<0||index>2)return
     project(cam,x,y)
     let seen=null,least=1e7
     for(let node of set){
       if(index!==node.index)continue
       const p=node.snag.position.clone()
       p.y+=1.224
       const range=p.distanceTo(cam.position)
       if(range>21.94)continue
       const dy=coarse?.7:.683
       const d=ray.ray.distanceSqToSegment(p.clone().add(v(0,dy,0)),p.clone().add(v(0,-dy,0)))
       const width=.259+range*(coarse?.039:.014)
       if(d<width*width&&d<least){seen=node;least=d}
     }
     return seen
  }
  function point(cam,x,y,node){
     if(!node)return
     project(cam,x,y)
     node.snag.updateMatrixWorld(true)
     const first=ray.intersectObject(node.oak,false)[0]
     if(!first)return
     const pt=node.snag.worldToLocal(first.point)
     const center=node.center(pt.y)
     const u=Math.atan2(pt.x-center.x,pt.z-center.z)/span,w=(at-pt.y)/half
     if(abs(w)>1.36||abs(u)>1.31)return
     return [clamp(-1.12,1.12,u),clamp(-1.13,1.13,w)]
  }
  function projected(cam,node,coord=[0,0]){
    let p=node.edge(span*coord[0],at-half*coord[1],.017).applyMatrix4(node.snag.matrixWorld)
    p.project(cam)
    return [innerWidth*(p.x+1)/2,innerHeight*(1-p.y)/2,p.z]
  }
  function update(chapter,saved,pending){
     const shown=chapter===16||chapter===18
     for(let node of set){
       const {index,side,snag}=node
       snag.visible=shown
       if(!shown)continue
       const current=pending?.index===index&&side===pending.side
       const mark=saved[index]
       const lines=current?pending.lines:side===mark?.side?mark.lines:null
       change(node,lines)
       if(!node.scar)continue
       const amount=current?pending.amount:1
       const count=36*Math.ceil(node.count*amount/36)
       node.scar.geometry.setDrawRange(0,min(node.count,count))
       node.scar.visible=amount>0
     }
  }
  return {get,set,projected,hit,point,update}
}
