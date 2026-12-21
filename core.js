import * as T from 'three'
export const scene=new T.Scene(),V=T.Vector3,pi=Math.PI,clamp=T.MathUtils.clamp
export function group(parent=scene,x=0,y=0,z=0){
 const a=new T.Group();parent.add(a);a.position.set(x,y,z);return a
}
const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),mats=new Map()
export function paint(c,shine=24){return new T.MeshPhongMaterial({color:c,shininess:shine})}
export function lit(c){return new T.MeshBasicMaterial({color:c})}
export function mesh(p,g,c,x=0,y=0,z=0){
 if(!c.isMaterial){if(!mats.has(c))mats.set(c,paint(c));c=mats.get(c)}
 const a=new T.Mesh(g,c);a.position.set(x,y,z);p.add(a);return a
}
export function box(p,c,x,y,z,w,h,d,r=0){
 const a=mesh(p,cube,c,x,y,z);a.scale.set(w,h,d);a.rotation.y=r;return a
}
export function panel(p,c,x,y,z,w,h,r=0){
 const a=mesh(p,plane,c,x,y,z);a.scale.set(w,h,1);a.rotation.y=r;return a
}
export function tex(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h;draw(el.getContext('2d'),w,h)
 const t=new T.CanvasTexture(el);t.colorSpace=T.SRGBColorSpace;return t
}
export const soft=tex(128,128,c=>{
 let g=c.createRadialGradient(64,64,0,64,64,64)
 for(let [t,v] of [[0,1],[.12,.52],[.35,.18],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+v+')')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const lights={}
export function halo(p,c,x,y,z,w,h=w){
 if(!lights[c])lights[c]=new T.SpriteMaterial({map:soft,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 const a=new T.Sprite(lights[c]);p.add(a);a.position.set(x,y,z);a.scale.set(w,h,1);return a
}
export function batch(p){
 p.updateWorldMatrix(true,true)
 const sets={}
 p.traverse(a=>{
 if(!a.isMesh)return
 const key=a.geometry.uuid+a.material.uuid
 ;(sets[key]??=[]).push(a)
 })
 for(const arr of Object.values(sets)){
 if(arr.length<2)continue
 const a=new T.InstancedMesh(arr[0].geometry,arr[0].material,arr.length)
 arr.forEach((o,i)=>{a.setMatrixAt(i,o.matrixWorld);o.removeFromParent()})
 scene.add(a)
 }
}
