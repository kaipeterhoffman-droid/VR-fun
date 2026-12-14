import {T,V,pi,tau,random,group,add,box,cyl,bar,ball,pipe,ring,mat,batch,shape,canvas,clamp} from './kit.js'
import {u,bake} from './light.js'
const black=mat(0x191c1e,0,.21,1.2),iron=mat(0x373739,0,.37,1.13),steel=mat(0x8c8980,0,.81,2),brass=mat(0xe59639,0,.92,2.3),gold=mat(0xffcc64,0,.75,2.6),copper=mat(0xb55c31,0,.7,1.8),red=mat(0xb81e14,0,.36,1.3),body=mat(0x0b4d46,0,.42,.82),wood=mat(0xaf8157,1,.12,.63),coal=mat(0x292723,4,.15,1.6),lit=mat(0xffc260,0,.2,1,1.26),dark=mat(0x0c0c0e,0,.02),leather=mat(0x653327,3,.12,2.1)
const rng=random(983)
function bolts(p,x,y,z,r,n,m=steel,size=.014){
 for(let i=0;i<n;i++){const a=i*tau/n;cyl(p,m,x+r*Math.sin(a),y+r*Math.cos(a),z,size,.021,'z',6)}
}
export function decal(p,tex,x,y,z,w,h,angle=0,round=false){
 let mesh=add(p,new T.Mesh(round?new T.CircleGeometry(w/2,64):new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false})),x,y,z,0,angle)
 tex.colorSpace=T.SRGBColorSpace;return mesh
}
export function placard(text,bg='#122621',fg='#ffdc89',ratio=4){
 return canvas(768,Math.round(768/ratio),(c,w,h)=>{
  c.fillStyle=bg;c.fillRect(0,0,w,h);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(9,9,w-18,h-18);c.lineWidth=1.6;c.strokeRect(16,16,w-32,h-32)
  c.fillStyle=fg;c.font='bold '+Math.min(h*.61,w*1.42/text.length)+'px Georgia';c.textAlign='center';c.textBaseline='middle';c.fillText(text,w/2,h*.54,w*.9)
  for(let i of [26,w-26])for(let j of [26,h-26]){c.beginPath();c.arc(i,j,4,0,tau);c.fill()}
 })
}
function gauge(p,material,x,y,z,r,name,units,max,count,redline=1){
 const a=group(p,x,y,z)
 cyl(a,black,0,0,-.055,r*1.13,.124,'z',40);ring(a,brass,0,0,-.076,r*1.08,r*.066)
 cyl(a,brass,0,0,0,r*1.06,.042,'z',52)
 ring(a,gold,0,0,.022,r,.009,'z',56);ring(a,iron,0,0,.023,r*.935,.005,'z',48)
 bolts(a,0,0,.018,r*1.035,8,black,.0045)
 const face=canvas(512,512,(c,w,h)=>{
  c.translate(256,256);let g=c.createRadialGradient(-30,48,65,0,0,256)
  g.addColorStop(0,'#fff4d6');g.addColorStop(.8,'#ead5aa');g.addColorStop(1,'#92704a');c.fillStyle=g;c.fillRect(-256,-256,512,512)
  for(let i=0;i<17000;i++){c.fillStyle='rgba(74,31,0,'+rng()*.15+')';c.fillRect(rng()*512-256,rng()*512-256,1.8,1.8)}
  c.textAlign='center';c.textBaseline='middle'
  for(let i=0;i<=count*5;i++){
   let f=i/(count*5),ang=(f-.5)*4.72;c.save();c.rotate(ang)
   c.fillStyle=f>=redline?'#a41a0c':'#181613';let bold=i%5===0
   c.fillRect(bold?-2.8:-1.4,-236,bold?5.6:2.8,bold?34:19)
   if(bold){c.translate(0,-173);c.rotate(-ang);c.font='bold 33px Georgia';c.fillText(Math.round(max*f),0,1)}
   c.restore()
  }
  c.fillStyle='#31271d';c.font='bold 22px Georgia';c.fillText('K • R',0,-92)
  c.font='bold 26px Georgia';c.fillText(name,0,74);c.font='bold 21px Georgia';c.fillText(units,0,104)
  c.font='17px Georgia';c.fillText('Nº 2714',0,194)
  for(let x of [-80,80]){c.beginPath();c.arc(x,0,8,0,tau);c.fill();c.fillStyle='#bba885';c.fillRect(x-6,-1,12,2);c.fillStyle='#31271d'}
  c.strokeStyle='#715739';c.lineWidth=2;c.beginPath();c.arc(0,0,239,0,tau);c.stroke()
 })
 decal(a,face,0,0,.024,r*1.84,0,0,true)
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec3 eye,n;varying vec2 v;
 void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);eye=cameraPosition-p.xyz;
 n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`
 varying vec3 eye,n;varying vec2 v;void main(){
 vec2 pt=2.*v-1.;vec3 nn=normalize(n);vec3 dir=normalize(eye);
 vec3 d=reflect(-dir,nn);float r=length(pt);
 float glint=pow(max(0.,1.-abs(pt.y+.27*pt.x-.82-.36*d.y)),8.);
 float edge=.13*smoothstep(.72,1.,r);
 gl_FragColor=vec4(vec3(.8,.91,.96),.045+edge+glint*.25+.11*pow(1.-abs(dot(dir,nn)),2.));}`})
 add(a,new T.Mesh(new T.CircleGeometry(r*.91,48),glass),0,0,.047)
 ring(a,brass,0,0,.044,r*.938,.0055,'z',48)
 const pivot=group(a,0,0,.029)
 bar(pivot,black,[0,-r*.28,0],[0,r*.793,0],r*.029,0,6)
 cyl(pivot,black,0,-r*.215,0,r*.07,.007,'z')
 cyl(pivot,brass,0,0,.003,r*.105,.012,'z')
 cyl(pivot,iron,0,0,.011,r*.045,.006,'z',6)
 batch(pivot,material)
 return f=>pivot.rotation.z=2.36-clamp(f)*4.72
}
function valve(p,x,y,z,r,m=red){
 cyl(p,brass,x,y,z-.072,.031,.14,'z',12)
 ring(p,m,x,y,z,r,r*.126,'z',28)
 for(let i=0;i<5;i++)bar(p,m,[x,y,z-.012],[x+r*Math.cos(i*tau/5),y+r*Math.sin(i*tau/5),z],r*.09,0,7)
 cyl(p,brass,x,y,z,.019,.036,'z',6)
}
function furnace(p){
 const flame=add(p,new T.Mesh(new T.CircleGeometry(.273,40),new T.ShaderMaterial({uniforms:u,vertexShader:`
 varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,fragmentShader:`
 varying vec2 v;uniform float time,fire;uniform sampler2D rust,gravel;
 void main(){
 vec2 q=v*vec2(1.,.55);float t=time;
 float a=texture2D(rust,vec2(q.x*1.5,q.y-.62*t)).r;
 float b=texture2D(rust,vec2(q.x*.79+a*.086,q.y*1.46-.42*t)).g;
 float ember=texture2D(gravel,v*.4).r;
 float seam=(1.-smoothstep(.159,.41,ember));
 float h=smoothstep(.09,.87,a*.56+b*1.26+.36-v.y*.66);
 h=mix(.11+seam*(.51+h*.56),h,smoothstep(.22,.46,v.y+b*.23));
 gl_FragColor=vec4(vec3(1.45*h+.29,.035+pow(h,2.)*.94,.006+pow(h,5.)*.54)*fire,1.);
 }`})),0,1.97,-.391);flame.scale.y=.83
 for(let i=-3;i<=3;i++)box(p,black,i*.066,1.97,-.358,.018,Math.sqrt(.29**2-(i*.066)**2)*1.59,.018)
 for(let i=0;i<28;i++){
  let x=(rng()-.5)*.385,y=1.816+.045*Math.abs(x)*4+rng()*.069
  let o=shape(p,new T.IcosahedronGeometry(.034,0),mat(rng()<.6?0xf74909:0x481308,4,.11,3,.48+rng()*.69),x,y,-.379,rng(),rng())
  o.scale.x=1.49
 }
 for(let [r,t,m,z] of [[.326,.052,black,-.458],[.278,.024,iron,-.402],[.379,.013,brass,-.45]]){
  ring(p,m,0,1.97,z,r,t).scale.y=.86
 }
 for(let k=0;k<16;k++){let a=k*pi/8;cyl(p,steel,.332*Math.cos(a),1.97+.28*Math.sin(a),-.404,.017,.032,'z',6)}
 for(let i of [-1,1]){
  box(p,iron,i*.423,1.975,-.49,.136,.26,.058,.012)
  for(let y of [1.87,2.08])cyl(p,brass,i*.41,y,-.44,.041,.049,'z',8)
 }
}
export function locomotive(root,material){
 let p=group(root),move=[],wheels=[],rods=[]
 box(p,black,0,1.31,-3.74,2.1,.23,10,.032)
 box(p,wood,0,1.452,.31,3.16,.082,2.58)
 for(let j=0;j<16;j++)box(p,iron,0,1.497,-.94+j*.166,3.11,.004,.006)
 for(let i of [-1,1]){
  box(p,body,i*1.535,1.84,.29,.095,.91,2.53)
  box(p,wood,i*1.47,1.84,.29,.052,.85,2.47)
  box(p,wood,i*1.512,2.328,.29,.2,.094,2.59,.015)
  for(let y of [1.43,1.49,2.18,2.22])box(p,brass,i*1.586,y,.29,.012,.016,2.51)
  for(let j=0;j<14;j++)cyl(p,brass,i*1.59,1.558,j*.18-.88,.018,.023,'x',7)
  decal(p,placard('27','#073934','#fbd37b',1.47),i*1.59,1.87,.26,.75,.48,i*pi/2)
  for(let z of [-.935,1.51]){
   box(p,body,i*1.508,3,z,.154,1.44,.145,.015);box(p,wood,i*1.478,3,z+.038,.13,1.36,.145,.01)
   cyl(p,brass,i*1.39,2.99,z,.022,1.32)
   for(let y of [2.38,3.59])cyl(p,brass,i*1.39,y,z,.044,.06)
  }
  box(p,wood,i*1.484,3.65,.28,.188,.148,2.61,.018)
  box(p,body,i*.94,1.91,-.919,1.19,1.03,.13)
  box(p,wood,i*1.02,2.42,-.84,1.045,.091,.25,.012)
  box(p,brass,i*1.047,2.469,-.764,.95,.012,.035)
  box(p,wood,i*.455,3.224,-.907,.122,1.014,.14,.022)
  box(p,body,i*.996,3.727,-.93,1.09,.184,.145)
  box(p,brass,i*.525,3.27,-.873,.018,.742,.063)
  for(let j=0;j<8;j++)cyl(p,iron,i*1.469,2.49+j*.144,-.787,.018,.018,'z',6)
  for(let y of [.55,.84,1.13])box(p,black,i*1.38,y,1.43,.45,.061,.26)
  cyl(p,brass,i*1.587,1.71,1.51,.022,1.8)
  box(p,leather,i*1.014,1.912,.783,.618,.113,.56,.045)
  cyl(p,iron,i*1.014,1.71,.783,.088,.414)
  box(p,black,i*1.14,1.331,-4.85,.535,.093,7.8)
  box(p,brass,i*1.371,1.35,-4.85,.024,.034,7.72)
  box(p,body,i*.73,.82,-4,.163,.53,8.98)
  cyl(p,steel,i*.94,2.27,-4.517,.025,7,'z')
  cyl(p,copper,i*.956,1.757,-4.427,.048,6.85,'z')
  for(let k=0;k<10;k++){
   cyl(p,brass,i*.88,2.27,-1.32-k*.713,.023,.176,'x',10)
   cyl(p,brass,i*.94,2.27,-1.32-k*.713,.043,.05,'z',12)
   cyl(p,iron,i*.956,1.757,-1.32-k*.713,.069,.078,'z',10)
  }
  for(let k=0;k<6;k++)box(p,wood,i*(.141+k*.281),3.989-.115*(k/3)**2,.272,.289,.112,3.074,0,0,0,-i*k*.089)
  for(let z of [-1.14,-.34,.65,1.67])for(let k=0;k<5;k++)box(p,brass,i*(.164+k*.333),3.92-.12*(k/2.52)**2,z,.35,.034,.036,0,0,0,-i*k*.101)
 }
 for(let k=-6;k<=6;k++)box(p,black,k*.276,4.07-.0126*k*k,.28,.31,.081,3.17,0,0,0,-k*.09)
 box(p,body,0,3.378,-.947,.864,1.06,.145);box(p,wood,0,3.401,-.855,.852,.91,.062)
 // Boiler shell, smokebox, fittings and lagging bands
 cyl(p,body,0,2.11,-4.02,.849,6.5,'z',56);cyl(p,black,0,2.11,-7.826,.879,1.50,'z',56)
 for(let z of [-1.38,-2.48,-3.66,-4.89,-6.1,-7.116,-8.53]){
  cyl(p,iron,0,2.11,z,.867+(z<-7?.033:0),.116,'z',48)
  for(let d of [-.041,.041])ring(p,brass,0,2.11,z+d,z<-7?.899:.867,.012,'z',48,6)
 }
 cyl(p,black,0,2.11,-8.573,.737,.117,'z',48);ring(p,steel,0,2.11,-8.639,.707,.023)
 bolts(p,0,2.11,-8.65,.645,20,iron,.038)
 for(let y of [1.87,2.34])box(p,iron,0,y,-8.68,1.13,.055,.057,.014)
 cyl(p,brass,0,2.11,-8.702,.254,.071,'z',32)
 decal(p,placard('27','#691d0d','#ffdd8d',1.32),0,2.11,-8.745,.395,.27,pi)
 for(let z of [-2.51,-4.767]){
  cyl(p,brass,0,2.956,z,.445,.152,'y',32,.371)
  cyl(p,body,0,3.127,z,.362,.35,'y',32)
  ball(p,body,0,3.293,z,.362,.237,.362,24)
  for(let y of [3.01,3.228,3.3])ring(p,brass,0,y,z,.358,.017,'y')
 }
 cyl(p,black,0,3.29,-7.78,.284,.966,'y',36,.344)
 for(let [y,r,m] of [[3,.409,iron],[3.1,.319,brass],[3.723,.398,brass],[3.804,.428,black]])cyl(p,m,0,y,-7.78,r,.084,'y',36)
 cyl(p,dark,0,3.85,-7.78,.362,.01)
 for(let i of [-1,1])bar(p,iron,[i*.32,2.91,-6.205],[i*.21,3.408,-6.205],.037)
 cyl(p,brass,0,3.197,-6.2,.233,.28,'y',24,.127);ball(p,brass,0,3.31,-6.2,.138,.125,.138)
 ring(p,gold,0,3.057,-6.2,.226,.031,'y');cyl(p,iron,0,3.397,-6.2,.035,.533,'x')
 box(p,iron,0,2.979,-8.496,.53,.115,.52)
 cyl(p,black,0,3.217,-8.473,.242,.447,'z',36);ring(p,brass,0,3.217,-8.71,.221,.043)
 cyl(p,lit,0,3.217,-8.705,.197,.027,'z',32)
 box(p,red,0,1.118,-8.863,2.84,.37,.311,.036)
 for(let i of [-1,1]){
  cyl(p,iron,i*.942,1.125,-9.113,.114,.42,'z');cyl(p,black,i*.942,1.125,-9.335,.221,.078,'z')
  bar(p,black,[i*1.31,.233,-9.335],[0,.233,-9.988],.105,.106)
  for(let j=0;j<9;j++){let x=i*(j+.32)*.148;bar(p,iron,[x,.951,-8.939],[x,.24,-9.949+Math.abs(x)*.469],.056,.055)}
  cyl(p,iron,i*1.065,.716,-6.652,.318,1.037,'z',24)
  for(let z of [-7.16,-6.15]){cyl(p,black,i*1.065,.716,z,.346,.094,'z');ring(p,brass,i*1.065,.716,z,.341,.016)}
  // Quartered cranks, coupling rods and crossheads
  for(let [z,r] of [[-1.324,.784],[-3.03,.784],[-4.736,.784],[-7.606,.448],[.349,.46],[2.77,.46],[5.81,.46]]){
   let pivot=group(root,i*.829,r+.028,z)
   ring(pivot,steel,0,0,0,r-.051,.058,'x',42)
   ring(pivot,red,0,0,0,r-.143,.063,'x',36)
   cyl(pivot,iron,0,0,0,.137,.241,'x')
   for(let j=0;j<(r>.5?14:9);j++){let a=j*tau/(r>.5?14:9);bar(pivot,red,[0,0,0],[0,Math.cos(a)*(r-.133),Math.sin(a)*(r-.133)],.062,.07)}
   if(r>.5){
    bar(pivot,red,[i*.061,0,0],[i*.061,.316,0],.129,.166)
    cyl(pivot,steel,i*.136,.316,0,.091,.187,'x',16)
    box(pivot,black,0,-.536,0,.142,.192,.703,.023)
   }
   wheels.push({pivot,r,i});batch(pivot,material)
  }
  const rod=group(root,i*1.004,0,0)
  box(rod,steel,0,0,-3.03,.062,.113,3.455,.013)
  box(rod,red,i*.033,0,-3.03,.007,.04,3.365)
  for(let z of [-1.324,-3.03,-4.736]){
   cyl(rod,iron,0,0,z,.125,.102,'x',16);cyl(rod,brass,i*.07,0,z,.061,.068,'x',6)
  }
  const arm=group(root,i*1.131,.716,-3.03)
  box(arm,steel,0,0,-1.32,.083,.12,2.64,.018);cyl(arm,iron,0,0,0,.14,.095,'x')
  cyl(arm,brass,i*.064,0,0,.078,.07,'x',8)
  cyl(arm,black,0,0,-2.64,.107,.095,'x')
  const slide=group(root,i*1.13,.716,0);cyl(slide,steel,0,0,-.478,.05,1.03,'z')
  rods.push({rod,arm,slide,i});for(let obj of [rod,arm,slide])batch(obj,material)
 }
 // Tender
 box(p,black,0,1.015,4.344,2.693,.375,4.444,.03)
 box(p,body,0,1.671,4.326,2.75,1.302,4.412,.061)
 for(let i of [-1,1]){
  for(let y of [1.207,1.269,2.185,2.235])box(p,brass,1.379*i,y,4.326,.011,.018,4.27)
  decal(p,placard('KESTREL   RAILWAY','#073934','#f5cd87',5.4),i*1.385,1.73,4.32,3.11,.61,i*pi/2)
 }
 const nugget=new T.IcosahedronGeometry(.221,0)
 for(let j=0;j<215;j++){
  let x=rng()*2.38-1.19,z=rng()*3.97+2.318
  const n=shape(p,nugget,coal,x,2.31+.33*(1.-Math.abs(x))+.108*rng(),z,rng()*5,rng()*6)
  n.scale.set(1,.625,1.35)
 }
 // Timber tool chest, latch and coal bunker doors behind the footplate
 box(p,wood,-.082,1.709,1.274,.943,.437,.502,.018)
 box(p,wood,-.082,1.941,1.274,.95,.062,.508,.014)
 for(let x of [-.398,.231]){
  box(p,black,x,1.731,1.016,.06,.437,.028)
  box(p,black,x,1.982,1.274,.06,.016,.522)
  for(let y of [1.572,1.868])cyl(p,steel,x,y,.998,.013,.013,'z',6)
 }
 box(p,brass,-.076,1.883,.986,.092,.143,.027,.009)
 box(p,iron,0,1.835,2.082,1.1,.795,.087,.04)
 for(let i=0;i<5;i++)box(p,wood,0,1.567+.131*i,2.024,.97,.118,.047)
 bar(p,wood,[-1.32,1.688,1.42],[-1.22,3.043,1.366],.031)
 box(p,iron,-1.32,1.682,1.422,.251,.331,.045,.022)
 ring(p,iron,-1.22,3.135,1.36,.098,.021)
 // Cast backhead and plumbing
 cyl(p,black,0,2.107,-.732,.908,.31,'z',56)
 ring(p,iron,0,2.107,-.57,.875,.055,'z',56);bolts(p,0,2.107,-.51,.868,36,steel,.021)
 box(p,black,0,1.896,-.62,1.48,.81,.173,.057)
 furnace(p)
 for(let i of [-1,1]){
  for(let j=0;j<3;j++){
   let x=i*(.533+j*.091),z=-.444-j*.021,y=2.481+j*.132
   pipe(p,j===1?brass:copper,.022,[[x,1.518,z],[x,y-.152,z],[x,y-.031,z],[x*.838,y,z],[x*.46,y,z],[x*.405,y+.1,z-.15]])
   for(let h of [1.612,2.097,y-.171]){cyl(p,brass,x,h,z,.039,.068,'y',8);cyl(p,iron,x,h-.045,z,.034,.014)}
  }
  valve(p,i*.486,2.362,-.319,.097)
  valve(p,i*.288,2.532,-.342,.073,brass)
  pipe(p,copper,.027,[[i*.3,2.842,-.65],[i*.312,3.07,-.546],[i*.304,3.35,-.603],[i*.259,3.511,-.612],[i*.062,3.523,-.615]])
  cyl(p,brass,i*.304,3.215,-.569,.054,.069,'y',8)
 }
 box(p,iron,0,2.713,-.484,.364,.142,.088,.016)
 decal(p,placard('KESTREL  •  1912','#271713','#ffcd7c',3.4),0,2.716,-.438,.341,.107)
 const pressure=gauge(p,material,0,3.093,-.47,.194,'BOILER','lb / in²',240,12,.8)
 const speed=gauge(p,material,.43,2.862,-.488,.139,'SPEED','km / h',80,8,.8)
 const brake=gauge(p,material,-.422,2.852,-.491,.127,'BRAKE','lb / in²',100,10,.85)
 for(let j=0;j<2;j++){
  let x=.849+j*.075
  cyl(p,brass,x,2.122,-.582,.039,.587);cyl(p,j?steel:copper,x,2.144,-.582,.043,.319)
  for(let h of [1.875,2.347])cyl(p,iron,x,h,-.582,.059,.065,'y',6)
 }
 for(let i of [0,1]){
  const x=i?1.304:.748,z=-.098
  let m=i?red:brass,lever=group(root,x,2.164,z)
  box(p,iron,x,2.039,z,.214,.276,.394,.016)
  cyl(p,black,x,2.158,z,.158,.156,'x',28);ring(p,brass,x+(i?-.083:.083),2.158,z,.135,.01,'x',32)
  for(let k=-6;k<=6;k++){let a=k*.113;box(p,brass,x+.064,2.164+.168*Math.cos(a),z+.168*Math.sin(a),.034,.012,.011)}
  box(lever,steel,0,.153,0,.041,.324,.052,.007)
  cyl(lever,m,0,.321,0,.037,.118,'y',16,.052)
  ball(lever,m,0,.394,0,.054,.061,.054,20)
  ring(lever,gold,0,.357,0,.049,.005,'y',20)
  cyl(lever,brass,0,0,0,.066,.218,'x',14);batch(lever,material)
  move.push(lever)
  decal(p,placard(i?'BRAKE':'REGULATOR',i?'#75160b':'#211c18','#ffe8b0',3.5),x,2.108,z+.2,.208,.062)
 }
 const cord=group(root,1.392,3.677,-.421)
 cyl(cord,wood,0,-.267,0,.011,.557);cyl(cord,brass,0,-.536,0,.023,.067)
 ring(cord,brass,0,-.639,0,.072,.013);batch(cord,material)
 cyl(p,lit,0,3.521,-.517,.112,.2)
 for(let y of [3.398,3.64])cyl(p,brass,0,y,-.517,.152,.054)
 for(let i of [-1,1])cyl(p,brass,i*.093,3.52,-.436,.009,.231)
 const display=canvas(1024,312,()=>{})
 decal(p,display,1.084,2.574,-.744,.607,.19)
 const frame=box(p,brass,1.084,2.574,-.772,.629,.21,.048,.01)
 let prev=''
 function route(s){
  const d=s.finished?0:Math.ceil(s.end-s.d)
  const line=s.finished?'AT THE PLATFORM':s.paused?'SERVICE PAUSED':!s.run?'READY TO DEPART':s.pilot?'PLATFORM ASSIST':d<215?'GULL POINT APPROACH':s.area
  const key=[line,d,Math.round(s.power*100),Math.round(s.brake*100),s.auto,s.paused].join()
  if(key===prev)return
  prev=key
  const c=display.image.getContext('2d')
  c.fillStyle='#152322';c.fillRect(0,0,1024,312);c.strokeStyle='#ab904d';c.strokeRect(8,8,1008,296)
  c.textAlign='center';c.fillStyle='#e5c382';c.font='bold 36px Georgia';c.fillText('K E S T R E L     •     N º  2 7',512,57)
  c.font='bold 52px Georgia';c.fillStyle='#ffeac2';c.fillText(line,512,126,987)
  c.font='bold 37px Arial';c.fillStyle='#f1c271';c.fillText(s.finished?'PRESS A TO RIDE AGAIN':!s.run?'A  •  DEPART      /      B  •  WHISTLE':s.paused?'X  •  RESUME':s.auto?'AUTO    •    '+d+' m    /    Y  FOR MANUAL':'STEAM  '+Math.round(s.power*100)+'%     •     '+d+' m     •     BRAKE  '+Math.round(s.brake*100)+'%',512,198)
  c.font='bold 32px Arial';c.fillStyle='#e6dbbd';c.fillText('L STICK   Steam       R STICK   Brake       Y   Auto',512,271)
  display.needsUpdate=true
 }
 // Auxiliary oil feed pots, sight glass and the steam manifold
 for(let i of [-1,1]){
  const x=i*.79
  pipe(p,copper,.018,[[x,1.585,-.351],[x,1.993,-.379],[x,2.347,-.46],[x*.93,2.668,-.583],[x*.711,2.741,-.672]])
  for(let y of [1.68,1.882,2.385])cyl(p,brass,x,y,y<2?-.366:-.468,.037,.047,'y',6)
  for(let h of [1.69,2.025,2.327])bar(p,iron,[i*.516,h,-.418],[i*.738,h,-.46],.011,.021)
  for(let h of [2.062,2.212,2.386]){
   cyl(p,brass,i*1.415,h,-.697,.024,.092,'z',8)
   cyl(p,iron,i*1.415,h,-.63,.014,.054,'z',6)
  }
 }
 box(p,black,-.953,2.107,-.711,.148,.526,.105,.016)
 cyl(p,mat(0x6cb2b0,0,.78,1,.26),-.953,2.111,-.642,.038,.405,'y',16)
 for(let i of [-1,1])cyl(p,brass,-.953+i*.055,2.111,-.614,.008,.411,'y',8)
 for(let y of [1.899,2.325])cyl(p,brass,-.953,y,-.642,.067,.076,'y',8)
 for(let i=0;i<8;i++)box(p,steel,-.96,1.954+i*.045,-.598,i%2?.052:.082,.005,.011)
 pipe(p,copper,.025,[[-.97,1.911,-.65],[-.981,1.75,-.625],[-.917,1.71,-.611],[-.723,1.71,-.57]])
 // Split the lamp into a reservoir and pierced reflector, and fit latch hardware.
 for(let j=0;j<8;j++){
  let a=j*pi/4
  cyl(p,iron,Math.cos(a)*.128,3.517,-.517+Math.sin(a)*.128,.006,.23,'y',6)
 }
 for(let i of [-1,1]){
  for(let k=0;k<24;k++)cyl(p,iron,i*1.397,1.339,-1.42-k*.298,.022,.031,'x',6)
  for(let k=0;k<16;k++)cyl(p,brass,i*.842,2.248,-1.32-k*.362,.013,.017,'x',6)
  for(let j=0;j<3;j++){
   const z=-1.324-j*1.706
   for(let k=0;k<10;k++){
    let ang=(k-4.5)*.163
    box(p,body,i*.87,.81+Math.cos(ang)*.86,z+Math.sin(ang)*.86,.329,.062,.154,0,ang,0,0)
    box(p,brass,i*1.041,.81+Math.cos(ang)*.86,z+Math.sin(ang)*.86,.016,.032,.151,0,ang,0,0)
   }
  }
 }
 const staticMesh=batch(p,material);bake(staticMesh.geometry)
 return {move,cord,runningGear(visible){
  for(let {pivot} of wheels)pivot.visible=visible
  for(let {rod,arm,slide} of rods)rod.visible=arm.visible=slide.visible=visible
 },update(s){
  pressure(s.psi/240);speed(s.v*3.6/80);brake(s.line*.83)
  move[0].rotation.x=(s.power-.5)*1.26;move[1].rotation.x=(s.brake-.5)*1.26
  cord.position.y=3.677-.149*s.whistle
  for(let {pivot,r,i} of wheels)pivot.rotation.x=-s.d/r+i*pi/4
  for(let {rod,arm,slide,i} of rods){
   let a=-s.d/.784+i*pi/4
   rod.position.set(i*1.004,.812+.316*Math.cos(a),.316*Math.sin(a))
   arm.position.y=rod.position.y;arm.position.z=-3.03+rod.position.z
   arm.rotation.x=Math.asin((.716-arm.position.y)/2.64)
   slide.position.z=arm.position.z-2.64*Math.cos(arm.rotation.x)
  }
  route(s)
 }}
}
