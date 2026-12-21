// The same small sprig varies between a gold mulberry leaf and a spray of
// peach flowers. Physical coordinates follow the sewn-in panel over a bow.
export const needlework=`
float stalk(vec2 p,vec2 a,vec2 b,float width,float aa){
    vec2 line=b-a;
    float u=clamp(dot(p-a,line)/dot(line,line),0.,1.);
    return 1.-smoothstep(width-.28*aa,width+.64*aa,length(p-a-u*line));
}
float sprig(vec2 p,vec2 a,vec2 b,float width,float aa){
    vec2 line=b-a;
    float u=clamp(dot(p-a,line)/dot(line,line),0.,1.);
    float edge=width*max(0.,1.-abs(2.*u-1.))*(1.26-.43*u);
    float blade=length(p-a-u*line);
    float leaflet=1.-smoothstep(edge-.3*aa,edge+.6*aa,blade);
    return leaflet*(.612+.381*smoothstep(.00041,.00135,blade));
}
vec2 blossom(vec2 u,float rad,float aa,float r){
    float d=length(u);
    float a=atan(u.y+.0000002,u.x+.0000002)+r;
    float t=.5+.5*cos(5.*a);
    float scallop=rad*(.466+.553*sqrt(max(0.,t)));
    float bud=1.-smoothstep(scallop-aa*.31,scallop+aa*.611,d);
    float silk=bud*(.712+.286*t)*(.71+.29*smoothstep(.0,.005,d));
    float gold=1.-smoothstep(rad*.179,rad*.161+aa*.826,d);
    return vec2(silk,gold);
}
`
export const stitched=`
 if(decorated){
    bool peach=loom.x>=17.;
    float pX=peach?18.1-loom.x:loom.x-14.;
    vec2 p=vec2(pX-.096,loom.y-.388);
    float aa=clamp(length(fwidth(p)),.00052,.0071);
    float shade=1.-smoothstep(.004,.007,aa);
    if(abs(p.x)<.082&&abs(p.y)<.099){
       vec2 left=vec2(-.041,-.065),a=vec2(-.018,-.029),b=vec2(.003,-.011),c=vec2(.011,.021);
       float bark=stalk(p,left,a,.00133,aa)+stalk(p,a,b,.00111,aa)+stalk(p,b,c,.00082,aa);
       bark+=stalk(p,c,vec2(.036,.048),.00059,aa)+stalk(p,b,vec2(.028,-.015),.00075,aa);
       bark+=stalk(p,a,vec2(-.022,.016),.00095,aa);
       float leaves=sprig(p,left,vec2(-.006,-.056),.0052,aa)+sprig(p,a,vec2(-.04,-.003),.0066,aa);
       leaves+=sprig(p,a,vec2(.013,-.033),.006,aa)+sprig(p,c,vec2(.041,.028),.0049,aa);
       leaves+=sprig(p,c,vec2(.006,.051),.0063,aa)+sprig(p,b,vec2(-.007,.018),.0051,aa);
       leaves+=sprig(p,vec2(.017,-.013),vec2(.033,.002),.0049,aa);
       vec2 blooms=blossom(p-vec2(-.021,.013),.0116,aa,1.23)+blossom(p-vec2(.029,-.012),.0087,aa,.64);
       blooms+=blossom(p-vec2(.019,.033),.0074,aa,1.041)+blossom(p-vec2(.038,.047),.0056,aa,.01);
       vec3 goldWeft=peach?vec3(.418,.24,.113):vec3(.523,.337,.121);
       vec3 willow=peach?vec3(.223,.235,.111):vec3(.378,.338,.148);
       vec3 flower=peach?vec3(.823,.67,.49):vec3(.635,.552,.326);
       diffuseColor.rgb=mix(diffuseColor.rgb,goldWeft,.814*shade*min(bark,1.));
       diffuseColor.rgb=mix(diffuseColor.rgb,willow,.931*shade*min(leaves,1.));
       diffuseColor.rgb=mix(diffuseColor.rgb,flower,.871*shade*min(blooms.x,1.));
       diffuseColor.rgb=mix(diffuseColor.rgb,goldWeft,blooms.y*shade);
       depthStitch=shade*min(1.,bark+.593*leaves+blooms.x);
       flash=.571*depthStitch;
    }
 }
`
