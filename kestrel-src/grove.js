import {T,V,pi,tau,random,add} from './kit.js'
import {u,skyCode,shadowCode} from './light.js'

// Tree crowns, twigs and the understory share a shader. The last component
// of tint is compliance, so the wind leaves the root of each spray still.
function foliage(tex,distant,track){
 tex.premultiplyAlpha=true
 tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping
 tex.anisotropy=2
 const shader=new T.ShaderMaterial({uniforms:{...u,track,atlas:{value:tex}},side:T.DoubleSide,
 vertexShader:`
 attribute vec4 tint;
 attribute float marker;
 uniform float track;
 varying float cutoff;
 varying vec2 tex;
 varying vec3 pt,shade;
 uniform float time;
 void main(){
  tex=uv;shade=tint.rgb;pt=position;
  // Blend the silhouettes over several metres. Both eyes use the train's
  // distance along the track, independent of where the rider looks.
  float lod=marker>2047.?smoothstep(26.,40.,distance(pt.xz,cameraPosition.xz)):smoothstep(31.,47.,abs(marker-track));
  cutoff=`+(distant?'mix(1.01,.31,sqrt(lod))':'mix(uv.y<.25?.278:.245,1.01,lod*lod)')+`;
  float gust=sin(time*1.74+pt.x*.51+pt.z*.39)+.57*sin(time*2.76-pt.z*.47+pt.y*1.2);
  pt.xz+=tint.w*gust*vec2(.058,.024);
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
 }`,
 fragmentShader:skyCode+shadowCode+`
 uniform sampler2D atlas;
 varying float cutoff;
 varying vec2 tex;
 varying vec3 pt,shade;
 void main(){
  // Bound the footprint on edge-on foliage so neighboring atlas tiles don't bleed.
  const vec2 limit=`+(distant?'vec2(.007,.032)':'vec2(.014)')+`;
  vec4 c=textureGrad(atlas,tex,clamp(dFdx(tex),-limit,limit),clamp(dFdy(tex),-limit,limit));
  if(c.a<cutoff)discard;
  vec3 albedo=c.rgb/max(.36,c.a);
  vec3 delta=pt-cameraPosition;
  float d=length(delta);
  float sh=d<124.?litAt(pt+sun*.31):.71;
  float light=mix(sh,.73,smoothstep(94.,125.,d));
  `+(distant?`
  // Reduce the influence of the flat shadow caster across a distant crown.
  light=mix(light,.22+.52*tex.y,.68);
  `:'')+`
  float back=pow(max(0.,dot(delta/max(d,.02),sun)),6.);
  vec3 diffuse=vec3(.6,.726,.85)+vec3(.71,.57,.23)*light;
  vec3 scatter=vec3(.59,.354,.073)*back*(.15+.85*light);
  vec3 color=albedo*shade*(diffuse+scatter);
  `+(distant?`
  float edge=abs(fract(tex.x*8.)-.5);
  color*=.83+.48*edge+.105*tex.y;
  `:'')+`
  gl_FragColor=vec4(aerial(color,delta),1.);
 }`})
 return [shader,new T.MeshBasicMaterial({map:tex,alphaTest:.39,side:T.DoubleSide,colorWrite:false})]
}

