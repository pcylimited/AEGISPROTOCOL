'use strict';
const ArenaView=(()=>{
const T=THREE,matCache=new Map(),geos={ball:new T.SphereGeometry(1,24,16),box:new T.BoxGeometry(1,1,1),rod:new T.CylinderGeometry(1,1,1,16),ring:new T.TorusGeometry(1,.045,8,48)};
function mat(color,metal=.28,rough=.43,glow=false){let k=[color,metal,rough,glow].join();if(!matCache.has(k))matCache.set(k,new T.MeshStandardMaterial({color,metalness:metal,roughness:rough,emissive:glow?color:0,emissiveIntensity:glow?.6:0}));return matCache.get(k)}
function part(parent,g,m,x,y,z,sx,sy,sz){const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh);return mesh}
function ball(p,m,x,y,z,a,b,c){return part(p,geos.ball,m,x,y,z,a,b,c)}
function box(p,m,x,y,z,a,b,c){return part(p,geos.box,m,x,y,z,a,b,c)}
function link(p,a,b,r,m){const v=new T.Vector3(...a),d=new T.Vector3(...b).sub(v),c=v.addScaledVector(d,.5);const mesh=part(p,geos.rod,m,c.x,c.y,c.z,r,d.length(),r);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return mesh}
const dark=mat(0x28343b,.6),steel=mat(0x93a6a8,.76),black=mat(0x101b20),lens=mat(0xd6fcff,.15,.19,true);
function walker(team){
 const base=new T.Group(),body=new T.Group(),head=new T.Group();base.add(body);body.add(head);
 const shell=mat(team?0xf4882d:0x1685ed,.46,.24),trim=mat(team?0xffc872:0x51bafa,.42,.23),led=mat(team?0xff6533:0x71fcff,.2,.22,true);
 ball(body,dark,0,.8,-.1,.69,.35,.99);ball(body,shell,0,1.36,-.59,.71,.86,.64);
 ball(body,dark,0,1.5,-.68,.72,.32,.63);ball(body,shell,0,1.82,-.6,.68,.4,.62);
 for(const side of [-1,1]){ball(body,steel,side*.69,1.5,-.52,.1,.23,.23);ball(body,trim,side*.75,1.5,-.52,.08,.16,.16)}
 for(let i=-1;i<=1;i++)box(body,black,i*.2,1.84,-1.12,.11,.13,.06);
 head.position.set(0,1.04,ArenaSim.gun.pivot);ball(head,dark,0,.02,.04,.72,.42,.74);ball(head,shell,0,.16,.06,.77,.51,.77);
 for(const [x,y,z,r] of [[-.31,.24,.68,.255],[.43,.29,.57,.185],[.08,.49,.58,.105]]){
 ball(head,steel,x,y,z,r*1.12,r*1.12,r*.75);ball(head,lens,x,y+.015,z+.05,r,r,r*.87)}
 const cannon=new T.Group();head.add(cannon);
 link(cannon,[0,-.13,.64],[0,-.17,1.26],.135,steel);link(cannon,[0,-.17,1.18],[0,-.18,1.36],.16,dark);link(cannon,[0,-.18,1.35],[0,-.18,1.38],.088,black);
 for(const side of [-1,1]){link(head,[side*.43,-.27,.49],[side*.59,-.36,.82],.085,steel);ball(head,trim,side*.59,-.36,.82,.12,.12,.14)}
 const legs=[];
 for(const side of [-1,1])for(const end of [-1,1]){
 const leg=new T.Group();leg.position.set(side*.48,.8,end*.55);body.add(leg);legs.push(leg);
 const k=[side*.66,.15,end*.22],ankle=[side*1.02,-.63,end*.44];
 link(leg,[0,0,0],k,.12,steel);ball(leg,dark,...k,.23,.23,.23);ball(leg,shell,k[0],k[1]+.05,k[2],.29,.28,.27);
 const shin=link(leg,k,ankle,.16,shell);const armor=ball(leg,shell,(k[0]+ankle[0])/2,(k[1]+ankle[1])/2,(k[2]+ankle[2])/2,.235,.5,.215);armor.quaternion.copy(shin.quaternion);
 ball(leg,steel,...ankle,.135,.14,.14);for(const toe of [-1,1])link(leg,ankle,[ankle[0]+side*.16,-.76,ankle[2]+toe*.22],.064,black);
 }
 // An open forward sector follows hull yaw. UV borders keep its facing readable at arena zoom.
 const shieldMaterial=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  uniforms:{tint:{value:new T.Color(team?0xff951c:0x00bcff)},phase:{value:0},impact:{value:0}},
  vertexShader:`varying vec2 panel;
  void main(){panel=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 panel;
  uniform vec3 tint;uniform float phase;uniform float impact;
  void main(){
   float edge=min(min(panel.x,1.0-panel.x)*2.2,min(panel.y,1.0-panel.y));
   float rim=1.0-smoothstep(0.025,0.075,edge);
   float band=1.0-smoothstep(0.015,0.05,abs(panel.y-0.19));
   float strength=max(rim,band*0.65);
   vec3 color=mix(tint,vec3(1.),min(0.94,strength*0.78+impact*0.62));
   gl_FragColor=vec4(color,mix(0.16,0.52,phase)+strength*(0.35+0.13*phase)+impact*0.2);
   #include <colorspace_fragment>
  }`
 });
 const shield=new T.Mesh(new T.CylinderGeometry(2.18,1.92,1.95,36,1,true,-Math.PI/3,2*Math.PI/3),shieldMaterial);
 shield.position.y=1.05;base.add(shield);shield.visible=false;
 return {base,body,head,cannon,legs,shield}
}
function ring(p,color,x,z,r){const mesh=part(p,geos.ring,mat(color,.15,.5,true),x,.024,z,r,r,r);mesh.rotation.x=Math.PI/2;return mesh}
function lightScene(s){s.add(new T.HemisphereLight(0xe9faff,0x747260,2));const sun=new T.DirectionalLight(0xffe1ab,3.4);sun.position.set(-9,18,8);s.add(sun);const rim=new T.DirectionalLight(0x98dcff,1.8);rim.position.set(7,8,-12);s.add(rim);return sun}
function makeRenderer(canvas){const r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true});r.setPixelRatio(Math.min(devicePixelRatio,1.65));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.08;return r}
function portrait(canvas){const r=makeRenderer(canvas),s=new T.Scene(),cam=new T.PerspectiveCamera(30,1.5,.1,40),u=walker(0);u.base.rotation.y=-.28;s.add(u.base);lightScene(s);cam.position.set(4,2.65,5.3);cam.lookAt(0,1,0);r.setSize(240,155,false);cam.aspect=240/155;cam.updateProjectionMatrix();r.render(s,cam);return r}
function mapScene(s){
 const env=new T.Group();s.add(env);const floor=mat(0xadaca0,.15,.83),joint=mat(0x65706c),edge=mat(0x414e4b),lip=mat(0x81908b),concrete=mat(0x344c60,.22,.78),top=mat(0x647d90,.24,.68),yellow=mat(0xf6c04a),white=mat(0xece5c8);
 const {halfWidth:X,halfDepth:Z,cell}=ArenaSim.field;
 box(env,edge,0,-.55,0,2*X+1.4,.72,2*Z+1.4);box(env,joint,0,-.21,0,2*X+1.2,.22,2*Z+1.2);box(env,floor,0,-.085,0,2*X+.8,.15,2*Z+.8);
 for(let x=-X;x<=X;x+=cell){box(env,joint,x,.001,0,.024,.008,2*Z+.65);for(let z=-Z;z<=Z;z+=cell)box(env,edge,x+.075,.012,z+.075,.06,.011,.06)}
 for(let z=-Z;z<=Z;z+=cell)box(env,joint,0,.001,z,2*X+.7,.008,.024);
 for(let x=-X;x<=X;x+=1.5)for(const sign of [-1,1]){const mark=box(env,Math.round((x+X)/1.5)%2?yellow:edge,x,-.27,sign*(Z+.65),1.19,.19,.09);mark.rotation.z=.03}
 for(let z=-Z;z<=Z;z+=2)for(const sign of [-1,1])box(env,lip,sign*(X+.58),-.34,z,.18,.4,1.7);
 const covers=[];
 for(const [x,z,w,h,height] of ArenaSim.walls){
  const firstPart=env.children.length;
  box(env,edge,x,.14,z,w+.24,.28,h+.24);
  box(env,concrete,x,height/2,z,w,height,h);
  box(env,top,x,height-.08,z,w+.07,.16,h+.07);
  for(const side of [-1,1]){
   box(env,joint,x+side*(w/2-.2),height/2,z,.18,height-.12,h+.09);
   box(env,yellow,x+side*(w/2-.23),height+.025,z,.35,.05,h*.84);
   box(env,joint,x,height*.29,z+side*h/2,w,.1,.06);
  }
  for(let n=-1;n<=1;n++)box(env,lip,x+n*w*.24,height+.02,z,.16,.04,.16);
  const bounds=new T.Box3(new T.Vector3(x-w/2-.12,0,z-h/2-.12),new T.Vector3(x+w/2+.12,height+.04,z+h/2+.12));
  const overlay=new T.Group(),materials=new Map();
  overlay.name='Fading cover';overlay.visible=false;overlay.renderOrder=2;s.add(overlay);
  const cover={overlay,bounds,materials,progress:0,instances:[]};covers.push(cover);
  // The translucent pass uses the same geometry, trim and lighting as the opaque batch.
  for(const part of env.children.slice(firstPart)){
   if(!materials.has(part.material)){
    const faded=part.material.clone();faded.transparent=true;materials.set(part.material,faded);
   }
   const mesh=part.clone();mesh.material=materials.get(part.material);overlay.add(mesh);
   part.userData.cover=cover;
  }

 }
 for(let i=0;i<3;i++){const [x,z]=ArenaSim.pads[i];const c=[0x53c9fa,0xff9641,0xc8ed5e][i];part(env,geos.rod,edge,x,.035,z,1.2,.09,1.2);part(env,geos.rod,lip,x,.085,z,1.03,.04,1.03);ring(env,c,x,z,1.11).position.y=.115;
 for(const side of [-1,1]){const stripe=box(env,mat(c,.15,.4,true),x+side*.19,.12,z,.15,.025,.7);stripe.rotation.y=-.45}}
 for(const sign of [-1,1]){for(let i=0;i<4;i++)box(env,white,sign*(7+i*.65),.013,-6.9,.42,.012,.09);
 for(let i=0;i<6;i++)box(env,edge,sign*10.9,.015,-2+i*.22,.98,.018,.075)}
 // Batch static industrial details by geometry and material.
 env.updateMatrixWorld(true);const groups=new Map();for(const m of env.children){let k=m.geometry.uuid+m.material.uuid;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(m)}
 for(const ms of groups.values()){const batch=new T.InstancedMesh(ms[0].geometry,ms[0].material,ms.length);ms.forEach((m,i)=>{
   batch.setMatrixAt(i,m.matrixWorld);
   if(m.userData.cover)m.userData.cover.instances.push({batch,index:i,solid:m.matrixWorld.clone()});
  });batch.computeBoundingSphere();batch.castShadow=batch.receiveShadow=true;s.add(batch)}s.remove(env);
 return covers;
}

