import {lastBend} from './limestone.js'
import {arch,treadCenter} from './bridge.js'
import {min,max,abs,lerp,S} from './kit.js'

// Contact sampling uses the same triangles as the offline Blender mesh.
// The broad meadow is regular. The narrow trail has irregular lateral
// spacing so interpolate it with the two actual triangles of each cell.
export function groundSampler(batches,fallback){
 let grass,road
 for(let [g,items] of batches){
   let m=items[0].material.name
   if(m==='Meadow'&&g.index.count===504000)grass=g
   if(m==='Earth'&&g.index.count===30000)road=g
 }
 if(!grass||!road)return fallback
 const vertex=grass.attributes.position.array,F=grass.index.array
 const split=new Uint8Array(280*300)
 for(let i=0;i<split.length;i++){
   const p=6*i
   split[i]=max(F[p],F[p+1],F[p+2])-min(F[p],F[p+1],F[p+2])===282?1:0
 }
 function base(x,d){
   const u=(x+70)*2,w=(d+28)*2,i=Math.floor(u),j=Math.floor(w)
   if(i<0||i>=280||j<0||j>=300)return fallback(x,d)
   const a=u-i,b=w-j,k=3*(i+281*j)+1
   const p=vertex[k],q=vertex[k+3],r=vertex[k+843],s=vertex[k+846]
   if(split[i+280*j])return a>b?p+(q-p)*a+(s-q)*b:p+(r-p)*b+(s-r)*a
   return a+b<1?p+(q-p)*a+(r-p)*b:s+(r-s)*(1-a)+(q-s)*(1-b)
 }
 const pos=road.attributes.position.array,idx=road.index.array
 // Sink just the loose margins of the path into the meadow. The central
 // soil rises by a centimetre, without the previous suspended edges.
 for(let i=0;i<pos.length;i+=3){
   let n=(i/3)%11,x=pos[i],d=-pos[i+2],a=S(16,24,d)
   const shift=lastBend(d)
   if(shift){pos[i]+=shift;pos[i+1]+=base(x+shift,d)-base(x,d)}
   pos[i+1]=lerp(pos[i+1],base(x,d)+.013-.018*(n===0||n===10),a)
 }
 road.computeVertexNormals()
 function ground(x,d){
   const below=base(x,d)
   if(d<0||d>=96.998||abs(x)>5.1)return below
   const j=Math.floor((d+24)*500/121)
   const offset=j*33
   const frac=(d+pos[offset+2])/(pos[offset+2]-pos[offset+35])
   if(x<lerp(pos[offset],pos[offset+33],frac)||x>lerp(pos[offset+30],pos[offset+63],frac))return below
   let i=1
   while(i<10&&x>lerp(pos[offset+3*i],pos[offset+3*i+33],frac))i++
   const k=(j*10+i-1)*6
   for(let h=k;h<k+6;h+=3){
     const a=idx[h]*3,b=idx[h+1]*3,c=idx[h+2]*3
     const dx=x-pos[a],dz=-d-pos[a+2]
     let x1=pos[b]-pos[a],x2=pos[c]-pos[a],z1=pos[b+2]-pos[a+2],z2=pos[c+2]-pos[a+2]
     const det=x1*z2-x2*z1
     const u=(dx*z2-dz*x2)/det,w=(dz*x1-dx*z1)/det
     if(u>=-.00001&&w>=-.00001&&u+w<=1.00001)return max(below,(1-u-w)*pos[a+1]+u*pos[b+1]+w*pos[c+1])
   }
   return below
 }
 return ground
}

export function levelAt(ground,rooms,X,D,soles=false){
 for(let i=0;i<rooms.length;i++){
   const q=rooms[i]
   if(!q.base.visible)continue
   const a=abs(X-q.X),b=D-q.D
   if(a<4.51&&abs(b)<3.713)return q.Y
   if(a<1.55&&b< -3.71&&b> -4.83){
      const y=ground(X,D)
      if(soles)return b< -4.625?y:max(y,q.Y-(b> -3.985?0:b> -4.305?.083:.166))
      const t=S(-4.815,-3.73,b)
      return lerp(y,q.Y,t)
   }
 }
 if(abs(X)<1.651){
   const q=abs(D-43)
   if(soles&&q<8.6)return arch(treadCenter(D))
   if(!soles&&q<9.04){
     const y=ground(X,D)
     return lerp(max(y,arch(D)),y,S(8.26,9.04,q))
   }
 }
 return ground(X,D)
}
