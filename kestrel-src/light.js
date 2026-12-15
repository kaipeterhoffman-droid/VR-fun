import {T,V,clamp} from './kit.js'
export const u={},sun=V(.66,.205,-.725).normalize()
for(const [k,v] of Object.entries({sun,time:0,day:1,fire:1,engineInv:new T.Matrix4(),moss:null,reflections:null,cavity:null,shadow:null,sunPV:new T.Matrix4(),terrainPV:new T.Matrix4(),treesDepth:null}))u[k]={value:v}
export async function textures(progress){
 const names='alloy alloyN wood woodN ties tiesN rust rustN sky cliff cliffN gravel gravelN ground brick bark rock grass boughs timberline firBark litter'.split(' ')
 let n=0
 await Promise.all(names.map(async name=>{
  const tex=await new T.TextureLoader().loadAsync(window.MEDIA?.[name]||'./media/'+name+'.webp')
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=name==='sky'?1:2
  u[name]={value:tex};progress(++n/names.length)
 }))
}
export const skyCode=`
uniform sampler2D sky;
uniform vec3 sun;
const vec3 haze=vec3(.84,.788,.721);
vec2 latlong(vec3 d){
 return vec2(atan(d.x,-d.z)*.15915494+.483,asin(clamp(d.y,-1.,1.))*.31831+.5);
}
vec3 heavens(vec3 d){
 vec3 tint=texture2D(sky,latlong(d)).rgb;
 float s=max(0.,dot(d,sun));
 tint=mix(tint*vec3(.72,.87,.99),tint*vec3(1.13,.99,.89),smoothstep(.35,1.,s));
 return tint+vec3(1.,.63,.25)*(.155*pow(s,14.)+.19*pow(s,350.)+1.4*smoothstep(.99980,.99991,s));
}
vec3 aerial(vec3 c,vec3 ray){
 float d=length(ray);ray/=max(.01,d);
 float f=1.-exp(-d*.0032*exp(-max(0.,ray.y)*1.51));
 vec3 h=mix(vec3(.59,.688,.77),haze,pow(max(0.,dot(ray,sun)),2.));
 c=mix(c,h,f);
 return c+vec3(.32,.176,.063)*pow(max(0.,dot(ray,sun)),15.)*(.14+.86*min(1.,d/165.));
}`
export function dome(p){
 const m=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,vertexShader:`
 varying vec3 dir;
 void main(){dir=position;gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;}
 `,fragmentShader:skyCode+`
 varying vec3 dir;
 void main(){gl_FragColor=vec4(heavens(normalize(dir)),1.);}`})
 let o=new T.Mesh(new T.SphereGeometry(50,48,24),m);o.frustumCulled=false;o.renderOrder=8;p.add(o)
}
export const shadowCode=`
uniform mat4 terrainPV;
uniform sampler2D treesDepth;
float visibility(sampler2D tex,vec3 v,vec2 stepUV,float bias){
 vec3 t=v*.5+.5;
 float outside=max(abs(v.x),abs(v.y));
 if(outside>=1.)return 1.;
 float z=t.z-bias;
 vec4 d=vec4(texture2D(tex,t.xy+stepUV).r,texture2D(tex,t.xy-stepUV).r,
 texture2D(tex,t.xy+vec2(stepUV.x,-stepUV.y)).r,texture2D(tex,t.xy+vec2(-stepUV.x,stepUV.y)).r);
 return mix(dot(smoothstep(vec4(z-.00008),vec4(z+.00008),d),vec4(.25)),1.,smoothstep(.84,1.,outside));
}
float litAt(vec3 p){
 vec3 uv=(terrainPV*vec4(p,1.)).xyz*.5+.5;
 float edge=max(abs(uv.x-.5),abs(uv.y-.5));
 if(edge>=.5)return 1.;
 vec2 pixel=uv.xy*2048.-.5;
 vec2 f=fract(pixel),q=(floor(pixel)+.5)/2048.;
 vec2 dp=vec2(1./2048.,0.);
 vec4 z=vec4(texture2D(treesDepth,q).r,texture2D(treesDepth,q+dp.xy).r,
             texture2D(treesDepth,q+dp.yx).r,texture2D(treesDepth,q+dp.xx).r);
 vec4 vis=smoothstep(vec4(uv.z-.00132),vec4(uv.z-.00116),z);
 return mix(mix(mix(vis.x,vis.y,f.x),mix(vis.z,vis.w,f.x),f.y),1.,smoothstep(.42,.5,edge));
}
`
const vertex=`
attribute vec3 kind,color;
uniform mat4 engineInv;
varying vec3 K,C,N,P,L;
varying vec2 U;
void main(){
 K=kind;C=color;U=uv;
 vec4 w=modelMatrix*vec4(position,1.);
 P=w.xyz;L=(engineInv*w).xyz;N=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const normalMap=`
