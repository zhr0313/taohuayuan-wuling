const {run}=require('./room.cjs')
run(async(p,snap,log)=>{
 const modes=await p.evaluate(({n,stop})=>{
    gotoLesson(stop)
    for(let i=0;i<13;i++)checkPose(.15)
    take(.035)
    if(stop===10){
      document.getElementById('portrait').click()
      for(let i=0;i<14;i++)take(.111)
    }
    const {gl,scene,cam,actors,rt,post,eye}=inspectRenderer()
    const width=rt.width,height=rt.height
    const faces=[],hide=[]
    scene.traverseVisible(o=>{
       if(o.isMesh||o.isPoints||o.isSprite){
         if(o.material.customProgramCacheKey().startsWith('skin /actor'))faces.push(o)
         else hide.push(o)
       }
    })
    hide.forEach(o=>o.visible=false)
    const initial=faces.map(o=>({o,m:o.material,pre:o.material.onBeforeCompile,key:o.material.customProgramCacheKey}))
    const ctx=gl.getContext(),pix=new Uint8Array(4)
    const frame=()=>{gl.setRenderTarget(rt);gl.render(scene,cam);gl.setRenderTarget(null);gl.render(post,eye)}
    const force=()=>ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,pix)
    window.states={}
    window.timeMode=mode=>{
      if(mode.startsWith('mix'))hide.forEach(o=>o.visible=true)
      else hide.forEach(o=>o.visible=false)
      if(!mode.startsWith('mix')&&!['standard','standard0','standard1'].includes(mode))for(const {o,m,pre,key} of initial){
         if(mode==='touch'){m.needsUpdate=true;continue}
         m.customProgramCacheKey=()=>key()+' test: '+mode
         m.onBeforeCompile=(s,r)=>{
           pre(s,r)
           let src=s.fragmentShader
           if(mode==='basic')src=src.replace(/void main\(\) \{[\s\S]+$/,'void main(){gl_FragColor=vec4(.37,.29,.14,.38);}')
           if(mode==='blinn'||mode==='albedo')src=src.replace('gl_FragColor.a=.386;',mode==='blinn'?'gl_FragColor=vec4(.5+.5*normal,.38);':'gl_FragColor=vec4(diffuseColor.rgb,.38);')
           if(mode==='clean'||mode==='diode'||mode==='matte'){
             let a=src.indexOf('vec3 mm=vRest*1000.'),b=src.indexOf('microShadow=clamp(',a),end=src.indexOf(';',b)+1
             if(a<0||b<0)throw Error('no pigment '+a+'/'+b)
             src=src.slice(0,a)+'fineScatter=.2;polish=.65;microShadow=.7;'+src.slice(end)
             src=src.replace(/float skinHeight=neckHeight[\s\S]*?roughnessFactor=clamp\(\.568.*?;/,'roughnessFactor=.56;')
           }
           if(mode==='noKey'||mode==='diode'||mode==='matte')src=src.replace('softShadow(keyNDL)','0.')
           if(mode==='matte')src=src.replace('#define RE_Direct RE_Epidermis','#define RE_Direct RE_Direct_Physical')
           s.fragmentShader=src
         }
         m.needsUpdate=true
      }
      const scale=mode==='s720'?.667:mode==='s480'?.43:1
      rt.setSize(Math.round(width*scale),Math.round(height*scale))
      for(let j=0;j<6;j++)frame()
      force()
      let start=performance.now()
      for(let i=0;i<n;i++)frame()
      force()
      const ms=+((performance.now()-start)/n).toFixed(2)
      const m=initial[0].m,props=gl.properties.get(m),prog=props.currentProgram
      const uniforms=Array.from({length:ctx.getProgramParameter(prog.program,ctx.ACTIVE_UNIFORMS)},(_,i)=>{
         const u=ctx.getActiveUniform(prog.program,i)
         return [u.name,ctx.getUniform(prog.program,ctx.getUniformLocation(prog.program,u.name))]
      })
      states[mode]=[ctx.getShaderSource(prog.vertexShader),ctx.getShaderSource(prog.fragmentShader),prog.cacheKey,Object.fromEntries(uniforms)]
      const data=gl.domElement.toDataURL('image/jpeg',.89)
      window.snapshot=data.split(',')[1]
      return [ms,data.length]

    }
    return [initial.length,...portraitInfo()]
 },{n:+process.env.N||21,stop:+process.env.S||10})
 log('mode',modes)
 for(const key of ['mix0','standard','standard0','touch','standard1','mix1','full','mix2','fullagain']){
   log(key,await p.evaluate(key=>timeMode(key),key))
   require('fs').writeFileSync('test/'+process.env.PREFIX+'-'+key+'.jpg',Buffer.from(await p.evaluate(()=>window.snapshot),'base64'))
 }
 const info=await p.evaluate(()=>states)
 const fs=require('fs')
 for(const key of Object.keys(info)){
   const [v,f,cache,params]=info[key]
   fs.writeFileSync('test/diag-'+key+'.json',JSON.stringify([cache,params],null,1))
   fs.writeFileSync('test/diag-'+key+'.glsl',[v,f].join('\n//--new stage--\n'))
 }
},{width:1820,height:998})

