// Sample a conservative swept envelope of the real punt at and above
// the waterline. Tests use full instance lists, not just the camera frustum.
const {run}=require('./room.cjs'),assert=require('node:assert/strict')
run(async(p,snap,log)=>{
 const results=await p.evaluate(()=>{
  const {T,creek}=inspectRenderer()
  const {navigation,shallow,transforms,hull,pool,sourceBank,crossSection,advance,inlet,onInlet}=channelAtlas()
  const v=()=>new T.Vector3()
  const {cos,sin,PI,abs,min,max}=Math
  function collect(wet,first=false){
    const coverage=new Set(),samples=new Map(),local=new T.Matrix4(),mat=new T.Matrix4()
    let inserted=0
    creek.traverseVisible(obj=>{
      if(!obj.isMesh||obj===pool)return
      let parent=obj,label=obj.userData.read||obj.material.name
      for(;parent;parent=parent.parent){
         if(parent===hull||parent.name==='溪回山合'||parent.userData.read==='grass')return
         if(parent.userData.read==='mark')label='stump'
         if(parent===sourceBank)label='source'
         if(parent.name==='迷津 · 双汊'){
            if(!label||label==='winter reeds')return
         }
      }
      if(first&&obj.userData.read==='token')return
      if(first&&obj.parent===inlet.valley){
        if(!label)label='wood'
        if(obj.material.customProgramCacheKey()==='Wuling, moss and quartz')label='crag'
        if(label==='slate')label=obj.name||'reed'
      }
      if(!label||!obj.geometry.index)return
      coverage.add(label)
      const {index,attributes,drawRange}=obj.geometry
      const pos=attributes.position,n=pos.count
      const rest=transforms(obj),count=rest?rest.length/16:1
      if(obj.userData.read==='peach'&&obj.isInstancedMesh&&n>2e4)return
      const a=v(),b=v(),c=v()
      const keep=(x,y,z)=>{
        if(abs(x)>23||y<.158||y>1.016||z>(first?82.31:45.65)||z<(wet?-38.34:-3.82))return
        const k=Math.floor(z*2)
        if(!samples.has(k))samples.set(k,[])
        samples.get(k).push({x,y,z,label})
        inserted++
      }
      const edge=(a,b)=>{
        if(a.y>1.016&&b.y>1.016||a.y<.158&&b.y<.158)return
        const u=b.x-a.x,w=b.z-a.z,h=b.y-a.y
        let n=Math.ceil(Math.hypot(u,w,h)/.061)
        for(let j=1;j<n;j++)keep(a.x+u*j/n,a.y+h*j/n,a.z+w*j/n)
      }
      for(let inst=0;inst<count;inst++){
        mat.copy(obj.matrixWorld)
        if(rest){
          if(first&&!onInlet(obj.userData.read,rest,inst))continue
          if(wet&&obj.userData.read==='shoreRock'&&rest[inst*16+14]<-5)continue
          mat.multiply(local.fromArray(rest,inst*16))
          if(mat.elements[14]<-5||mat.elements[14]>51)continue
        }
        let stop=first?index.count:min(index.count,drawRange.start+drawRange.count)
        for(let i=first?0:drawRange.start;i<stop;i+=3){
          a.fromBufferAttribute(pos,index.getX(i)).applyMatrix4(mat)
          b.fromBufferAttribute(pos,index.getX(i+1)).applyMatrix4(mat)
          c.fromBufferAttribute(pos,index.getX(i+2)).applyMatrix4(mat)
          if(min(a.y,b.y,c.y)>1.016||max(a.y,b.y,c.y)<.158)continue
          if(min(a.z,b.z,c.z)>(first?82.4:46)||max(a.z,b.z,c.z)<(wet?-39:-4))continue
          keep(a.x,a.y,a.z);keep(b.x,b.y,b.z);keep(c.x,c.y,c.z)
          edge(a,b);edge(b,c);edge(c,a)
        }
      }
    })
    for(let group of [...(first?['crag','wood']:['stump']),'shoreRock','bank',...(wet?['silt','rainStone','willow','driftwood']:['source'])]){
        if(!coverage.has(group))throw Error('missing solids '+group)
    }
    return {samples,inserted}
  }
  function test(sea,mode){
    const first=mode==='dawn',wet=!first&&mode<2&&mode!==0,arm=wet?mode:0
    const {samples,inserted}=sea
    const end=wet?shallow(arm):0
    const start=first?-advance(0,-1000):-42
    const length=Math.ceil((end-start)/.061)
    let least={gap:10},coast={},clashes=0,counts=0,points=0
    for(let step=0;step<=length;step++){
      const q=start+(end-start)*step/length
      const {X,rot,limit}=first?crossSection(-q):navigation(q,q<=2.173?0:arm,wet)
      const angle=rot+(mode===2?PI:0)
      const ca=cos(angle),sa=sin(angle)
      const k=Math.floor(-q*2)
      let worst=10,source
      for(let i=k-7;i<=k+7;i++){
        const row=samples.get(i)
        if(!row)continue
        for(const o of row){
          let xx=o.x-X,zz=o.z+q
          if(abs(xx)>limit+3.49)continue
          const side=Math.sign(xx*ca-zz*sa)
          const dx=xx-Math.sign(ca)*side*limit
          const z=dx*sa+zz*ca
          if(abs(z)>3.227)continue
          const x=dx*ca-zz*sa
          const bow=min(1,abs(z)/3.146)
          if(o.y>.685+bow**2.91*(z<0?.332:.176))continue
          const gap=side*x-(.875-(z<0?.743:.514)*bow**2.304)
          if(gap<worst){
            worst=gap
            source=o
          }
          points++
        }
      }
      if(worst<least.gap)least={gap:+worst.toFixed(4),q:+q.toFixed(3),...source}
      if(worst<.019){
         clashes++
         const k=source.label+' '+Math.floor(q/2)*2
         coast[k]=Math.round(min(coast[k]??10,worst*100))
      }
      counts++
    }
    return {mode,inserted,counts,points,clashes,least,coast}
  }
  gotoLesson(0);take(.031)
  const dawn=test(collect(false,true),'dawn')
  if(window.singleDawn)return [dawn]
  gotoLesson(16);take(.031)
  const regular=collect(false)
  const a=[dawn,test(regular,0),test(regular,2)]
  gotoLesson(18);take(.03);document.getElementById('next').click();take(.03)
  const rain=collect(true)
  return a.concat(test(rain,-1),test(rain,1))
 })
 for(let r of results)log('route',JSON.stringify(r))
 assert(results.every(r=>r.inserted>100&&r.points>1000&&!r.clashes))
},{width:690,height:425,init:process.env.ONLY_MIST?()=>window.singleDawn=true:undefined})

