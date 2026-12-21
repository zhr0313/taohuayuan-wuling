import {T} from './kit.js'

// These are excerpts, keyed to the original reading stops. A place may
// acquire a second meaning when the fisherman comes back the other way.
const notes={
 slate:['溪谷',1,'忘路之远近','溪水一弯又一弯。渔人沿溪划了多久，走了多远，连他自己也记不清了。'],
 token:['浮花',1,'缘溪行','水把花瓣送到船边，顺着它漂来的方向望一望。'],
 boat:['渔舟',0,'捕鱼为业','“为业”是把一件事当作谋生的职业。开头先交代渔人的生计。'],
 creek:['溪水',1,'缘溪行','“缘”是沿着。渔人跟着水走，渐渐忘了路有多远。'],
 grass:['芳草',2,'芳草鲜美','“鲜美”写岸边青草鲜嫩美好。试着换成今天常用的意思读一遍，还说得通吗？'],
 bank:['溪岸',2,'夹岸数百步','两岸都有桃树。想想从船上望过去，为什么会有“夹”的感觉？'],
 peach:['桃枝',2,'落英缤纷','“落英”在这里指落花。“缤纷”写出花瓣纷纷飘落的样子。'],
 source:['山口',4,'仿佛若有光','“仿佛”写看不真切。山里隐约透出的光，引渔人离船上岸。'],
 stone:['岩壁',5,'初极狭，才通人','“才”是仅仅。试着回头看看，来路窄到只能容人通过。'],
 opening:['洞口',6,'豁然开朗','回望来时的窄路。“开朗”写眼前的地方开阔、明亮。'],
 field:['田畴',7,'有良田、美池、桑竹之属','“良田”是肥沃的田地。读到“之属”，想想村外还会种些什么。'],
 pond:['池水',7,'良田、美池','“池”指池塘。把目光从远处的田地移到近处的水面，读一读这一句。'],
 bamboo:['竹林',7,'桑竹之属','“属”读 shǔ，指一类。桑树、竹子是文中举出的两种植物。'],
 roof:['村舍',7,'屋舍俨然','“舍”读 shè，指房屋。沿屋脊看过去，“俨然”写的是房屋整齐的样子。'],
 path:['田间小路',8,'阡陌交通','“阡陌”是田间小路。“交通”写的是这些小路交错相通。'],
 bridge:['溪桥',8,'阡陌交通','站在桥上，找一找两岸相通的小路。原文写了田间小路，木桥是场景中的想象。'],
 meal:['村民家',11,'便要还家','“要”读 yāo，同“邀”。村民请渔人回自己家，备好酒饭待客。'],
 table:['家宴',11,'设酒杀鸡作食','“设酒”就是摆酒。“食”在这里指饭食。村民用酒食招待初次见面的渔人。'],
 court:['郡署',17,'诣太守','“诣”读 yì，是到、拜访。想想渔人是否遵从了村民临别时的叮嘱。'],
 scholar:['书斋',19,'欣然规往','“规”是计划。“欣然”写刘子骥听说桃花源时的心情。'],
 return:['归途',16,'便扶向路','“扶”是沿着。“向”指先前，合起来就是沿着原先的路走。'],
 mark:['路标',16,'处处志之','“志”在这里是动词，意思是做标记。原文没有限定标记的样子和数目。'],
 oldmark:['旧路标',18,'寻向所志','“向”是先前，“所志”指做过的标记。对照上文“处处志之”，两个“志”有什么联系？'],
 follow:['旧溪',18,'太守即遣人随其往','“其”指渔人。“随其往”是跟随渔人前往。试着想一想，船掉头后，原先左手边的标记现在在哪一边？'],
 lost:['旧溪',18,'遂迷，不复得路','“遂”是于是、就。“不复”是再也没有。渔人曾沿着这条溪水来到桃源。'],
 ford:['渡口',20,'后遂无问津者','“津”是渡口。“问津”本指询问渡口，这里指探寻桃花源。']
}
const tags=['','shoreRock',...Object.keys(notes)]
const labels={'连山':'stone','桃梢':'peach','溪桥 · 木构':'bridge','榫钉与绳结':'bridge','桥上落英':'bridge','屋舍俨然':'roof'}
function meaning(tag,n,lost){
 if(n<2&&['bank','grass','shoreRock','stone'].includes(tag))tag='slate'
 if(n>=2&&tag==='token')tag='peach'
 if(n===16&&tag&&tag!=='mark')tag='return'
 if(n<=9&&['court','meal','table','scholar'].includes(tag))tag='roof'
 if(tag==='shoreRock')tag=n===3||n===4?'source':'bank'
 if(n===18)tag=tag==='mark'?'oldmark':tag?(lost?'lost':'follow'):''
 if(n===20&&tag)tag='ford'
 if(tag==='path'&&n<6)return
 if(tag==='mark'&&n<16)return
 if(tag==='stone'&&n>=6)tag='opening'
 return notes[tag]
}

