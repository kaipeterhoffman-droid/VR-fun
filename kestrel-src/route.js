import {T,V,pi,tau,clamp,mix,smooth,random,group,add,bar,cyl,ball,ring,box,shape,mat,batch,grid} from './kit.js'
import {u,skyCode,lightMap,sun} from './light.js'
import {nursery} from './grove.js'
import {stones} from './outcrops.js'
import {decal,placard} from './engine.js'
export const END=1440, X=s=>32*Math.sin(s*.009-.4)+13*Math.sin(s*.015+.2)
export const yaw=s=>-Math.atan((X(s+1)-X(s-1))*.5)
export function path(s,x=0,y=0){let a=yaw(s);return [X(s)+x*Math.cos(a),y,-s-x*Math.sin(a)]}
const windowAt=(s,a,b,e)=>smooth(a-e,a,s)*(1-smooth(b,b+e,s))
const water=s=>Math.max(windowAt(s,244,392,31),windowAt(s,814,1108,52))
const cut=s=>windowAt(s,589,707,29)
const bridge=s=>s>=240&&s<400||s>=808&&s<1112
function ground(x,s){
 let d=Math.abs(x),shore=x>0?Math.max(windowAt(s,-165,188,80),windowAt(s,1138,1700,62),windowAt(s,716,814,16)):0
 let hills=6+6*Math.cos(x*.045+s*.032)+4*Math.sin(x*.11-s*.032)+2*Math.sin(s*.21+x*.24)+Math.sin(x*.376+s*.46)
 let height=-.48+smooth(3,45,d)*(hills+(.23*d))-smooth(65,155,d)*46
 height=mix(height,-23+Math.sin(x*.084+s*.09)*6,shore*smooth(5,38,d))
 height=mix(height,-27+Math.cos(s*.099)*6,water(s))
 height+=cut(s)*(24+12*Math.sin(s*.04+x*.1)+Math.cos(x*.24+s*.32)*2)*smooth(3.6,11,d)
 if((s<38||s>1378)&&d<7)height=-.48
 return mix(height,-34,smooth(67,132,d))
}
const m={
 rail:mat(0xb4a48a,0,.2,.86),sleep:mat(0x624733,2,.1,.64),rust:mat(0x884733,3,.1,.74),stone:mat(0xb2a692,5,.15,.22),lamp:mat(0xffc764,0,.1,1,1.4),red:mat(0xb63721,0,.15,.84),wood:mat(0xb28861,2,.1,.32),cream:mat(0xf8dab0,2,.08,.52),paint:mat(0x833425,2,.04,.43),pine:mat(0x634331,6,.05,.34),dark:mat(0x252929,0,.1,.48),roof:mat(0x445258,0,.1,.28),green:mat(0x11df88,0,.1,1,.91),rock:mat(0x8d8882,8,.115,.1),tunnel:mat(0x94776a,12,.1,.26),gravel:mat(0x9e8a79,4,.1,.42),dirt:mat(0x9c995a,7,.1,.18),blue:mat(0x58728c,11,.1,.016)
}
function mountainRange(scene,material){
 let seed=random(1093),points=Array.from({length:65536},seed)
 function noise(x,z){
  let i=Math.floor(x),j=Math.floor(z),a=x-i,b=z-j
  const v=(dx,dz)=>points[((i+dx)&255)+256*((j+dz)&255)]
  return mix(mix(v(0,0),v(1,0),a),mix(v(0,1),v(1,1),a),b)
 }
 const f=(x,z)=>{let v=0;for(let scale=256;scale>=4;scale*=.5)v+=(1-Math.abs(noise(x/scale,z/scale)*2-1))*scale*.57;return v}
 const p=group(scene)
 for(let side of [-1,1])for(let j=0;j<8;j++){
 const section=group(scene)
 grid(section,m.blue,45,26,(a,b)=>{
  b=(b+j)/8
  let x=side*(160+720*a),s=b*3260-845
  let amp=smooth(0,.49,a)
  let h=amp*(f(x,s)+64*Math.sin(s*.014)+40*Math.sin(x*.03)+49)+(1-amp)*(f(x,s)*.32-60)
  if(side===1)h-=windowAt(s,80,435,250)*134+windowAt(s,1140,1630,291)*129
  return [x+noise(x*.02,s*.02)*18,h-61+noise(x*.084,s*.08)*38,-s+noise(x*.03,s*.02)*12]
 })
 batch(section,material)
 }
 for(let side of [-1,1])grid(p,m.blue,92,36,(a,b)=>{
  let x=a*1700-850,z=(side>0?116:-END-116)+side*b*561
  return [x,smooth(0,.46,b)*(f(x,z)*1.05+43*Math.sin(.032*x)+58)+noise(x*.064,z*.082)*24-56,z]
 })
 batch(p,material)
}
function ocean(scene,renderer){
 const target=new T.WebGLRenderTarget(640,448),cam=new T.PerspectiveCamera(103,1.42857,.2,1800);u.mirror={value:target.texture};u.reflectPV={value:new T.Matrix4()};u.mirrorPass={value:0}
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:skyCode+`
 uniform float time;uniform sampler2D alloyN,gravelN,mirror;
 uniform mat4 reflectPV;
 varying vec3 p;
 void main(){
  vec3 v=normalize(p-cameraPosition);
  vec2 q=p.xz*.027;
  vec2 d=(texture2D(gravelN,q+vec2(.015,.022)*time).xy-.5)+.5*(texture2D(gravelN,q*3.4-vec2(.033,.016)*time).xy-.5);
  d+=texture2D(alloyN,q*.47+time*.008).xy-.5;
  vec3 n=normalize(vec3(d.x*.27,1.,d.y*.29));
  vec3 r=reflect(v,n);
  vec4 proj=reflectPV*vec4(p,1.);
  vec2 w=proj.xy/max(.001,proj.w);
  float edge=max(abs(w.x),abs(w.y));
  vec3 reflected=texture2D(mirror,w*.5+.5+d*vec2(.017,.044)).rgb;
  vec3 s=mix(reflected,heavens(r),smoothstep(.8,1.,edge));
  float f=pow(1.-clamp(dot(n,-v),0.,1.),3.);
  float spec=pow(max(0.,dot(r,sun)),850.);
  vec3 c=mix(vec3(.025,.166,.181)+d.x*.111,s*vec3(.84,.93,.965),.285+f*.68)+spec*vec3(1.,.84,.34)*2.;
  gl_FragColor=vec4(mix(c,aerial(c,p-cameraPosition),.34),1.);
 }`})
 let sea=add(scene,new T.Mesh(new T.PlaneGeometry(2400,3800),mat),0,-13.8,-700,-pi/2)
 sea.renderOrder=2
 let last=V(1e5,1e5,1e5),facing=V()
 return (camera,engine,d,force=false)=>{
  if(d>405&&d<722)return
  const dir=camera.getWorldDirection(V()),eye=camera.getWorldPosition(V())
  if(!force&&eye.distanceTo(last)<(renderer.xr.isPresenting?4.4:2.4)&&dir.dot(facing)>.976)return
  last.copy(eye);facing.copy(dir)
  cam.position.copy(eye);cam.position.y=-27.6-eye.y
  dir.y*=-1;cam.lookAt(dir.add(cam.position));cam.updateMatrixWorld()
  u.reflectPV.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  let dest=renderer.getRenderTarget(),xr=renderer.xr.enabled
  renderer.xr.enabled=false;sea.visible=false;engine.visible=false;u.mirrorPass.value=1
  renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(dest)
  renderer.xr.enabled=xr;sea.visible=true;engine.visible=true;u.mirrorPass.value=0
 }
}
function building(parent,x,y,z,w,d,h,angle,paint=m.paint){
 const p=group(parent,x,y,z,0,angle)
 box(p,paint,0,h/2,0,w,h,d)
 box(p,m.stone,0,-1.357,0,w+.121,2.723,d+.117)
 for(let i of [-1,1]){
  for(let j of [-1,1])box(p,m.cream,i*w*.5,h*.5,j*d*.5,.143,h,.143)
  for(let j=0;j<3;j++){
   let t=(j-1)*w*.32
   box(p,m.cream,t,h*.52,i*(d/2+.035),w*.22,h*.5,.078)
   box(p,m.dark,t,h*.52,i*(d/2+.083),w*.203,h*.46,.024)
   for(let k of [-1,1])for(let l of [-1,1])box(p,m.lamp,t+k*w*.05,h*(.52+l*.11),i*(d/2+.102),w*.083,h*.18,.013)
  }
  for(let j=0;j<3;j++){
   box(p,m.dark,i*(w*.5+.038),h*.53,(j-1)*d*.308,.105,h*.44,d*.215)
   box(p,m.lamp,i*(w*.5+.096),h*.53,(j-1)*d*.308,.03,h*.37,d*.172)
   box(p,m.dark,i*(w*.5+.121),h*.53,(j-1)*d*.308,.045,h*.386,.057)
   box(p,m.dark,i*(w*.5+.121),h*.56,(j-1)*d*.308,.045,.071,d*.191)
   box(p,m.cream,i*(w*.5+.122),h*.303,(j-1)*d*.308,.24,.11,d*.236)
  }
  box(p,m.roof,0,h+.53,i*d*.27,w+.976,.194,d*.633,0,i*Math.atan(2.55/d),0,0)
 }
 box(p,paint,0,h+.346,0,w,.896,d*.55)
 box(p,m.stone,-w*.269,h+1.33,0,.65,2.11,.67)
 box(p,m.dark,-w*.269,h+2.4,0,.8,.15,.79)
}
function station(world,s,end=false){
 const p=group(world,...path(s),0,yaw(s)),side=end?1:-1
 box(p,m.stone,side*7.68,-3.72,0,6.77,8.859,14.768)
 box(p,m.stone,side*4.245,-.073,0,4.68,1.41,42)
 box(p,m.wood,side*4.263,.694,0,4.93,.149,42.24)
 for(let z of [-8.3,8.3]){
  for(let j of [-1,1]){
   box(p,m.dark,side*4.04,.986,z+.875*j,.436,.48,.099)
   box(p,m.dark,side*4.261,1.404,z+.875*j,.091,.665,.091)
  }
  for(let j=0;j<4;j++){
   box(p,m.wood,side*(3.794+j*.138),1.264,z,.123,.083,2.32)
   box(p,m.wood,side*4.294,1.411+j*.116,z,.066,.098,2.32)
  }
 }
 for(let j=-20;j<=20;j++)box(p,m.cream,side*1.995,.778,j,.206,.018,.908)
 building(p,side*7.7,.72,0,14,6,4.27,-side*pi/2,end?m.cream:m.paint)
 for(let j of [-1,1]){
  for(let i=0;i<2;i++){
   let z=j*(12.68+3.07*i)
   cyl(p,m.dark,side*3.43,2.75,z,.062,4.194,'y',8)
   cyl(p,m.dark,side*3.43,1.09,z,.13,.664,'y',8)
   ring(p,m.rail,side*3.43,4.291,z,.113,.022,'y',12)
   if(!i){cyl(p,m.lamp,side*3.43,4.871,z,.225,.559,'y',8,.31);cyl(p,m.dark,side*3.43,5.244,z,.407,.216,'y',8,.095)}
  }
  box(p,m.dark,side*3.416,3.261,j*14.23,.145,1.06,4.12)
  decal(p,placard(end?'GULL POINT':'PINE REACH','#13342b','#ffe6ac',4.04),side*3.332,3.261,j*14.23,4.055,1,-side*pi/2)
  for(let i=0;i<5;i++){let z=j*(6.1+i*.986);box(p,m.wood,side*(3.26+.52*(i%2)),1.13,z,.84,.71,.82);for(let h of [1,1.31])box(p,m.dark,side*(3.26+.52*(i%2)),h,z,.873,.045,.855)}
 }
 for(let z of [-6,-2,2,6]){
  box(p,m.pine,side*2.94,2.364,z,.169,3.33,.17)
  for(let k of [-1,1])bar(p,m.wood,[side*2.94,3.097,z],[side*2.94,4,z+k*.921],.102,.12)
  ball(p,m.lamp,side*3.676,3.735,z,.126,.178,.126)
 }
 box(p,m.roof,side*3.885,4.194,0,3.22,.202,15.894,0,0,0,side*.141)
 box(p,m.cream,side*2.26,3.91,0,.127,.236,15.942)
}
function lighthouse(world,s,x,y){
 const p=group(world,...path(s,x,y))
 cyl(p,m.stone,0,2.25,0,7.5,5.5,'y',20,5.3)
 for(let i=0;i<4;i++)cyl(p,i===2?m.red:m.cream,0,7.5+i*5,0,4-i*.4,5.03,'y',28,3.6-i*.4)
 for(let h of [5,24.85,25.2])cyl(p,m.dark,0,h,0,h===5?4.45:3.478,.268,'y',32)
 for(let h of [25.61,26.64])ring(p,m.dark,0,h,0,3.34,.036,'y')
 for(let j=0;j<18;j++){
  let a=j*tau/18
  cyl(p,m.dark,3.34*Math.cos(a),25.862,3.34*Math.sin(a),.048,1.48,'y',6)
  if(j%2===0)cyl(p,m.dark,1.88*Math.cos(a),27.025,1.88*Math.sin(a),.088,3.46,'y',6)
 }
 cyl(p,m.lamp,0,27.066,0,1.79,3.504)
 cyl(p,m.red,0,29.652,0,2.929,1.92,'y',24,.38);cyl(p,m.dark,0,31.045,0,.118,1.579)
 for(let i=0;i<4;i++)box(p,m.dark,0,8+4.31*i,3.91-i*.35,.68,1.45,.136)
}
function boat(p,x,y,z,a){
 let o=group(p,x,y,z,0,a)
 cyl(o,m.paint,0,.373,0,1,.97,'y',10,1.42).scale.z*=3.35
 cyl(o,m.wood,0,5.62,0,.093,11.694,'y',8)
 for(let side of [-1,1]){
  const sail=new T.BufferGeometry();sail.setAttribute('position',new T.Float32BufferAttribute([0,2,.23*side,0,side<0?9:11,.23*side,0,2.68,side*3.959, .64,4.65,1.24*side],3))
  sail.setIndex([0,1,3,1,2,3,2,0,3]);sail.computeVertexNormals();shape(o,sail,m.cream)
 }
}
function viaduct(p,s){
 box(p,m.dark,0,-.423,0,3.857,.266,8.32)
 const girder=s>800
 for(let i of [-1,1]){
  const x=i*1.95
  box(p,m.rust,x,-.836,0,.188,.582,8.37)
  for(let y of [-.19,.58])box(p,m.rail,x,y,0,.058,.056,8.36)
  for(let k of [-3,-1,1,3])box(p,m.dark,x,.108,k,.065,1.022,.057)
  if(girder){
   box(p,m.rust,x,-3.38,0,.27,.29,8.42)
   for(let k=0;k<4;k++)bar(p,m.rust,[x,k%2?-1:-3.37,2*k-4],[x,k%2?-3.37:-1,2*k-2],.135,.149)
  }
  if(!girder||s%24===12){
   bar(p,m.wood,[x*1.88,-15.5,-4],[x,-.8,-4],.373,.382)
   bar(p,m.wood,[-x*1.71,-13.08,-4],[x*.994,-1.382,-4],.285,.256)
  }
 }
}
function arch(p,s){
 const portal=s===592||s===704
 if(portal){
  const out=s===592?1:-1
  box(p,m.stone,0,7.13,out*4.33,11.47,1.806,.94)
  box(p,m.rail,0,8.09,out*4.33,11.79,.19,1.06)
  decal(p,placard('SUMMIT   •   1897','#202a2a','#f2cd84',5.11),0,7.12,out*4.82,4.33,.844,out>0?0:pi)
  for(let i of [-1,1]){
   box(p,m.stone,i*4.623,3.576,out*4.121,1.41,8.202,2.2)
   box(p,m.rail,i*4.623,7.635,out*4.121,1.61,.34,2.391)
  }
 }
 for(let i of [-1,1]){
  for(let h of [.59,.728,.801])bar(p,m.dark,[i*3.095,h,-4.36],[i*3.095,h,4.36],.064,.045)
  box(p,m.tunnel,i*3.41,1.273,0,.47,3.766,8.87)
  if(portal)box(p,m.stone,i*6.441,2.72,0,6.711,7.863,8.464)
  box(p,m.lamp,i*3.131,2.4,0,.134,.312,.231)
  box(p,m.dark,i*3.131,2.596,0,.235,.08,.32)
 }
 for(let j=0;j<16;j++){
  let a=(j+.5)*pi/16
  box(p,m.tunnel,Math.cos(a)*3.415,3+Math.sin(a)*3.415,0,.492,.714,8.48,0,0,0,a)
  if(portal)box(p,m.stone,Math.cos(a)*3.67,3+Math.sin(a)*3.67,0,1.08,.726,8.799,0,0,0,a)
 }
 box(p,m.rock,0,8.798,0,26,5.098,8.994);box(p,m.gravel,0,-.375,0,6.85,.14,8.8)
}
export function landscape(scene,renderer,material){
 const reflect=ocean(scene,renderer);mountainRange(scene,material)
 const world=group(scene),lots=[],plants=nursery(material),rand=random(4849)
 const shade=document.createElement('canvas')
 shade.width=512;shade.height=4096
 const ctx=shade.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,512,4096)
 const brush=document.createElement('canvas');brush.width=brush.height=64
 const ink=brush.getContext('2d'),grad=ink.createRadialGradient(32,32,0,32,32,32)
 grad.addColorStop(0,'#000');grad.addColorStop(.4,'#0009');grad.addColorStop(1,'#0000')
 ink.fillStyle=grad;ink.fillRect(0,0,64,64)
 function shadow(x,z,r,a){
  ctx.globalAlpha=a;ctx.drawImage(brush,256+2.4*(x-r),2048+2.4*(z+720-r),4.8*r,4.8*r)
 }
 u.moss.value=new T.CanvasTexture(shade);u.moss.value.flipY=false
 const depth=lightMap(renderer,world,false)
 const r=()=>rand(),rockRandom=random(345608)
 const rocks=stones.map(([points,triangles])=>{
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(Array.from(atob(points),ch=>ch.charCodeAt(0)/127.5-1),3))
  g.setIndex(Array.from(atob(triangles),ch=>ch.charCodeAt(0)))
  g.computeVertexNormals()
  const out=g.toNonIndexed(),n=out.attributes.normal
  out.deleteAttribute('normal');out.computeVertexNormals()
  const flat=out.attributes.normal
  for(let i=0;i<n.count;i++){
   const v=V().fromBufferAttribute(flat,i).lerp(V().fromBufferAttribute(n,i),.58).normalize()
   flat.setXYZ(i,...v)
  }
  return out
 })
 function stone(p,x,y,z,w,h,t=w){
  const near=Math.abs(x-X(-z))<15&&y<3
  const id=Math.floor(rockRandom()*6)
  const rock=rocks[id+(near?6:0)]
  const o=shape(p,rock,m.rock,x,y,z,r()*.3,r()*tau,r()*.31)
  if(z< -562&&z> -726)o.rotation.set(0,0,0)
  o.scale.set(w,h,t);shadow(x,z,w*1.92,.95)
  if(p.userData.distant){
   const low=shape(p.userData.distant,rocks[id+12],m.rock,x,y,z)
   low.scale.copy(o.scale);low.rotation.copy(o.rotation)
  }
 }
 const features=group(world),villages=[]
 for(let s of [0,END]){
  let platform=group(world)
  station(platform,s,s>0)
  batch(platform,material)
  villages.push({village:platform,s})
 }
 for(let [s,x] of [[154,69],[1039,74]]){
  const [a,,b]=path(s,x);stone(features,a,-14,b,26,12,23);lighthouse(features,s,x,-6)
  building(features,a+10,-5.33,b+3,8,6,4.15,1.24)
  box(features,m.stone,a+10,-8.13,b+3,10,5.8,10)
  for(let i=0;i<28;i++){let t=i/28*tau;stone(features,a+22*Math.cos(t),-14,b+19*Math.sin(t),2+r()*6,1+r()*6)}
 }
 // The fishing port sits on piles, with a long timber pier and a row of sheds.
 const port=group(world,...path(1338,51,-13.79),0,yaw(1338))
 box(port,m.wood,0,1,0,8,.64,76)
 box(port,m.wood,10,1,22,25,.64,5)
 for(let i=-9;i<=9;i++)for(let x of [-3.76,3.76]){
  cyl(port,m.pine,x,.5,i*4,.29,3.81,'y',7)
  cyl(port,m.cream,x,2.335,i*4,.32,.252,'y',7)
 }
 for(let j of [-3,-2,-1,0,1,3])building(port,2,1.32,j*10,7.6,6.9,3.62+(j%2)*.55,pi*.5,j%2?m.paint:m.cream)
 for(let j=0;j<3;j++)boat(port,-7,0,21-8*j,.16*j)
 batch(port,material);villages.push({village:port,s:1338})
 for(let s of [76,128,371,846,914,1016,1124,1244,1313,1414]){
  const x=58+r()*110;boat(features,...path(s,x,-13.754),r()*2.5)
 }
 for(let i=0;i<23;i++){
  let s=1130+r()*260,x=-18-r()*38
  let village=group(world)
  villages.push({village,s})
  building(village,...path(s,x,ground(x,s)-2.1),6+r()*4,5+r()*2,4+r()*3,r(),i%3?m.cream:m.paint)
  batch(village,material)
 }
 batch(features,material)
 for(let a=-128;a<END+176;a+=64){
  let chunk=group(world),scenery=group(chunk),detail=group(chunk),stand=plants.block(chunk,a)
  const boulders=group(chunk),distant=group(chunk)
  boulders.userData.distant=distant
  lots.push({chunk,detail,boulders,distant,s:a+32})
  let xx=[-166,-131,-106,-85,-71,-58,-48,-38,-30,-23,-18,-14,-11,-8,-6,-4,-2,0,2,4,6,8,11,14,18,23,30,38,48,58,71,85,106,131,166]
  grid(scenery,m.dirt,xx.length-1,22,(_,v,i)=>{let s=a+64*v;return path(s,xx[i],ground(xx[i],s))})
  for(let j=0;j<8;j++){
   let s=a+j*8+4,g=group(detail,...path(s),0,yaw(s)),len=8*Math.sqrt(1+((X(s+2)-X(s-2))*.25)**2)+.052
   if(bridge(s))viaduct(g,s)
   else box(g,m.gravel,0,-.386,0,3.47,.386,len)
   if(s>=588&&s<=708)arch(g,s===588?592:s===708?704:s)
   for(let i of [-1,1]){
    box(g,m.rust,i*.826,-.075,0,.108,.163,len+.008)
    box(g,m.rail,i*.826,.009,0,.092,.035,len+.009)
   }
   for(let k=0;k<12;k++){
    const z=(k-5.5)*len/12
    box(g,m.sleep,0,-.179,z,2.75,.129,.24)
    for(let i of [-1,1])box(g,m.dark,.826*i,-.098,z,.314,.041,.15)
   }
   if(j%4===2&&!bridge(s)&&!cut(s)&&s>31&&s<1406){
    if(!bridge(s+32)&&!cut(s+32)&&s+32<1406){
     for(let offset of [-.85,.85]){
      for(let n=0;n<4;n++){
       let f=k=>path(s+k*8,-3.68+offset,6.795-.51*Math.sin(k*pi/4))
       bar(detail,m.dark,f(n),f(n+1),.017,.017)
      }
     }
    }
    const x=-3.68
    cyl(g,m.pine,x,3.158,0,.128,7.848,'y',8,.093)
    for(let y of [5.984,6.567]){
     box(g,m.wood,x,y,0,2.09,.147,.167)
     for(let v of [-.85,-.39,.39,.85])cyl(g,m.cream,x+v,y+.166,0,.064,.241,'y',7)
    }
   }
   if([36,220,524,756,1164,1324,1428,1468].includes(s)){
    cyl(g,m.dark,2.78,2.11,0,.093,5.54,'y',8)
    box(g,m.dark,2.78,4.55,0,.511,1.046,.256)
    for(let y of [4.32,4.79])cyl(g,(s<1440?y<4.5:y>4.5)?(s<1440?m.green:m.red):m.dark,2.78,y,.166,.163,.142,'z',12)
    box(g,m.cream,2.78,3.338,0,.469,.642,.101)
    decal(g,placard(s===1324?'B':'W','#fff1c5','#151912',1),2.78,3.338,.062,.431,.503)
   }
  }
  for(let j=0;j<395;j++){
   const s=a+r()*64,i=r()<.5?-1:1,x=i*(4.7+r()**1.12*108),h=ground(x,s)
   if(h< -9||x>1&&s>1150&&s<1390&&x<39||cut(s)>.3||((s<33&&x<0||s>1405&&x>0)&&Math.abs(x)<14)||s>-16&&s<32&&x>0&&x<19)continue
   let [xx,,z]=path(s,x),height=Math.min(6.1+r()**1.27*24,(Math.abs(x)-2.53)*4.41)
   let k=r()<(s>397&&s<597?.32:.034)?2:Math.floor(r()*2)
   shadow(xx,z,height*.295,.65);shadow(xx,z,1.215,.77)
   const seed=((r()*0x7fffffff)|0)^((r()*0x7fffffff)|0)
   stand.tree(xx,h,z,height,x,s,k,seed)
  }
  for(let j=0;j<480;j++){
   let s=a+r()*64,x=(r()<.5?-1:1)*(1.68+r()**2*15),h=ground(x,s)
   if(h< -7||cut(s)>.05||s<24&&x<0||s>1418&&x>0)continue
   let [xx,,z]=path(s,x);shadow(xx,z,.816,.44)
   const scale=r(),spread=r(),card=r(),a0=r(),b0=r()
   const local=random(Math.floor(a0*0x7fffffff))
   const forestFloor=Math.abs(x)>4&&s>34&&s<1390&&!(s>1150&&x>0)
   const type=forestFloor&&card<.19?8:forestFloor&&card<.37?9+Math.floor(b0*2):card>.94?11:card>.82?14+Math.floor(b0*2):card>.54?13:12
   const tall=type===8?.52+scale*.86:type<11?.68+scale*.98:.34+.65*scale
   stand.herb(xx,h,z,tall,type,local)
   if(spread<.5&&type>10)stand.herb(xx+.31,h-.01,z-.21,tall*.79,12,local)
  }
  // Vary density and blade height independently of the seed for the route.
  const blade=random(178561+a)
  for(let j=0;j<1140;j++){
   let s=a+64*blade(),x=(blade()<.5?-1:1)*(1.73+blade()**1.3*9.2)
   if(cut(s)>.05||bridge(s)||s<24&&x<0||s>1418&&x>0)continue
   const y=ground(x,s)
   if(y< -6.4)continue
   const [px,,pz]=path(s,x),slope=ground(x+.5,s)-ground(x-.5,s)
   const size=.516+.446*blade()+.176*Math.sin(s*.75+x*1.27)
   shadow(px,pz,.66,.244)
   stand.grass(px,y,pz,size,slope,blade,s)
  }
  for(let j=0;j<115;j++){
   let s=a+64*r(),x=(r()<.5?-1:1)*(3.4+r()**1.5*39),h=ground(x,s)
   if(h< -16||s>1170&&x>0&&h> -5||s<49&&x>0||cut(s)>.08||((s<29||s>1414)&&Math.abs(x)<11))continue
   let [xx,,z]=path(s,x),v=.461+r()*Math.min(6,(Math.abs(x)-3)*.55)
   stone(boulders,xx,h-.25,z,v,v*(.52+r()*.91))
   if(Math.abs(x)<10&&v>.68){
    let rr=random((s*739)*8|0)
    for(let k=0;k<3;k++){
     const tx=x+rr()*.65-.325,ts=s+(k%2?1:-1)*v*(.8+rr()*.62),ty=ground(tx,ts)
     const [px,,pz]=path(ts,tx)
     stand.herb(px,ty,pz,.55+rr()*.55,k===0?9:8,rr)
    }
   }
  }
  if(a>=512&&a<768)for(let j=0;j<55;j++){
   const s=584+r()*128,x=(r()<.5?-1:1)*(11+r()*10),[xx,,z]=path(s,x)
   stone(boulders,xx,3,z,Math.abs(x)*.39,5+r()*17,3+r()*2.4)
   if(s>595&&s<704)stone(boulders,X(s),15,-s,11,4+r()*2,10)
  }
  for(let j=0;j<32;j++){
   let s=a+64*r(),x=(r()<.5?-1:1)*(17+r()*86),h=ground(x,s)
   if(h< -19||h> -3)continue
   const [xx,,z]=path(s,x),v=2+r()*6;stone(boulders,xx,h-1,z,v,v*(.6+r()*.68))
  }
  stand.finish();batch(scenery,material);batch(detail,material)
  batch(boulders,material);batch(distant,material)
  delete boulders.userData.distant
 }
 let prev=-999
 const update=function(s){
  plants.update(s)
  for(let v of villages)v.village.visible=Math.abs(v.s-s)<271
  for(let item of lots){
   const d=Math.abs(item.s-s)
   item.chunk.visible=d<337
   item.detail.visible=d<165
   item.boulders.visible=d<107
   item.distant.visible=d>=107
  }
  if(Math.abs(s-prev)>88){
   prev=s;depth(V(...path(s+36)),sun)
  }
 }
 update.reflect=reflect
 return update
}
