import {T,V,pi,tau,random,clamp,mix,smooth,add,canvas} from './kit.js'
import {END,path} from './route.js'
export function service(){
 const s={end:END}
 function reset(){
  Object.assign(s,{v:0,d:0,line:1,power:0,brake:1,psi:182,paused:false,run:false,finished:false,auto:false,whistle:0,time:0,effort:0,pilot:false})
 }
 reset()
 s.depart=()=>{
  if(s.finished)reset()
  if(s.paused){s.paused=false;return}
  s.run=true;s.power=.72;s.brake=0
 }
 s.adjust=(k,f)=>{
  if(s.finished||s.paused)return
  s.run=true;s.auto=false;s.pilot=false;s[k]=clamp(f)
 }
 s.toggle=()=>{if(!s.run||s.finished)s.depart();s.auto=!s.auto}
 s.tick=(dt,whistle)=>{
  if(s.paused)return
  const left=END-s.d
  s.time+=dt;s.whistle=mix(s.whistle,whistle?1:0,clamp(dt*12))
  s.area=s.d<218?'PINE REACH':s.d<402?'NORTH TRESTLE':s.d<584?'COPPER GROVE':s.d<715?'SUMMIT TUNNEL':s.d<1110?'KESTREL SOUND':'GULL POINT'
  if(!s.run||s.finished)return
  if(s.auto){
   const target=Math.min(13.7,Math.sqrt(left*1.39))
   s.power=mix(s.power,clamp((target-s.v)*.34+.31),dt*2.9)
   s.brake=clamp((s.v-target)*.46)
  }
  // The station pilot limits speed inside the final braking curve.
  if(left<s.v*s.v*.55+1.3)s.pilot=true
  if(s.pilot||s.auto&&left<11){
   const safe=Math.sqrt(Math.max(0,left-.4)*1.49)
   s.power=clamp((safe-s.v)*.42,0,.22)
   s.brake=clamp((s.v-safe)*.52+.24)
   if(left<1.2){s.power=0;s.brake=.72}
  }
  s.line=mix(s.line,s.brake,1-Math.exp(-dt*3.5))
  s.effort=mix(s.effort,s.power*s.psi/185,1-Math.exp(-dt*2.51))
  s.psi=clamp(s.psi+dt*((194-s.psi)*.057-s.effort*(.31+s.v*.17)-s.whistle*4.64),72,196)
  let traction=s.effort*1.37/(1+s.v*.061),resistance=.054+s.v*s.v*.00191+.021*Math.sin(s.d*.019)
  s.v=clamp(s.v+dt*(traction-s.line*1.81-resistance),0,18.5)
  s.d=Math.min(END,s.d+dt*s.v/(1+.048*Math.cos(s.d*.009)**2))
  if(left<.08||left<1.8&&s.v<.065){s.finished=true;s.v=0;s.brake=1;s.line=1;s.power=0;s.auto=false}
 }
 return s
}
export function atmosphere(scene,train){
 const seed=random(7855),smoke=canvas(256,256,(c,w,h)=>{
  for(let k=0;k<270;k++){
   let a=seed()*tau,r=seed()**.63*84,x=128+r*Math.cos(a),y=128+r*Math.sin(a),size=13+seed()*30
   let g=c.createRadialGradient(x,y,0,x,y,size);g.addColorStop(0,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2)
  }
 })
 smoke.colorSpace=T.SRGBColorSpace
 const glow=canvas(128,128,(c)=>{
  let g=c.createRadialGradient(64,64,0,64,64,64);for(let [t,v] of [[0,1],[.09,.76],[.39,.17],[1,0]])g.addColorStop(t,'rgba(255,180,88,'+v+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 for(let [x,y,z,r,op] of [[0,3.51,-.453,.86,.43],[0,1.965,-.334,1.52,.57],[0,3.22,-8.788,2.6,.74]]){
  let o=add(train,new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false,opacity:op})),x,y,z)
  o.scale.setScalar(r)
 }
 const cloud=Array.from({length:42},()=>{
  let o=new T.Sprite(new T.SpriteMaterial({map:smoke,transparent:true,depthWrite:false}))
  o.visible=false;scene.add(o);return {o,t:9,life:1}
 })
 let next=0,cue=0
 function puff(s,x,y,z,size,white=false){
  let p=cloud[next++%cloud.length]
  p.o.position.copy(train.localToWorld(V(x,y,z)))
  p.t=0;p.life=white?1.26:3.776;p.size=size;p.white=white;p.o.visible=true
  p.o.material.rotation=seed()*6;p.turn=(seed()-.5)*1.1
  p.speed=V(.27+seed()*.57,white?.63:1.38+seed()*1.3,seed()*.35+.19)
  if(white)p.speed.x=x*.99
 }
 let last=-1
 return (s,dt)=>{
  if(Math.abs(s.d-last)>10){for(let p of cloud){p.t=10;p.o.visible=false}}
  last=s.d
  if(s.paused)return
  cue-=dt
  if(cue<0){
   puff(s,0,3.884,-7.78,.65+.58*s.effort)
   if(s.whistle>.3)puff(s,.245,3.31,-2.41,.48,true)
   if(s.v<4&&s.power>.2||s.v>1&&s.line>.24)for(let i of [-1,1])puff(s,i*1.33,.64,-6.76,.645,true)
   cue=.27-.169*clamp(s.v*.13)
  }
  for(let p of cloud)if(p.o.visible){
   let f=(p.t+=dt)/p.life,o=p.o;if(f>=1){o.visible=false;continue}
   o.position.addScaledVector(p.speed,dt);o.material.rotation+=p.turn*dt
   o.scale.setScalar((.63+Math.sqrt(f)*4.23)*p.size)
   o.material.opacity=(1-f)**1.4*(p.white?.62:.57)
   o.material.color.setRGB(...(p.white?[.96,.945,.876]:[.365+f*.55,.314+f*.55,.264+f*.57]),T.SRGBColorSpace)
  }
 }
}
export function soundtrack(){
 let ctx,out,wind,roll,brake,horn,echo,slap,mute=false,last=-1,clack=-1,hiss,fire
 function gain(value,to){const g=ctx.createGain();g.gain.value=value;g.connect(to);return g}
 function noise(duration){
  const data=ctx.createBuffer(1,Math.round(ctx.sampleRate*duration),ctx.sampleRate),a=data.getChannelData(0)
  for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  return data
 }
 let buffer
 function sound(freq,q,vol,loop=true,type='bandpass'){
  let s=ctx.createBufferSource(),f=ctx.createBiquadFilter()
  f.type=type;f.frequency.value=freq;f.Q.value=q;s.buffer=buffer;s.loop=loop
  let amp=gain(vol,out);s.connect(f);f.connect(amp)
  s.start(0,Math.random()*1.6);return {s,f,amp:amp.gain}
 }
 function hit(freq,q,vol,dur){
  let {s,amp}=sound(freq,q,vol,false),t=ctx.currentTime
  amp.setValueAtTime(.0001,t);amp.exponentialRampToValueAtTime(vol,t+.007);amp.exponentialRampToValueAtTime(.0001,t+dur)
  s.stop(t+dur+.01)
 }
 function start(){
  if(ctx){ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return
  ctx=new AudioContext();buffer=noise(4)
  let limiter=ctx.createDynamicsCompressor();limiter.connect(ctx.destination)
  out=gain(.58,limiter)
  let delay=ctx.createDelay(2);delay.delayTime.value=.337;echo=gain(.134,delay);out.connect(echo)
  const filter=ctx.createBiquadFilter();filter.frequency.value=1670;delay.connect(filter);filter.connect(limiter);slap=gain(.26,delay);filter.connect(slap)
  wind=sound(531,.36,.01);roll=sound(73,2.16,0,true,'lowpass');brake=sound(1846,.61,0);hiss=sound(4400,1.31,.016);fire=sound(154,.76,.086)
  horn=gain(0,out)
  for(let [i,f] of [261.6,329.4,391.1,522,658,783,1047,1312,1566].entries()){
   let o=ctx.createOscillator(),g=gain([.125,.09,.108,.037,.026,.024,.015,.011,.006][i],horn)
   o.frequency.value=f
   const vibrato=ctx.createOscillator();vibrato.frequency.value=4.8+i*.291;vibrato.connect(gain(2.35,o.frequency));vibrato.start()
   o.connect(g);o.start()
  }
  ctx.resume().catch(()=>{})
 }
 return {start,mute(){mute=!mute;return mute},tick(s){
  if(!ctx)return
  let t=ctx.currentTime
  const level=(g,v,k=.093)=>g.setTargetAtTime(v,t,k)
  level(out.gain,mute||s.paused?0:.53)
  level(horn.gain,s.whistle,.069);level(wind.amp,.036+s.v*.006)
  level(roll.amp,.046*s.v);level(brake.amp,Math.abs(s.line-s.brake)*.39+s.line*clamp(s.v*.19)*.095)
  level(hiss.amp,.011+.026*s.effort+.095*s.whistle)
  level(echo.gain,s.area==='SUMMIT TUNNEL'?.641:.166);level(slap.gain,s.area==='SUMMIT TUNNEL'?.57:.235)
  if(s.v<.1||s.paused)return
  let beat=Math.floor(s.d/(.784*tau/4)),joint=Math.floor(s.d/8)
  if(last!==beat){
   last=beat;let a=.039+s.effort*(beat%2?.42:.61)
   let d=clamp(1.34/(s.v+.36),.116,.441)
   hit(182,1.38,a*2.58,d*1.28);hit(764,.61,a,d);hit(2476,.46,a*.41,d*.69)
  }
  if(joint!==clack){clack=joint;hit(234,2.6,.7,.22);hit(1650,1.47,.26,.102)}
 }}
}