function foliageMesh(parent,pair,far=false,ground=false){
 const xyz=[],uv=[],tint=[],indices=[],chain=[]
 // Permanent far trees never use the detailed crown mesh. Ground cover
 // fades by distance to the camera and is culled by strip.
 let marker=far?-2048:0
 function point(v,k,x,y,colors,ao,flex){
  xyz.push(v.x,v.y,v.z)
  const a=.008+.984*x,b=.008+.984*y
  if(far)uv.push((k+a)/8,b)
  else uv.push(((k%4)+a)/4,(3-Math.floor(k/4)+b)/4)
  chain.push(ground?2048:marker)
  tint.push(colors[0]*ao,colors[1]*ao,colors[2]*ao,flex)
 }
 function panel(origin,top,right,k,color,base,light,flex){
  const foot=k>=11?right.clone().multiplyScalar(.67):right
  const i=xyz.length/3
  point(origin.clone().sub(foot),k,0,0,color,base,0)
  point(origin.clone().add(foot),k,1,0,color,base,0)
  point(top.clone().add(right),k,1,1,color,light,flex)
  point(top.clone().sub(right),k,0,1,color,light,flex)
  indices.push(i,i+1,i+2,i,i+2,i+3)
 }
 // A bough folds along its spine, with a second bend along its span.
 function spray(origin,end,angle,width,drop,bend,twist,k,color,light,full=false){
  const side=V(-Math.sin(angle),0,Math.cos(angle)),steps=full?2:1
  for(let j=0;j<=steps;j++){
   const f=j/steps,mid=origin.clone().lerp(end,f),w=width*(.74+.26*Math.sin(f*2.61))
   mid.y+=bend*Math.sin(pi*f)
   let i=xyz.length/3
   for(let s=-1;s<=1;s++){
    const pt=mid.clone().addScaledVector(side,s*w)
    pt.y-=Math.abs(s)*w*drop+s*twist*w*(f-.28)
    point(pt,k,(s+1)/2,f,color,light*(.64+.5*f)*(s===0?1:.86),f*.69)
   }
   if(j<steps)indices.push(i,i+1,i+3,i+1,i+4,i+3,i+1,i+2,i+4,i+2,i+5,i+4)
  }
 }
 function finish(){
  if(!xyz.length)return
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('tint',new T.Float32BufferAttribute(tint,4))
  g.setAttribute('marker',new T.Float32BufferAttribute(chain,1))
  g.setIndex(indices)
  const o=add(parent,new T.Mesh(g,pair[0]))
  o.userData.depth=pair[1];o.userData.skipShadow=ground;o.renderOrder=far?5:3
  return o
 }
 return {panel,spray,finish,mark(s){marker=s}}
}

// Continuous circumferential UVs and a wide broken root collar give the
// nearest trunks some mass when seen sideways through the cab window.
function timber(parent,material){
 const xyz=[],normal=[],uv=[],ink=[],kind=[],indices=[]
 function limb(nodes,radii,color,n,seed){
  const angle=seed*tau
  let v=seed
  const tangent=nodes.at(-1).clone().sub(nodes[0]).normalize()
  const a=V(1,0,0)
  if(Math.abs(tangent.x)>.88)a.set(0,0,1)
  const b=V().crossVectors(tangent,a).normalize()
  a.crossVectors(b,tangent).normalize()
  for(let j=0;j<nodes.length;j++){
   if(j)v+=nodes[j].distanceTo(nodes[j-1])*.57
   const offset=xyz.length/3
   for(let i=0;i<=n;i++){
    let t=angle+tau*i/n
    const dir=a.clone().multiplyScalar(Math.cos(t)).addScaledVector(b,Math.sin(t))
    let rr=radii[j]*(1+Math.cos(t*4.0+seed*11)*(j<2?.138:.055))
    const p=nodes[j].clone().addScaledVector(dir,rr)
    xyz.push(...p);normal.push(...dir);uv.push(i/n+seed,v)
    const l=(j===0?.55:j===1&&n>5?.9:1)*(.88+.12*Math.cos(t*3+angle))
    ink.push(color[0]*l,color[1]*l,color[2]*l);kind.push(6,.13,0)
    if(i<n&&j){const h=offset+i-n-1;indices.push(h,h+1,h+n+1,h+1,h+n+2,h+n+1)}
   }
  }
 }
 function finish(){
  if(!xyz.length)return
  let g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  g.setAttribute('kind',new T.Float32BufferAttribute(kind,3));g.setIndex(indices)
  return add(parent,new T.Mesh(g,material))
 }
 return {limb,finish}
}

