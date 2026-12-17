import * as T from 'three'
// Tileable spectra. Store two slopes, height and a short crest mask in one
// mipmapped texture. Filtering removes distant shimmer without per-pixel loops.
export function waveTile(){
 const n=256,pix=new Uint8Array(n*n*4)
 const waves=[[2,5,1],[4,9,.69],[-3,13,.59],[-7,6,.39],[11,14,.38],[17,-7,.27],[19,24,.24],[-18,31,.21],[29,6,.13],[3,36,.18],[12,43,.1],[36,15,.07]]
 const modes=waves.map(([x,y,a],i)=>[x,y,a,i*2.773,a/Math.hypot(x,y)])
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let dx=0,dz=0,h=0
  for(let [x,z,amp,off,w] of modes){
    let t=(x*i+z*j)*Math.PI*2/n+off,v=w*Math.cos(t)
    dx+=x*v;dz+=z*v;h+=amp*Math.sin(t)
  }
  const k=(j*n+i)*4
  for(const [c,f] of [dx*1.3,dz*.84,h*.72,h*1.6-1.5].entries())pix[k+c]=Math.min(255,Math.max(0,128+f*66))
 }
 const tex=new T.DataTexture(pix,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter
 tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true
 return tex
}
export const optics=`
uniform sampler2D waves;
uniform float streaks;
vec3 swell(vec2 pos,float freq,float offset){
 vec2 uv=pos*freq;
 vec3 a=texture2D(waves,uv+vec2(.003,-.036)*offset).rgb;
 vec3 b=texture2D(waves,mat2(.94,.342,-.342,.94)*uv*1.91+vec2(-.022,-.043)*offset).rgb;
 return (a*.62+b*.38)*2.-1.;
}
float drops(vec2 p,float t){
 vec2 cell=floor(p);
 float k=hash(cell),phase=fract(t*1.32+k*6.7);
 float r=length(fract(p)-(.35+.3*vec2(k,hash(cell+19.7))));
 return (1.-smoothstep(.008,.046,abs(r-.36*phase)))*phase*(1.-phase)*4.;
}
float specular(vec3 eye,vec3 n){
 vec3 h=normalize(eye+mix(skySun,moonDir,afterDark));
 return pow(max(0.,dot(h,n)),114.);
}
`
export const riverOptics=`
uniform vec3 bow;
void main(){
 vec3 eye=normalize(cameraPosition-world);
 float dist=distance(world,cameraPosition);
 vec2 p=world.xz;
 // Break up the tiling with broad, slowly translating changes in direction.
 vec3 gust=swell(p,.0029,clock*.16);
 vec2 wind=p+vec2(6.,8.)*gust.yz;
 vec3 ripple=swell(wind,.021,clock)+gust*.31;
 float glitter=0.,foam=0.;
 if(detail>.5){
   vec3 fine=swell(p+gust.xz*2.8,.066,clock*1.17);
   ripple+=fine*.76;
   ripple+=swell(mat2(.52,.85,-.85,.52)*p,.174,clock*1.47)*.36;
   glitter=smoothstep(.64,1.3,ripple.z+.3*fine.x)*(.55+.35*storm);
   float rain=streaks*storm*(1.-smoothstep(130.,600.,dist));
   if(rain>.01)ripple.y+=drops(p*.67,clock)*rain*.66;
   vec2 dir=vec2(cos(bow.z),sin(bow.z));
   vec2 rel=p-bow.xy;
   float u=-dot(rel,dir),v=abs(dot(rel,vec2(-dir.y,dir.x)));
   float trail=1.-smoothstep(0.,300.,u);
   float band=abs(v-14.-.2*u-ripple.z*3.);
   foam=trail*smoothstep(-88.,-15.,u)*(1.-smoothstep(.3,6.,band))*(.54+.39*fine.z);
   if(u>72.)foam+=smoothstep(72.,92.,u)*trail*(1.-smoothstep(8.,25.,v))*(.48+.35*fine.z);
 }
 vec3 n=normalize(vec3(ripple.x*.15,1.,ripple.y*.18));
 float gustStrength=smoothstep(-.4,.6,gust.z);
 float fresnel=.045+.91*pow(1.-clamp(dot(n,eye),0.,1.),3.);
 float sun=specular(eye,n);
 vec3 col=mix(vec3(.046,.222,.266),vec3(.11,.423,.453),.4+.23*gustStrength+.26*ripple.z);
 col=mix(col,col*vec3(.205,.28,.46),afterDark);
 vec3 sky=mix(haze,vec3(.32,.57,.75),(.22+.23*storm)*(1.-afterDark));
 vec3 reflectedColor=sky;
 if(detail>.5&&mode<.5&&inland<.5){
   vec2 uv=projected.xy/projected.w*.5+.5;
   uv.y=1.-uv.y;
   vec2 warping=vec2(.008,.021)*ripple.xy;
   reflectedColor=sqrt(max(vec3(0.),texture2D(reflected,clamp(uv+warping,.001,.999)).rgb));
 }
 col=mix(col,mix(sky,reflectedColor,.82),.14+.70*fresnel);
 vec3 glint=mix(mix(vec3(1.,.87,.66),vec3(1.,.49,.16),twilight),vec3(.30,.48,.74),afterDark);
 col+=glint*sun*(1.15-.68*storm)+vec3(.09,.15,.16)*ripple.z*(1.-.63*afterDark);
 col+=vec3(.69,.9,1.)*glitter*(.15+.24*storm)*(1.-.64*afterDark);
 col=mix(col,vec3(.84,.96,.96)*(1.-.56*afterDark),min(.88,foam));
 col=mix(col,haze,smoothstep(850.,2670.,dist-max(0.,cameraPosition.y-535.)));
 if(mode>.5)col=mix(col,vec3(.062,.17,.222),.73);
 gl_FragColor=vec4(col,1.);
}`
export const floodOptics=`
      if(mode<.5 && detail>.5){
        if(water>.015){
          vec2 p=vec2(vMapUv.x*4800.-2400.,2400.-vMapUv.y*4400.);
          vec2 uv=(vec2(vMapUv.x,1.-vMapUv.y)*vec2(240.,220.)+.5)/vec2(241.,221.);
          // The hourly net cell exchange sets direction. Phase and speed
          // are artistic, never velocities to use for flood safety.
          vec2 dir=(texture2D(motion,uv).rg*255.-128.)/127.;
          float amount=min(1.,length(dir));
          float fade=1.-smoothstep(320.,1300.,length(vViewPosition));
          vec3 breeze=swell(p,.0072,clock*.3);
          vec2 drifting=p+breeze.xy*1.95;
          float t=clock*.31,q=fract(t),r=fract(t+.5);
          vec3 a=texture2D(waves,(drifting-dir*q*10.)*.028).rgb;
          vec3 b=texture2D(waves,(drifting-dir*r*10.)*.028).rgb;
          vec3 ripple=(2.*mix(a,b,abs(q*2.-1.))-1.)*(.39+.89*amount)+swell(p,.087,clock)*(.42+.32*storm)+breeze*.32;
          float raindrop=0.;
          if(streaks>.5&&storm>.04&&fade>.4){
            raindrop=drops(p*.63,clock)*storm*fade;
            ripple.y+=raindrop*.44;
          }
          vec3 eye=normalize(cameraPosition-vec3(p.x,groundPlane,p.y));
          vec3 n=normalize(vec3(ripple.x*.147,1.,ripple.y*.173));
          float rim=pow(1.-clamp(dot(n,eye),0.,1.),2.7);
          float covered=smoothstep(.02,.115,water+.022*ripple.z);
          float chop=smoothstep(.25,.97,ripple.z)*(.26+.74*amount);
          vec2 trail=vec2(dot(drifting,dir),dot(drifting,vec2(-dir.y,dir.x)));
          float ribbon=texture2D(waves,trail*vec2(.005,.055)-vec2(.031*clock,0.)).a;
          float froth=chop*(.35+.75*ribbon);
          vec3 pool=mix(vec3(.011,.186,.257),vec3(.006,.089,.134),smoothstep(.15,.64,water));
          vec3 ref=mix(vec3(.395,.645,.72),vec3(.31,.46,.59),storm);
          ref=mix(ref,vec3(.52,.215,.112),twilight*.68);
          ref=mix(ref,vec3(.058,.134,.258),afterDark);
          if(inland>.5){
            vec2 at=gl_FragCoord.xy/pixels;at.y=1.-at.y;
            vec3 image=texture2D(envMapWater,clamp(at+vec2(.009,.025)*ripple.xy,.002,.998)).rgb;
            ref=mix(ref,image,.72*fade);
          }
          vec3 waterColor=mix(pool,ref,.15+.64*rim);
          float rough=froth*.89;
          float edge=(1.-covered)*smoothstep(.025,.064,water)*(.28+amount)*(.68+.72*ripple.z);
          source=mix(source,waterColor,covered*.96);
          totalEmissiveRadiance+=covered*afterDark*vec3(.002,.019,.036);
          totalEmissiveRadiance+=(1.-.51*afterDark)*(covered*(vec3(.006,.022,.031)+vec3(.015,.041,.061)*ripple.z+
            vec3(.42,.74,.85)*(rough*.49+raindrop*.19)+
            vec3(1.,.92,.77)*specular(eye,n)*.71)+vec3(.26,.64,.67)*edge);
        }
      }`
