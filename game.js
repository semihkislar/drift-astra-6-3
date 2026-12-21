import * as T from 'three'
import {V,scene,pi,clamp,group,mesh,box,panel,lit,tex,soft} from './core.js'
import {pts,N,at,nearest,side,dir,beams,render,nearby} from './city.js'
import {car,animateCar} from './car.js'

const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({canvas:$('world'),antialias:true,powerPreference:'high-performance'})
const camera=new T.PerspectiveCamera(46,1,.075,1600)
let quality=Math.min(devicePixelRatio,1.55)
function resize(){
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 renderer.setPixelRatio(Math.min(quality,Math.sqrt(2450000/(innerWidth*innerHeight))))
 renderer.setSize(innerWidth,innerHeight,false)
}
resize();window.addEventListener('resize',resize)
for(const o of scene.children){
 if(!o.material?.uniforms?.stopLight)continue
 o.material.onBeforeCompile=shader=>{
 shader.vertexShader=shader.vertexShader.replace('v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);','v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);')
 shader.fragmentShader=shader.fragmentShader.replaceAll('patch','wetness')
 }
}
const keys=new Set(),gas=()=>keys.has('KeyW')||keys.has('ArrowUp'),reverse=()=>keys.has('KeyS')||keys.has('ArrowDown')
let audio,master,motor,filter,squeal,hiss,muted=false
function sound(){
 if(audio){audio.resume();return}
 if(!window.AudioContext)return
 audio=new AudioContext()
 master=audio.createGain();master.gain.value=muted?0:.47;master.connect(audio.destination)
 motor=audio.createOscillator();motor.type='sawtooth'
 filter=audio.createBiquadFilter();filter.type='lowpass';filter.Q.value=2
 const volume=audio.createGain();volume.gain.value=.34
 motor.connect(filter).connect(volume).connect(master);motor.start()
 const low=audio.createOscillator();low.type='triangle';low.connect(volume);low.start();motor.low=low
 const data=audio.createBuffer(1,2*audio.sampleRate,audio.sampleRate),a=data.getChannelData(0)
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
 function noise(f,q){
 const src=audio.createBufferSource(),band=audio.createBiquadFilter(),gain=audio.createGain()
 band.type='bandpass';band.frequency.value=f;band.Q.value=q;gain.gain.value=0
 src.buffer=data;src.loop=true;src.connect(band).connect(gain).connect(master);src.start();return gain
 }
 squeal=noise(1230,10);hiss=noise(4700,.9)
}
$('sound').onclick=()=>{
 muted=!muted;$('sound').classList.toggle('off',muted)
 if(audio)master.gain.setTargetAtTime(muted?0:.47,audio.currentTime,.03)
 else if(!muted)sound()
 $('sound').blur()
}
function engine(rpm,slip,braking,speed){
 if(!audio)return
 let t=audio.currentTime
 motor.frequency.setTargetAtTime(rpm/31,t,.052);motor.low.frequency.setTargetAtTime(rpm/62,t,.05)
 filter.frequency.setTargetAtTime((gas()?380:115)+rpm*.072,t,.08)
 squeal.gain.setTargetAtTime(slip*1.48,t,.06)
 hiss.gain.setTargetAtTime((braking?.29:.064)*Math.min(1,speed/20),t,.08)
}

const gates=Array.from({length:12},(_,i)=>Math.round(i*N/12))
const gate=group(),lime=lit(0xccff27)
for(let s of [-1,1]){
 box(gate,lime,s*8.95,3,0,.11,6,.13)
 for(let j=0;j<3;j++)box(gate,lime,s*(8.5-j*.44),5.88,0,.26,.26,.14)
}
const banner=panel(gate,new T.MeshBasicMaterial({transparent:true}),0,6,0,7,1.18)
const gateMaps=gates.map((_,i)=>tex(768,128,c=>{
 c.fillStyle='#070921';c.fillRect(0,0,768,128)
 c.fillStyle='#ceff28';c.font='italic bold 69px Arial';c.textAlign='center';c.fillText(i?'KONTROL  /  '+String(i).padStart(2,'0'):'TUR  /  FİNİŞ',384,89)
}))
let next=1,lap=1,elapsed=0,best=0,score=0,chain=0,duration=0,notice=0
try{best=Number(localStorage.getItem('neonCoastBest'))||0}catch{}
function format(t){
 return String(Math.floor(t/60)).padStart(2,'0')+':'+String(Math.floor(t%60)).padStart(2,'0')+'.'+String(Math.floor(t*1000)%1000).padStart(3,'0')
}
function placeGate(){
 const k=gates[next],v=dir(k)
 gate.position.copy(at(k));gate.rotation.y=Math.atan2(-v.x,-v.z);banner.material.map=gateMaps[next]
 $('lap').textContent='TUR  '+String(lap).padStart(2,'0')
 $('best').textContent=best?format(best):'--:--.---'
 $('check').textContent=next?'KONTROL  '+(next-1)+' / 11':'FİNİŞE GİT'
}
function crossed(){
 if(next===0){
 const record=!best||elapsed<best
 if(record){best=elapsed;try{localStorage.setItem('neonCoastBest',best)}catch{}}
 $('count').textContent=(record?'REKOR ':'TUR ')+format(elapsed);notice=2.35
 lap++;elapsed=0
 }
 next=(next+1)%gates.length;placeGate()
}
const map=$('map').getContext('2d'),route=new Path2D()
const mx=x=>333+x*.63,my=z=>227+z*.54
pts.forEach(v=>route.lineTo(mx(v.x),my(v.z)));route.closePath()
function minimap(){
 map.clearRect(0,0,420,380);map.lineJoin='round'
 for(let [color,width] of [['#050820cc',19],['#d8dfff',7]]){
 map.lineWidth=width;map.strokeStyle=color;map.stroke(route)
 }
 let p=gate.position;map.fillStyle='#ceff26';map.fillRect(mx(p.x)-9,my(p.z)-9,18,18)
 map.save();map.translate(mx(pos.x),my(pos.z));map.rotate(-yaw)
 map.fillStyle='#ff3094';map.strokeStyle='white';map.lineWidth=3
 map.beginPath();map.moveTo(0,-20);map.lineTo(13,13);map.lineTo(0,8);map.lineTo(-13,13);map.closePath();map.fill();map.stroke();map.restore()
}

