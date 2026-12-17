import * as T from 'three'

// A shared additive pass instead of four dynamic lights per car. Each pool
// has a narrow grid following the road grade. Only the small lamp halos face
// the camera. Opaque buildings and other cars still occlude both effects.
export function carLights(capacity,ground){
 const points=[],indices=[]
 function quad(a,b,c,d){indices.push(a,b,c,c,b,d)}
 for(const rows of [
   [[-6.5,3.5],[-4,2.6],[-2.25,2]],
   [[2.25,2],[4,2.6],[7,3.5],[11,4.8],[15,6],[21,7]]
 ]){
   for(let j=0;j<rows.length;j++){
     const [along,width]=rows[j],k=points.length
     for(const side of [-1,0,1])points.push({u:along,v:side*width,lamp:0})
     if(j){quad(k-3,k,k-2,k+1);quad(k-2,k+1,k-1,k+2)}
   }
 }
 for(const lamp of [-1,1])for(const side of [-1,1]){
   const k=points.length
   for(const u of [-1,1])for(const v of [-1,1])points.push({u,v,lamp,side})
   quad(k,k+2,k+1,k+3)
 }
 const geo=new T.BufferGeometry(),stride=7
 const data=new T.InterleavedBuffer(new Float32Array(capacity*points.length*stride),stride).setUsage(T.DynamicDrawUsage)
 geo.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geo.setAttribute('glow',new T.InterleavedBufferAttribute(data,4,3))
 const all=new Uint16Array(capacity*indices.length)
 for(let i=0;i<capacity;i++)for(let j=0;j<indices.length;j++)all[i*indices.length+j]=i*points.length+indices[j]
 geo.setIndex(new T.BufferAttribute(all,1))
 const mat=new T.ShaderMaterial({
   depthWrite:false,transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:`
     attribute vec4 glow;
     varying vec4 beam;
     void main(){
       vec4 p=modelViewMatrix*vec4(position,1.);
       beam=glow;
       if(abs(glow.z)>.5)p.xy+=glow.xy*1.7;
       else beam.w*=smoothstep(0.,1.,cameraPosition.y-position.y);
       gl_Position=projectionMatrix*p;
     }`,
   fragmentShader:`
     varying vec4 beam;
     void main(){
       bool lens=abs(beam.z)>.5;
       bool front=lens?beam.z>0.:beam.x>0.;
       vec3 hue=front?vec3(1.,.86,.59):vec3(1.,.075,.025);
       float energy;
       if(lens){
         float r=dot(beam.xy,beam.xy);
         energy=exp2(-48.*r)+.38*exp2(-7.*r);
       }else{
         float d=abs(beam.x)-2.25;
         float lateral=abs(beam.y);
         float width=.32+.14*d;
         float axis=(lateral-.65-.045*d)/width;
         float wash=lateral/(width+1.);
         energy=(.46*exp2(-1.6*axis*axis)+.17*exp2(-1.4*wash*wash));
         energy*=smoothstep(0.,.9,d)*(1.-smoothstep(0.,front?18.75:4.25,d));
         if(!front)energy*=.65;
       }
       gl_FragColor=vec4(hue,energy*beam.w);
     }`
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat),pos=new T.Vector3()
 mesh.name='Vehicle light pools';mesh.frustumCulled=false
 function car(i,matrix,dx,dz,opacity,half=2.4,span=.66,high=.91,scale=1){
   const m=matrix.elements,b=data.array
   let j=i*points.length*stride
   for(const {u,v,lamp,side} of points){
     if(lamp){
       pos.set(half*lamp,high,span*side).applyMatrix4(matrix)
     }else{
       const offset=u+Math.sign(u)*(half*scale-2.4)
       const x=m[12]+dx*offset-dz*v,z=m[14]+dz*offset+dx*v
       pos.set(x,ground(x,z)+.085,z)
     }
     b[j++]=pos.x;b[j++]=pos.y;b[j++]=pos.z
     b[j++]=u;b[j++]=v;b[j++]=lamp;b[j++]=opacity
   }
 }
 function finish(count){
   geo.setDrawRange(0,count*indices.length)
   data.clearUpdateRanges()
   if(count){
     data.addUpdateRange(0,count*points.length*stride)
     data.needsUpdate=true
   }
 }
 return {mesh,car,finish}
}
