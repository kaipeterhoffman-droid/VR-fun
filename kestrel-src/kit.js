import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export {T}
export const pi=Math.PI, tau=pi*2, V=(...args)=>new T.Vector3(...args), clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296}
export const col=c=>new T.Color(c).convertLinearToSRGB()
export const add=(p,obj,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{obj.position.set(x,y,z);obj.rotation.set(rx,ry,rz,'YXZ'); p.add(obj);return obj}
export const group=(p,...args)=>add(p,new T.Group(),...args)
export function canvas(w,h,draw){
 let c=document.createElement('canvas'); c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t
}
export function mat(color,surface=0,gloss=.1,tile=1,shine=0){return {color:col(color),surface,gloss,tile,shine}}
export function shape(parent,g,m,...pose){
 const mesh=new T.Mesh(g,null);mesh.userData.m=m;return add(parent,mesh,...pose)
}
let unit=new T.BoxGeometry(),cache=new Map()
function cached(k,fn){if(!cache.has(k))cache.set(k,fn());return cache.get(k)}
export function box(p,m,x,y,z,w,h,d,r=0,...angles){
 const obj=shape(p,r?cached([w,h,d,r].join(),()=>new RoundedBoxGeometry(w,h,d,1,r)):unit,m,x,y,z,...angles)
 if(!r)obj.scale.set(w,h,d)
 return obj
}
export function cyl(p,m,x,y,z,r,h,axis='y',n=20,top=r,open=false){
 const mesh=shape(p,cached([n,top/r,open].join(),()=>new T.CylinderGeometry(top/r,1,1,n,1,open)),m,x,y,z,axis==='z'?pi/2:0,0,axis==='x'?-pi/2:0)
 mesh.scale.set(r,h,r);return mesh
}
export function ring(p,m,x,y,z,r,t,a='z',n=36,k=8){
 return shape(p,cached([r,t,n,k].join(),()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z,a==='y'?pi/2:0,a==='x'?pi/2:0)
}
export function ball(p,m,x,y,z,r,h=r,d=r,n=12){
 let o=shape(p,cached('s'+n,()=>new T.SphereGeometry(1,n,Math.max(4,n/2))),m,x,y,z);o.scale.set(r,h,d);return o
}
const Y=V(0,1,0)
export function bar(p,m,a,b,r,width=0,n=10){
 const v=V(...a),w=V(...b),c=v.clone().lerp(w,.5),len=w.distanceTo(v)
 const mesh=width?box(p,m,...c,r,len,width):cyl(p,m,...c,r,len,'y',n)
 mesh.quaternion.setFromUnitVectors(Y,w.sub(v).normalize());return mesh
}
export function pipe(p,m,r,points,n=10){
 const curve=new T.CatmullRomCurve3(points.map(a=>V(...a)))
 return shape(p,new T.TubeGeometry(curve,points.length*4,r,n,false),m)
}
// Bake object transforms into batches. Keep moving subassemblies on independent pivots.
export function batch(root,material){
 const parts=[],remove=[];root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),matrix=new T.Matrix4()
 root.traverse(obj=>{
  if(!obj.userData.m)return
  const m=obj.userData.m,g=obj.geometry.clone();matrix.multiplyMatrices(inv,obj.matrixWorld);g.applyMatrix4(matrix)
  let {position:v,normal:n,uv}=g.attributes
  if(!uv){uv=new T.BufferAttribute(new Float32Array(2*v.count),2);g.setAttribute('uv',uv)}
  const color=new Uint8Array(v.count*3),data=new Float32Array(v.count*3)
  for(let i=0;i<v.count;i++){
   color[3*i]=Math.round(255*m.color.r);color[3*i+1]=Math.round(255*m.color.g);color[3*i+2]=Math.round(255*m.color.b)
   data[3*i]=m.surface;data[3*i+1]=m.gloss;data[3*i+2]=m.shine
   const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i))
   const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
   if(m.tile)uv.setXY(i,(ax>az&&ax>ay?z:x)*m.tile,(ay>=ax&&ay>az?z:y)*m.tile)
  }
  g.setAttribute('color',new T.BufferAttribute(color,3,true));g.setAttribute('kind',new T.BufferAttribute(data,3))
  if(!g.index)g.setIndex(Array.from({length:v.count},(_,i)=>i))
  parts.push(g);remove.push(obj)
 })
 if(!parts.length)return
 for(let o of remove)o.removeFromParent()
 const geo=mergeGeometries(parts);let mesh=new T.Mesh(geo,material);root.add(mesh)
 return mesh
}
export function grid(p,m,nx,ny,sample){
 const pos=[],idx=[]
 for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
  pos.push(...sample(i/nx,j/ny,i,j))
  let a=j*(nx+1)+i,b=a+nx+1
  if(i<nx&&j<ny)idx.push(a,a+1,b,b,a+1,b+1)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals()
 return shape(p,g,m)
}
