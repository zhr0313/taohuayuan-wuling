// Minimal orthographic triangle rasterizer. Outputs barycentric weights for UV baking.
#include <algorithm>
#include <cmath>
#include <cstdint>
extern "C" void raster(int w, int h, int nf,const float *xy,const int32_t *idx,
                       int32_t *hit,float *bc,float *z) {
 for(int i=0;i<nf;++i) {
    const float *a=&xy[3*idx[3*i]],*b=&xy[3*idx[3*i+1]],*c=&xy[3*idx[3*i+2]];
    int x0=std::max(0,int(std::ceil(std::min({a[0],b[0],c[0]}))));
    int y0=std::max(0,int(std::ceil(std::min({a[1],b[1],c[1]}))));
    int x1=std::min(w-1,int(std::floor(std::max({a[0],b[0],c[0]}))));
    int y1=std::min(h-1,int(std::floor(std::max({a[1],b[1],c[1]}))));
    if(x1<x0||y1<y0)continue;
    double ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1];
    double det=ux*vy-uy*vx;
    if(std::abs(det)<1.e-10)continue;
    double r=1./det;
    for(int y=y0;y<=y1;++y){
     for(int x=x0;x<=x1;++x){
       const double xp=x-a[0],yp=y-a[1];
       const double u=(xp*vy-yp*vx)*r,v=(ux*yp-uy*xp)*r;
       if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;
       int q=y*w+x;
       float zz=a[2]+float(u)*(b[2]-a[2])+float(v)*(c[2]-a[2]);
       if(zz<z[q])continue;
       z[q]=zz;hit[q]=i;
       bc[2*q]=(float)u;bc[2*q+1]=(float)v;
     }
    }
 }
}
