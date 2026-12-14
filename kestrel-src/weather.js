import {T,V,pi,tau,random,clamp,group,add} from './kit.js'
import {u,sun} from './light.js'
import {path} from './route.js'
export function weather(scene){
 const rand=random(79241)
 // Soft low cloud banks form ribbons at several distances around the sound.
 const pos=[],uv=[],index=[]
 for(let j=0;j<75;j++){
  let x=(113+rand()*339)*(j%2?1:-1),z=360-rand()*2110,y=rand()*98-23
  let a=rand()*2.4,c=Math.cos(a)*(139+rand()*293),s=Math.sin(a)*332,h=14+rand()*59,k=pos.length/3
  pos.push(x-c,y,z-s,x+c,y,z+s,x+c,y+h,z+s,x-c,y+h,z-s)
  index.push(k,k+1,k+2,k,k+2,k+3);uv.push(0,0,1,0,1,1,0,1)
 }
 let geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(index)
 let fog=add(scene,new T.Mesh(geo,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,vertexShader:`
 varying vec2 v;varying vec3 p;
 void main(){v=uv;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}
 `,fragmentShader:`
 varying vec2 v;varying vec3 p;uniform sampler2D ground;uniform float time;uniform vec3 sun;
 void main(){
 vec2 q=v*2.-1.;vec2 coord=vec2(p.x+p.z*.53+time*1.5,p.y*1.68)*.003;
 float a=texture2D(ground,coord).r*.59+texture2D(ground,coord*1.94).r*.41;
 float f=max(0.,1.-dot(q,q));
 vec3 delta=p-cameraPosition;
 float op=smoothstep(0.,.82,f*a)*.37*smoothstep(86.,152.,length(delta));
 gl_FragColor=vec4(mix(vec3(.74,.825,.89),vec3(1.,.903,.722),pow(max(0.,dot(sun,normalize(delta))),3.)),op);
 }`})))
 fog.renderOrder=4
 // Wingbeats are applied to a jointed silhouette. The flock banks over the sea.
 const flock=group(scene),numbers=[],points=[]
 for(let k=0;k<21;k++){
  let x=rand()*34,y=rand()*8,z=rand()*23
  for(let i of [-1,1]){
   for(let v of [[0,0,-.18],[.5,.21,0],[0,.03,.29],[0,.03,.29],[.5,.21,0],[.47,.13,.19],[.5,.21,0],[.47,.13,.19],[1,-.1,.27]]){
    points.push(x+i*v[0],y+v[1],z+v[2]);numbers.push(k,v[0])
   }
  }
 }
 const bird=new T.BufferGeometry();bird.setAttribute('position',new T.Float32BufferAttribute(points,3));bird.setAttribute('flap',new T.Float32BufferAttribute(numbers,2))
 const gull=add(flock,new T.Mesh(bird,new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:`
 attribute vec2 flap;uniform float time;
 void main(){vec3 p=position;float f=time*.86+flap.x;
 p.y+=.45*flap.y*max(0.,sin(f))*sin(time*7.+flap.x)+sin(f*.79)*.49;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,fragmentShader:`
 void main(){gl_FragColor=vec4(.24,.235,.223,1.);}`})))
 let seeds=[]
 for(let j=0;j<320;j++)seeds.push(rand()*36-18,rand()*10,rand()*46-23)
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const pollen=add(scene,new T.Points(dust,new T.ShaderMaterial({uniforms:u,depthWrite:false,transparent:true,blending:T.AdditiveBlending,vertexShader:`
 uniform float time;varying float op;
 void main(){
 vec3 p=position;
 p.z=cameraPosition.z+mod(p.z-cameraPosition.z+23.,46.)-23.;
 p.x=cameraPosition.x+mod(p.x-cameraPosition.x+time*.22+18.,36.)-18.;
 p.y+=sin(time+p.x)*.54;
 vec4 c=viewMatrix*vec4(p,1.);
 op=.46*(1.-smoothstep(3.,18.,length(c.xyz)))*smoothstep(.6,2.8,length(c.xyz));
 gl_PointSize=clamp(18./max(.2,-c.z),1.,5.);gl_Position=projectionMatrix*c;
 }`,fragmentShader:`
 varying float op;void main(){gl_FragColor=vec4(1.,.72,.29,op*(1.-smoothstep(.15,.5,length(gl_PointCoord-.5))));}`})))
 pollen.frustumCulled=false
 return (s,d)=>{
  const a=s.time*.069
  const center=d<570?205:d<1170?990:1370
  flock.position.set(...path(center+65*Math.sin(a),58+40*Math.cos(a),5+3*Math.sin(a*.69)))
  flock.rotation.y=-a;gull.rotation.z=Math.sin(a)*.143
  pollen.visible=d<579||d>714
 }
}
