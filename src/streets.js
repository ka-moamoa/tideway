import * as T from 'three'

// The map contains street centerlines, not surveys of individual lanes.
// Keep the width categories shared by the aerial map, close views and cars.
const broad=new Set(['primary','secondary','motorway','trunk'])
export const roadWidth=road=>broad.has(road.k)?13:road.k==='service'?4.6:7
export const hasShoulder=(road,pin)=>pin||road.k==='motorway'||road.k.endsWith('_link')

// Index short lists of nearby segments once per map. A single RGBA32F
// texture holds the cell index and two texels per candidate. Nothing to
// rebuild on pan, zoom, storm playback or a change of comparison side.
const step=16,cols=4800/step,rows=4400/step,stride=1024
export function streetAtlas({links,nodes},pin,parks){
 const tiles=parks?.tiles||[]
 const bins=new Array(cols*rows)
 const degree=new Uint16Array(nodes.length),radius=new Float32Array(nodes.length)
 for(const link of links){
   if(link.b||link.k==='service')continue
   for(const id of [link.from,link.to]){
     degree[id]++
     radius[id]=Math.max(radius[id],roadWidth(link)*.5)
   }
 }
 let records=0
 for(const link of links){
   if(link.b)continue
   const {p,from,to}=link
   const half=roadWidth(link)*.5
   const length=p.reduce((d,[x,z],i)=>i?d+Math.hypot(x-p[i-1][0],z-p[i-1][1]):0,0)
   // Crosswalks are stylized on longer city streets at full junctions.
   // Signed offsets from each stop line carry over bends in the polyline.
   const shoulder=hasShoulder(link,pin)
   const setback=id=>degree[id]<3||length<=25?-1000:radius[id]+(shoulder?.75:2.55)
   const start=setback(from),end=setback(to)
   const reach=half+4.65
   let distance=0
   for(let i=1;i<p.length;i++){
     const [x,z]=p[i-1],[u,v]=p[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
     if(len<.001)continue
     const x0=Math.max(0,Math.floor((Math.min(x,u)-reach+2400)/step))
     const z0=Math.max(0,Math.floor((Math.min(z,v)-reach+2000)/step))
     const x1=Math.min(cols-1,Math.floor((Math.max(x,u)+reach+2400)/step))
     const z1=Math.min(rows-1,Math.floor((Math.max(z,v)+reach+2000)/step))
     // Sign of width encodes one-way. A negative distance origin denotes
     // a gravel shoulder instead of a sidewalk on rural roads and ramps.
     const record=[x,z,dx,dz,link.o?-half:half,shoulder?-(distance+1):distance,
       distance-start,length-distance-end]
     distance+=len
     for(let j=z0;j<=z1;j++)for(let c=x0;c<=x1;c++){
       const rx=(c+.5)*step-2400-x,rz=(j+.5)*step-2000-z
       const t=Math.min(1,Math.max(0,(rx*dx+rz*dz)/(len*len)))
       if(Math.hypot(rx-dx*t,rz-dz*t)>reach+step*Math.SQRT1_2)continue
       const index=j*cols+c
       if(!bins[index])bins[index]=[]
       bins[index].push(record)
       records++
     }
   }
 }
 const height=Math.ceil((bins.length+2*records+tiles.length*2)/stride)
 const values=new Float32Array(height*stride*4)
 let tail=bins.length
 bins.forEach((bin,i)=>{
   values[i*4]=tail
   values[i*4+1]=bin.length
   for(const record of bin){values.set(record,tail*4);tail+=2}
 })
 // The spare channel indexes a park patch, even on blocks without roads.
 for(const {x0,z0,x1,z1,tx,ty,scale} of tiles){
   const {x:c,y:s}=parks.basis
   values.set([x0,z0,tx,ty,x1,z1,scale,0],tail*4)
   const size=Math.hypot(x1-x0,z1-z0)*.5+step
   const x=(c*(x0+x1)-s*(z0+z1))*.5+2400,z=(s*(x0+x1)+c*(z0+z1))*.5+2000
   for(let j=Math.max(0,Math.floor((z-size)/step));j<rows&&j*step<=z+size;j++){
     for(let k=Math.max(0,Math.floor((x-size)/step));k<cols&&k*step<=x+size;k++){
       const a=(k+.5)*step-2400,b=(j+.5)*step-2000,u=a*c+b*s,v=b*c-a*s
       const r=step*.71
       if(u>=x0-r&&v>=z0-r&&u<=x1+r&&v<=z1+r)values[4*(j*cols+k)+2]=tail
     }
   }
   tail+=2
 }
 const atlas=new T.DataTexture(values,stride,height,T.RGBAFormat,T.FloatType)
 atlas.needsUpdate=true
 return atlas
}

// Evaluate signed distance in metres on the existing terrain fragments.
// Curbs and markings follow the same surface, shadows and water as the
// aerial layer. Smooth subpixel strokes before blending to the distant map.
export const streetShader=`
uniform highp sampler2D streetData;
uniform sampler2D parkMap;
uniform vec2 parkBasis;
vec4 streetRead(int id){
  return texelFetch(streetData,ivec2(id%${stride},id/${stride}),0);
}
float paintBand(float d,float r,float aa){
  return (1.-smoothstep(r-aa,r+aa,abs(d)))*min(1.,r/aa*1.36);
}
vec3 streets(vec3 source,vec2 uv,float viewDistance){
  vec2 plan=vec2(uv.x,1.-uv.y)*vec2(4800.,4400.);
  float aa=clamp(.49*length(fwidth(plan)),.035,1.55);
  float opacity=1.-smoothstep(530.,1450.,viewDistance);
  vec2 p=plan-vec2(2400.,2000.);
  vec2 q=vec2(dot(parkBasis,p),parkBasis.x*p.y-parkBasis.y*p.x);
  vec2 gradX=dFdx(q),gradY=dFdy(q);
  if(viewDistance>2350.)return source;
  ivec2 cell=min(ivec2(plan/${step}.),ivec2(${cols-1},${rows-1}));
  ivec3 bin=ivec3(streetRead(cell.x+cell.y*${cols}).xyz);
  if(bin.z>0){
    vec4 lo=streetRead(bin.z),hi=streetRead(bin.z+1);
    if(all(greaterThanEqual(q,lo.xy))&&all(lessThanEqual(q,hi.xy))){
      vec2 inv=1./vec2(textureSize(parkMap,0));
      vec2 at=((q-lo.xy)*hi.z+lo.zw)*inv;
      vec4 park=textureGrad(parkMap,at,gradX*hi.z*inv,gradY*hi.z*inv);
      float grain=(noise(p*2.7)-.5)*(1.-smoothstep(.17,.5,aa));
      float patina=.88+.16*noise(p*.131)+.1*noise(p*.039)+.29*grain;
      source=mix(source,park.rgb*patina,park.a*(1.-smoothstep(1040.,2350.,viewDistance)));
    }
  }
  if(bin.y==0||opacity<=0.)return source;
  float edge=6.,second=6.,along=0.,center=0.;
  vec2 heading=vec2(0.),other=vec2(0.);
  vec4 style=vec4(0.);
  for(int i=0;i<bin.y;i++){
    int index=bin.x+2*i;
    vec4 line=streetRead(index),data=streetRead(index+1);
    vec2 rel=p-line.xy;
    float len=length(line.zw);
    float t=clamp(dot(rel,line.zw)/len,0.,len);
    float side=length(rel-line.zw*(t/len));
    float d=side-abs(data.x);
    if(d<edge){
      second=edge;other=heading;
      edge=d;along=t;center=side;style=data;heading=line.zw/len;
    }else if(d<second){
      second=d;other=line.zw/len;
    }
  }
  if(edge>=3.25)return source;
  // Ease the inner curb around corners, without widening straight joins.
  float corner=max(0.,1.-abs(dot(heading,other)));
  float bend=max(0.,1.-(second-edge)*.5);
  edge-=.5*bend*bend*corner;
  float width=abs(style.x);
  bool alley=width<3.,major=width>5.,oneWay=style.x<0.;
  float lead=min(style.z+along,style.w-along);
  float station=(style.y>=0.?style.y:-style.y-1.)+along;
  bool gravel=style.y<0.;
  float sidewalk=alley?.58:gravel?1.3:1.84;
  float feather=min(.72,aa);
  float cover=1.-smoothstep(sidewalk-feather,sidewalk+feather,edge);
  if(cover<=0.)return source;
  float fine=(1.-smoothstep(.18,.7,aa));
  float grain=(noise(p*3.65)-.5)*fine;
  float luma=dot(source,vec3(.212,.715,.073));
  float variation=.88+.16*noise(p*.42)+.21*grain+.12*noise(p*.075);
  // Warm concrete, expansion joints, a bright curb lip and recessed gutter.
  float joint=paintBand(mod(station+1.28,2.56)-1.28,.061,aa);
  vec3 walk=vec3(.437,.386,.314)*(1.-joint*.32*fine);
  walk=mix(walk,vec3(.69,.622,.503),paintBand(edge-.135,.125,aa)*.87);
  walk*=.78+.22*smoothstep(.0,.35,sidewalk-edge);
  if(alley)walk*=.62;
  if(gravel){
    walk=mix(vec3(.18,.16,.121),source,.2+.65*smoothstep(.06,1.5,edge));
    walk*=.92+.34*grain;
  }
  vec3 asphalt=vec3(.082,.094,.103);
  float track=abs(center-width*.5);
  asphalt*=1.-.115*paintBand(track-.81,.32,aa)*smoothstep(0.,2.5,lead);
  asphalt*=1.-.32*paintBand(edge+.24,.24,aa);
  asphalt=mix(asphalt,vec3(.076,.089,.102),storm*.64);
  vec3 ivory=vec3(.82,.799,.692);
  if(!alley){
    float clear=smoothstep(1.-aa,1.+aa,lead);
    float dash=paintBand(mod(station+4.5,9.)-4.5,1.57,aa);
    if(major){
      float middle=oneWay?dash*paintBand(center,.135,aa):paintBand(center-.202,.101,aa);
      asphalt=mix(asphalt,oneWay?ivory:vec3(.95,.58,.097),middle*clear*.94);
      float outer=paintBand(edge+.55,.102,aa)*clear;
      asphalt=mix(asphalt,ivory,outer*.73);
    }
    if(!gravel){
      float bars=paintBand(mod(center+.49,.98)-.49,.23,aa);
      float crossing=paintBand(lead,1.36,aa)*bars*(1.-smoothstep(width-.64-aa,width-.64+aa,center));
      float stopLine=major&&oneWay?paintBand(lead-2.15,.175,aa)*smoothstep(.45,.9,width-center):0.;
      asphalt=mix(asphalt,ivory,max(crossing*.79,stopLine*.9)*(1.-smoothstep(.31,.92,aa)));
    }
  }
  vec3 surface=mix(asphalt,walk,smoothstep(-feather,feather,edge));
  surface*=variation*(.88+.22*clamp(luma*4.,0.,1.));
  return mix(source,surface,opacity*cover);
}
`