function crown(f,wood,base,h,variant,r,tone,edge){
 const broad=variant>=5,old=variant===1||variant===4
 const dx=(r()-.5)*h*.054,dz=(r()-.5)*h*.068,phase=r()*tau
 const origin=t=>base.clone().add(V(dx*t+.071*Math.sin(t*7+phase),t*h,dz*t+.06*Math.sin(t*8)))
 const radius=(.053+h*.0098)*(.83+r()*.39)*(broad?.74:1)
 const bark=broad?[.64,.566,.46]:[.43,.335,.267]
 const height=broad?.78:.985
 const levels=[-.12,0,.041,.234,.48,.71,height]
 wood.limb(levels.map(origin),[1.76,1.43,1.052,.87,.61,.34,.061].map(t=>t*radius),bark,8,r())
 if(edge)for(let k=0;k<5;k++){
  let a=phase+k*1.256
  const reach=V(Math.sin(a),0,Math.cos(a)).multiplyScalar(radius)
  wood.limb([origin(.024),origin(0).addScaledVector(reach,1.35),origin(-.018).addScaledVector(reach,3.53)],[radius*.61,radius*.41,.015],bark,4,r())
 }
 if(broad){
  for(let j=0;j<16;j++){
   const t=.228+j/16*.53,a=phase+j*2.399+(r()-.5)*.71
   const len=Math.min(h*(.114+r()*.109)*(1.13-t*.61),Math.max(1,h*.215))
   const tip=origin(t).add(V(Math.sin(a)*len,h*(.09+r()*.117),Math.cos(a)*len))
   const mid=origin(t).lerp(tip,.54).add(V((r()-.5)*len*.44,len*(r()-.44)*.4,(r()-.5)*len*.46))
   wood.limb([origin(t),mid,tip],[.45*radius,.222*radius,.029],bark,4,r())
   for(let q=0;q<8;q++){
    const angle=q*2.399+a,from=tip.clone().lerp(mid,r()*.62)
    let scale=h*(.068+r()*.068)
    let end=from.clone().add(V(scale*Math.cos(angle),scale*(.5+r()*.996),scale*Math.sin(angle)))
    f.spray(from,end,angle,scale*(.85+r()*.39),.34,.04,(r()-.5)*1.47,variant-1,tone,.68+t*.4+r()*.32)
   }
  }
  return
 }
 const skirt=old?.274+r()*.156:.084+r()*.093
 const shape=variant===2?.161:old?.225:.19
 const tiers=13+Math.floor(h*.266)
 for(let j=0;j<tiers;j++){
  const v=j/tiers,n=4+Math.floor(r()*2.52),layer=skirt+v*(.988-skirt)
  const radius=h*shape*(.79+r()*.35)*(1-.91*Math.pow(v,1.24))
  for(let k=0;k<n;k++){
   const t=layer+(r()-.5)*.045
   const a=phase+j*2.399+k*tau/n+r()*.42
   const dir=V(Math.cos(a),0,Math.sin(a))
   const len=radius*(.7+r()*.56)
   const start=origin(t),end=start.clone().addScaledVector(dir,len)
   const sag=(old?.08:-.19)+v*.62+(r()-.47)*.49
   end.y+=len*sag
   const width=len*(.315+r()*.247),side=(r()-.5)*1.54
   const needle=variant===2||variant===3?2:0
   const bright=(.73+.42*v)*(.74+r()*.39)*(.92+.13*(dir.x-dir.z))
   f.spray(start,end,a,width,.27+.34*r(),len*(v*.28-.185),side,needle+Math.floor(r()*2),tone,bright,j<7&&edge)
   if(j<9&&(k%2===0||edge&&j<5)){
    const fork=start.clone().lerp(end,.57)
    fork.y+=edge?len*(v*.28-.185):0
    if(edge&&j<6)wood.limb([start,fork],[.023+len*.011,.012],bark,3,r())
    const branch=a+(r()>.5?1:-1)*(.45+.92*r())
    let out=fork.clone().add(V(Math.cos(branch)*len*.54,len*(r()-.62)*.925,Math.sin(branch)*len*.54))
    f.spray(fork,out,branch,width*.72,.43,0,side*1.5,needle,tone,bright*.98)
    if(edge&&j<7){
     // Pendulous tips break up the silhouette when looking up at the crown.
     const tip=end.clone().addScaledVector(dir,len*.08)
     tip.y-=len*(.14+.21*Math.abs(side))
     const from=fork.clone().lerp(end,.47)
     f.spray(from,tip,a,width*.48,.36,0,side*2.7,needle+1,tone,bright*1.07)
    }
   }
  }
 }
 for(let j=0;j<4;j++){
  let a=phase+j*pi*.25
  f.panel(origin(.825),origin(1.012),V(Math.cos(a),0,Math.sin(a)).multiplyScalar(h*.043),0,tone,.72,1.21,.94)
 }
}

