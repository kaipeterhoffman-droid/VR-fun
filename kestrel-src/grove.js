import {T,V,pi,tau,random,canvas,clamp,add} from './kit.js'
import {u,skyCode,shadowCode} from './light.js'
// Build needle sprays in four layers of light, with irregular growth at the tips.
function foliage(){
 const r=random(74477)
 return canvas(2048,1024,(c)=>{
  function stroke(x,y,a,b,w,col){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
  }
  for(let k=0;k<4;k++){
   const X=k*512+256,twig=(x,y,dx,dy,w,n,l,lit)=>{
    let stop=x+dx,end=y+dy
    let tint=lit?(k===2?'#d9c755':'#65935e'):k===2?'#aa6b26':'#1a483c'
    stroke(x,y,stop,end,w,n?'#3c3524':tint)
    if(n===0){
     for(let j=0;j<9;j++){
      let f=r(),a=x+dx*f,b=y+dy*f
      stroke(a,b,a+dx*.32+(r()-.5)*9,b+dy*.34-r()*7,1.5+r()*2,r()<.21?'#788d55':tint)
     }
     return
    }
    let s=Math.sign(dx)||1
    for(let j=0;j<l;j++){
     let f=j/l,scale=.4+.74*(1-f)+r()*.4
     twig(x+dx*f,y+dy*f,s*(.2+r()*.34)*Math.abs(dx)*scale+(r()-.5)*16,(dy*.29-r()*24+(j%2?3:19))*scale,Math.max(1,w*.38),n-1,n===2?6:3,lit||r()<.18)
    }
   }
   c.save();c.beginPath();c.rect(X-256,0,512,1024);c.clip()
   for(let i=0;i<90;i++){let f=i/90;stroke(X+2,1024-f*995,X,1010-f*995,2+16*(1-f),'#4e3525')}
   if(k===2){
    for(let i=0;i<70;i++){
     let a=r()*tau,d=r(),x=X+185*Math.sin(a)*d,y=412+294*Math.cos(a)*d
     stroke(X,808,x,y,3+r()*6,'#4f341b')
     for(let j=0;j<720;j++){
      let f=r()*tau,s=r(),dx=x+s*Math.sin(f)*67,dy=y+s*Math.cos(f)*98
      c.fillStyle=['#9b4116','#973e14','#cf651b','#eaa330','#ffd464'][clamp(Math.floor(1+2*r()-(dy-y)/40+(dx-x)/70),0,4)]
      c.fillRect(dx,dy,2+r()*6,3+r()*6)
     }
    }
   }else{
    let max=k===0?186:k===1?135:205
    for(let j=0;j<85;j++){
     let f=j/85,y=902-f*858,span=max*Math.pow(1.-f,.81)
     for(let sign of [-1,1]){
      let dx=sign*(.21+r()*.72)*span,dy=(-.1+r()*.63)*span-10
      twig(X,y,dx,dy,4.3-3*f,2,6+Math.floor(11*(1-f)),r()<.1)
     }
    }
   }
   c.restore()
  }
 })
}
function needleSprays(){
 const r=random(77945)
 return canvas(1024,1024,(c,w,h)=>{
  const stroke=(x,y,u,v,size,col)=>{
   c.strokeStyle=col;c.lineWidth=size;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  for(let m=0;m<2;m++){
   let x=m*512+256
   stroke(x,1024,x,34,10,'#785335')
   for(let j=0;j<33;j++){
    let f=j/33,y=985-f*891
    for(let sign of [-1,1]){
     let w=sign*(.48+r()*.48)*199*(1-f*.79),v=-39-r()*92
     stroke(x,y,x+w,y+v,2+r()*3,'#664628')
     for(let k=0;k<8;k++){
      let a=k/8,xx=x+w*a,yy=y+v*a
      let dx=sign*(16+r()*46),dy=(k%2?-56:24)*r()
      stroke(xx,yy,xx+dx,yy+dy,2,'#49391f')
      for(let b=0;b<19;b++){
       let t=r(),X=xx+t*dx,Y=yy+t*dy
       stroke(X,Y,X+sign*(2+r()*15),Y-16+r()*28,1.8+r()*2.7,
        ['#233e2a','#305239','#397048','#739455','#afb970'][Math.floor(r()*3.6+f*1.28)])
      }
     }
    }
   }
  }
 })
}
function meadow(){
 const r=random(564)
 return canvas(1024,256,c=>{
  for(let k=0;k<4;k++){
   for(let i=0;i<195;i++){
    let x=256*k+33+r()*190,h=32+r()**2*188,dx=(x-k*256-128)*.23+(r()-.5)*41
    const g=c.createLinearGradient(x,256,x,256-h)
    g.addColorStop(0,'#251f13');g.addColorStop(.55,k===1?'#83612b':'#5c6726');g.addColorStop(1,r()<.5?'#ccd060':'#e6bf63')
    c.fillStyle=g;c.beginPath();c.moveTo(x-4,256);c.quadraticCurveTo(x,256-h*.67,x+dx,256-h);c.lineTo(x+4,256);c.fill()
    if(k===3&&i%3===0){c.fillStyle=r()<.5?'#fffbe7':'#ffbe2e';c.beginPath();c.arc(x+dx,256-h,4+r()*3,0,tau);c.fill()}
   }
  }
 })
}
function leafMaterial(tex){
 return new T.ShaderMaterial({uniforms:{...u,atlas:{value:tex}},side:T.DoubleSide,
 vertexShader:`
 attribute vec2 light;
 varying vec2 tex,shade;
 varying vec3 pt;
 void main(){tex=uv;shade=light;pt=position;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,
 fragmentShader:skyCode+shadowCode+`
 uniform sampler2D atlas;
 varying vec2 tex,shade;
 varying vec3 pt;
 void main(){
  vec4 c=texture2D(atlas,tex);if(c.a<.34)discard;
  vec3 delta=pt-cameraPosition;
  float l=length(delta)<145.?litAt(pt+sun*.21):.77;
  float edge=smoothstep(.04,.45,abs(fract(tex.x*4.)-.5));
  vec3 tint=vec3(.57,.68,.85)+l*vec3(.72,.48,.14)*(.4+edge*.75+shade.y*.32);
  vec3 color=c.rgb*tint*shade.x*(.38+tex.y*.8);
  gl_FragColor=vec4(aerial(color,delta),1.);
 }`})
}
export function nursery(){
 const materials=[foliage(),meadow(),needleSprays()].map(t=>[leafMaterial(t),new T.MeshBasicMaterial({map:t,alphaTest:.4,side:T.DoubleSide,colorWrite:false})])
 return (p,small=false)=>{
  const pos=[],uv=[],idx=[],light=[]
  return {spruce(x,y,z,h,seed){
   const r=random(seed),n=55
   for(let k=0;k<n;k++){
    let a=k*2.399+.27*r(),c=Math.cos(a),s=Math.sin(a),f=k/n
    const len=h*(.107+.124*r())*(1.-f*.86),w=len*(.27+.29*r())
    const j=pos.length/3,base=y+h*(.18+f*.797),dy=len*(-.44+r()*.38+f*.54)
    const v=(.52+r()*.32)+f*.31
    let cx=x+c*len,cz=z+s*len
    const fall=w*(.36+.82*r()),curl=w*(r()-.5)
    pos.push(x-w*s,base-fall,z+w*c,x,base,z,x+w*s,base-fall,z-w*c,
     cx-w*s,base+dy-fall+curl,cz+w*c,cx,base+dy,cz,cx+w*s,base+dy-fall-curl,cz-w*c)
    let q=k%2*.5
    uv.push(q+.003,0,q+.25,0,q+.497,0,q+.003,1,q+.25,1,q+.497,1)
    idx.push(j,j+1,j+3,j+1,j+4,j+3,j+1,j+2,j+4,j+2,j+5,j+4)
    for(let i=0;i<6;i++)light.push(v*(i%3===1?1:.83),c)
   }
  },plant(x,y,z,w,h,variant,angle,v,n=2){
   for(let i=0;i<n;i++){
    let a=angle+pi*i/n,c=Math.cos(a)*w*.5,s=Math.sin(a)*w*.5,j=pos.length/3
    pos.push(x-c,y,z-s,x+c,y,z+s,x+c,y+h,z+s,x-c,y+h,z-s)
    let u=(variant+.004)*.25
    uv.push(u,0,u+.248,0,u+.248,1,u,1);idx.push(j,j+1,j+2,j,j+2,j+3)
    for(let k=0;k<4;k++)light.push(v,Math.sin(a))
   }
  },finish(){
   if(!pos.length)return
   let g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('light',new T.Float32BufferAttribute(light,2));g.setIndex(idx)
   const [m,depth]=materials[small===2?2:small?1:0];let o=add(p,new T.Mesh(g,m));o.userData.depth=depth;o.userData.skipShadow=small===true;o.renderOrder=3
  }}
 }
}