// A tiny pick pass on an actual tap. All solid geometry, including the
// unlabelled foreground, writes depth. It also works for instanced flowers
// and leaves. The visible camera and the ordinary frame have no extra pass.
export function makeReader(gl,scene,cam,hasLost=()=>false){
 let buffer=null
 const hidden=new T.MeshBasicMaterial({visible:false}),cache=new Map()
 function replacement(o,m){
   if(!o.isMesh||!m.visible||!m.depthWrite||m.wireframe)return hidden
   let label=''
   for(let p=o;p&&!label;p=p.parent)label=p.userData?.read||labels[p.name]
   const id=Math.max(0,tags.indexOf(label))
   const map=m.alphaTest>0?m.map:null
   const key=id+'/'+(map?map.uuid+'/'+m.alphaTest:'')
   if(!cache.has(key))cache.set(key,new T.ShaderMaterial({
     uniforms:{ink:{value:id/255},mask:{value:map||null},cut:{value:map?m.alphaTest:-1}},
     side:T.DoubleSide,toneMapped:false,fog:false,
     vertexShader:`varying vec2 coords;
     void main(){
        coords=uv;
        vec3 transformed=position;
        #include <project_vertex>
     }`,
     fragmentShader:`varying vec2 coords;
     uniform float ink,cut;
     uniform sampler2D mask;
     void main(){
        if(cut>0. && texture2D(mask,coords).a<cut)discard;
        gl_FragColor=vec4(ink,0.,0.,1.);
     }`
   }))
   return cache.get(key)
 }
 function render(cx,cy,w,h,sx,sy,outer){
   if(!buffer)buffer=new T.WebGLRenderTarget(w,h,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
   buffer.setSize(w,h)
   const crop=cam.clone()
   crop.setViewOffset(innerWidth,innerHeight,cx-sx*.5,cy-sy*.5,sx,sy)
   const saved=gl.getRenderTarget(),color=gl.getClearColor(new T.Color()),alpha=gl.getClearAlpha()
   const {autoUpdate,needsUpdate}=gl.shadowMap,changed=[],masked=[]
   const out=new Uint8Array(w*h*4)
   try{
     if(outer)for(const item of scene.children){
        if(item.visible!==(item===outer)){
           masked.push([item,item.visible])
           item.visible=item===outer
        }
     }
     scene.traverseVisible(o=>{
        const m=o.material
        if(!m)return
        changed.push([o,m])
        o.material=Array.isArray(m)?m.map(k=>replacement(o,k)):replacement(o,m)
     })
     gl.shadowMap.autoUpdate=false;gl.shadowMap.needsUpdate=false
     gl.setRenderTarget(buffer);gl.setClearColor(0,0)
     gl.render(scene,crop)
     gl.readRenderTargetPixels(buffer,0,0,w,h,out)
   }finally{
     gl.setRenderTarget(saved);gl.setClearColor(color,alpha)
     gl.shadowMap.autoUpdate=autoUpdate;gl.shadowMap.needsUpdate=needsUpdate
     for(const [o,m] of changed)o.material=m
     for(const [o,shown] of masked)o.visible=shown
   }
   return out
 }
 return {
  at(x,y,coarse,n,outer){
    // The boat rocks while the curled petals drift. Their visible edge
    // can be only two pixels deep. Keep a little tolerance over the water
    // alone. The depth pass still excludes anything hidden by the bow.
    const inlet=n<2,side=inlet?(coarse?33:19):9,mid=(side-1)/2
    const width=inlet?side:(coarse?19:7),data=render(x,y,side,side,width,width,outer)
    let best=inlet?1:19,tag=0,petal=false
    const radius=coarse?15:8
    for(let j=0;j<side*side;j++){
       const id=data[j*4]
       if(!id)continue
       const score=(j%side-mid)**2+(Math.floor(j/side)-mid)**2
       if(score<best){tag=id;best=score}
       if(inlet&&tags[id]==='token'&&score<=radius*radius)petal=true
    }
    if(petal&&tags[tag]==='creek')return notes.token
    return meaning(tags[tag],n,hasLost())
  },
  check(w,h,n,outer){
    const map=render(innerWidth/2,innerHeight/2,w,h,innerWidth,innerHeight,outer),pixels=[]
    for(let y=h-1;y>=0;y--)for(let x=0;x<w;x++)pixels.push(meaning(tags[map[(y*w+x)*4]],n,hasLost())?.[0]||'')
    return pixels
  }
 }
}
