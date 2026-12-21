const {run}=require('./room.cjs')
run(async (p,snap,log)=>{
 await p.evaluate(()=>{gotoLesson(4);take(.059)})
 let [m,view]=await p.evaluate(()=>{
   const {cam,rt,gl,scene}=inspectRenderer(),V=cam.position.constructor
   const poly=scene.getObjectByName('林尽水源').children[0]
   let slots=[...scene.children.find(a=>a.children?.some(o=>o===scene.getObjectByName('林尽水源'))).children.filter(o=>o.userData.read==='shoreRock'),poly,poly.parent.children[1]]
   const q=cam.position.clone(),r=cam.position.clone(),s=cam.position.clone(),M=cam.matrixWorld.clone(),m=cam.matrixWorld.clone(),pts=[]
   const grid=[]
   for(let o of slots){
      const G=o.geometry,A=G.attributes.position,I=G.index
      for(let j=0;j<(o.count||1);j++){
        if(o.isInstancedMesh){o.getMatrixAt(j,M);m.multiplyMatrices(o.matrixWorld,M)}else m.copy(o.matrixWorld)
        if(m.elements[14]>-3&&o.isInstancedMesh)continue
        const P=[]
        for(let i=0;i<A.count;i++){
           q.fromBufferAttribute(A,i).applyMatrix4(m)
           r.copy(q).project(cam)
           P.push([(r.x+1)*781,(1-r.y)*480,...q.toArray(),r.z])
        }
        for(let i=0;i<I.count;i+=3){
          const a=P[I.getX(i)],b=P[I.getX(i+1)],c=P[I.getX(i+2)]
          if(Math.max(a[5],b[5],c[5])>1)continue
          if(Math.min(a[0],b[0],c[0])>927||Math.max(a[0],b[0],c[0])<721||Math.min(a[1],b[1],c[1])>550||Math.max(a[1],b[1],c[1])<260)continue
          const name=o.userData.read==='shoreRock'?'R'+j:o!==poly?'S':i<87*84*6?'F':i<(87*84+245*60)*6?'G':'W'
          grid.push([name,a,b,c,i])
        }
      }
   }
   for(let X=784;X<888;X+=6){
     let cols=[]
     for(let Y=314;Y<444;Y+=8){
       let best=40,tag=''
       for(let [name,a,b,c,i] of grid){
          const ix=b[0]-a[0],iy=b[1]-a[1],jx=c[0]-a[0],jy=c[1]-a[1],det=ix*jy-iy*jx
          const u=((X-a[0])*jy-(Y-a[1])*jx)/det,v=((Y-a[1])*ix-(X-a[0])*iy)/det
          if(!(u>=0&&v>=0&&u+v<=1))continue
          const z=-(a[4]*(1-u-v)+b[4]*u+c[4]*v)
          if(z<best){best=z;tag=name}
       }
       cols.push([tag,best])
     }
     pts.push([X,cols])
   }
   return [pts,slots.map(o=>[o.id,o.userData,o.geometry.index.count])]
 })
 log(view)
 for(let [x,points] of m)log(x,points.map(([n,d])=>(n+'_'+d.toFixed(1)).padStart(7)).join(' '))
},{width:1562,height:960})
