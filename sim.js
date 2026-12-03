(function (root) {
'use strict';
const DT=1/30, R=.68, hp=100;
// One three-unit floor square spans the walker's planted feet.
const field={cell:3,halfWidth:21,halfDepth:15,shellSpeed:36};
const limitX=field.halfWidth-1,limitZ=field.halfDepth-1;
function coverCells(col,row,cols,rows,height){
 const u=field.cell;
 return [(col+cols/2)*u,(row+rows/2)*u,cols*u,rows*u,height];
}
const flankCover=[
 coverCells(-4,-2,3,1,3.5),coverCells(-3,0,1,2,3.15),coverCells(-6,-1,1,1,2.85),
 coverCells(-6,2,2,1,3.1),coverCells(-5,3,1,1,3.1),coverCells(-3,-5,1,1,3.1)
];
const walls=flankCover.flatMap(([x,z,w,d,h])=>[[x,z,w,d,h],[-x,z,w,d,h]]);
walls.push(coverCells(-1,3,2,1,3.65));
const pads=[[-16.5,10.5],[16.5,10.5],[0,-13.5]];
const gun={scale:.89,pivot:.36,barrel:1.38,height:.86,radius:.105};
const forward=(p,dir,length)=>({x:p.x+Math.sin(dir)*length,z:p.z+Math.cos(dir)*length});
const pivot=t=>forward(t,t.yaw,gun.pivot*gun.scale);
const Program=typeof module!=='undefined'&&module.exports?require('./program.js'):root.ArenaProgram;
const {moves,stances,describe}=Program;
function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function angle(a,b){return Math.atan2(b.x-a.x,b.z-a.z)}
function delta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
function turn(a,b,step){return a+Math.max(-step,Math.min(step,delta(a,b)))}
function inside(x,z,r){return walls.some(([a,b,w,h])=>Math.abs(a-x)<w/2+r&&Math.abs(b-z)<h/2+r)}
// First entry on the closed segment, expressed as a fraction from 0 to 1.
function wallEntry(a,b,radius){
 let nearest=Infinity;
 for(const [x,z,w,d] of walls){
  let lo=0,hi=1;
  for(const [start,end,mid,half] of [[a.x,b.x,x,w/2+radius],[a.z,b.z,z,d/2+radius]]){
   const v=end-start;
   if(Math.abs(v)<1e-12){if(Math.abs(start-mid)>half){hi=-1;break}continue}
   const u=(mid-half-start)/v,t=(mid+half-start)/v;
   lo=Math.max(lo,Math.min(u,t));hi=Math.min(hi,Math.max(u,t));
   if(lo>hi)break;
  }
  if(lo<=hi)nearest=Math.min(nearest,lo);
 }
 return nearest;
}
function clear(a,b,r=0){return wallEntry(a,b,r)===Infinity}
function sees(a,b){return dist(a,b)<=21&&clear(pivot(a),b,gun.radius)}
function hullEntry(start,dir,target){
 const dx=target.x-start.x,dz=target.z-start.z,sn=Math.sin(dir),cs=Math.cos(dir);
 const along=dx*sn+dz*cs,across=dx*cs-dz*sn,r=R+gun.radius;
 if(Math.abs(across)>r)return Infinity;
 const chord=Math.sqrt(Math.max(0,r*r-across*across));
 return along+chord<0?Infinity:Math.max(0,along-chord);
}
function shotLane(t,target,origin){
 const hit=hullEntry(origin,t.aim,target);
 if(!Number.isFinite(hit))return {reason:'Aligning'};
 const muzzle=forward(origin,t.aim,Math.min(hit,gun.barrel*gun.scale));
 if(!clear(origin,forward(origin,t.aim,hit),gun.radius))return {reason:'Barrel blocked by cover'};
 return {reason:'Firing',muzzle};
}
function point(p){return {x:p[0],z:p[1]}}
function path(a,b){
 if(clear(a,b,R))return b;
 const clamp=(n,k)=>Math.max(-k,Math.min(k,Math.round(n)));
 const sign=a.i?-1:1;
 const sx=sign*clamp(sign*a.x,limitX),sz=clamp(a.z,limitZ),queue=[[sx,sz,null]],seen=new Set([sx+','+sz]);let best=null,min=Infinity;
 for(let i=0;i<queue.length;i++){let [x,z,first]=queue[i];let p={x,z};let d=dist(p,b);if(first&&d<min){best=first;min=d}if(d<.78)return first||b;
 for(const [dx,dz] of [[sign,0],[-sign,0],[0,1],[0,-1]]){let nx=x+dx,nz=z+dz,key=nx+','+nz;if(seen.has(key)||Math.abs(nx)>limitX||Math.abs(nz)>limitZ||inside(nx,nz,R))continue;
 const next={x:nx,z:nz};if(!clear(first?p:a,next,R))continue;seen.add(key);queue.push([nx,nz,first||next])}}
 return best||a}
function create(rulesA,rulesB,seed=17){let offset=((seed>>>0)%7-3)*.22;
 return {seed,tick:0,done:false,result:'',shots:[],events:[],effects:[],padReady:[0,0,0],tanks:[rulesA,rulesB].map((rules,i)=>({i,x:i?13:-13,z:4.5+offset,yaw:i?-1.9:1.9,aim:i?-1.9:1.9,hp,ammo:4,charge:100,shield:0,down:30,reload:0,blocked:0,score:0,claim:0,pad:-1,row:-1,move:'hold',stance:'wait',rules,routes:0,last:null,way:null,travel:0,seen:false,reason:'Ready',fired:-1}))}}
function log(g,i,msg){g.events.push({tick:g.tick,i,msg});if(g.events.length>160)g.events.shift()}
function effect(g,type,x,z,i,dir=0){g.effects.push({type,x,z,i,dir})}
function decide(g,a,b){
 const sign=a.i?-1:1;
 const visible=sees(a,b),d=dist(a,b);a.seen=visible;if(visible)a.last={x:b.x,z:b.z};
 const incoming=g.shots.some(p=>p.i!==a.i&&dist(a,p)<15&&clear(a,p)&&Math.abs(delta(p.dir,angle(p,a)))<Math.atan2(R+.2,dist(a,p)));
 const check={myShield:a.shield===4,ready:a.reload===0,empty:a.ammo===0,incoming,up:visible&&b.shield===4,low:visible&&b.charge<25,near:visible&&d<=4,medium:visible&&d>4&&d<=9,visible,blocked:a.blocked>0,hurt:a.hp<50,loading:a.reload>0,scoring:g.tick>=1800,always:true};
 a.contact=visible?{enemyHp:b.hp,enemyAmmo:b.ammo,enemyCells:Math.ceil(b.charge/25)}:null;
 const self={ownHp:a.hp,ownAmmo:a.ammo,ownCells:Math.ceil(a.charge/25),ownCharge:Math.ceil(a.charge)};
 const decision=Program.evaluate(a.rules,check,a.contact,self);
 const idx=decision.id;let r=decision.action;a.trace=decision.trace;
 if(!r)r={c:'always',m:'hold',s:'wait'};
 if(a.row!==idx){const label=idx<0?'Fallback':r.type==='action'?'Action chip':describe(r);log(g,a.i,label+' → '+moves[r.m]+' / '+stances[r.s])}
 a.row=idx;a.move=r.m;a.stance=r.s;
 let goal=null;const home=point(pads[a.i]),ring={x:0,z:2.5};
 if(r.m==='approach'&&visible&&d>1.7)goal=b;
 if(r.m==='reverse'&&visible)goal={x:Math.max(-limitX,Math.min(limitX,a.x+(a.x-b.x)/d*3)),z:Math.max(-limitZ,Math.min(limitZ,a.z+(a.z-b.z)/d*3))};
 if(r.m==='home')goal=home;if(r.m==='center')goal=point(pads[2]);if(r.m==='ring')goal=ring;
 if(r.m==='cover'||r.m==='peek'){
 const ref=a.last||point(pads[1-a.i]);const choices=[];
 for(const [x,z,w,h] of walls){for(const [dx,dz] of [[-1,0],[1,0],[0,-1],[0,1]]){const p={x:x+dx*(w/2+1.15),z:z+dz*(h/2+1.15)};
 if(r.m==='cover'?!clear(ref,p):clear(ref,p))choices.push(p)}}
 goal=choices.sort((p,q)=>dist(p,a)-dist(q,a)||sign*(p.x-q.x)||p.z-q.z)[0]||ring;}
 if(r.m==='search'){if(a.last&&dist(a,a.last)<.7)a.last=null;const looks=[[0,0],[sign*11,0],[sign*4.5,-8],[-sign*11,0],[-sign*4.5,8]];
 goal=a.last||point(looks[a.routes%looks.length]);if(dist(a,goal)<.8){a.routes++;goal=point(looks[a.routes%looks.length])}}
 a.way=goal&&dist(a,goal)>.18?path(a,goal):null;
}
function step(g){
 if(g.done)return;g.tick++;g.effects=[];const [a,b]=g.tanks;
 if((g.tick-1)%3===0){decide(g,a,b);decide(g,b,a)}
 const prev=g.tanks.map(t=>({x:t.x,z:t.z})), proposed=g.tanks.map((t,i)=>{
 const rival=g.tanks[1-i];let p={...prev[i]};
 if(t.way){const d=dist(t,t.way);if(d>.01){const speed=t.move==='reverse'?2:3,f=Math.min(1,speed*DT/d);p.x+=(t.way.x-t.x)*f;p.z+=(t.way.z-t.z)*f;
 if(inside(p.x,p.z,R)||Math.abs(p.x)>field.halfWidth-R||Math.abs(p.z)>field.halfDepth-R)p={...prev[i]};}}
 const desired=t.move==='face'||t.move==='reverse'?(t.seen?angle(t,rival):t.last?angle(t,t.last):t.yaw):t.way?angle(t,t.way):t.yaw;t.yaw=turn(t.yaw,desired,.15);
 return p});
 if(dist(proposed[0],proposed[1])>=2*R){for(let i=0;i<2;i++){const t=g.tanks[i];t.travel+=dist(t,proposed[i]);Object.assign(t,proposed[i])}}
 for(const t of g.tanks){
 const rival=g.tanks[1-t.i];t.reload=Math.max(0,t.reload-1);t.blocked=Math.max(0,t.blocked-1);
 if(t.stance==='shield'&&(t.shield>0||t.charge>=25)){t.shield=Math.min(4,t.shield+1);t.down=0;if(t.shield===4)t.charge=Math.max(0,t.charge-12*DT);if(t.charge<=0)t.shield=0;}
 else{t.shield=0;t.down++;if(t.down>=30)t.charge=Math.min(100,t.charge+18*DT)}
 const origin=pivot(t),visible=sees(t,rival),bearing=angle(origin,rival);
 if(visible)t.aim=turn(t.aim,bearing,Math.PI*2/3*DT);
 const lane=visible?shotLane(t,rival,origin):null;
 t.reason=t.stance==='wait'?'Holding fire':t.stance==='shield'?(t.shield===4?'Shield active':t.shield?'Shield raising':'Low charge'):!t.ammo?'Magazine empty':t.reload?'Reloading':!visible?'No contact':Math.abs(delta(t.aim,bearing))>.0873?'Aligning':lane.reason;
 if(t.reason==='Firing'){t.ammo--;t.reload=30;t.fired=g.tick;g.shots.push({i:t.i,...lane.muzzle,dir:t.aim});effect(g,'flash',lane.muzzle.x,lane.muzzle.z,t.i,t.aim);log(g,t.i,'Cannon fired · '+t.ammo+' shells left')}
 }
 g.shots=g.shots.filter(p=>{const target=g.tanks[1-p.i];const length=field.shellSpeed*DT,end=forward(p,p.dir,length);
 const wall=wallEntry(p,end,gun.radius)*length,hull=hullEntry(p,p.dir,target);
 const advance=Math.min(length,wall,hull),at=forward(p,p.dir,advance);
 p.x=at.x;p.z=at.z;
 if(wall<=length&&wall<=hull){effect(g,'spark',p.x,p.z,p.i,p.dir);return false}
 if(Math.abs(p.x)>field.halfWidth||Math.abs(p.z)>field.halfDepth)return false;
 if(hull<=length){const block=target.shield===4&&Math.abs(delta(target.yaw,p.dir+Math.PI))<=Math.PI/3;
 if(block){target.charge=Math.max(0,target.charge-25);if(target.charge===0)target.shield=0;target.blocked=4}
 else{target.hp=Math.max(0,target.hp-25);target.claim=0}
 effect(g,block?'block':'hit',p.x,p.z,target.i,p.dir);log(g,target.i,block?'Shield intercepted shell':'Hull hit · '+target.hp+' HP');return false}return true});
 for(const t of g.tanks){const pad=pads.findIndex((p,i)=>(i===t.i||i===2)&&dist(t,point(p))<1);
 const can=pad>=0&&t.ammo<4&&t.stance!=='shield'&&dist(t,prev[t.i])<.001&&t.fired!==g.tick&&g.tick>=g.padReady[pad]&&(pad!==2||dist(g.tanks[1-t.i],point(pads[2]))>=1);
 t.claim=can?(pad===t.pad?t.claim+1:1):0;t.pad=pad;if(can&&t.claim>=(pad===2?30:60)){t.ammo=4;t.claim=0;g.padReady[pad]=g.tick+(pad===2?120:180);log(g,t.i,'Resupplied · '+t.ammo+' shells')}
 if(g.tick>1800&&dist(t,{x:0,z:2.5})<1.4&&dist(g.tanks[1-t.i],{x:0,z:2.5})>=1.4)t.score++}
 if(!a.hp||!b.hp||g.tick>=2700){
 for(const t of g.tanks)if(t.hp===0)effect(g,'destroy',t.x,t.z,t.i,t.yaw);
 g.done=true;const diff=!a.hp||!b.hp?a.hp-b.hp:Math.floor(a.score/30)-Math.floor(b.score/30)||a.hp-b.hp;
 g.result=diff>0?'Blue wins':diff<0?'Amber wins':'Draw';log(g,-1,g.result)}
}
const api={...Program,field,gun,walls,pads,create,step};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ArenaSim=api;
})(globalThis);
