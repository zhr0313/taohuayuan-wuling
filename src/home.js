import {platter,steam,polish} from './supper.js'
import {T,Shapes,K,v,PI,TAU,S,G,sqrt,min,max,abs,sin,cos,lerp,rand,style,paint,group,mesh,textile,organic,yarn} from './kit.js'

// Interior geometry shares materials, including the warm wood and glaze.
const porcelain=style('celadon',{roughness:.294,metalness:.036,side:T.DoubleSide,vertexColors:true},{kiln:{value:yarn}},'',`
  vec2 s=vec2(vRest.x+.67*vRest.z,vRest.y+.37*vRest.z);
  float seed=texture2D(kiln,s*.46).g;
  float dab=texture2D(kiln,s*2.357).g;
  diffuseColor.rgb*=.88+.14*seed+.11*dab-.37*smoothstep(.934,.996,dab);
 `,'uniform sampler2D kiln;',polish)
const lacquer=style('woodTray',{roughness:.63,vertexColors:true,side:T.DoubleSide},{kiln:{value:yarn}},'',`
  vec2 p=vec2(vRest.x+.14*vRest.y,vRest.z+vRest.y);
  float rings=texture2D(kiln,p*vec2(.067,.74)).g;
  float grain=texture2D(kiln,p*vec2(.019,.183)).g;
  diffuseColor.rgb*=.674+.26*rings+.418*grain;
`,'uniform sampler2D kiln;')
const supper=style('braised',{roughness:.483,vertexColors:true,side:T.DoubleSide},{kiln:{value:yarn}},'',`
 vec2 p=vec2(vRest.x+.891*vRest.y,vRest.z+.547*vRest.y);
 diffuseColor.rgb*=.644+.473*texture2D(kiln,p*.618).g+.25*texture2D(kiln,p*2.9).g;
 `,'uniform sampler2D kiln;')