const smoke=[],skids=new T.InstancedMesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({color:0x02030b,transparent:true,opacity:.75,depthWrite:false,side:T.DoubleSide}),650)
skids.frustumCulled=false;skids.count=0;scene.add(skids)
for(let i=0;i<54;i++){
 let a=new T.Sprite(new T.SpriteMaterial({map:soft,color:0xb3a8d8,transparent:true,depthWrite:false}))
 a.visible=false;scene.add(a);smoke.push(a)
}
let mark=0,puff=0,prev=[],delay=0
const stamp=new T.Object3D()
function particles(dt,slip){
 delay-=dt
 for(let a of smoke)if(a.visible){
 a.life-=dt;a.visible=a.life>0;a.position.y+=dt*1.1;a.scale.setScalar(1+(1-a.life)*3.6);a.material.opacity=Math.max(0,a.life*.54)
 }
 if(slip<.15){prev=[];return}
 if(delay>0)return
 delay=.026
 for(let i=0;i<2;i++){
 let p=new V(i?1:-1,.032,1.43).applyAxisAngle(up,yaw).add(pos)
 let a=smoke[puff++%smoke.length];a.life=.96;a.position.copy(p);a.visible=true
 if(prev[i]){
 const d=p.clone().sub(prev[i])
 stamp.position.copy(p).lerp(prev[i],.5);stamp.rotation.set(-pi/2,Math.atan2(d.x,d.z),0,'YXZ')
 stamp.scale.set(.265,d.length()+.06,1);stamp.updateMatrix()
 skids.setMatrixAt(mark++%650,stamp.matrix);skids.count=Math.min(mark,650);skids.instanceMatrix.needsUpdate=true
 }
 prev[i]=p
 }
}

let state='intro',mode=0,count=0,index=0,yaw=0,rate=0,steer=0,camYaw=0,acc=0,slip=0,speed=0,stopping=false
const pos=car.position,vel=new V(),up=new V(0,1,0),front=new V(),right=new V()
function reset(){
 pos.copy(at(index));let d=dir(index)
 camYaw=yaw=Math.atan2(-d.x,-d.z);vel.set(0,0,0)
 speed=steer=rate=acc=slip=duration=chain=0;prev=[]
}
function start(){
 if(state!=='intro')return
 $('go').blur();$('intro').hidden=true;$('hud').hidden=false
 state='count';count=3;index=0;reset();placeGate();sound()
}
$('go').onclick=start
window.addEventListener('keydown',e=>{
 let k=e.code
 if(k.startsWith('Arrow')||k==='Space')e.preventDefault()
 if(e.repeat)return
 keys.add(k)
 if(state==='intro'){if(k==='Enter'||k==='Space')start();return}
 if(k==='KeyC')mode=(mode+1)%3
 if(k==='KeyR')reset()
})
window.addEventListener('keyup',e=>keys.delete(e.code))
window.addEventListener('blur',()=>keys.clear())

