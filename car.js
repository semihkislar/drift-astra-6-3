import * as T from 'three'
import {scene,V,pi,group,mesh,box,panel,lit,paint,tex,halo} from './core.js'
export const car=group(),body=group(car)
const orange=paint(0xff7505,76),black=paint(0x090a12),carbon=paint(0x171624,86),rubber=paint(0x090910,4),silver=paint(0x9292a1,90),glass=paint(0x080d22,105),brake=lit(0xff1745),ice=lit(0xd3ffff),rim=paint(0x463c41,64)
for(let m of [glass,orange,carbon,silver]){
 m.side=T.DoubleSide
 m.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 ref=reflect(-normalize(vViewPosition),normal);
 float fres=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 vec3 sheen=mix(vec3(.53,.06,.31),vec3(.03,.47,.95),smoothstep(-.7,.8,ref.x));
 float stripe=pow(max(0.,1.-abs(ref.y-.24)),26.)+pow(max(0.,1.-abs(ref.y+.1)),60.);
 outgoingLight+=sheen*(stripe*.46+fres*.52)+vec3(.16,.19,.28)*max(ref.y,0.);
 #include <opaque_fragment>`)
 }
}
function surface(rows,mat){
 const verts=[],idx=[],n=rows[0].length
 rows.forEach((row,i)=>row.forEach((v,k)=>{
 verts.push(...v)
 let a=i*n+k
 if(i&&k)idx.push(a-n-1,a-n,a,a,a-1,a-n-1)
 }))
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals()
 return mesh(body,g,mat)
}
function rod(p,m,a,b,r){
 let v=new V(...a),u=new V(...b),d=u.clone().sub(v)
 let o=box(p,m,...v.lerp(u,.5).toArray(),r,r,d.length()+r*.32)
 o.quaternion.setFromUnitVectors(new V(0,0,1),d.normalize());return o
}
function cylinder(p,m,x,y,z,r,h,axis='x',r2=r){
 let a=mesh(p,new T.CylinderGeometry(r,r2,h,32),m,x,y,z)
 if(axis==='x')a.rotation.z=pi/2
 if(axis==='z')a.rotation.x=pi/2
 return a
}
const shape=[[-2.29,.89,.61],[-2.17,1,.68],[-1.86,1.06,.79],[-1.48,1.09,.87],[-1.11,1.06,.87],[-.82,1,.86],[.2,.99,.84],[.84,1.055,.9],[1.36,1.12,.95],[1.81,1.095,.94],[2.14,1.05,.92],[2.25,.97,.87]]
surface(shape.map(([z,w,h])=>[[-w,.48,z],[-w,h-.124,z],[-w*.97,h-.032,z],[-w*.84,h,z],[0,h-.015,z],[w*.84,h,z],[w*.97,h-.032,z],[w,h-.124,z],[w,.48,z]]),orange)
box(body,black,0,.395,0,1.9,.45,4.39)
for(let s of [-1,1]){
 box(body,orange,s*.978,.46,-.03,.074,.48,1.87)
 box(body,carbon,s*1.01,.18,0,.154,.12,2.02)
 box(body,orange,s*1.045,.254,0,.074,.044,1.94)
 box(body,orange,s*.95,.406,1.994,.15,.41,.43)
 box(body,orange,s*.93,.4,-2,.14,.4,.38)
 rod(body,carbon,[s*1.02,.72,-.83],[s*1.02,.28,-.76],.012)
 rod(body,black,[s*1.02,.72,.67],[s*1.022,.27,.57],.012)
 box(body,carbon,s*1.04,.735,.48,.04,.038,.21)
 rod(body,black,[s*.93,.84,-.7],[s*1.12,.97,-.59],.05)
 box(body,orange,s*1.16,.988,-.57,.25,.114,.157,-s*.35)
 box(body,glass,s*1.17,.988,-.48,.204,.082,.02,-s*.35)
 for(let z of [-1.43,1.43]){
 let row=[]
 for(let i=0;i<=24;i++){
 let t=i*pi/24
 row.push([.426,.476].map(r=>[s*(z>0?1.119:1.088),.39+r*Math.sin(t),z+r*Math.cos(t)]))
 }
 surface(row,orange)
 }
}
const cabin=[[-1.06,.904,.86],[-.35,.717,1.32],[-.18,.709,1.372],[.44,.706,1.37],[.65,.74,1.32],[1.57,.921,.937]]
const roof=cabin.map(([z,w,h])=>[[-w,h,z],[0,h+.035,z],[w,h,z]])
surface(roof.slice(0,2),glass);surface(roof.slice(1,5),orange);surface(roof.slice(4),glass)
for(let s of [-1,1]){
 surface(cabin.map(([z,w,h])=>[[s*w,h,z],[s*(.938+.024*z),.845+.035*z,z]]),glass)
 cabin.slice(1).forEach(([z,w,h],i)=>{
 let [u,v,y]=cabin[i]
 rod(body,orange,[s*v,y,u],[s*w,h,z],i===4?.098:.046)
 })
 rod(body,carbon,[s*.71,1.36,.36],[s*.95,.85,.45],.065)
 rod(body,carbon,[s*.93,.855,-.98],[s*.976,.908,1.42],.034)
 surface([[[s*.74,1.32,.65],[s*.915,.91,1.58]],[[s*.766,1.297,.65],[s*.996,.897,1.08]]],orange)
}
box(body,orange,0,.476,2.159,1.99,.55,.172)
box(body,carbon,0,.718,2.219,1.97,.279,.099)
box(body,orange,0,.891,2.186,2.016,.085,.133)
box(body,black,0,.683,2.274,1.96,.189,.016)
box(body,brake,0,.745,2.288,1.87,.024,.02)
box(body,carbon,0,.233,2.19,2.074,.163,.217)
box(body,black,0,.156,2.238,2.136,.058,.225)
for(let i=-3;i<=3;i++)box(body,black,i*.14,.183,2.29,.025,.16,.18)
const plate=new T.MeshBasicMaterial({map:tex(512,128,c=>{
 c.fillStyle='#09091b';c.fillRect(0,0,512,128);c.strokeStyle='#888';c.lineWidth=9;c.strokeRect(0,0,512,128)
 c.fillStyle='white';c.font='bold italic 80px Arial';c.textAlign='center';c.fillText('N S • 0 1',256,92)
})})
panel(body,plate,0,.464,2.255,.605,.155)
box(body,silver,0,.658,2.304,.084,.052,.028).rotation.z=.65
box(body,carbon,0,1.199,1.987,2.18,.061,.294).rotation.x=-.09
box(body,orange,0,1.215,2.135,2.178,.032,.033)
const tails=[]
for(let s of [-1,1]){
 for(let k=0;k<2;k++){
 let x=s*(.543+k*.264)
 cylinder(body,black,x,.703,2.296,.128,.046,'z')
 mesh(body,new T.TorusGeometry(.09,.021,10,40),brake,x,.703,2.327)
 cylinder(body,lit(0x631024),x,.703,2.329,.061,.008,'z')
 tails.push(halo(body,0xff0028,x,.703,2.36,.59,.43))
 cylinder(body,silver,s*(.67+.164*k),.264,2.32,.081,.19,'z')
 cylinder(body,black,s*(.67+.164*k),.264,2.418,.066,.01,'z')
 }
 box(body,brake,s*1.034,.711,2.103,.036,.065,.256,s*-.28)
 for(let k=0;k<4;k++)box(body,black,s*.747,.39+k*.042,2.252,.358,.025,.027)
 rod(body,carbon,[s*.63,.893,1.912],[s*.63,1.19,2.018],.087)
 box(body,carbon,s*1.082,1.183,2,.05,.167,.4).rotation.x=-.12
 box(body,black,s*.682,.555,-2.242,.589,.189,.138,s*-.14)
 box(body,ice,s*.674,.602,-2.327,.522,.039,.033,s*-.14)
 halo(body,0x84eaff,s*.71,.585,-2.38,.9,.46)
 const lamp=new T.SpotLight(0xd8eeff,75,35,.51,.66,1.5)
 body.add(lamp);lamp.position.set(s*.7,.62,-2.33);lamp.target=group(body,s*1.9,0,-15)
}
box(body,orange,0,.366,-2.21,1.982,.245,.147)
box(body,carbon,0,.348,-2.289,1.443,.207,.062)
box(body,black,0,.18,-2.241,2.066,.099,.26)
const wheels=[]
for(let s of [-1,1])for(let z of [-1.43,1.43]){
 const pivot=group(car,s*.973,.39,z),spin=group(pivot)
 wheels.push({pivot,spin,z})
 cylinder(spin,rubber,0,0,0,.396,.305)
 cylinder(spin,rim,s*.155,0,0,.31,.018)
 cylinder(spin,black,s*.166,0,0,.28,.012)
 cylinder(spin,silver,s*.174,0,0,.213,.012)
 box(pivot,0xe62c10,s*.19,0,.151,.03,.24,.082)
 for(let j=0;j<10;j++){
 let a=group(spin);a.rotation.x=j*pi/5
 box(a,carbon,s*.201,.16,0,.042,.284,.038).rotation.x=.16
 box(a,silver,s*.225,.18,0,.008,.225,.009).rotation.x=.16
 }
 cylinder(spin,rim,s*.22,0,0,.073,.055)
}
export function animateCar(dt,speed,steering,stopping,acc){
 for(let {pivot,spin,z} of wheels){
 spin.rotation.x-=dt*speed/.396
 if(z<0)pivot.rotation.y=-steering*.46
 }
 body.rotation.x+=(-acc*.003-body.rotation.x)*dt*7
 body.rotation.z+=(steering*Math.min(1,Math.abs(speed)/17)*.045-body.rotation.z)*dt*7
 brake.color.set(stopping?0xff8284:0xff1034)
 for(let a of tails)a.scale.set(stopping?1.24:.64,stopping?.86:.45,1)
}
