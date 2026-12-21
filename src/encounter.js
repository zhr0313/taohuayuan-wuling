import {T,v,min,max,clamp,S} from './kit.js'

// The notes point back to an actual phrase. Professions, props and gestures
// are staging choices. They do not add dialogue to Tao Yuanming's text.
const passages=[
 [10,'问所从来','村老在问渔人从哪里来。'],
 [9,'男女衣着，悉如外人','“悉”是都。村里人的穿戴和桃源外的人一样。'],
 [10,'具答之','这三字写的是渔人详细回答村民。'],
 [11,'便要还家','“要”读 yāo。村民请渔人到家里做客。'],
 [14,'皆叹惋','听完渔人的讲述，人们都感叹惋惜。'],
 [17,'诣太守','“诣”读 yì，意思是拜访。'],
 [18,'即遣人随其往','“遣”是派遣。太守派人跟着渔人寻找桃源。'],
 [18,'寻向所志','“向”指先前，“所志”指留下的标记。'],
 [19,'欣然规往','听说桃源的事，他高兴地计划前往。'],
 [18,'寻向所志','这里的“寻”是寻找。'],
 [18,'遂迷，不复得路','循着标记再找，怎么就迷了路？'],
 [9,'垂髫','“髫”读 tiáo。古时小孩垂着头发，因此用它代指孩子。'],
 [9,'并怡然自乐','老人和孩子都安适快乐。“并”是都。'],
 [7,'桑竹之属','“属”指一类。桑树、竹子都长在村边。'],
 [9,'其中往来种作','人们在田间来来往往，耕种劳作。'],
 [7,'有良田、美池','跟着田埂走，在青山间找一找田地和池塘。'],
 [2,'落英缤纷','回想一下，渔人沿溪而来，见到怎样的桃林？'],
 [8,'阡陌交通','“交通”写的是田间小路交错相通。'],
 [9,'黄发','这里代指老人。和“垂髫”放在一起，写出村里老少的生活。']
]
export function annotation(id,scene,dog){
 if(dog!=null)return [8,'鸡犬相闻','相邻的人家，彼此能听到鸡鸣狗叫。']
 if(id===0&&scene===15)return [15,'不足为外人道也','村民告别时，为什么要说这句话？']
 if(id===0&&scene>=11&&scene<=14)return [12,'率妻子邑人','“妻子”在这里指妻子和儿女。']
 return passages[id]
}
const pointer=new T.Vector2(),probe=new T.Raycaster(),low=v(),high=v()
// A real surface hit wins. A small central capsule also lets a finger pick a
// child's face. Ignore transparent floor contact and any hit behind a wall.
export function pick(camera,actors,animals,rooms,x,y,coarse=false){
 pointer.set(2*x/innerWidth-1,1-2*y/innerHeight)
 camera.updateMatrixWorld(true)
 probe.setFromCamera(pointer,camera)
 probe.near=.08;probe.far=6.05
 let best=6.05,score=99,hit=null
 const candidates=actors.concat(animals)
 for(let a of candidates){
  if(!a.root.visible||a.role&&!a.avatar?.rig.visible)continue
  const animal=!a.role
  const scale=a.size||1
  const h=animal?(a.tail?.735:.414):scale*(a.avatar.hip.y+.63)
  low.copy(a.root.position);high.copy(low);low.y+=animal?.114:.261*scale;high.y+=h
  const offset=probe.ray.distanceSqToSegment(low,high)
  const radius=animal?a.tail?.77:.44:.642*scale+.127
  if(offset>radius*radius)continue
  const fallback=low.distanceTo(camera.position)
  let distance=Infinity
  const meshes=[]
  a.root.traverseVisible(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o)})
  const intersections=probe.intersectObjects(meshes,false)
  let bonus=0
  if(intersections.length)distance=intersections[0].distance
  else{
   let hitRadius=(animal?(a.tail?.153:.085):.126*scale)+(coarse?.036:.009)*fallback
   if(offset>hitRadius*hitRadius)continue
   distance=fallback;bonus=2.9
  }
  if(distance<6.05&&distance+bonus<score){best=distance;score=distance+bonus;hit=a}
 }
 if(!hit)return null
 probe.far=best-.018
 for(const house of rooms){
   if(!house.base.visible||house.base.position.distanceTo(camera.position)>12)continue
   const hits=probe.intersectObject(house.base,true)
   if(hits.some(x=>!x.object.material.transparent))return null
 }
 return hit
}
export function replyGesture(a,clock,dist){
 if(!Number.isFinite(a.calledAt))return 0
 const age=clock-a.calledAt
 const last=a.talkUntil-a.calledAt
 if(!a.role)return S(.014,a.tail?.351:.322,age)*(1-S(last-.669,last,age))*(1-S(5.12,6.96,dist))
 return S(.13,.996,age)*(1-S(last-.845,last,age))*(1-S(5.5,7.25,dist))
}
