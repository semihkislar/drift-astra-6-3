import * as T from 'three'
import {scene,V,pi,group,mesh,box,panel,lit,tex,batch,halo,clamp} from './core.js'
let seed=5632
const rnd=()=> (seed=seed*16807%2147483647)/2147483647
scene.background=new T.Color(0x682e72)
scene.fog=new T.FogExp2(0x493669,.0043)
scene.add(new T.HemisphereLight(0xffebff,0x8a76cc,1.65))
for(let [x,y,z,c,i] of [[-6,9,4,0xffecd4,2.15],[4,3,-6,0x62caff,2.4],[-5,1,-3,0xff328c,1.35]]){
 const l=new T.DirectionalLight(c,i);scene.add(l);l.position.set(x,y,z)
}
const sky=mesh(scene,new T.SphereGeometry(1100,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;
 void main(){
 vec3 d=normalize(v);
 float y=max(d.y,0.);
 vec3 col=mix(vec3(.97,.23,.46),vec3(.32,.17,.58),smoothstep(0.,.18,y));
 col=mix(col,vec3(.026,.039,.18),smoothstep(.08,.48,y));
 float m=distance(d,normalize(vec3(.66,.248,-1.)));
 col+=vec3(.51,.35,.37)*exp(-m*10.)+vec3(.18,.2,.4)*exp(-m*3.);
 col=mix(col,vec3(1.,.94,.84),1.-smoothstep(.060,.061,m));
 vec2 st=d.xz/(abs(d.y)+.4)*320.;
 col+=step(.996,fract(sin(dot(floor(st),vec2(77.1,149.3)))*738.3))*(1.-smoothstep(.0,.36,length(fract(st)-.5)))*.7;
 gl_FragColor=vec4(col,1.);}`
}))
const path=new T.CatmullRomCurve3([[0,0],[0,-130],[0,-270],[-30,-335],[-144,-356],[-203,-300],[-164,-215],[-214,-165],[-340,-158],[-390,-82],[-390,156],[-322,230],[-245,188],[-187,74],[-117,109],[-96,209],[-38,237],[0,164],[0,85]].map(([x,z])=>new V(x,0,z)),true)
path.arcLengthDivisions=3500
export const length=path.getLength(),N=Math.round(length/3),pts=path.getSpacedPoints(N).slice(0,N)
export const at=i=>pts[(i+N)%N],dir=i=>at(i+1).clone().sub(at(i-1)).normalize(),side=i=>{let d=dir(i);return new V(-d.z,0,d.x)}
export function nearest(v,start=-1){
 let best=Infinity,j=0
 for(let k=start<0?0:start-24;k<(start<0?N:start+25);k++){
 let p=at(k),d=(p.x-v.x)**2+(p.z-v.z)**2
 if(d<best){best=d;j=(k+N)%N}
 }return j
}
const target=new T.WebGLRenderTarget(768,432)
const noise=tex(512,512,c=>{
 let a=c.createImageData(512,512)
 for(let i=0;i<a.data.length;i+=4){a.data[i]=rnd()*255;a.data[i+1]=rnd()*255;a.data[i+2]=rnd()*255;a.data[i+3]=255}
 c.putImageData(a,0,0)
})
noise.colorSpace=T.NoColorSpace;noise.wrapS=noise.wrapT=T.RepeatWrapping
const size=new T.Vector2()
export const beams={pos:new T.Vector2(),dir:new T.Vector2(),brake:0}
const roadMat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{
 refl:{value:target.texture},grain:{value:noise},size:{value:size},car:{value:beams.pos},front:{value:beams.dir},stopLight:{value:0}
},vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
fragmentShader:`varying vec3 v; uniform sampler2D refl,grain;uniform vec2 size,car,front;uniform float stopLight;
void main(){
vec2 p=v.xz,uv=gl_FragCoord.xy/size;
vec3 a=texture2D(grain,p*.14).rgb,b=texture2D(grain,p*.021).rgb;
float patch=texture2D(grain,p*.0025).r;
vec2 j=(a.xy-.5)*.034+(b.xy-.5)*.022;
vec2 s=vec2(uv.x,1.-uv.y)+j*vec2(.45,1.6);
vec3 r=texture2D(refl,s).rgb*.5+texture2D(refl,s+vec2(0.,.015)).rgb*.25+texture2D(refl,s-vec2(0.,.015)).rgb*.25;
float dist=distance(cameraPosition,v);
vec3 c=vec3(.009,.011,.024)*(.35+a.z*1.4+b.r)+r*(.12+.37*patch)*(.64+a.z*.65);
vec2 q=p-car;float f=dot(q,front),l=abs(dot(q,vec2(-front.y,front.x)));
c+=vec3(.37,.55,.8)*smoothstep(1.,4.,f)*(1.-smoothstep(4.,31.,f))*(1.-smoothstep(.3,1.3,abs(l-.82)/max(.2,f*.21)))*(.55+a.z);
c+=vec3(.65,.001,.006)*exp(-abs(f+2.45)*.94-l*.65)*(.27+stopLight);
c*=.23+.77*smoothstep(.75,1.27,max(abs(f)*.46,l));
gl_FragColor=vec4(mix(c,vec3(.067,.038,.14),smoothstep(65.,260.,dist)),1.);
#include <colorspace_fragment>
}`})
let vertices=[],indices=[]
pts.forEach((p,i)=>{
 for(let s of [-10,10])vertices.push(...p.clone().addScaledVector(side(i),s).toArray())
 const a=i*2,b=(a+2)%(N*2);indices.push(a,b,a+1,b,b+1,a+1)
})
let geo=new T.BufferGeometry()
geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices)
const road=mesh(scene,geo,roadMat)
const land=box(scene,lit(0x100d20),-404,-.32,0,830,.5,1100)
const sea=box(scene,roadMat,338,-.8,0,650,.3,1500)
const mirror=new T.PerspectiveCamera()
export function render(renderer,cam){
 renderer.getDrawingBufferSize(size)
 roadMat.uniforms.stopLight.value=beams.brake
 sky.position.copy(cam.position)
 mirror.copy(cam);mirror.position.y*=-1
 mirror.rotation.set(-cam.rotation.x,cam.rotation.y,0,'YXZ')
 road.visible=land.visible=sea.visible=false
 renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null)
 road.visible=land.visible=sea.visible=true;renderer.render(scene,cam)
}
const town=group(),pink=lit(0xff258f),blue=lit(0x23eaff),white=lit(0xf2faff),gold=lit(0xffb530),concrete=lit(0x22243a),dark=lit(0x100f23),line=lit(0xb1afc5)
function sign(str,color,bg='#111025'){
 return new T.MeshBasicMaterial({map:tex(1024,256,c=>{
 c.fillStyle=bg;c.fillRect(0,0,1024,256);c.fillStyle=color
 c.font='italic 1000 155px Arial';c.textAlign='center';c.fillText(str,512,182,956)
 }),side:T.DoubleSide})
}
const ads=[sign('NEON  //','#ffffff','#ef167a'),sign('KAZE','#12112d','#36edff'),sign('夜   光','#ff429f'),sign('APEX','#181128','#ceff22'),sign('MIRAI','#fff','#6334fa')]
const arrows=[sign('❮ ❮ ❮','#dfff19'),sign('❯ ❯ ❯','#dfff19')]
const leafGeo=new T.BufferGeometry(),lv=[],li=[]
for(let i=0;i<=9;i++){
 const t=i/9
 for(let k of [-1,0,1])lv.push(k*.52*Math.sin(pi*t),1.56*Math.sin(t*3.5)-Math.abs(k)*.24,t*4.4)
 if(i)for(let j of [0,1]){let a=i*3+j;li.push(a-3,a-2,a,a,a-2,a+1)}
}
leafGeo.setAttribute('position',new T.Float32BufferAttribute(lv,3));leafGeo.setIndex(li);leafGeo.computeVertexNormals()
const leaf=new T.MeshPhongMaterial({color:0x074447,side:T.DoubleSide})
function palm(p,x){
 let h=5+rnd()*5
 box(p,0x402739,x,h/2,0,.31,h,.32)
 for(let k=0;k<13;k++){
 const a=mesh(p,leafGeo,leaf,x,h,0);a.rotation.order='YXZ';a.rotation.y=k*2.4;a.rotation.x=rnd()*.95-.38;a.scale.setScalar(.7+rnd()*.45)
 }
 for(let k=0;k<6;k++)box(p,x>0?pink:blue,x,1+k*.36,0,.34,.055,.34)
}
pts.forEach((p,i)=>{
 const mid=p.clone().lerp(at(i+1),.5),d=at(i+1).clone().sub(p),g=group(town,mid.x,0,mid.z),len=d.length()+.04
 g.rotation.y=Math.atan2(-d.x,-d.z)
 const turn=dir(i-5).dot(side(i+5)),tunnel=p.x<-374&&p.z>-69&&p.z<128
 for(let s of [-1,1]){
 box(g,line,s*8.57,.008,0,.15,.012,len)
 if(i%3===0)box(g,line,s*3.08,.009,0,.14,.013,len)
 box(g,concrete,s*9.6,.52,0,.78,1.04,len+.18)
 box(g,s>0?pink:blue,s*9.18,.82,0,.055,.09,len+.15)
 box(g,i%2?line:dark,s*9.15,.2,0,.125,.24,len+.15)
 if(tunnel){
 box(g,dark,s*10,4,0,1,8,len+.1)
 box(g,i%6?blue:pink,s*9.4,4,0,.12,7,.17)
 box(g,white,s*5,7.6,0,.32,.1,len)
 }else{
 if(i%10===0){
 box(g,concrete,s*9.58,4.6,0,.16,9,.16)
 box(g,concrete,s*8.22,9,0,2.88,.15,.21)
 box(g,white,s*7.28,8.88,0,1.4,.1,.32)
 }
 if(i%8===2)palm(g,s*11.7)
 if(Math.abs(turn)>.29&&i%3===0&&turn*s>0)panel(g,arrows[turn>0?0:1],s*9,1.84,0,4,1,-s*.85)
 else if(i%24===18&&s<0){
 box(g,concrete,-13,4,0,.42,8,.42);panel(g,ads[Math.floor(i/24)%5],-13,7,0,11,2.75,.6)
 }
 }
 }
 if(tunnel)box(g,concrete,0,8,0,21,.5,len+.2)
})
for(let i=0;i<38;i++)for(let k=0;k<2;k++)box(town,(i+k)%2?white:dark,i*.47-8.7,.021,-4-k*.47,.47,.016,.47)
const towers=[]
for(let t=0;t<7;t++){
 let map=tex(256,1024,c=>{
 c.fillStyle=['#14132c','#101126','#1d1737'][t%3];c.fillRect(0,0,256,1024)
 for(let y=0;y<64;y++)for(let x=0;x<12;x++){
 c.fillStyle=rnd()<.56?'#252449':['#58adfa','#ffa2ce','#ffce88','#9ce3ff','#b59bff'][Math.floor(rnd()*5)]
 c.globalAlpha=.22+rnd()*.77;c.fillRect(x*21+3,y*16+3,15,8)
 }
 });towers.push(new T.MeshBasicMaterial({map}))
}
function tower(x,z,w,h){
 let k=Math.floor(rnd()*7),accent=[blue,pink,white][k%3]
 box(town,towers[k],x,h/2,z,w,h,w)
 box(town,dark,x,h+1,z,w*.86,2,w*.86)
 if(rnd()<.8){
 box(town,accent,x,h,z,w+.2,.39,w+.2)
 for(let s of [-1,1])box(town,accent,x+s*w*.5,h*.53,z+w*.5,.26,h*.94,.26)
 }
 if(rnd()<.35){box(town,concrete,x,h+5,z,.32,11,.32);box(town,pink,x,h+10.6,z,.55,.65,.55)}
 if(z<0&&x>-120&&x<0)panel(town,ads[k%5],x+w*.51,15,z,Math.min(w,17),4,pi/2)
}
for(let x=-489;x<-14;x+=31)for(let z=-446;z<330;z+=32){
 let p=new V(x+rnd()*6,0,z+rnd()*6)
 if(p.distanceTo(at(nearest(p)))>34)tower(p.x,p.z,15+rnd()*13,19+rnd()**2*113)
}
for(let i=0;i<65;i++)tower(38+rnd()*272,-260+rnd()*99,10+rnd()*15,10+rnd()**2*62)
for(let i=0;i<32;i++)tower(162+rnd()*62,-150+i*17,13+rnd()*14,12+rnd()*58)
batch(town)
const glows=[]
for(let i=0;i<N;i+=10)for(let s of [-1,1]){
 let p=at(i).clone().addScaledVector(side(i),s*7.28)
 glows.push(halo(scene,0x9ecaff,p.x,8.78,p.z,5))
}
export function nearby(p){for(let a of glows)a.visible=a.position.distanceToSquared(p)<110**2}
