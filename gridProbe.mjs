// Test-only WebGL probe for the two campaign browser checks.
export async function probeGrid(page){
 // Inspect the compiled materials. Three caches unchanged uniforms, so keep
 // the last value for each layer and record the restoration between frames.
 await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const {getUniformLocation,uniform4f,linkProgram,useProgram,drawElements}=gl
   const tags=new WeakMap(),locations=new WeakMap()
   let drawing
   window.gridCheck={layers:{},restoring:[],beams:0}
   gl.linkProgram=function(program){
     linkProgram.call(this,program)
     const tag=['lamp','vwall','rise','beam'].find(k=>this.getAttribLocation(program,k)>=0)
     if(tag)tags.set(program,tag)
   }
   gl.getUniformLocation=function(program,name){
     const loc=getUniformLocation.call(this,program,name)
     if(name==='gridFault'&&loc&&tags.has(program))locations.set(loc,tags.get(program))
     return loc
   }
   gl.uniform4f=function(loc,x,z,r,w){
     const tag=locations.get(loc)
     if(tag){
       gridCheck.layers[tag]=[x,z,r,w]
       if(tag==='vwall'&&w>0&&w<1)gridCheck.restoring.push(w)
     }
     uniform4f.call(this,loc,x,z,r,w)
   }
   gl.useProgram=function(program){
     drawing=tags.get(program)
     useProgram.call(this,program)
   }
   gl.drawElements=function(...args){
     if(drawing==='beam')gridCheck.beams++
     return drawElements.apply(this,args)
   }
 })
}