vec3 relief(vec3 map,vec3 N,vec3 p,vec2 UV,float k){
 vec3 ex=dFdx(p),ey=dFdy(p);
 vec2 dx=dFdx(UV),dy=dFdy(UV);
 vec3 a=cross(ey,N),b=cross(N,ex);
 vec3 t=a*dx.x+b*dy.x,bt=a*dx.y+b*dy.y;
 float w=inversesqrt(max(1.e-12,max(dot(t,t),dot(bt,bt))));
 return normalize(N+(t*(map.x*2.-1.)+bt*(map.y*2.-1.))*k*w);
}`
export function surface(engine){
 return new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:vertex,fragmentShader:skyCode+shadowCode+normalMap+`
 varying vec3 K,C,N,P,L;
 varying vec2 U;
 uniform float time,day,fire;
 uniform sampler2D ties,wood,alloy,rust;
 `+(engine?`
 uniform highp sampler3D cavity;
 uniform mat4 engineInv,sunPV;
 uniform samplerCube reflections;
 uniform sampler2D shadow,alloyN,rustN,woodN,tiesN,rock;
 void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 vec3 eye=normalize(P-cameraPosition);
 float m=K.x,gloss=K.y;
 vec3 grain,map,base=C;
 if(m<.5||m>3.5){
  grain=texture2D(rust,U*.65).rgb*.66;
  map=texture2D(rustN,U*.98).rgb;
  float fine=texture2D(woodN,vec2(U.x*.6,U.y*3.4)).g-.5;
  map.xy+=vec2(fine*.27,fine*.63);
  vec3 wear=texture2D(rust,U*.53).rgb;
  float scuff=clamp(.18+grain.g*2.38,.21,1.45);
  base*=.56+scuff*.53;
  base=mix(base,wear*vec3(.62,.65,.7),max(0.,.35-scuff*.72)*1.2);
  gloss*=clamp(.67+grain.g*1.21,.64,1.17);
  if(m>3.5)base*=texture2D(rock,U).r*6.+.3;
 }else if(m<1.5){
  grain=texture2D(wood,U).rgb;map=texture2D(woodN,U).rgb;
  base*=grain*2.4+.24;
 }else if(m<2.5){
  grain=texture2D(ties,U).rgb;map=texture2D(tiesN,U).rgb;
  base*=grain*2.+.28;
 }else{
  grain=texture2D(rust,U).rgb;map=texture2D(rustN,U).rgb;
  base*=grain*1.38+.34;
 }
 vec3 eN=mat3(engineInv)*n;
 vec3 uvw=(L+vec3(2.,0.,12.)+eN*.045)/vec3(4.,4.8,16.);
 float ao=texture(cavity,uvw).r;
 if(C.r>.55&&C.b<C.r*.75&&gloss>.36){
   vec2 tool=vec2(L.x*2.4+L.z*.74,L.y*3.5);
   vec3 stain=texture2D(rust,tool).rgb;
   float oxidation=smoothstep(.17,.41,stain.g)*.46;
   base=mix(base,vec3(.135,.211,.144),oxidation);
   gloss*=1.-oxidation;
 }
 float shade=visibility(shadow,(sunPV*vec4(L+eN*.0075,1.)).xyz,vec2(.00038),.00047);
 float cab=smoothstep(-1.7,-.75,L.z)*(1.-smoothstep(1.25,2.,L.z))*smoothstep(1.,1.6,L.y);
 n=relief(map,n,P,U,m<.5?.42:.9);
 float direct=max(0.,dot(n,sun))*shade*day*litAt(P);
 float skyLight=clamp(.59+.35*n.y,.2,1.);
 vec3 lambert=vec3(.68,.785,.93)*(.55+.51*skyLight)*(.28+.72*day)*(1.-.26*cab);
 lambert+=vec3(1.,.74,.4)*direct*1.07;
 vec3 lamp=vec3(.28,3.36,-.31)-L,flame=vec3(.02,1.94,-.17)-L;
 float l=clamp(.165/(.062+dot(lamp,lamp)),0.,2.);
 float b=fire*clamp(.24/(.085+dot(flame,flame)),0.,2.5);
 lambert+=vec3(1.,.6,.21)*l+vec3(1.,.31,.075)*b;
 vec3 R=reflect(eye,n),localR=mat3(engineInv)*R;
 vec3 env=mix(heavens(normalize(vec3(R.x,abs(R.y)*.9+.055,R.z)))*(.25+.75*day)*(.45+.47*smoothstep(-.1,.18,R.y)), textureCube(reflections,localR,clamp(4.-gloss*3.,0.,5.)).rgb,cab*.85);
 float rim=pow(max(0.,1.-abs(dot(eye,n))),4.);
 float spec=pow(max(0.,dot(R,sun)),30.+gloss*90.)*shade*day;
 float port=smoothstep(.64,.96,abs(localR.x))*(1.-smoothstep(.3,.55,abs(localR.y)));
 float band=pow(max(0.,1.-abs(localR.y-.157)),14.);
 env+=cab*(vec3(.46,.58,.75)*port+vec3(.64,.423,.227)*band);
 vec3 metalTint=mix(vec3(1.),normalize(C+.02)*1.36,smoothstep(.35,.9,gloss));
 vec3 c=base*lambert*(1.-gloss*.31)+metalTint*((.69*gloss+.033+rim*.31)*env+vec3(1.,.82,.51)*spec*(.18+gloss*1.1));
 c+=metalTint*gloss*(vec3(1.,.52,.16)*l*pow(max(0.,dot(localR,normalize(lamp))),12.)+vec3(1.,.32,.04)*b*pow(max(0.,dot(localR,normalize(flame))),10.));
 c*=ao;c=pow(max(c,vec3(.0)),vec3(1.085));c+=K.z*C*(m>3.5?fire:1.);
 gl_FragColor=vec4(c,1.);
 }`:`
 uniform float mirrorPass;
 uniform sampler2D litter,firBark,moss,gravel,gravelN,rock,cliff,cliffN,ground,brick,bark,grass;
 void main(){
 vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
 if(mirrorPass>.5&&P.y< -13.8)discard;
 vec3 base=C;float m=K.x;
 vec2 detailUV=U;
 vec3 map=vec3(.5,.5,1.);
 if(m<.5)base*=.62+texture2D(rust,U).g*1.25;
 else if(m<1.5)base*=texture2D(wood,U).rgb*2.6+.26;
 else if(m<2.5)base*=texture2D(ties,U).rgb*2.1+.24;
 else if(m<3.5)base*=texture2D(rust,U).rgb*1.28+.44;
 else if(m<4.5){base*=texture2D(gravel,U).rgb*2.48+.22;map=texture2D(gravelN,U).rgb;}
 else if(m<5.5){base*=texture2D(brick,U).rgb*2.1+.2;}
 else if(m<6.5){
  vec3 grain=texture2D(firBark,U*.92).rgb;
  base*=mix(texture2D(bark,U*.48).rgb*2.5+.21,grain*3.95+.07,.73);
  map=vec3(.5+(grain.r-.32)*.53,.5+(grain.g-.28)*.42,1.);
 }
 else if(m<7.5){
 vec2 q=P.xz*.278;
 vec3 turf=texture2D(grass,q).rgb*2.07;
 float t=smoothstep(.117,.487,texture2D(ground,q*.095).r+.1*n.y-.08);
 vec3 loam=texture2D(ground,q*1.75).rgb;
 base*=mix(loam*2.25,turf,t)+.095;
 base*=.63+texture2D(ground,q*2.54).r*1.37;
 }else if(m<8.5){
 vec3 w=pow(abs(n),vec3(4.));w/=max(.001,w.x+w.y+w.z);
 vec3 a=P*.265;
 vec3 layers=texture2D(cliff,a.zy).rgb*w.x+texture2D(cliff,a.xz).rgb*w.y+texture2D(cliff,a.xy).rgb*w.z;
 vec2 q=vec2(P.x+P.z*.68,P.y*.88-P.z*.22)*.44;
 float grain=texture2D(rock,q*.53).r;
 detailUV=q;
 map=texture2D(cliffN,q).rgb;
 float wet=1.-smoothstep(-13.74,-12.28,P.y+grain*.6);
 base*=mix(layers,layers.bgr,vec3(.26,.51,.33))*vec3(1.76,1.61,1.37)+.093;
 base*=.66+grain*2.46-.41*wet;
 float cap=smoothstep(.42,.84,n.y+layers.g*.68+grain*.54-.47)*smoothstep(-7.,-.5,P.y);
 vec3 lichen=texture2D(ground,P.xz*.71).rgb;
 base=mix(base,lichen*vec3(.72,.92,.42),cap*.89);
 base+=vec3(.157,.177,.11)*smoothstep(.247,.352,grain)*smoothstep(-.2,.6,n.y);
 }else if(m<9.5){base*=texture2D(rock,U).rgb*4.1+.38;}
 else if(m<10.5){base*=texture2D(cliff,U).rgb*1.58+.28;}
 vec3 delta=P-cameraPosition;float d=length(delta);
 if(d<95.)n=relief(map,n,P,detailUV,.87);
 float sh=d<185.?litAt(P+n*.053):.81;
 if(m>6.5&&m<7.5){
  float cliffs=1.-smoothstep(.58,.86,n.y);
  float wet=1.-smoothstep(-13.6,-6.,P.y);
  base=mix(base*.68,texture2D(cliff,vec2(P.x+P.z*.78,P.y)*.096).rgb*.82,max(cliffs,wet));
  base*=.67+texture2D(ground,P.xz*.033).r*.79;
  float cover=texture2D(moss,vec2(.5)+vec2(P.x,P.z+720.)*vec2(2.4/512.,2.4/4096.)).r;
  if(d<43.){
   vec4 debris=texture2D(litter,P.xz*.307);
   float amount=(1.-smoothstep(24.,43.,d))*(1.-max(wet,cliffs))*(1.-.89*cover);
   base=mix(base,debris.rgb*1.12,amount*debris.a);
  }
  base*=.49+.56*cover;
 }
 float diffuse=max(0.,dot(n,sun));float groundLight=.52+.29*n.y;
 vec3 tint=vec3(.7,.84,1.)*(groundLight+.11)*(.75+sh*.25)+vec3(1.17,.825,.444)*sh*(diffuse+.085);
 float nearTrain=1.-smoothstep(1.36,2.65,abs(L.x+.65));
 float under=nearTrain*smoothstep(-10.,-8.,L.z)*(1.-smoothstep(6.,9.,L.z))*(1.-smoothstep(.1,1.3,P.y));
 tint*=1.-under*.68;
 if(m<.5&&P.y<.039&&P.y>.011){
  vec3 ref=reflect(normalize(delta),n);
  tint+=vec3(.93,.79,.67)*pow(1.-abs(dot(n,normalize(delta))),7.)*.46;
 }
 if(m>3.5&&m<4.5)tint*=.81;
 if(m>1.5&&m<2.5&&P.y<0.)tint*=.63+.37*smoothstep(-.21,-.108,P.y);
 if(m>10.5){
 vec2 uv=vec2(P.x-P.z*.82,P.y-.27*P.z)*.0098;
 vec3 crag=texture2D(cliff,uv).rgb;
 float ridge=texture2D(ground,uv*.4+crag.r*.088).g;
 float r=texture2D(rock,uv*2.6).r;
 float snow=smoothstep(154.,180.,P.y+67.*n.y+r*116.-crag.g*96.+ridge*81.);
 base=mix(vec3(.251,.294,.37)*(.14+crag.r*1.21+ridge*.85),vec3(.965,.91,.85)*(.46+.91*crag.r+r),snow);
 tint*=.72+.68*ridge;
 }
 if(m>11.5){
  base=C*(texture2D(brick,U).rgb*1.6+.52);
  float lamp=pow(.5+.5*cos((P.z+4.)*.785398),4.)*exp(-abs(P.y-2.4)*.8);
  tint=vec3(.114,.137,.183)+vec3(1.4,.644,.194)*lamp+vec3(1.,.819,.6)*exp(-length(L-vec3(0.,2.2,-15.))*.16);
 }
 if(P.z< -586.&&P.z> -711.&&P.y<1.&&m<10.5)tint*=.25+.76*exp(-abs(L.z+15.)*.18);
 vec3 c=aerial(base*(tint+K.z),delta);
 if(d<104.&&d>5.&&m<10.5&&day>.72){
  float look=dot(delta/d,sun);
  if(look>.58){
   float shafts=0.;
   for(int i=1;i<=6;i++){
    vec3 ray=mix(cameraPosition,P,float(i)*.141);
    vec3 uvz=(terrainPV*vec4(ray,1.)).xyz*.5+.5;
    shafts+=step(uvz.z-.00071,texture2D(treesDepth,uvz.xy).r);
   }
   c+=vec3(1.,.77,.42)*pow(look,6.)*shafts*.033*smoothstep(4.,23.,d)*(1.-smoothstep(78.,103.,d));
  }
 }
 gl_FragColor=vec4(c,1.);
 }`)})
}
// A local volume stores soft contact shadows even on large unbroken sheets of metal.
export function bake(geo){
 const w=128,h=152,d=512,s=w*h,n=s*d,a=new Uint8Array(n),b=new Uint8Array(n)
 const pos=geo.attributes.position,index=geo.index.array,verts=[]
 for(let j=0;j<pos.count;j++)verts.push(V(pos.getX(j)+2,pos.getY(j)*.98958,pos.getZ(j)+12).multiplyScalar(32))
 const ab=V(),ac=V(),p=V()
 for(let i=0;i<index.length;i+=3){
  const A=verts[index[i]],B=verts[index[i+1]],C=verts[index[i+2]]
  ab.subVectors(B,A);ac.subVectors(C,A)
  const steps=1+Math.ceil(1.23*Math.max(ab.length(),ac.length(),B.distanceTo(C)))
  ab.divideScalar(steps);ac.divideScalar(steps)
  for(let x=0;x<=steps;x++){
   p.copy(A).addScaledVector(ab,x)
   for(let y=0;y<=steps-x;y++){
    if(p.x>=0&&p.y>=0&&p.z>=0&&p.x<w&&p.y<h&&p.z<d)a[(p.x|0)+w*(p.y|0)+s*(p.z|0)]=255
    p.add(ac)
   }
  }
 }
 function blur(from,to,k,r){
  const size=r*2+1
  for(let j=0;j<n;j++){
   let c=0
   for(let i=-r;i<=r;i++)c+=from[j+k*i]||0
   to[j]=c/size
  }
 }
 blur(a,b,1,2);blur(b,a,w,2);blur(a,b,s,2)
 for(let i=0;i<n;i++)a[i]=clamp(1.225-b[i]*.0088,.32,1)*255
 const tex=new T.Data3DTexture(a,w,h,d);tex.format=T.RedFormat;tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;u.cavity.value=tex
}
export function lightMap(renderer,root,isTrain){
 let r=isTrain?9:162,res=isTrain?2048:2048
 const target=new T.WebGLRenderTarget(res,res)
 target.depthTexture=new T.DepthTexture(res,res,T.UnsignedIntType)
 const cam=new T.OrthographicCamera(-r,r,r,-r,.1,4*r)
 const depth=new T.MeshBasicMaterial({side:T.DoubleSide,colorWrite:false})
 const id=isTrain?'shadow':'treesDepth',pv=isTrain?'sunPV':'terrainPV'
 return function update(center,dir){
  const dest=renderer.getRenderTarget(),xr=renderer.xr.enabled
  renderer.xr.enabled=false;cam.position.copy(center).addScaledVector(dir,r*2);cam.lookAt(center);cam.updateMatrixWorld()
  u[pv].value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  renderer.setRenderTarget(target)
  let mats=[]
  let hidden=[];root.traverseVisible(o=>{if(o.isMesh&&o.userData.skipShadow){o.visible=false;hidden.push(o)}else if(o.isMesh){mats.push([o,o.material]);o.material=o.userData.depth||depth}})
  renderer.render(root,cam)
  for(let [o,m] of mats)o.material=m;for(let o of hidden)o.visible=true
  renderer.setRenderTarget(dest);renderer.xr.enabled=xr;u[id].value=target.depthTexture
 }
}