const spot=(()=>{
 const n=48,bytes=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
   let x=i%n/24-1,y=(i/48|0)/24-1
   bytes[i*4+3]=255*Math.pow(max(0,1-x*x-y*y),2.14)
 }
 const map=new T.DataTexture(bytes,48,48)
 map.needsUpdate=true;map.magFilter=T.LinearFilter
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.706})
})()
function shadows(parent,places){
 if(!places.length)return
 const obj=new T.Object3D(),patch=new T.PlaneGeometry(1,1).rotateX(-PI/2)
 const dark=new T.InstancedMesh(patch,spot,places.length)
 let i=0
 for(let [x,y,z,w,d=w]of places){
  obj.position.set(x,y+.002,z);obj.scale.set(w,1,d);obj.updateMatrix()
  dark.setMatrixAt(i++,obj.matrix)
 }
 parent.add(dark)
}
const circle=(b,x,y,z,r,w,color,stretch=1,n=42)=>{
 b.tube(t=>v(x+r*sin(TAU*t),y,z+stretch*r*cos(TAU*t)),w,color,5,n)
}
// A radius, height, colour profile forms the exterior, lip and hollow interior.
function wheel(b,x,y,z,arr,col,tall=1,wide=1,hollow=1,lines=0,n=44){
 const c=K(col)
 b.grid(n,arr.length-1,(u,t,i,j)=>{
   const [r,h,tint=col]=arr[j]
   const a=u*TAU,bump=lines*.00127*(cos(12*a)+.47*sin(24*a))*sin(PI*t)
   return [v(x+(r+bump)*wide*sin(a),y+h*tall,z+(r+bump)*wide*hollow*cos(a)),tint===col?c:K(tint),(.72+.24*S(.0,.31,t)+.04*cos(a*6))*(.96+.056*sin(24*t+a))]
 },c)
}
const riceGlaze=0x91a99b,edgeGlaze=0x385a50,sauce=0x553221,pearl=0xcebe97
function plate(b,x,y,z,r,dy,c){
 wheel(b,x,y,z,[[0,.002],[.44,.002,sauce],[.485,.011],[.63,.013],[.93,.038],[1,.049],[1,.054,edgeGlaze],[.97,.056],[.868,.044],[.817,.039],[.74,.033],[.62,.029],[.46,.026],[0,.026]],c,.79+r,r,dy,.5)
 circle(b,x,y+(.79+r)*.045,z,r*.884,.00155,edgeGlaze,dy)
}
function bowl(b,x,y,z,r,h,c=riceGlaze){
 wheel(b,x,y,z,[[.031,0,0x82694b],[.04,.002,sauce],[.041,.012],[.054,.016],[.068,.025],[.083,.042],[.101,.078],[.112,.097],[.116,.099,edgeGlaze],[.116,.103,c],[.109,.102],[.104,.088],[.093,.072],[.075,.046],[.061,.035],[.041,.032],[0,.032]],c,h,r,1,1,36)
 circle(b,x,y+.086*h,z,.1063*r,.00157,edgeGlaze)
 circle(b,x,y+.082*h,z,.104*r,.00146,edgeGlaze)
}
function vessel(b,x,y,z,scale,color,neck=.084){
 wheel(b,x,y,z,[[.031,.001],[.071,.002,0x543727],[.08,.016],[.092,.04],[.109,.074],[.119,.117],[.115,.155],[.102,.186],[.085,.206],[neck,.224],[neck*.936,.256],[neck*1.135,.263],[neck*1.13,.275],[neck*.882,.276],[neck*.863,.252,0x322819],[.084,.201,0x322819],[.051,.159,0x261c15],[0,.137,0x271e18]],color,scale,scale,1,.7)
 for(let i=0;i<2;i++)circle(b,x,y+(.208-.012*i)*scale,z,(.085+.009*i)*scale,.0026*scale,0x4a3928)
}
function tableware(plateau,R){
 const wood=new Shapes(),food=new Shapes(),glaze=new Shapes(),crumb=new Shapes(),shadow=[]
 for(let i of [-1,0,1])for(let a of [-1,1]){
  let x=i*.887-.031*a,z=a*.385+R(-.026,.017)
  let size=R(.91,1.008)
  const ivory=K(0xe3d5ac)
  bowl(glaze,x,0,z,size,.984,(i===1&&a>0||i===-1&&a<0)?0x7e9281:0x77918a)
  shadow.push([x,0,z,.382])
  // The smaller grains sit on an irregular dome.
  food.ball(v(x,.09,z),[.106*size,.037,.106*size],ivory,26,9)
  for(let j=0;j<143;j++){
    let u=R(0,TAU),r=.104*size*sqrt(R())
    let h=.093+.034*sqrt(max(0,1-(r/size/.105)**2))+.003*sin(17*u-r*32)
    crumb.ball(v(x+r*cos(u),h,z+r*sin(u)),[.0035,.0024,.007],ivory.clone().multiplyScalar(R(.824,1.25)),4,3,new T.Euler(R(-.22,.22),R(0,PI),R(-.64,.64)))
  }
  for(let k of [-1,1]){
    let angle=.09*i+.085*a
    const rod=t=>v(x+a*.168+k*(.0076+t*.0024)+angle*(t-.5)*.249,.009+.006*(1-t),z+a*.279*(t-.5))
    wood.tube(rod,t=>.0041+.0023*t,0x53241a,8,4)
    wood.tube(t=>rod(.81+.181*t),.0064,0x8c2d19,8,4)
    for(let j of [.801,.932,.987])wood.tube(t=>rod(j+.009*t),.00669,0xc19654,8,3)
  }
  glaze.ball(v(x+a*.167-.006,.007,z-a*.038),[.048,.008,.019],0x8da596,14,6)
 }
 // A pair of small side dishes with curled mustard leaves and mushrooms.
 for(let side of [-1,1]){
   let x=side*1.221,z=-side*.078
   plate(glaze,x,0,z,.191,.932,0xa0a488)
   shadow.push([x,0,z,.476,.422])
   for(let i=0;i<19;i++){
    let a=TAU*i/19,oy=.069+.004*cos(a*6.7),green=K([0x598025,0x759637,0x47691f,0x587529][i%4])
    const tip=t=>v(x+(.148-.137*t)*sin(a),oy+.027*sin(PI*t)+.025*t,z+(.14-.133*t)*cos(a))
    food.grid(6,5,(u,t)=>{
      const q=u-.5,w=(.021+.072*sin(t*PI))*q,p=tip(t)
      p.x+=w*cos(a);p.z-=w*sin(a)
      p.y+=abs(q)*(.012+.016*sin(t*11+i))+.004*sin(u*18+t*8)
      return [p,green.clone().lerp(K(0xb4c275),.771*(1-S(.04,.57,t))),.89+.11*sin(PI*u)]
    },green)
    food.tube(t=>tip(t*.72),t=>.0074*(1-.79*t),0xadb470,5,6)
   }
   for(let i=0;i<6;i++){
    let t=1.057*i,p=v(x+.052*cos(t),.104+R(-.013,.017),z+.046*sin(t))
    const turn=new T.Euler(.417*sin(t),t,.521*cos(t))
    food.ball(p,[.042,.021,.034],i%2?0x713e27:0x92502d,12,7,turn)
    for(let j of [-1,1])food.tube(u=>v(.028*(2*u-1),.018-.0048*(2*u-1)**2,j*.012*sin(PI*u)).applyEuler(turn).add(p),t=>.0018*max(.01,sin(PI*t)),0xcc9761,4,7)
   }
 }
 // Wine ewer and dark clay cup. Give the pouring lip a separate interior.
 vessel(glaze,-.634,.0,.083,1.084,0x476b61,.042)
 shadow.push([-.634,0,.083,.446,.427])
 wheel(glaze,-.634,.297,.083,[[.045,0],[.051,.008],[.041,.018],[.011,.031],[.008,.047],[0,.049]],0x38584e)
 const ear=new T.CatmullRomCurve3([v(-.683,.264,.084),v(-.789,.269,.098),v(-.824,.205,.107),v(-.781,.111,.107),v(-.746,.104,.079)])
 glaze.tube(t=>ear.getPoint(t),t=>.014-.002*sin(t*PI),0x42635a,10,20)
 const spout=t=>v(-.558+.104*t,.133+.129*t*t,.081-.051*t)
 glaze.tube(spout,t=>.039-.021*t,0x53736a,14,15)
 glaze.tube(t=>spout(1-.14*t),.0144,0x213529,14,5)
 for(let s of [-1,1])for(let j=0;j<2;j++){
   let x=s*(.382+.218*j),z=s*.342-.046*j*s
   bowl(glaze,x,.0,z,.451,.528,j?0x503029:0x6c8f7e)
   glaze.ball(v(x,.044,z),[.043,.002,.043],0x864826,20,6)
   shadow.push([x,0,z,.162])
 }
 vessel(glaze,.687,0,-.048,.942,0x602e1d,.068)
 shadow.push([.687,0,-.048,.382])
 for(let i=0;i<3;i++)circle(wood,.687,.23-i*.005,-.048,.062,.0032,i?0x9a6a31:0xc69d5b)
 plate(glaze,0,0,.018,.362,.662,0x98a498)
 shadow.push([0,0,.018,.84,.58])
 platter(plateau,food,glaze,crumb)
 glaze.bake(plateau,porcelain);wood.bake(plateau,lacquer);food.bake(plateau,supper)
 crumb.bake(plateau,organic)
 shadows(plateau,shadow)
}
function winnow(batch,x,y,z,r,R){
 const straw=K(0xae8649)
 const bowl=(a,w)=>v(x+r*w*cos(a),y+r*w*sin(a),z+w*w*.069)
 batch.grid(55,14,(u,w)=>[bowl(TAU*u,w),straw,.77+.071*cos(72*u)+.051*sin(w*76)],straw)
 for(let i=0;i<31;i++){
   let y0=(i/15-1)*.96,L=sqrt(1-y0*y0)
   batch.tube(t=>{let x0=(2*t-1)*L;return bowl(Math.atan2(y0,x0),Math.hypot(x0,y0)).add(v(0,0,.004+.0032*cos(t*32*PI)))},.0048,i%2?0x916234:0xb78a44,4,24)
 }
 for(let n of [-1,0,1])batch.tube(t=>bowl(t*TAU,1+.027*n),.0076,n?0x6a4422:0xa77738,6,50)
}
// Everyday objects at the back of the room, with deliberate empty space
// behind the seated host's head.
function pantry(root,R){
 let clay=new Shapes(),wood=new Shapes(),rope=new Shapes(),shade=[]
 winnow(wood,-2.292,1.924,-2.876,.374,R)
 winnow(wood,-1.687,1.679,-2.845,.232,R)
 winnow(wood,2.753,1.717,-2.888,.312,R)
 for(let [X,Z,c,H]of [[-3.29,-2.434,0x7c4728,1.53],[-2.712,-2.139,0x4c6c50,.93],[-2.228,-2.623,0x583525,1.22],[-1.009,-2.368,0x553922,1.39],[.627,-2.655,0x663916,1.25],[1.006,-2.485,0x2b433f,.894],[2.26,-2.618,0x473420,1.32],[3.096,-2.282,0x8c5a3b,1.64]]){
   vessel(clay,X,.763,Z,H,c,.066)
   shade.push([X,.764,Z,.373*H])
   if(H>1.16){
    for(let j=0;j<3;j++)circle(wood,X,.762+H*(.238+.008*j),Z,.077*H,.0075,0x9e7c4a)
    const cap=.763+H*.28
    wheel(wood,X,cap,Z,[[.108,0],[.108,.014],[.032,.032],[.014,.059],[0,.059]],0x725232,H,H,1,.2,28)
   }
 }
 for(let x of [-1.669,-.377,1.784]){
  const n=Math.floor(R(2,6))
  for(let j=0;j<n;j++)bowl(clay,x+.007*sin(j),.764+j*.056,-2.275,1.24,1.27,j%3===0?0x91a28f:0x74887b)
  shade.push([x,.765,-2.276,.397])
 }
 for(let side of [-1,1]){
   for(let j=0;j<4;j++){
     let x=side*(.768+.24*j),z=-2.447+.114*sin(j*4),length=R(.58,1.08)
     rope.tube(t=>v(x,2.91-.589*t,z),.0051,0x8a6a35,5,4)
     if(j%2){
       for(let i=0;i<28;i++){
        let a=i*2.4,r=R(.04,.083),L=length*R(.91,1.104)
        let p=t=>v(x+.014*sin(t*4)+r*sin(a)*t,2.75-t*L,z+r*t*cos(a))
        rope.tube(p,.0032,0xac8e42,4,6)
        let col=K(0xcd9947).multiplyScalar(R(.618,1.44))
        rope.tube(t=>p(.84+.16*t),t=>.0082*sin(.03+3.07*t),col,5,5)
       }
       for(let q=0;q<3;q++)circle(rope,x,2.49+.013*q,z,.043,.008,0x77491d)
     }else{
       for(let k=0;k<11;k++){
         let a=k*2.386
         let c=v(x+.043*sin(a),2.572-.061*k,z+.042*cos(a))
         for(let l=0;l<5;l++){
           let w=l*PI*.4
           clay.ball(c.clone().add(v(.024*cos(w),0,.024*sin(w))),[.022,.043,.021],0xc9b38a,7,6,new T.Euler(.1,a,.139*sin(k)))
         }
         rope.tube(t=>c.clone().add(v(.014*t,.089*t,0)),.0051,0xb48350,5,3)
       }
     }
   }
 }
 clay.bake(root,porcelain);wood.bake(root,lacquer);rope.bake(root,organic);shadows(root,shade)
}
export function banquetRoom(base,h,steamT){
 let R=rand(2046),detail=group(base)
 const table=group(detail,0,h+.0595,0)
 table.userData.read='table'
 tableware(table,R)
 pantry(detail,R)
 const hot=steam(table)
 return (t,distance)=>{
   detail.visible=distance<22
   if(distance<10)hot(t)
 }
}
function paperArt(kind,index,W,H,draw){
 const el=document.createElement('canvas')
 el.width=W;el.height=H
 const ctx=el.getContext('2d'),R=rand(kind*126+index*357+527)
 const dark=kind===1
 const base=dark?'#c59555':'#dcc598'
 const ink=dark?'#58341f':'#343d35'
 ctx.fillStyle=base;ctx.fillRect(0,0,W,H)
 for(let j=0;j<W*H/29;j++){
   ctx.fillStyle=j%3?'#ffeaab1a':'#4829141c'
   ctx.fillRect(R(-1,W+1),R(0,H),R(.85,2.2),R(1.5,7))
 }
 const wash=ctx.createRadialGradient(.39*W,.45*H,W*.13,.54*W,.5*H,.72*H)
 wash.addColorStop(0,'#ffe7a223');wash.addColorStop(1,'#51290355')
 ctx.fillStyle=wash;ctx.fillRect(0,0,W,H)
 draw(ctx,R,ink)
 const texture=new T.CanvasTexture(el)
 texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
 return new T.MeshStandardMaterial({map:texture,side:T.DoubleSide,roughness:.9})
}
function seal(c,x,y,r){
 c.save();c.translate(x,y);c.rotate(-.048)
 c.fillStyle='#862713';c.fillRect(-r,-r,2*r,2*r)
 c.strokeStyle='#f4bb77';c.lineWidth=1.5
 c.strokeRect(-r+2,-r+2,2*r-4,2*r-4)
 c.strokeRect(-.49*r,-.7*r,.44*r,1.4*r)
 c.strokeRect(.11*r,-.7*r,.48*r,1.4*r);c.restore()
}
function lettering(c,x,y,txt,size,ink,R){
 c.fillStyle=ink
 c.font='600 '+size+'px "STKaiti","Kaiti SC","KaiTi","Songti SC","SimSun",serif'
 c.textAlign='center';c.textBaseline='middle'
 for(let char of txt){
   c.save();c.translate(x+R(-.061,.061)*size,y);c.rotate(R(-.074,.044));c.scale(R(.85,1.03),R(.94,1.05))
   c.fillText(char,0,0)
   c.restore()
   y+=R(.98,1.108)*size
 }
}
function screen(kind,j){
 return paperArt(kind,j,384,864,(c,R,ink)=>{
   const flip=j<0
   c.save()
   c.strokeStyle=ink
   c.lineWidth=3;c.globalAlpha=.76
   c.strokeRect(11,11,362,842);c.lineWidth=1;c.strokeRect(16,16,352,832)
   c.beginPath();c.rect(18,18,348,828);c.clip()
   if(flip){c.translate(384,0);c.scale(-1,1)}
   if(kind===1){
    c.lineWidth=2
    // A woven cloud pattern and the outlines of water and hills.
    for(let k=0;k<3;k++)for(let i=0;i<30;i++){
      c.globalAlpha=.144+.114*k
      c.beginPath()
      for(let x=10;x<=384;x+=3){
        let top=426+98*k+6*i+(77-1.1*i)*sin(x*.018+1.2*k+j)+(23-.56*i)*sin(x*.054+i*.022+2*k)
        c.lineTo(x,top)
      }
      c.stroke()
    }
    if(j!==0){
     for(let m=0;m<8;m++){
      let y=R(75,425),x=R(70,314),r=R(12,24)
      c.globalAlpha=R(.25,.67)
      c.beginPath();c.moveTo(x-4.7*r,y+.54*r)
      c.bezierCurveTo(x-4*r,y+.4*r,x-3*r,y-1.16*r,x-1.68*r,y-.75*r)
      c.arc(x,y,r*1.95,3.6,2.06+TAU)
      c.bezierCurveTo(x+r,y+1.2*r,x+1.19*r,y+.03*r,x+.46*r,y-.28*r)
      c.stroke()
      for(let k=0;k<4;k++)c.strokeRect(x-2.3*r,y+(k*.197+.915)*r,5.88*r-k*12,.61)
     }
    }
   }else{
    for(let k=0;k<(j?5:4);k++){
     let x=R(14,288),y=900,r=R(.43,1.18),slant=R(-.25,.39)
     c.globalAlpha=R(.28,.775)
     for(let i=0;i<9;i++){
      const endX=x+slant*94+R(-3,4),endY=y-118*r
      c.strokeStyle=ink;c.fillStyle=ink
      c.lineWidth=(9-.61*i)*r;c.beginPath();c.moveTo(x,y-4);c.lineTo(endX,endY);c.stroke()
      c.lineWidth=3;c.beginPath();c.moveTo(x-6,y);c.lineTo(x+6,y-.96);c.stroke()
      if(i>2&&R()>.44){
       let qx=endX+R(-97,121),qy=endY-R(21,74)
       c.lineWidth=2.5;c.beginPath();c.moveTo(endX,endY);c.quadraticCurveTo(qx,qy+6,qx,qy);c.stroke()
       for(let q=0;q<8;q++){
         c.save();c.translate(qx+R(-33,29),qy+R(-19,16));c.rotate(R(-PI,PI))
         const l=R(32,97)
         c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(.39*l,-15,l,11);c.quadraticCurveTo(.68*l,7,0,0);c.fill()
         c.restore()
       }
      }
      x=endX;y=endY
     }
    }
   }
   c.restore()
   if(kind!==1){
    if(j===0)lettering(c,313,72,'南陽',45,ink,R)
    seal(c,342,j===0?192:794,12)
   }
 })
}
function mapSurface(kind){
 return paperArt(2,kind,1024,512,(c,R,ink)=>{
   c.save();c.translate(1024,512);c.rotate(PI)
   c.strokeStyle='#6d3726';c.lineWidth=3;c.strokeRect(46,24,932,461)
   c.lineWidth=1;c.strokeRect(53,31,918,447)
   if(kind===1){
    c.globalAlpha=.5
    for(let j=0;j<17;j++){
      let y=R(76,377),x=R(121,753)
      for(let n=0;n<5;n++){
       c.lineWidth=1.7;c.strokeStyle='#5c5640';c.beginPath()
       for(let i=0;i<99;i++)c.lineTo(x+i,y+5*n-42*G(i-58,15+n*4)-23*G(i-24,9+n*3))
       c.stroke()
      }
    }
    c.globalAlpha=.852
    for(let j of [-1,1]){
     c.strokeStyle='#425751';c.lineWidth=3;c.beginPath()
     for(let x=58;x<914;x+=2)c.lineTo(x,248+88*sin(x*.0093)+34*sin(x*.033)+14*sin(x*.067)+j*(9+5*cos(x*.021)))
     c.stroke()
    }
    lettering(c,922,94,'武陵郡',48,ink,R)
    seal(c,873,382,23)
   }else{
    // A page from the exercise, placed as writing on the desk.
    let lines=['南陽劉子驥','高尚士也','聞之欣然規往','未果尋病終','後遂無問津者']
    lines.forEach((txt,k)=>lettering(c,912-99*k,117,txt,43,ink,R))
    seal(c,381,355,29)
   }
   c.restore()
 })
}
function bambooPlant(b,x,z,h,rods,R){
 for(let i=0;i<rods;i++){
  const t=R(.71,1.07),a=i*2.4
  let dir=v(cos(a),0,sin(a))
  let u=s=>v(x,.232+s*h*t,z).addScaledVector(dir,.034+.292*s*s)
  b.tube(u,.0091,0x465426,5,8)
  for(let j=0;j<5;j++){
    let w=.34+.15*j,p=u(w)
    b.tube(t=>u(w+.013*t),.0126,0x78743d,6,3)
    const angle=R(0,6),high=R(.121,.207)
    let tip=p.clone().add(v(.148*sin(angle),high,.136*cos(angle)))
    b.tube(t=>p.clone().lerp(tip,t),t=>.0046-.002*t,0x314419,5,4)
    for(let k of [-2,-1,0,1,2]){
      let a=angle+.74*k,color=K([0x405221,0x586737,0x627940,0x2d4423][(i+j+k+4)%4])
      let depth=R(.077,.233)
      b.grid(2,5,(s,t)=>{
        let width=(s-.5)*.051*sin(t*PI)
        let p=tip.clone().add(v(depth*t*sin(a)+width*cos(a),.033*t-.116*t*t-.29*abs(width),depth*t*cos(a)-width*sin(a)))
        return [p,color,.62+.58*t]
      },color)
    }
  }
 }
}
export function study(base,kind,h,z){
 const R=rand(713+kind),detail=group(base),table=group(detail,0,h+.0596,z)
 const paper=new Shapes(),wood=new Shapes(),inks=new Shapes(),strings=new Shapes(),shadow=[]
 const official=kind===1
 for(let j=-1;j<=1;j++)mesh(detail,new T.PlaneGeometry(.792,1.735),screen(kind,j),j*1.42,1.86,-2.931)
 const roll=new Shapes()
 roll.grid(68,4,(u,t)=>{
  const x=.594*(2*u-1),y=.008+.054*G(abs(x)-.629,.052)+.004*sin(x*11)*sin(PI*t)
  return v(x,y,.315-.63*t)
 },0xffffff)
 mesh(table,roll.geometry(),mapSurface(kind))
 for(let x of [-.596,.596]){
  paper.tube(t=>v(x,.041,.646*(t-.5)),.0398,0xc5a974,26,6)
  shadow.push([x,0,0,.19,.934])
  for(let s of [-1,1]){
    wood.tube(t=>v(x,.041,s*(.321+.039*t)),t=>.014+.004*sin(t*PI),0x613617,12,5)
    for(let i=0;i<6;i++)paper.tube(t=>v(x+(.038-.004*i)*cos(TAU*t),.041+(.038-.004*i)*sin(TAU*t),.322*s),.0024,i%2?0x9a7844:0xd6b87c,5,26)
  }
 }
 // Bound documents and two tied rolls, slightly out of alignment.
 for(let j=0;j<5;j++){
   let x=-1.062+.116*(j%3)+(j>2?.052:0),y=j>2?.139:.052,k=R(-.084,.081)
   const at=t=>v(x+k*t,y,.49*(t-.5)-.087)
   paper.tube(at,.053,0xc1a26d,18,6)
   for(let q of [.235,.695])for(let i=0;i<3;i++){
    let p=at(q+.017*i)
    strings.tube(t=>v(p.x+.0532*cos(t*TAU),p.y+.0532*sin(t*TAU),p.z-.004*sin(t*TAU)),.0043,i===0?0x642519:0x913718,5,16)
   }
   for(let s of [0,1]){
    const p=at(s)
    wood.ball(p,[.051,.051,.005],0x64442b,14,6)
    for(let i=0;i<5;i++)paper.tube(t=>v(p.x+(.05-.006*i)*cos(TAU*t),p.y+(.05-.006*i)*sin(TAU*t),p.z+(s-.5)*.014),.00349,i%2?0x976f3d:0xb99760,5,21)
   }
 }
 shadow.push([-.944,0,-.07,.724,.879])
 vessel(inks,1.143,0,-.129,.964,0x31443e,.083)
 shadow.push([1.147,0,-.129,.366])
 for(let j=0;j<10;j++){
  let a=TAU*j/10,h=R(.347,.513),s=R(.061,.135)
  const at=t=>v(1.143+sin(a)*s*t,.065+h*t,-.129+cos(a)*s*t)
  wood.tube(at,.009,j%2?0x512713:0x764826,8,5)
  wood.tube(t=>at(.837+.128*t),.012,0x382217,8,3)
  paper.tube(t=>at(.989+t*.154),t=>.014*(1-t**2.71),j%2?0x4e4336:0x756851,9,7)
 }
 inks.ball(v(.916,.022,.17),[.136,.025,.106],0x202325,26,9)
 inks.ball(v(.91,.046,.168),[.076,.004,.063],0x141412,19,7)
 wood.tube(t=>v(.762+.27*t,.084-.024*t,-.086+.206*t),.008,0x876445,9,6)
 wood.tube(t=>v(1.032+.038*t,.06-.023*t,.12+.017*t),t=>.01*(1-.96*t*t),0x221e1b,7,5)
 if(official){
   for(let t=0;t<4;t++)wood.tube(u=>v(-1.239+.423*u,.009+.014*t,.209),.0082,t%2?0x91331d:0x782816,6,3)
   inks.grid(52,4,(u,t)=>v(-1.219+(.067+.003*cos(TAU*u*4))*sin(TAU*u),.006+.07*t,.318+.067*cos(TAU*u)),0x885021)
   inks.ball(v(-1.219,.073,.318),[.065,.012,.064],0xb47830)
   inks.tube(t=>v(-1.219+.037*cos(PI*t),.077+.06*sin(PI*t),.318),.01,0xa46725,9,12)
   shadow.push([-1.219,0,.318,.245])
 }
 shadow.push([.916,0,.167,.396,.339])
 shadows(table,shadow)
 wood.bake(table,lacquer);strings.bake(table,paint);paper.bake(table,textile);inks.bake(table,porcelain)
 const foliage=new Shapes(),ceramic=new Shapes(),bronze=new Shapes(),silk=new Shapes()
 if(official){
  // Gilt sun and water relief, stepped fretwork and drawn side curtains.
  for(let i=0;i<24;i++){
    let a=i*PI/12
    bronze.tube(t=>v((.27+.072*t)*sin(a),2.07+(.27+.072*t)*cos(a),-2.855),.0066,0xc79545,6,5)
  }
  for(let w of [.229,.244,.354])bronze.tube(t=>v(w*cos(TAU*t),2.07+w*sin(TAU*t),-2.851),.0052,0xc29549,6,43)
  for(let i=0;i<5;i++){
   let c=i*TAU/5
   bronze.tube(t=>v(.148*cos(c)+.091*cos(TAU*t),2.07+.148*sin(c)+.091*sin(TAU*t),-2.846),.0084,0xc68e36,6,28)
  }
  bronze.ball(v(0,2.07,-2.84),[.065,.064,.047],0xc9963c,16,8)
  for(let s of [-1,1]){
   silk.grid(72,12,(u,t)=>{
    const wave=sin(17*PI*u+.721*sin(4*t+u)),x=s*(2.183+1.68*u+.37*sin(PI*t))
    return [v(x,.039+3.101*t+.027*wave,-2.34+.087*wave-.123*u),K(0x681c17),.736+.34*wave]
   },0x70261b)
   bronze.tube(t=>v(s*(2.539+1.54*t),1.299-.186*sin(PI*t),-2.16-.134*t),.021,0xba8032,8,27)
   for(let j=0;j<26;j++){
    bronze.tube(t=>v(s*2.58+.044*sin(j)*t,1.275-.323*t,-2.131+cos(j)*.033*t),.0041,j%2?0xb37221:0xd19239,4,6)
   }
  }
 }else{
   for(let side of [-1,1]){
     let z=-1.952
     vessel(ceramic,2.29*side,0,z,1.85,0x3e5149,.088)
     bambooPlant(foliage,side*2.29,z,side===1?1.18:1.695,4,R)
   }
 }
 if(foliage.idx.length){foliage.bake(detail,organic);ceramic.bake(detail,porcelain)}
 if(bronze.idx.length){bronze.bake(detail,paint);silk.bake(detail,textile)}
 return (t,dist)=>{detail.visible=dist<22}
}
export function groundRoom(base,z){
 let places=[[0,.024,z,4.69,2.86],[0,.004,z,4.7,2.58],[0,.025,-2.62,9.71,2.66]]
 for(let x of [-1.29,1.29])for(let du of [-.41,.41])places.push([x,.005,z+du,.51,.46])
 for(let x of [-3.94,3.94])places.push([x,.005,0,1.36,9.8])
 for(let x of [-1.09,1.09])places.push([x,.031,z+1.02,1.07,.836])
 shadows(base,places)
}
