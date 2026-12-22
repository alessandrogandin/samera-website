import * as T from 'three';

const tau = 2*Math.PI;
const ease = (lo,hi,x)=>T.MathUtils.smoothstep(x,lo,hi);
const mix = T.MathUtils.lerp;
const finish=(color,metalness=.88,roughness=.29)=>new T.MeshStandardMaterial({color,metalness,roughness});
const metal=finish(0xd0d8e2,.93,.25);
const edge=finish(0xb7c7d7,.94,.17);
const dark=finish(0x263344,.72,.36);
const socket=finish(0x080f16,.24,.66);
const blue=finish(0x5287b2,.29,.34);
const copper=finish(0xd89161,.8,.25);
const board=finish(0x183955,.43,.33);
const light=new T.MeshBasicMaterial({color:0xaadfff});

// Machining rings and directional grain break up the reflection on the turned faces.
metal.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 localPos,vAxis;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\nlocalPos=position;vAxis=normalMatrix*vec3(position.xy,0.001);');
  shader.fragmentShader='varying vec3 localPos,vAxis;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    float r=length(localPos.xy);
    float grain=fract(sin(dot(floor(localPos.xy*460.),vec2(12.45,46.84)))*16664.);
    float ring=sin(316.*r+0.6*sin(172.*r));
    float angle=atan(localPos.y,localPos.x);
    float streak=abs(sin(angle*2.0+0.5));
    float brushed=0.028*ring+0.055*(grain-0.5);
    roughnessFactor+=brushed+0.07*streak;
    diffuseColor.rgb*=0.80+0.13*streak+brushed;
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>

    vec3 turned=normalize(vAxis);
    normal=normalize(normal+turned*0.095);

  `);
};

// An equirectangular studio of long softboxes. No external HDR image or request.
function studioMap() {
  const w=768,h=384;
  const pixels=new Float32Array(w*h*4);
  const panels=[
    [.06,.65,.015,.24,5.8],[.16,.54,.035,.28,1.4],[.32,.68,.014,.29,5.4],
    [.49,.65,.060,.18,2.4],[.58,.71,.009,.22,7],[.67,.43,.019,.24,1.7],
    [.795,.55,.055,.32,4.2],[.93,.62,.016,.32,8.5],[.50,.9,.5,.049,1.9],
    [.5,.31,.52,.021,.64]
  ];
  for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++){
    let p=.045;
    for(const [u,v,a,b,intensity] of panels) {
      const dx=Math.abs(x/w-u)/a,dy=Math.abs(y/h-v)/b;
      if(dx<1.6&&dy<1.6)p+=intensity*(1-ease(.3,1.6,dx))*(1-ease(.4,1.5,dy));
    }
    pixels[k++]=p*.94;pixels[k++]=p;pixels[k++]=p*1.1+.04;pixels[k++]=1;
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}
function part(parent,geometry,mat,z=0,x=0,y=0){
  const mesh=new T.Mesh(geometry,mat);
  mesh.position.set(x,y,z);
  parent.add(mesh);
  return mesh;
}
function circle(radius){
  const path=new T.Shape();
  path.absarc(0,0,radius,0,tau,false);
  return path;
}
function bore(shape,r,x=0,y=0){
  const hole=new T.Path();
  hole.absarc(x,y,r,0,tau,true);
  shape.holes.push(hole);
}
function profile(parent,shape,depth,z,mat,bevel=.015,segments=32){
  return part(parent,new T.ExtrudeGeometry(shape,{
    depth,curveSegments:segments,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2
  }),mat,z-depth/2);
}
function ring(parent,radius,tube,z,mat){
  return part(parent,new T.TorusGeometry(radius,tube,8,128),mat,z);
}
function lathe(parent,points,material){
  const geo=new T.LatheGeometry(points.map(([r,z])=>new T.Vector2(r,z)),144);
  geo.rotateX(Math.PI/2);
  return part(parent,geo,material);
}
const holes=Array.from({length:6},(_,i)=>{
  const a=tau*i/6+Math.PI/6;
  return [1.18*Math.cos(a),1.18*Math.sin(a)];
});
function flange(parent,side){
  const plate=circle(1.46);
  bore(plate,.705);
  for(const [x,y] of holes)bore(plate,.135,x,y);
  profile(parent,plate,.36,0,metal,.024,48);
  const bevel=side*.205;
  for(const [x,y] of holes){
    const trim=ring(parent,.135,.009,bevel,edge);
    trim.position.set(x,y,bevel);
    const liner=lathe(parent,[[.114,.176],[.114,-.176]],dark);
    liner.position.set(x,y,0);
  }
  // Turned outer barrel, seal grooves and raised collar.
  lathe(parent,[[1.46,-.203],[1.488,-.172],[1.488,.172],[1.46,.203]],edge);
  for(const z of [-.126,-.099,.103])ring(parent,1.487,.006,z,dark);
  ring(parent,1.433,.005,bevel,dark);
  ring(parent,1.409,.004,bevel,edge);
  const collar=new T.Group();
  parent.add(collar);
  if(side<0)collar.rotation.y=Math.PI;
  lathe(collar,[[.70,.20],[.973,.20],[.95,.233],[.915,.24],[.915,.39],[.887,.418],[.707,.418],[.675,.385],[.675,.20]],edge);
  ring(collar,.756,.009,.419,dark);
  ring(collar,.857,.004,.419,metal);
  lathe(parent,[[.674,.205],[.674,-.205]],dark);
}
function insert(parent){
  const s=new T.Shape();
  for(let i=0;i<6;i++){
    const a=i*tau/6;
    for(const [angle,r] of [[-.505,.925],[-.335,.925],[-.25,1.302],[0,1.342],[.25,1.302],[.335,.925],[.505,.925]]) {
      const x=r*Math.cos(a+angle),y=r*Math.sin(a+angle);
      if(!i && angle===-.505)s.moveTo(x,y);
      else s.lineTo(x,y);
    }
  }
  s.closePath();
  bore(s,.684);
  profile(parent,s,.38,0,blue,.041);
  ring(parent,.794,.007,.231,dark);
  ring(parent,.825,.005,.231,edge);
}
function encoder(parent){
  profile(parent,circle(.598),.25,0,dark,.009);
  for(let i=-3;i<=3;i++)ring(parent,.601,.016,i*.035,copper);
  profile(parent,circle(.58),.028,.137,board,.008);
  ring(parent,.54,.011,.16,copper);
  ring(parent,.505,.006,.16,light);
  const chip=part(parent,new T.BoxGeometry(.37,.37,.065),socket,.187);
  chip.rotation.z=.05;
  for(let i=0;i<4;i++){
    const pins=new T.Group();
    pins.rotation.z=i*tau/4+.05;
    parent.add(pins);
    for(let k=-2;k<=2;k++){
      const len=.09+.055*(2-Math.abs(k));
      part(pins,new T.BoxGeometry(.016,len,.012),copper,.169,k*.066,.20+len/2);
      part(pins,new T.BoxGeometry(.033,.06,.02),edge,.18,k*.066,.204);
    }
    part(pins,new T.BoxGeometry(.07,.135,.041),edge,.179,.26,.27);
  }
  for(const x of [-.082,0,.082])part(parent,new T.BoxGeometry(.033,.172,.008),light,.222,x,0).rotation.z=-.25;
}
function screws(parent){
  const bolt=new T.Group();
  const head=circle(.157),hex=new T.Path();
  for(let i=0;i<=6;i++){
    const x=.079*Math.cos(i*tau/6),y=.079*Math.sin(i*tau/6);
    if(!i)hex.moveTo(x,y);else hex.lineTo(x,y);
  }
  head.holes.push(hex);
  profile(bolt,head,.14,.08,metal,.009,20);
  profile(bolt,circle(.088),.02,.08,socket,.004,12);
  profile(bolt,circle(.084),1.06,-.53,edge,.007,12);
  const thread=new T.TorusGeometry(.084,.011,5,20);
  for(let i=0;i<14;i++)part(bolt,thread,dark,-.036*i-.55);
  for(const [x,y] of holes){
    const copy=bolt.clone();
    copy.position.set(x,y,0);
    parent.add(copy);
  }
}
function createViewer(){
  const track=document.querySelector('.assembly-track');
  const pin=track.querySelector('.assembly-pin');
  const canvas=track.querySelector('canvas');
  const mast=document.querySelector('.mast');
  const note=track.querySelector('.motion-note');
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
  if(!gl)return;
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.92;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-4,4,4,-4,.1,80);
  camera.position.z=16;
  const studio=studioMap();
  const pmrem=new T.PMREMGenerator(renderer);
  scene.environment=pmrem.fromEquirectangular(studio).texture;
  studio.dispose();
  pmrem.dispose();
  scene.environmentIntensity=.96;
  for(const [x,y,z,power,color] of [[2,5,6,2.1,0xffffff],[-3,1,-2,3,0xb7d9ff],[-5,1,1,1.3,0xc0d9fc]]){
    const l=new T.DirectionalLight(color,power);
    l.position.set(x,y,z);
    scene.add(l);
  }
  const root=new T.Group();
  scene.add(root);
  const [back,sensor,hub,front,bolts]=Array.from({length:5},()=>new T.Group());
  root.add(back,sensor,hub,front,bolts);
  flange(back,-1);flange(front,1);
  insert(hub);encoder(sensor);screws(bolts);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,progress=0,desired=0,last=0,top=0,travel=1;
  function paint(p){
    // Flanges meet before the bolts seat. Reversing the scroll reverses every joint.
    const closing=ease(0,.40,p)-ease(.6,1,p);
    const seat=ease(.31,.48,p)-ease(.52,.69,p);
    const open=1-closing;
    const turn=-1.05+.47*closing+.08*Math.sin(p*tau);
    root.rotation.set(.02+.13*closing,turn,.35-.24*closing,'ZXY');
    root.rotateZ(.18+.64*p);
    back.position.z=-.438-2.37*open;
    sensor.position.z=-1.36*open;
    hub.position.z=.06*open;
    front.position.z=.438+.91*open;
    bolts.position.z=front.position.z+.206+1.23*(1-seat);
    for(const bolt of bolts.children)bolt.rotation.z=seat*2*tau;
    const scale=1+.44*seat;
    root.scale.setScalar(scale);
    root.position.set(.03,-.01+.12*open,0);
    renderer.render(scene,camera);
    note.style.opacity=String(1-ease(0,.16,p));
  }
  function tick(now){
    frame=0;
    const dt=Math.min(.05,(now-last)/1000);
    last=now;
    progress=mix(progress,desired,1-Math.exp(-dt*13));
    if(Math.abs(desired-progress)<.0006)progress=desired;
    paint(progress);
    if(progress!==desired)frame=requestAnimationFrame(tick);
  }
  function update(){
    const next=reduced.matches?0:T.MathUtils.clamp((scrollY-top)/travel,0,1);
    if(next===desired)return;
    desired=next;
    if(!frame)frame=requestAnimationFrame(tick);
  }
  function layout(){
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return;
    const offset=Math.min(mast.offsetHeight,innerHeight-track.querySelector('.hero').offsetHeight);
    pin.style.setProperty('--pin-top',offset+'px');
    top=track.getBoundingClientRect().top+scrollY-offset;
    travel=Math.max(1,track.offsetHeight-pin.offsetHeight);
    renderer.setSize(w,h,false);
    const half=Math.max(2.57,3.55*h/w);
    camera.top=half;camera.bottom=-half;camera.left=-half*w/h;camera.right=-camera.left;
    camera.updateProjectionMatrix();
    update();
    progress=desired;
    paint(progress);
  }
  const observer=new ResizeObserver(layout);
  function enable(){
    track.classList.add('has-model');
    layout();
    observer.observe(canvas);
    observer.observe(track);
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',layout);
    reduced.addEventListener('change',layout);
  }
  function disable(){
    cancelAnimationFrame(frame);frame=0;
    track.classList.remove('has-model');
    observer.disconnect();
    window.removeEventListener('scroll',update);
    window.removeEventListener('resize',layout);
    reduced.removeEventListener('change',layout);
  }
  canvas.addEventListener('webglcontextlost',disable);
  canvas.addEventListener('webglcontextrestored',enable);
  try{enable()}catch(error){disable();throw error}
}
try{createViewer()}catch(error){console.warn('Samera 3D',error.message)}