function physics(dt){
 elapsed+=dt
 const hand=keys.has('Space'),input=Number(keys.has('KeyD')||keys.has('ArrowRight'))-Number(keys.has('KeyA')||keys.has('ArrowLeft'))
 steer+=(input-steer)*(1-Math.exp(-dt*8.8))
 front.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(-front.z,0,front.x)
 let f=vel.dot(front),v=vel.length(),old=v
 stopping=!!(hand||(reverse()&&f>0)||(gas()&&f<-.5))
 let force=gas()?(f<-.5?22:12.5-.071*Math.max(f,0)):reverse()?(f>.5?-22:-7):0
 if(hand)force-=Math.sign(f)*Math.min(5,Math.abs(f)/dt)
 if(f<-12&&force<0)force=0
 vel.addScaledVector(front,force*dt)
 vel.multiplyScalar(Math.max(0,1-dt*(.024+.00139*v+(force===0?.75/Math.max(v,.1):0))))
 v=vel.length()
 let grip=hand?1.32:5.85-Math.min(1.9,v*.035)
 let desired=-steer*Math.sign(f)*Math.min(1,v/7)*(hand?2.12:1.67/(1+v*.022))
 rate+=(desired-rate)*(1-Math.exp(-dt*(hand?5:8)))
 yaw+=rate*dt
 front.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(-front.z,0,front.x)
 let lateral=vel.dot(right)
 let angle=Math.atan2(Math.abs(lateral),Math.abs(vel.dot(front))+.01)
 vel.addScaledVector(right,-lateral*(1-Math.exp(-dt*grip)))
 if(v>.2)vel.setLength(T.MathUtils.lerp(vel.length(),v,hand?.68:.77))
 slip=clamp((angle-.135)*2.4,0,1)*clamp((v-5)/9,0,1)
 if(slip>.11&&f>6){
 duration+=dt
 let points=dt*angle*v*9*(1+Math.min(3,duration*.46));score+=points;chain+=points
 }else duration=chain=0
 const oldPos=pos.clone();pos.addScaledVector(vel,dt)
 index=nearest(pos,index)
 let normal=side(index),offset=pos.clone().sub(at(index)).dot(normal)
 let limit=9.12-Math.abs(front.dot(normal))*2.17-Math.abs(right.dot(normal))*1.13
 if(Math.abs(offset)>limit){
 normal.multiplyScalar(Math.sign(offset));pos.addScaledVector(normal,limit-Math.abs(offset))
 const hit=vel.dot(normal)
 if(hit>0){
 vel.addScaledVector(normal,-1.32*hit);vel.multiplyScalar(1-Math.min(.39,hit*.019))
 rate*=.4;duration=chain=0
 }
 }
 const g=gates[next],axis=dir(g)
 if(pos.distanceToSquared(at(g))<100&&oldPos.sub(at(g)).dot(axis)<0&&pos.clone().sub(at(g)).dot(axis)>=0)crossed()
 speed=vel.length();acc=clamp((speed-old)/dt,-20,13)
}
function follow(dt){
 const intro=state==='intro',blend=state==='count'?T.MathUtils.smoothstep(count,1.15,3):intro?1:0
 camYaw+=(yaw-camYaw)*(1-Math.exp(-dt*(mode===2?16:6)))
 const wide=camera.aspect<1
 let dist=[6.8,9.2,5.25][mode]+speed*.012,height=[2.68,4.68,1.65][mode]
 let back=new V(Math.sin(camYaw),0,Math.cos(camYaw))
 camera.position.copy(pos).addScaledVector(back,dist);camera.position.y=height
 let target=pos.clone().addScaledVector(back,-(mode===1?7:5));target.y=.84
 camera.position.lerp(new V(wide?-3:-3.38,wide?2:1.63,wide?9:6.56),blend)
 target.lerp(wide?new V(1,3.8,-3):new V(-1.38,1.07,-4),blend)
 camera.lookAt(target)
 camera.fov=T.MathUtils.lerp([60,62,65][mode]+Math.min(17,speed*.23),wide?62:46,blend)
 camera.updateProjectionMatrix()
}
let last=performance.now(),frames=0,sample=last
function frame(now){
 let dt=Math.min(.06,(now-last)/1000);last=now
 if(state==='count'){
 count-=dt;$('count').textContent=Math.ceil(count)
 if(count<=0){state='drive';notice=.85;$('count').textContent='GAZLA!'}
 }
 if(state==='drive'){
 let steps=Math.ceil(dt*120)
 for(let i=0;i<steps;i++)physics(dt/steps)
 if(notice>0){notice-=dt;if(notice<=0)$('count').textContent=''}
 particles(dt,slip)
 }
 car.rotation.y=yaw
 beams.pos.set(pos.x,pos.z);beams.dir.set(-Math.sin(yaw),-Math.cos(yaw));beams.brake=stopping?1:0
 const forward=vel.dot(new V(beams.dir.x,0,beams.dir.y))
 animateCar(dt,forward,steer,stopping,acc)
 let km=Math.round(speed*3.6),gear=[52,91,135,178,218,300].findIndex(n=>km<n)+1||6
 let rpm=Math.min(8200,950+km/[52,91,135,178,218,265][gear-1]*6800+slip*1400)
 engine(rpm,slip,stopping,speed)
 if(state!=='intro'){
 $('time').textContent=format(elapsed);$('points').textContent=Math.floor(score).toLocaleString('tr-TR')
 $('combo').textContent=duration>0?'+'+Math.floor(chain)+'  /  '+duration.toFixed(1)+' sn':''
 $('gear').textContent=forward<-.2?'R':gear;$('speed').textContent=km
 $('rpm').style.width=rpm/82+'%';$('rpm').style.background=rpm>7200?'#ff3381':''
 minimap()
 }
 follow(dt);nearby(pos);gate.visible=state!=='intro'
 render(renderer,camera)
 frames++
 if(now-sample>2400){
 let fps=frames*1000/(now-sample)
 if(state==='drive'&&fps<48&&quality>.75){quality=Math.max(.75,quality*.84);resize()}
 frames=0;sample=now
 }
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
