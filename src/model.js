import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

const tau = Math.PI*2;
const steel = 0x909fac, polymer=0x487698, graphite=0x192331, copper=0xd38857, light=0x85d4ff;
const finish = (color,metalness=.88,roughness=.29)=>new T.MeshStandardMaterial({color,metalness,roughness});
const metal=finish(steel), dark=finish(graphite,.45), blue=finish(polymer,.13,.48), winding=finish(copper,.7);
const led=finish(light,.15);
led.emissive.set(0x398bd3);
function part(parent,geometry,mat,z=0,x=0,y=0) {
  const mesh = new T.Mesh(geometry,mat);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function drill(shape,r,x=0,y=0) {
  const hole=new T.Path();
  hole.absarc(x,y,r,0,tau,true);
  shape.holes.push(hole);
}
function profile(parent,shape,depth,z,mat,bevel=.018) {
  return part(parent,new T.ExtrudeGeometry(shape,{
    depth,curveSegments:36,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2
  }),mat,z-depth/2);
}
function circle(radius) {
  const s=new T.Shape();
  s.absarc(0,0,radius,0,tau,false);
  return s;
}
function rim(parent,outer,inner,depth,z,mat) {
  const s=circle(outer);
  drill(s,inner);
  return profile(parent,s,depth,z,mat,.012);
}
function makeFlange(parent,side) {
  const s=circle(1.46);
  drill(s,.72);
  for(let i=0;i<6;i++) {
    const a=tau*i/6+Math.PI/6;
    drill(s,.14,1.18*Math.cos(a),1.18*Math.sin(a));
  }
  profile(parent,s,.38,0,metal,.027);
  rim(parent,.93,.72,.19,side*.3,metal);
  rim(parent,1.459,1.396,.042,-side*.12,dark);
  rim(parent,.837,.817,.007,side*.4,dark);
}
function makeInsert(parent) {
  const s=new T.Shape();
  for(let i=0;i<8;i++) {
    const a=i*tau/8;
    for(const [angle,r] of [[-.35,.93],[-.23,.93],[-.18,1.28],[.18,1.28],[.23,.93],[.35,.93]]) {
      const x=r*Math.cos(a+angle),y=r*Math.sin(a+angle);
      if(!i && angle===-.35) s.moveTo(x,y);
      else s.lineTo(x,y);
    }
  }
  s.closePath();
  drill(s,.605);
  profile(parent,s,.32,0,blue,.047);
}
function makeTag(parent) {
  profile(parent,circle(.592),.235,0,dark,.009);
  for(let j=0;j<5;j++)part(parent,new T.TorusGeometry(.595,.019,10,80),winding,(j-2)*.04);
  profile(parent,circle(.59),.028,.137,dark,.01);
  for(let j=0;j<3;j++){
    const path=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>{
      const a=i/12*1.52-.76,r=.15+j*.136;
      return new T.Vector3(-.25+r*Math.cos(a),r*Math.sin(a),.173);
    }));
    part(parent,new T.TubeGeometry(path,16,.028,8,false),led);
  }
}
function makeScrews(parent) {
  const head=circle(.157), hex=new T.Path();
  for(let i=0;i<=6;i++){
    const x=.074*Math.cos(i*tau/6), y=.074*Math.sin(i*tau/6);
    if(!i)hex.moveTo(x,y);else hex.lineTo(x,y);
  }
  head.holes.push(hex);
  for(let i=0;i<6;i++){
    const a=tau*i/6+Math.PI/6;
    const bolt=new T.Group();
    parent.add(bolt);
    bolt.position.set(1.18*Math.cos(a),1.18*Math.sin(a),0);
    profile(bolt,head,.14,.08,metal,.008);
    profile(bolt,circle(.10),.35,-.18,dark,.007);
    for(let k=0;k<8;k++)part(bolt,new T.TorusGeometry(.1,.011,5,20),metal,-.04*k-.04);
  }
}
export function createViewer(dialog) {
  const host=dialog.querySelector('#canvas-host');
  const poster=dialog.querySelector('#model-poster');
  const controls=dialog.querySelector('.model-controls');
  const rotate=dialog.querySelector('#rotate');
  const assemble=dialog.querySelector('#assemble');
  const state=dialog.querySelector('#model-state');
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl) throw Error('WebGL unavailable');
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.86;
  const scene=new T.Scene(), camera=new T.OrthographicCamera(-4,4,4,-4,.1,80);
  camera.position.z=15;
  const studio=new RoomEnvironment();
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromScene(studio,.035).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environmentIntensity=.68;
  for(const [x,y,z,power,color] of [[2,6,5,2,0xffffff],[-3,1,-2,3,0xb7d9ff],[-5,1,2,1.6,0xc0d9fc]]) {
    const l=new T.DirectionalLight(color,power);
    l.position.set(x,y,z);
    scene.add(l);
  }
  const root=new T.Group();
  scene.add(root);
  const parts=Array.from({length:5},()=>new T.Group());
  root.add(...parts);
  makeFlange(parts[0],-1);
  makeTag(parts[1]);
  makeInsert(parts[2]);
  makeFlange(parts[3],1);
  makeScrews(parts[4]);
  const pulses=Array.from({length:3},()=>part(parts[1],new T.TorusGeometry(1,.007,6,100),new T.MeshBasicMaterial({color:light,transparent:true}),.19));
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0, last=0, spin=false, closed=false, drag, stage=0, waveEnd=0;
  const pose={turn:-.48,tilt:.15,roll:.37,gap:0,zoom:1,tag:0};
  const target={...pose};
  const home=[-.432,0,0,.432,.655], exploded=[-2.27,-1.02,.16,1.62,2.52];
  function request(){
    if(!frame && dialog.open) frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(!dialog.open)return;
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    let pending=false;
    if(spin)target.turn+=dt*.68;
    for(const k in pose){
      const diff=target[k]-pose[k];
      if(Math.abs(diff)<.0008||motion.matches)pose[k]=target[k];
      else {pose[k]+=diff*(1-Math.exp(-dt*5.2));pending=true}
    }
    const {turn,tilt,roll,gap,zoom,tag}=pose;
    root.rotation.set(tilt,turn,roll,'ZXY');
    parts.forEach((part,i)=>{
      part.position.z=home[i]+gap*(exploded[i]-home[i]);
      part.visible=i===1||tag<.985;
      part.scale.setScalar(i===1?1+tag*.72:1-tag*tag);
      if(i!==1)part.position.z+=(i===0?-1:1)*tag*3.5;
    });
    root.position.copy(new T.Vector3(0,0,tag*1.02).applyEuler(root.rotation));
    camera.zoom=zoom;
    camera.updateProjectionMatrix();
    pulses.forEach((pulse,i)=>{
      const t=1-(waveEnd-now)/1450-i*.17;
      pulse.visible=stage===2&&t>=0&&t<1&&!motion.matches;
      if(pulse.visible){
        pulse.scale.setScalar(.6+t*.65);
        pulse.material.opacity=1-t;
      }
    });
    renderer.render(scene,camera);
    if(spin||pending||now<waveEnd)request();
  }
  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h);
    const half=Math.max(3.12,3.95*h/w);
    camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=-camera.left;
    request();
  }
  function setSpin(value){
    spin=value;
    rotate.setAttribute('aria-pressed',String(value));
    request();
  }
  function setClosed(value){
    closed=value;
    target.gap=closed?0:1;
    target.zoom=closed?1.26:1;
    assemble.textContent=closed?'Separa':'Assembla';
    assemble.setAttribute('aria-pressed',String(value));
    request();
  }
  function focus(n,start=false) {
    stage=n;
    setSpin(false);
    setClosed(false);
    assemble.hidden=n!==0;
    if(start)Object.assign(pose,{gap:0,turn:-.48,tag:0,zoom:1.26});
    Object.assign(target,n===0?{turn:-.98,tilt:.08,roll:.4,zoom:1,tag:0}:
      {turn:n===1?-.7:-.2,tilt:.04,roll:.04,zoom:1.48,tag:1});
    waveEnd=n===2&&!motion.matches?performance.now()+2000:0;
    resize();
  }
  canvas.setAttribute('aria-label','Giunto 3D. Usa i tasti freccia per ruotarlo.');
  canvas.tabIndex=0;
  canvas.addEventListener('pointerdown',e=>{
    drag=[e.clientX,e.clientY];
    canvas.setPointerCapture(e.pointerId);
    setSpin(false);
  });
  canvas.onlostpointercapture=()=>drag=null;
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    target.turn+=(e.clientX-drag[0])*.012;
    target.tilt+=(e.clientY-drag[1])*.012;
    drag=[e.clientX,e.clientY];
    request();
  });
  canvas.addEventListener('keydown',e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    setSpin(false);
    target.turn+=.18*((e.key==='ArrowRight')-(e.key==='ArrowLeft'));
    target.tilt+=.18*((e.key==='ArrowDown')-(e.key==='ArrowUp'));
    request();
  });
  rotate.onclick=()=>setSpin(!spin);
  assemble.onclick=()=>setClosed(!closed);
  dialog.querySelector('#reset').onclick=()=>focus(stage);
  canvas.addEventListener('webglcontextlost',()=>{
    stop();
    poster.hidden=false;
    controls.hidden=true;
    state.textContent='Vista illustrata';
  });
  function stop(){
    setSpin(false);
    cancelAnimationFrame(frame);
    frame=0;
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);
  host.append(canvas);
  controls.hidden=false;
  poster.hidden=true;
  state.textContent='Trascina per ruotare';
  return {focus,stop};
}