// Small, fully 3D blades fill the gaps between larger clumps. Fade them into
// the ground before disabling a strip to keep the moving verge continuous.
function grassMaterial(){
 return new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:shadowCode+`
  attribute vec4 blade;
  varying vec3 tint;
  uniform float time;
  void main(){
   vec3 pt=position;
   float height=blade.w;
   float d=distance(pt.xz,cameraPosition.xz);
   pt.y-=height*smoothstep(13.,23.,d);
   pt.x+=height*(sin(time*1.74+pt.x*.51+pt.z*.39)*.091+.04);
   float sh=litAt(pt+vec3(.153,.045,-.16));
   tint=blade.rgb*(vec3(.53,.66,.756)+sh*vec3(.683,.51,.22));
   gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
  }`,fragmentShader:`
  varying vec3 tint;
  void main(){gl_FragColor=vec4(tint,1.);}
 `})
}
function meadow(){
 const xyz=[],color=[]
 function scatter(x,y,z,h,slope,r){
  const seed=r()*tau
  const warm=r()<.28
  for(let i=0;i<11;i++){
   const a=i*2.4+seed,u=Math.cos(a),v=Math.sin(a)
   const len=h*(.188+.48*r()),width=.009+.016*r()
   const dx=(r()-.5)*.64,dz=(r()-.5)*.69
   const ox=x+dx,oy=y+dx*slope-.055,oz=z+dz
   const lean=len*(.13+.64*r())
   xyz.push(ox-u*width,oy,oz-v*width,ox+u*width,oy,oz+v*width,ox+v*lean,oy+len,oz-u*lean)
   const c=.56+.67*r(),green=warm?.53:.61
   const red=warm?.61:.467
   for(const l of [.34,.42,1.04])color.push(red*c*l,green*c*l,.218*c*l,l>1?len:0)
  }
 }
 function finish(p,material){
  if(!xyz.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('blade',new T.Float32BufferAttribute(color,4))
  const mesh=add(p,new T.Mesh(g,material))
  mesh.userData.skipShadow=true
  return mesh
 }
 return {scatter,finish}
}

export function nursery(worldMaterial){
 const grassShader=grassMaterial()
 const track={value:0}
 const limbs=foliage(u.boughs.value,false,track),distant=foliage(u.timberline.value,true,track)
 const updateList=[]
 function block(p,at){
  const far=foliageMesh(p,distant,true)
  const groups=Array.from({length:3},(_,i)=>{
   const b={s:at+64*(i+.5)/3,high:new T.Group(),low:new T.Group()}
   p.add(b.high,b.low);updateList.push(b)
   return {b,flora:foliageMesh(p,limbs,false,true),blades:meadow(),f:foliageMesh(b.high,limbs),wood:timber(b.high,worldMaterial),low:foliageMesh(b.low,distant,true)}
  })
  function tree(x,y,z,h,offset,s,index,seed){
   const r=random(seed),d=Math.abs(offset),broad=index===2
   const k=broad?(r()<.41?4:5):r()<.21?6:Math.floor(r()*4)
   const v=broad?k+1:k===6?7:k
   const decid=v>=5
   if(decid)h*=.84
   const base=V(x,y-.149,z),a=r()*pi,brightness=.86+r()*.30
   const tone=decid?[brightness,.91+r()*.16,.83+r()*.31]:[.65+r()*.29,.83+r()*.19,.93+r()*.33]
   const b=groups[Math.min(2,Math.floor((s-at)*3/64))]
   const close=d<14.2
   if(close){
    b.f.mark(s);b.low.mark(s)
    crown(b.f,b.wood,base,h,v,r,tone,d<9.6)
   }
   let w=h*(.224+r()*.072),n=d<26?3:2
   for(let j=0;j<n;j++){
    const angle=a+j*pi/n
    const start=V(x,y-.081*h,z),top=V(x+h*(r()-.5)*.04,y+h,z+h*(r()-.5)*.03)
    const lr=V(Math.cos(angle),0,Math.sin(angle)).multiplyScalar(w)
    ;(close?b.low:far).panel(start,top,lr,v,tone,.39,.87+r()*.25,1.17)
   }
  }
  function herb(x,y,z,h,type,r){
   const flora=groups[Math.max(0,Math.min(2,Math.floor((-z-at)*3/64)))].flora
   const start=V(x,y-.065,z),a=r()*tau
   const tone=[.84+r()*.28,.89+r()*.19,.78+r()*.27]
   if(type===8){
    for(let i=0;i<8;i++){
     const t=a+i*2.399,dir=V(Math.cos(t),0,Math.sin(t)),len=h*(.57+.49*r())
     const tip=start.clone().addScaledVector(dir,len*(.21+.69*i/8))
     tip.y+=len*(.967-.71*i/8)
     flora.spray(start,tip,t,len*.225,.48,len*.195,(r()-.5)*.91,8,tone,1.19,true)
    }
   }else{
    const thick=type===9||type===10,n=thick?5:2
    for(let j=0;j<n;j++){
     const t=a+j*2.399
     const tip=start.clone().add(V(Math.sin(t)*(thick?.54:.19),.73+.39*r(),-Math.cos(t)*(thick?.57:.21)).multiplyScalar(h))
     const lr=V(Math.cos(t),0,Math.sin(t)).multiplyScalar(h*(thick?.74:.65))
     flora.panel(start,tip,lr,type,tone,.30,1.04+r()*.27,type===11?.93:.55)
    }
   }
  }
  function grass(x,y,z,h,slope,r,s){
   const {blades,flora}=groups[Math.min(2,Math.floor((s-at)*3/64))]
   blades.scatter(x,y,z,h,slope,r)
   const angle=r()*pi,width=.364+r()*.39
   const start=V(x,y-.067,z),end=V(x+r()*.18,y+h,z+r()*.11)
   const right=V(Math.cos(angle),slope*Math.cos(angle),Math.sin(angle)).multiplyScalar(width)
   const g=.77+r()*.41
   flora.panel(start,end,right,r()<.08?13:12,[g,g,.92*g],.51,1.16,.48*h)
  }
  return {tree,herb,grass,finish(){
   far.finish()
   for(let g of groups){
    g.f.finish();g.wood.finish();g.low.finish()
    g.b.blades=g.blades.finish(p,grassShader)
    g.b.flora=g.flora.finish()
   }
  }}
 }
 return {block,update(d){
  track.value=d
  for(let b of updateList){
   const dist=Math.abs(b.s-d)
   b.high.visible=dist<58
   b.low.visible=dist>20
   if(b.blades)b.blades.visible=dist<39
   if(b.flora)b.flora.visible=dist<52
  }
 }}
}