// Orthographic camera rays are parallel. Probe the hull, rear pod and leg span of each living walker.
function coverVisibility(covers){
 const direction=new T.Vector3(),right=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();
 const collapsed=new T.Matrix4().makeScale(0,0,0);
 const samples=[[0,1.05],[0,1.85],[0,.32],[-.63,1.2],[.63,1.2],[-1.18,.52],[1.18,.52]];
 const duration=.4,maxTransparency=.25;
 return (camera,tanks,elapsed)=>{
  let settling=false;
  camera.getWorldDirection(direction).negate();
  right.set(direction.z,0,-direction.x).normalize();
  ray.direction.copy(direction);
  for(const cover of covers){
   const obscures=tanks.some(t=>t.hp>0&&samples.some(([side,y])=>{
    ray.origin.set(t.x,y,t.z).addScaledVector(right,side);
    return ray.intersectBox(cover.bounds,hit)!==null;
   }));
   const target=obscures?1:0;
   if(cover.progress===target)continue;
   const step=Math.min(elapsed/duration,Math.abs(target-cover.progress));
   cover.progress+=Math.sign(target-cover.progress)*step;
   const t=cover.progress,showOverlay=t>0;
   if(cover.overlay.visible!==showOverlay){
    cover.overlay.visible=showOverlay;
    for(const {batch,index,solid} of cover.instances){
     batch.setMatrixAt(index,showOverlay?collapsed:solid);batch.instanceMatrix.needsUpdate=true;
    }
   }
   const opacity=1-maxTransparency*t*t*(3-2*t);
   for(const material of cover.materials.values())material.opacity=opacity;
   if(t!==target)settling=true;
  }
  return settling;
 };
}
function init(canvas){
 const r=makeRenderer(canvas),s=new T.Scene(),cam=new T.OrthographicCamera(-15,15,10,-10,.1,160);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
 const sun=lightScene(s);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-28,right:28,top:28,bottom:-28,near:.1,far:70});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.025;
 const updateCover=coverVisibility(mapScene(s));const tanks=[walker(0),walker(1)];tanks.forEach(u=>{u.base.scale.setScalar(ArenaSim.gun.scale);s.add(u.base)});
 const backdrop=box(s,mat(0x323d3b,.05,.96),0,-1.58,0,130,.5,130);backdrop.castShadow=false;
 const grid=new T.GridHelper(128,64,0x485451,0x485451);grid.position.y=-1.32;s.add(grid);
 const circle=ring(s,0xc8eb53,0,2.5,1.4);circle.visible=false;
 const flashes=[0x81dbff,0xffac5c].map(color=>{const light=new T.PointLight(color,0,6,2);s.add(light);return light});
 const fx=[],shells=[];let zoom=1,rot=.63,lastW=0,lastH=0;
 function frameCam(){const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(w!==lastW||h!==lastH){lastW=w;lastH=h;r.setSize(w,h,false)}
 const aspect=w/h;const X=ArenaSim.field.halfWidth+1,Z=ArenaSim.field.halfDepth+1;
 const c=Math.abs(Math.cos(rot)),sn=Math.abs(Math.sin(rot));const half=Math.max((sn*X+c*Z)*.62+1.2,(c*X+sn*Z+.7)/aspect)/zoom;cam.left=-half*aspect;cam.right=half*aspect;cam.top=half;cam.bottom=-half;
 cam.position.set(Math.sin(rot)*42,32.5,Math.cos(rot)*42);cam.lookAt(0,.4,0);cam.updateProjectionMatrix()}
 const bright=[mat(0x54dfff,.1,.22,true),mat(0xff982d,.1,.22,true)];
 const hot=new T.MeshBasicMaterial({color:0xfff0a3}),ember=mat(0xff5922,.12,.32,true);
 const smoke=new T.MeshLambertMaterial({color:0x57534c,transparent:true,opacity:.46,depthWrite:false});
 const shard=mat(0x46525b,.55,.72);
 const muzzleHeight=ArenaSim.gun.height*ArenaSim.gun.scale;
 function particle(ev,geometry,material,size,life,velocity,gravity=0,growth=0){
  const p=new T.Mesh(geometry,material);p.position.set(ev.x,muzzleHeight,ev.z);
  p.scale.set(...size);s.add(p);
  fx.push({p,size,life,duration:life,velocity,gravity,growth});
  return p;
 }
 function burst(ev,count,speed){
  for(let k=0;k<count;k++){
   const angle=ev.dir+k*2.39996,radial=speed*(.55+(k%5)*.11);
   const v=[Math.sin(angle)*radial,1.3+(k%4)*speed*.32,Math.cos(angle)*radial];
   const large=ev.type==='destroy',rock=ev.type==='spark'||(large&&k%3===0);
   const width=large?.16:.10;
   const p=particle(ev,rock?geos.box:geos.ball,rock?shard:ev.type==='block'?bright[ev.i]:k%2?hot:ember,
    [width,width,rock?width*1.3:width*2.7],(large?.66:.26)+(k%4)*.06,v,large?11:7);
   p.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(...v).normalize());
  }
 }
 function expandingRing(ev,material,ground){
  const ring=particle(ev,geos.ring,material,[1,1,1],ground?.52:.27,[0,0,0],0,ground?4:1.15);
  if(ground){ring.position.y=.12;ring.rotation.x=Math.PI/2}else{ring.rotation.y=ev.dir}
 }
 function consume(events){
  for(const ev of events){
   const light=flashes[ev.i];light.position.set(ev.x,1.25,ev.z);
   light.intensity=ev.type==='destroy'?75:ev.type==='flash'?34:22;
   if(ev.type==='flash'){
    const dx=Math.sin(ev.dir),dz=Math.cos(ev.dir);
    const plume=particle(ev,geos.ball,hot,[.4,.4,1],.13,[dx*1.5,0,dz*1.5]);
    plume.position.x+=dx*.62;plume.position.z+=dz*.62;plume.rotation.y=ev.dir;
    particle(ev,geos.ball,smoke,[.34,.32,.38],.32,[dx*.6,1.6,dz*.6],0,.8);
   }else if(ev.type==='destroy'){
    expandingRing(ev,hot,true);
    for(let k=0;k<8;k++){
     const a=k*2.39996,dx=Math.sin(a),dz=Math.cos(a);
     const fire=particle(ev,geos.ball,k%3===0?hot:ember,[.84,.97,.84],.48+k%3*.08,[dx*2,1.6+k%3,dz*2],0,.7);
     fire.position.x+=dx*.48;fire.position.z+=dz*.48;
     particle(ev,geos.ball,smoke,[.77,.85,.77],1+k%3*.12,[dx*1.4,2.4+k%4*.6,dz*1.4],0,1.4);
    }
    burst(ev,27,6.6);
   }else{
    if(ev.type==='block')expandingRing(ev,bright[ev.i],false);
    else particle(ev,geos.ball,ev.type==='hit'?ember:smoke,[.53,.62,.53],.32,[0,1.1,0],0,.7);
    burst(ev,ev.type==='hit'?13:9,ev.type==='hit'?5:3.7);
   }
  }
 }

 function render(g,dt,elapsed=dt){frameCam();const fading=updateCover(cam,g.tanks,elapsed);for(const light of flashes)light.intensity=Math.max(0,light.intensity-95*dt);circle.visible=g.tick>=1800;g.tanks.forEach((t,i)=>{const u=tanks[i];u.base.position.set(t.x,0,t.z);u.base.rotation.y=t.yaw;u.head.rotation.y=t.aim-t.yaw;
 const kick=t.fired<0?0:Math.exp(-(g.tick-t.fired)/1.8);
 u.cannon.position.z=-.29*kick;u.body.rotation.x=-.045*kick;u.legs.forEach((l,j)=>{l.rotation.x=Math.sin(t.travel*4.5+(j===1||j===2?Math.PI:0))*.13});u.shield.visible=t.shield>0;u.shield.material.uniforms.phase.value=t.shield/4;u.shield.material.uniforms.impact.value=t.blocked/4;u.shield.scale.y=.4+.6*t.shield/4;u.base.visible=t.hp>0});
 while(shells.length<g.shots.length){
  const tracer=new T.Group();
  const jacket=ball(tracer,bright[0],0,0,-.8,.22,.22,.86);
  ball(tracer,hot,0,0,-.22,.19,.19,.36);
  s.add(tracer);shells.push({tracer,jacket});
 }
 shells.forEach(({tracer,jacket},i)=>{
  const p=g.shots[i];tracer.visible=!!p;
  if(p){tracer.position.set(p.x,muzzleHeight,p.z);tracer.rotation.y=p.dir;jacket.material=bright[p.i]}
 });
 for(let i=fx.length-1;i>=0;i--){
  const f=fx[i];f.life-=dt;
  if(f.life<=0){s.remove(f.p);fx.splice(i,1);continue}
  const age=1-f.life/f.duration;
  const scale=(1+age*f.growth)*Math.min(1,(1-age)*3.2);
  f.p.scale.set(f.size[0]*scale,f.size[1]*scale,f.size[2]*scale);
  const v=f.velocity;f.p.position.x+=v[0]*dt;f.p.position.y+=v[1]*dt;f.p.position.z+=v[2]*dt;v[1]-=f.gravity*dt;
 }
 r.render(s,cam);return fading||fx.length>0||flashes.some(light=>light.intensity>0)}
 return {render,consume,resetFX(){flashes.forEach(l=>l.intensity=0);fx.forEach(f=>s.remove(f.p));fx.length=0},orbit(){rot+=Math.PI/2},zoom(){zoom=zoom===1?1.24:1},project(t){const p=new T.Vector3(t.x,2.36,t.z).project(cam);return [(p.x+1)*50,(1-p.y)*50]}}
}
return {init,portrait}
})();
