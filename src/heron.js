import {T,v,K,Shapes,group,mesh,style,rand,cos,sin,max,min,S,G,PI,TAU,lerp} from './kit.js'

// A compact neck in flight, trailing tarsi and feet, two wing joints and
// overlapping primaries. Coordinates are metres. The bird faces local -Z.
export function egrets(root){
 const plumage=style('egret',{vertexColors:true,roughness:.876,side:T.DoubleSide},
    {},'','','',`
    float side=clamp(.5+.5*dot(normal,normalize(mat3(viewMatrix)*vec3(-.31,.741,-.613))),.019,1.);
    outgoingLight+=diffuseColor.rgb*vec3(1.,.886,.741)*(.092+.17*(1.-side));
    outgoingLight*=.276+.717*side;`)
 const white=K(0xfff9e7),pale=K(0xd9ded6),slate=K(0x515754)
 const g=new Shapes()
 g.ball(v(0,.006,.024),[.073,.091,.205],pale,22,12)
 g.ball(v(0,.042,.018),[.073,.071,.162],white,18,10)
 let neck=new T.CatmullRomCurve3([v(0,.008,-.057),v(0,-.011,-.166),v(0,.042,-.183),v(0,.112,-.152),v(0,.153,-.176),v(0,.165,-.254)])
 g.tube(t=>neck.getPoint(t),t=>.046-.0243*t,white,10,21)
 g.ball(v(0,.166,-.237),[.037,.036,.065],white,14,9)
 g.tube([v(0,.164,-.264),v(0,.162,-.329),v(0,.147,-.423)],t=>.0131*(1.-.972*t),0xb59748,6,2)
 for(let q of [-1,1]){
    g.ball(v(q*.033,.172,-.252),[.0043,.0044,.005],0x252823,7,5)
    g.tube([v(.022*q,.001,.117),v(.029*q,-.037,.293),v(.021*q,-.058,.49)],t=>.0081-.0044*t,slate,6,2)
    for(let i=-1;i<=1;i++)g.tube([v(.021*q,-.058,.489),v(.019*q+.009*i,-.061+.006*i,.542)],.00224,0x595736,4)
    g.grid(3,8,(u,t)=>v(q*u*(.033+.034*t),.009+.021*sin(3*t),.136+.161*t-.038*u*u),pale,q===-1)
 }
 const body=g.geometry(),all=[]
 const forms=[]
 for(let q of [-1,1]){
    let a=new Shapes(),b=new Shapes()
    const arm=(t,w)=>{
       let top=.226-.082*t+.126*sin(PI*t)
       return v(q*.328*t,.0194*sin(PI*w)+.042*sin(PI*t),-.094-.031*t+w*top)
    }
    const hand=(t,w)=>{
       let length=.198+.044*sin(PI*t)-.191*t**3
       return v(q*.313*t,.023*sin(PI*w)+.016*sin(PI*t),.017*t+.067*t*t+length*w)
    }
    a.grid(15,8,arm,pale,q===1)
    b.grid(16,6,hand,white,q===1)
    // The outer remiges fan apart on the upstroke. A central raised spine
    // gives the white tips a clearly shaded underside as they roll.
    for(let j=0;j<12;j++){
       const m=j/12
       const tip=v(q*(.138+.232*sin(m*1.624)),.009+.024*m,.284-.131*m**3)
       let p=hand(m*.829,.286)
       let feather=(u,t)=>{
         let w=(2*u-1)*(.03-.015*m)*sin(PI*t**1.71)**.558
         let r=p.clone().lerp(tip,t)
         r.x+=q*(w*(1-m)-.022*sin(t*PI))
         r.z+=w*m
         r.y+=.0032*sin(PI*u)-.002*j-.036*t*t
         return [r,white,.837+.128*sin(u*PI)+.056*cos(3.43*j)]
       }
       b.grid(3,9,feather,white,q===1)
       let origin=arm(m,.563)
       a.grid(2,6,(u,t)=>{
         let d=(.103+.068*sin(PI*m)-.034*m)*t
         let w=(u-.5)*.0431*sin(PI*t**1.61)**.521
         return [origin.clone().add(v(q*(d*.37+w),-.039*t+.007*sin(PI*u),d)),pale,.827+.174*sin(u*PI)]
       },pale,q<0)
    }
    forms.push({q,inner:a.geometry(),outer:b.geometry()})
 }
 for(let i=0;i<3;i++){
    const bird=group(root)
    bird.name='溪上白鹭'
    mesh(bird,body,plumage)
    bird.scale.setScalar([1.209,1.026,1.114][i])
    const pair=forms.map(({q,inner,outer})=>{
       const arm=mesh(bird,inner,plumage,.031*q,.06,-.019)
       const pinion=mesh(arm,outer,plumage,q*.327,0,-.125)
       return {q,arm,pinion}
    })
    // Fly *through* the opening between the two peach stands. The forward
    // speed carries the birds along the path as they bank down the valley.
    const start=[
       [[-3.14,13.296,4.986],[-2.026,13.567,5.315],[1.26,13.908,6.93],[3.45,13.68,9.81],[3.71,13.79,13.46],[3.08,13.45,17.46]],
       [[-5.03,12.34,7.9],[-4.17,12.41,7.43],[-1.57,12.61,7.41],[1.63,12.96,8.23],[3.49,12.78,11.19],[4.03,12.42,15.15]],
       [[-6.32,12.13,9.27],[-5.76,12.14,9.29],[-4.45,12.09,9.05],[-1.47,12.25,8.51],[.59,12.19,10.43],[1.18,11.8,13.63]]
    ]
    const points=start[i].map(([x,y,d])=>v(x,y,-d))
    for(let j=1;j<=25;j++){
      const d=start[i][5][2]+4.26*j
      const X=3.2+1.4*i+2.39*sin(.376*j+.79*i)+5.49*sin(.266*j-.39*i)
      const H=12.43+.22*i+1.6*cos(j*.24+i)+6.83*S(4,14,j)
      const blend=S(-1,4,j)
      points.push(v(lerp(start[i][5][0]-.47*j,X,blend),lerp(start[i][5][1]-.186*j,H,blend),-d))
    }
    const course=new T.CatmullRomCurve3(points,false,'catmullrom',.497)
    all.push({bird,pair,course,scale:bird.scale.x})
 }
 return (t,flight)=>{
    all.forEach(({bird,pair,course,scale},i)=>{
      let u=flight-[0,.614,1.372][i]
      bird.visible=flight>=0&&flight<19.3
      if(!bird.visible)return
      const f=flight/(.661*30),tangent=course.getTangent(f)
      const phi=(2.473+.037*i)*TAU*u+1.456*i
      const fan=.936-.66*S(1.495,2.732,u)+.348*sin(u*1.42+i)**4*S(1.93,3.11,u)
      const glide=S(1.5,2.9,u)
      course.getPoint(f,bird.position)
      bird.position.y+=.089*sin(1.62*u+i)-.04*fan*sin(phi)
      const a=course.getTangent(Math.max(0,f-.007)),b=course.getTangent(Math.min(1,f+.007))
      const bank=.091*sin(.81*u+i*.4)+Math.min(.44,Math.max(-.44,(a.x*b.z-a.z*b.x)*1.391))
      const yaw=Math.atan2(-tangent.x,-tangent.z)
      bird.rotation.set(.082*(1-glide)+.79*Math.asin(tangent.y)+.034*cos(phi)*fan,yaw,bank,'YXZ')
      bird.scale.setScalar(scale*(1-S(14,19.3,flight)))
      for(let {q,arm,pinion} of pair){
        let lift=sin(phi),back=cos(phi)
        // Flex on recovery; spread on the power stroke.
        const fold=max(0,back)
        arm.rotation.set(.077*lift,.111*q*fold*fan,q*(.183+lift*.935*fan),'ZXY')
        pinion.rotation.set(-.21*back*fan,-q*(.157+.462*fold*fan),q*(-.211-.461*back*fan-.422*fold*fan),'ZXY')
      }
    })
 }
}
