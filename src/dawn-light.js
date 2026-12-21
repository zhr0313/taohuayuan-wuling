// x = cool air before the headland, y = bloom through the crown,
// z = the first upstream trip. Shared by the sky, its reflection, and
// the depth pass. No screen-space dissolve or jump to a different map.
export const dawnSky=`
    if(firstLight.x>.001){
       float dawn=max(.0,dot(ray,normalize(vec3(.473,.328,-1.))));
       float light=pow(dawn,8.);
       vec3 cap=mix(vec3(.927,.934,.858),vec3(.282,.478,.623),smoothstep(.029,.63,ray.y));
       vec3 cloud=mix(cap,mix(veil,vec3(.784,.858,.902),.28),fade*.671);
       cloud=mix(cloud,vec3(1.019,.807,.571),light*.603);
       cloud+=vec3(1.,.665,.278)*(.144*light+.277*pow(dawn,76.)+.294*pow(dawn,382.));
       float circle=sqrt(max(0.,2.-2.*dawn));
       cloud+=vec3(1.,.746,.347)*.492*exp(-22.8*circle);
       cloud=mix(cloud,vec3(4.22,3.13,1.857),1.-smoothstep(.0136,.0184,circle));
       return mix(mix(base,mix(veil,vec3(.78,.839,.87),.14),fade*.722),cloud,firstLight.x);
    }
`
export const dawnWater=`
 if(firstLight.x>.001){
    vec3 skyDir=normalize(vec3(.473,.328,-1.));
    float glimmer=max(.0,dot(ray,skyDir));
    float gleam=pow(glimmer,1378.)*smoothstep(.017,.112,abs(a)+.42*abs(b));
    float gleam2=pow(glimmer,161.);
    float rim=smoothstep(.072,.328,dot(refl,vec3(.21,.73,.06)));
    float bed=texture2D(ripples,world.xz*.631+vec2(.032*sin(clock*.13),.023*b)).r;
    float shine=texture2D(ripples,world.xz*vec2(.148,1.91)+vec2(.087*clock,.25)).r;
    vec3 green=vec3(.021,.112,.104)*(.414+.848*bed+.312*shine+.314*b);
    vec3 still=mix(green,refl*vec3(.854,.956,1.028),.152+.845*fresnel);
    still+=vec3(.043,.054,.058)*(.284+.638*pow(1.-facing,4.));
    still+=vec3(1.,.717,.398)*(.291*gleam2+2.69*gleam)*(.109+rim);
    vec2 waterRay=normalize(world.xz-cameraPosition.xz);
    float beam=pow(max(0.,dot(waterRay,normalize(skyDir.xz))),45.);
    float line=smoothstep(.021,.246,a+.79*b+.724*(shine-.48))*smoothstep(.0,.59,facing);
    still+=vec3(.447,.278,.114)*beam*line;
    col=mix(col,still,firstLight.x);
 }
`
export const dawnAir=`
 if(firstLight.z>.5 && (firstLight.x+firstLight.y)>.0001){
    vec4 past=toWorld*vec4(u*2.-1.,texture2D(depthT,u).x*2.-1.,1.);
    vec3 away=past.xyz/max(.00001,past.w)-pinhole;
    float spanW=length(away);
    vec3 aim=away/max(.001,spanW);
    float lightness=dot(col,vec3(.273,.628,.099));
    float warm=pow(max(.0,dot(aim,normalize(vec3(.473,.328,-1.)))),6.);
    if(firstLight.x>.001){
       float belt=max(.0,dot(aim,normalize(vec3(.473,.328,-1.))));
       float weight=firstLight.x;
       float haze=(1.-exp(-.026*max(.0,spanW-1.56)))*(.318+.181*warm);
       haze*=1.-smoothstep(.233,.687,aim.y)*.871;
       haze*=1.-smoothstep(116.,375.,spanW)*.694;
       vec3 vapor=mix(vec3(.259,.379,.436),vec3(.754,.601,.406),warm*.47);
       vec3 dark=mix(vec3(lightness),col,.863)*vec3(.857,.964,1.034);
       dark+=vec3(.003,.005,.008);
       dark=mix(dark,col,smoothstep(.14,.73,lightness)*.95);
       dark=mix(dark,vapor,haze*.86);
       // Integrate a thin stratum gently sliding down the stream. Noise
       // is sampled in world space so the wisps part as the bow enters.
       if(aim.y<.36 && spanW>1.77){
         float startW=1.681;
         float endW=min(31.,spanW);
         float widthW=max(0.,endW-startW);
         int steps=saving?4:lean?5:7;
         float od=0.,gold=0.;
         for(int k=0;k<7;k++){
            if(k>=steps)break;
            float q=(float(k)+.5+.583*(f-.5))/float(steps);
            float depthW=startW+widthW*q;
            vec3 w=pinhole+depthW*aim;
            vec2 drift=vec2(.047*w.x+.026*w.z-.0032*flowClock,.046*w.z+.137*w.y-.0072*flowClock);
            float curl=textureLod(tide,drift*.712,3.41).r;
            float puff=textureLod(tide,drift*1.612+vec2(.011*flowClock,.031*curl),2.54).r;
            float water=lean?.5:textureLod(tide,drift*vec2(3.1,4.8)+.17*vec2(curl,puff),2.47).r;
            float base=.464+.941*(curl-.41)+.431*(puff-.5);
            float layer=(w.y-base)*1.873;
            float b=smoothstep(.385,.676,curl+.637*(puff-.5)+.374*(water-.5));
            float density=(.08+.941*b)*exp(-layer*layer)*smoothstep(1.76,7.,depthW);
            density*=smoothstep(35.,48.,w.z);
            od+=density;
            gold+=density*(.732+.177*sin(w.x*1.53-.681*w.z+3.12*curl));
         }
         float opacity=1.-exp(-.052*od*widthW/float(steps));
         vec3 wool=mix(vec3(.356,.499,.542),vec3(.932,.753,.484),warm*gold/max(.001,od));
         dark=mix(dark,wool,min(.608,opacity));
       }
       // Morning light touches the forest canopy and breaks into fine
       // bands where the gaps between the crowns reach the low fog.
       float gap=smoothstep(1.78,6.31,spanW);
       float amber=smoothstep(5.1,13.43,spanW)*pow(belt,12.);
       vec3 glow=vec3(1.,.614,.236);
       dark+=glow*amber*(.029+.114*smoothstep(.028,.394,lightness));
       if(aim.y<.413 && spanW>3.01 && belt>.68){
         float distW=min(spanW,22.);
         vec3 hit=pinhole+aim*distW;
         vec2 m=hit.xy+hit.z*vec2(.473,.328);
         float v=dot(m,vec2(.677,-.695));
         float wash=textureLod(tide,vec2(v*.094,.34+.0028*flowClock),3.61).r;
         float needle=textureLod(tide,vec2(v*.0577,.476+.0037*flowClock),2.27).r;
         float beam=smoothstep(.409,.697,wash+.374*(needle-.484));
         dark+=vec3(.129,.098,.059)*beam*gap*pow(belt,7.)*smoothstep(-.217,.021,aim.y)*(1.-smoothstep(.132,.413,aim.y));
       }
       col=mix(col,dark,weight);
    }
    if(firstLight.y>.001){
       float rim=firstLight.y*smoothstep(1.3,7.6,z);
       float peach=smoothstep(.012,.126,col.r-col.g)*smoothstep(.001,.065,col.b-col.g+.052);
       float brightness=smoothstep(.013,.426,lightness);
       col*=1.+rim*(.191+.287*brightness);
       col+=rim*(vec3(.162,.056,.038)*peach+vec3(.048,.027,.012)*brightness);
       col+=rim*vec3(.092,.057,.029)*exp(-2.24*dist);
       // Light through the rows softens the last trees down the creek.
       float reach=smoothstep(7.44,43.,spanW)*(1.-smoothstep(50.,120.,spanW));
       float between=smoothstep(-.351,.047,aim.y)*(1.-smoothstep(.086,.493,aim.y));
       vec3 m=aim+pinhole*.0043;
       float band=textureLod(tide,vec2(.769*m.x+.341*m.y,.371),3.14).r;
       vec3 silk=vec3(.947,.722,.49)*(.644+.683*band);
       col=mix(col,silk,.317*reach*rim*between);
       col+=vec3(.119,.054,.024)*rim*band*band*smoothstep(.31,.94,lightness);
    }
 }
`
