import {T,V,pi,clamp,mix,smooth,group,add} from './kit.js'
import {u,dome,lightMap,surface,textures,sun} from './light.js'
import {locomotive} from './engine.js'
import {landscape,path,yaw} from './route.js'
import {weather} from './weather.js'
import {service,atmosphere,soundtrack} from './motion.js'
const $=s=>document.querySelector('#'+s)
const s=service(),audio=soundtrack(),keys=new Set()
let scene,renderer,camera,engine,rig,train,road,smoke,climate,view=0,drive=false,hidden=false,lookX=0,lookY=0,horn=false,mouse=null,recenter=false
const VR=()=>renderer.xr.isPresenting
const seat=V(1.078,3.027,.365)
const controllers=[]
function initHands(){
 for(let i=0;i<2;i++){
  const hand=renderer.xr.getControllerGrip(i),ray=renderer.xr.getController(i)
  rig.add(hand,ray)
  const cursor=add(hand,new T.Mesh(new T.TorusGeometry(.019,.0026,5,24),new T.MeshBasicMaterial({color:0xffda88})))
  cursor.rotation.x=-.5;add(cursor,new T.Mesh(new T.SphereGeometry(.0061,10,6),new T.MeshBasicMaterial({color:0xfff1b7})))
  const line=new T.Line(new T.BufferGeometry().setFromPoints([V(),V(0,0,-1)]),new T.LineBasicMaterial({color:0xffedbb,transparent:true,opacity:.58}))
  ray.add(line)
  let h={hand,ray,line,cursor,i,held:-1,down:false,buttons:[]}
  ray.addEventListener('connected',e=>h.source=e.data)
  ray.addEventListener('disconnected',()=>{h.source=null;h.held=-1})
  controllers.push(h)
 }
}
const togglePause=()=>{if(!s.finished&&s.run)s.paused=!s.paused}
function hands(dt,frame){
 if(recenter&&frame){
  const pose=frame.getViewerPose(renderer.xr.getReferenceSpace())
  if(pose){
   let {position:q,orientation}=pose.transform
   let forward=V(0,0,-1).applyQuaternion(orientation)
   rig.rotation.y=Math.atan2(forward.x,-forward.z)
   rig.position.copy(seat).sub(V(q.x,q.y,q.z).applyQuaternion(rig.quaternion))
   recenter=false
  }
 }
 let whistle=false
 rig.updateWorldMatrix(true,true)
 const knobs=[...train.move.map(o=>o.localToWorld(V(0,.394,0))),train.cord.localToWorld(V(0,-.639,0))]
 for(let h of controllers){
  const source=h.source,g=source?.gamepad
  if(!g)continue
  const left=source.handedness==='left'
  const pressed=j=>!!g.buttons[j]?.pressed
  const hit=j=>{let current=pressed(j),newPress=current&&!h.buttons[j];h.buttons[j]=current;return newPress}
  if(hit(4)){if(left)togglePause();else s.depart()}
  if(left&&hit(5))s.toggle()
  if(!left&&pressed(5))whistle=true
  if(hit(3))recenter=true
  let dy=-(g.axes[3]??g.axes[1]??0)
  if(Math.abs(dy)>.16){let id=left?'power':'brake';s.adjust(id,s[id]+dy*dt*.91)}
  const p=h.hand.getWorldPosition(V()),ray=new T.Ray(h.ray.getWorldPosition(V()),V(0,0,-1).applyQuaternion(h.ray.getWorldQuaternion(new T.Quaternion())))
  let aim=-1,best=1
  for(let [i,v] of knobs.entries()){
   let near=p.distanceTo(v)/.166,far=ray.distanceToPoint(v)/.105
   let score=Math.min(near,far)
   if(score<best){best=score;aim=i}
  }
  h.line.visible=aim>=0&&h.held<0
  if(aim>=0)h.line.scale.z=ray.origin.distanceTo(knobs[aim])
  h.cursor.material.color.setHex(aim>=0||h.held>=0?0x70ffba:0xffda88)
  let down=pressed(0)||pressed(1),local=engine.worldToLocal(p)
  if(down&&!h.down){
   h.held=aim
   if(aim<0&&(!s.run||s.finished))s.depart()
   if(aim>=0){
    h.anchor=local.z;h.base=aim===0?s.power:s.brake
    g.hapticActuators?.[0]?.pulse?.(.25,60)
   }
  }
  if(!down)h.held=-1
  h.down=down
  if(h.held===2)whistle=true
  if(h.held===0||h.held===1)s.adjust(h.held===0?'power':'brake',h.base+(local.z-h.anchor)*2.84)
 }
 return whistle
}
function resetLook(){lookY=0;lookX=0}
function driveMode(vr=false){
 if(!s.run||s.finished)s.depart();else s.paused=false;audio.start();drive=true;hidden=false;view=0;resetLook()
 $('intro').hidden=true;$('hud').hidden=vr
}
function input(){
 $('go').onclick=()=>driveMode()
 $('vr').onclick=async()=>{
  try{
   audio.start();keys.clear();horn=false
   const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
   renderer.xr.setFramebufferScaleFactor(.84)
   await renderer.xr.setSession(session)
   renderer.xr.setFoveation(.52)
   if(session.supportedFrameRates?.includes(72))session.updateTargetFrameRate(72).catch(()=>{})
   s.paused=false;drive=true;view=0;resetLook();recenter=true;camera.position.set(0,0,0);camera.quaternion.identity()
   $('intro').hidden=$('hud').hidden=true
   session.addEventListener('end',()=>{
    rig.position.set(0,0,0);rig.rotation.set(0,0,0);drive=false;s.paused=true
    $('intro').hidden=false;$('hud').hidden=true;$('go').textContent='Resume on screen'
   })
   session.addEventListener('visibilitychange',()=>{if(session.visibilityState==='hidden'&&s.run)s.paused=true})
  }catch(e){$('notes').textContent='Unable to start VR. '+e.message}
 }
 $('home').onclick=()=>{drive=false;s.paused=true;$('intro').hidden=false;$('hud').hidden=true;$('go').textContent=s.finished?'Ride again':'Resume'}
 $('again').onclick=()=>{if(s.finished)driveMode();else s.paused=false}
 $('pause').onclick=togglePause
 $('auto').onclick=s.toggle
 $('mute').onclick=()=>{$('mute').textContent=audio.mute()?'Sound on':'Mute'}
 $('view').onclick=()=>{view=(view+1)%5;resetLook()}
 $('horn').onpointerdown=e=>{horn=true;e.currentTarget.setPointerCapture(e.pointerId)}
 $('horn').onlostpointercapture=()=>horn=false
 for(let id of ['power','brake'])$(id).oninput=e=>s.adjust(id,+e.target.value*.01)
 const c=renderer.domElement
 c.onpointerdown=e=>{mouse=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)}
 c.onlostpointercapture=()=>mouse=null
 c.onpointermove=e=>{
  if(!mouse||!drive)return
  lookX-=(e.clientX-mouse[0])*.0042;lookY=clamp(lookY-(e.clientY-mouse[1])*.0042,-1.275,1.31);mouse=[e.clientX,e.clientY]
 }
 c.ondblclick=resetLook
 window.addEventListener('keydown',e=>{
  if(VR())return
  if(!drive){if(e.code==='Enter')driveMode();return}
  if(['Space','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault()
  keys.add(e.code)
  if(e.repeat)return
  if(e.code==='KeyC')$('view').click()
  if(e.code==='KeyH')hidden=!hidden
  if(e.code==='KeyA')s.toggle()
  if(e.code==='KeyM')$('mute').click()
  if(e.code==='KeyP'||e.code==='Escape')togglePause()
  if(e.code==='Enter')s.depart()
 })
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',()=>{keys.clear();horn=false})
}
function readout(){
 const modal=s.finished||s.paused
 $('hud').hidden=!drive||(hidden&&!modal)
 if(!drive)return
 $('where').textContent=s.area+'   /   '+(s.finished?0:Math.ceil(s.end-s.d))+' m'
 $('readout').textContent=Math.round(s.v*3.6)+' km/h   •   '+Math.round(s.psi)+' psi'
 for(let k of ['power','brake'])$(k).value=Math.round(s[k]*100)
 $('regName').textContent='Steam  '+$('power').value+'%';$('brName').textContent='Brake  '+$('brake').value+'%'
 $('auto').classList.toggle('active',s.auto)
 $('auto').textContent=s.auto?'Auto on':'Auto'
 $('pause').textContent=s.paused?'Resume':'Pause'
 $('message').hidden=!modal
 if(modal){$('message').firstElementChild.textContent=s.paused?'Journey paused':'Welcome to Gull Point';$('again').textContent=s.paused?'Resume':'Ride again'}
}
function setCamera(){
 const aspect=camera.aspect
 const open=Math.max(smooth(238,259,s.d)*(1-smooth(378,398,s.d)),smooth(806,835,s.d)*(1-smooth(1082,1110,s.d)))
 let pos=seat,target=V(.64,2.777,-.784),fov=78
 if(!drive){
  const k=clamp((1.68-aspect)*.5,0,1)
  pos=V(9.73+k*7,2.44+k*1.61,-14.92-k*7)
  target=V(2.184-2.1*k,2.45-3.45*k,-3.89-k*.71);fov=44
 }else if(view===1){pos=V(1.886,2.941,-.761);target=V(.63,2.142,-5.32);fov=69}
 else if(view===2){pos=V(1.88+2.27*open,1.046,-5.72);target=V(0,.941+open*.43,-3.059);fov=74}
 else if(view===3){pos=V(1.815+4.395*open,2.798+.942*open,-12.698-1.83*open);target=V(.2,2.1,-5.796+1.706*open);fov=63}
 else if(view===4){pos=V(0,3.211,-9.146);target=V(0,2.08,-17);fov=71}
 const dir=target.clone().sub(pos).normalize()
 camera.position.copy(pos)
 camera.rotation.set(Math.asin(dir.y)+lookY,Math.atan2(-dir.x,-dir.z)+lookX,0,'YXZ')
 if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}
}
let last,prevUI=0
function animate(t,frame){
 let dt=last?clamp((t-last)/1000,0,.08):.016;last=t
 let xr=VR()
 if(drive){
  let blow=xr?hands(dt,frame):horn||keys.has('Space')
  for(let [k,a,b] of [['power','KeyW','KeyS'],['brake','ArrowUp','ArrowDown']]){
   let d=Number(keys.has(a))-Number(keys.has(b));if(d)s.adjust(k,s[k]+d*dt*.72)
  }
  s.tick(dt,blow);audio.tick(s)
 }else{if(!s.run)s.tick(dt,false);else audio.tick(s)}
 const d=drive?s.d:305
 const angle=yaw(d)
 engine.position.set(...path(d));engine.rotation.y=angle
 engine.updateMatrixWorld();u.engineInv.value.copy(engine.matrixWorld).invert()
 u.time.value=s.time;u.fire.value=.938+.068*Math.sin(16*s.time)+.043*Math.sin(s.time*28)
 u.day.value=1-.969*smooth(577,597,d)*(1-smooth(695,715,d))
 road(d);train.runningGear(!drive||view!==0||xr&&Math.abs(rig.position.x+camera.position.x)>1.41);train.update(s);smoke(s,dt);climate(s,d)
 if(!xr){
  setCamera();if(t-prevUI>85){readout();prevUI=t}
 }
 road.reflect(xr?renderer.xr.getCamera():camera,engine,d)
 renderer.render(scene,camera)
}
function resize(){
 if(VR())return
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setSize(innerWidth,innerHeight)
}
async function init(){
 scene=new T.Scene()
 renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local')
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.5,1750/innerWidth))
 document.body.prepend(renderer.domElement)
 engine=group(scene);rig=group(engine)
 camera=add(rig,new T.PerspectiveCamera(72,1,.033,2150))
 resize();window.addEventListener('resize',resize)
 let supports=false
 const check=navigator.xr?.isSessionSupported('immersive-vr').then(ok=>supports=ok).catch(()=>{})
 const progress=document.querySelector('progress')
 await textures(f=>progress.value=f*61+6)
 await new Promise(resolve=>setTimeout(resolve,40))
 dome(scene)
 const body=group(engine)
 train=locomotive(body,surface(true));train.update(s)
 progress.value=77
 await new Promise(resolve=>setTimeout(resolve,40))
 road=landscape(scene,renderer,surface(false))
 progress.value=91;await new Promise(resolve=>setTimeout(resolve,30))
 lightMap(renderer,body,true)(V(0,2,-1.68),sun)
 const cube=new T.WebGLCubeRenderTarget(256,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const eye=new T.CubeCamera(.035,800,cube)
 eye.position.set(.68,2.889,.177);scene.add(eye)
 road(0);eye.update(renderer,scene);u.reflections.value=cube.texture;scene.remove(eye)
 smoke=atmosphere(scene,engine);climate=weather(scene)
 initHands();input()
 await check
 $('vr').hidden=!supports
 $('notes').textContent=supports?'Sit facing forward. Press A to depart, B to whistle, X to pause or Y for automatic driving.':'Drive with the keyboard or on-screen controls. For VR, open this page in Quest Browser.'
 animate(performance.now());renderer.setAnimationLoop(animate)
 $('actions').hidden=false;$('load').hidden=true
 if(new URLSearchParams(location.search).has('inspect'))window.rail={s,scene,train,renderer,camera,engine,rig,seek(d,v=0,x=0,y=0){drive=true;hidden=true;$('intro').hidden=$('hud').hidden=true;s.d=d;s.run=true;s.power=.68;s.brake=0;s.paused=false;s.v=0;s.finished=false;view=v;lookX=x;lookY=y;animate(performance.now());s.paused=true;$('message').hidden=true},draw(){renderer.render(scene,camera)}}
}
init().catch(error=>{console.error(error);$('load').textContent='The railway could not load. '+error.message})
