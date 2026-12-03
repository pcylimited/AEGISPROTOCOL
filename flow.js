'use strict';
// Edits and test runs use a draft until Apply brain commits it to the workshop.
let flowDraft,chipId,wireFrom=null,flowTest=null,flowTimer=null;
const chipWidth=208,chipHeight=80;
const chipById=id=>flowDraft.nodes.find(n=>n.id===id);
const chipLabel=n=>n.type==='condition'?S.describe(n):S.moves[n.m]+' · '+S.stances[n.s];
const dialog=$('flowDialog'),board=$('flowBoard'),scrollArea=$('flowScroll');
function flowNote(text){$('flowMessage').textContent=text}
function stopTrace(){clearInterval(flowTimer);flowTimer=null;$('flowPlay').textContent='Run trace'}
function clearTrace(){stopTrace();flowTest=null;$('flowTime').textContent=''}
function openFlow(id){
 running=false;hud();flowDraft=S.asFlow(brain);chipId=id??flowDraft.entry;wireFrom=null;clearTrace();flowNote('');
 if(g.tick){
  flowTest=S.create(copy(flowDraft),copy(enemy),Number($('seed').value)||0);
  while(flowTest.tick<g.tick&&!flowTest.done)S.step(flowTest);
  $('flowTime').textContent=(flowTest.tick/30).toFixed(1)+' s · '+S.moves[flowTest.tanks[0].move];
  flowNote('Showing the decision at the current replay position.');
 }
 dialog.showModal();drawFlow();inspectChip();scrollArea.scrollTo(0,0);
}
$('openFlow').onclick=()=>openFlow();
$('flowClose').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{clearTrace();wireFrom=null});
function changed(){clearTrace();wireFrom=null;flowNote('');drawFlow();inspectChip()}
function newChip(type,x,y){
 const id=Math.max(0,...flowDraft.nodes.map(n=>n.id))+1;
 const pos={id,type,x:snap(x),y:snap(y)};
 const n=type==='condition'?{...pos,c:'ownAmmo',op:'ge',value:1,yes:-1,no:-1}:{...pos,m:'approach',s:'fire'};
 flowDraft.nodes.push(n);chipId=id;changed();
}
function snap(n){return Math.max(0,Math.min(5000,Math.round(n/12)*12))}
for(const [id,type] of [['newCondition','condition'],['newAction','action']]){
 const button=$(id);
 button.ondragstart=e=>{e.dataTransfer.setData('application/x-arena-chip',type);e.dataTransfer.effectAllowed='copy'};
 button.onclick=()=>{
  const current=chipById(chipId);
  let x=current?current.x:36,y=current?current.y+108:28;
  while(flowDraft.nodes.some(n=>Math.abs(n.x-x)<chipWidth&&Math.abs(n.y-y)<chipHeight+4))y+=108;
  newChip(type,x,y);scrollArea.scrollTo(x-40,y-80);
 };
}
board.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-arena-chip'))e.preventDefault()};
board.ondrop=e=>{
 const type=e.dataTransfer.getData('application/x-arena-chip');if(!['condition','action'].includes(type))return;
 e.preventDefault();const rect=board.getBoundingClientRect();newChip(type,e.clientX-rect.left-20,e.clientY-rect.top-16);
};
function connect(source,branch,target){
 if(!source||source.type!=='condition')return;
 source[branch]=target;changed();
}
function choose(id){
 if(wireFrom){connect(chipById(wireFrom.id),wireFrom.branch,id);return}
 chipId=id;drawFlow();inspectChip();
}
// Prefer a short orthogonal route in the gutters between chips.
function wirePath(n,dest,yes){
 const start=yes?[n.x+chipWidth,n.y+chipHeight*.64]:[n.x+chipWidth/2,n.y+chipHeight];
 const end=yes?[dest.x,dest.y+chipHeight*.5]:[dest.x+chipWidth/2,dest.y];
 const a=[start[0]+(yes?13:0),start[1]+(yes?0:12)],b=[end[0]-(yes?13:0),end[1]-(yes?0:12)];
 const routes=[];
 const laneX=new Set([a[0],b[0],(a[0]+b[0])/2]),laneY=new Set([a[1],b[1],(a[1]+b[1])/2]);
 for(const chip of flowDraft.nodes){laneX.add(chip.x-13);laneX.add(chip.x+chipWidth+13);laneY.add(chip.y-12);laneY.add(chip.y+chipHeight+12)}
 for(const x of laneX)routes.push([a,[x,a[1]],[x,b[1]],b]);
 for(const y of laneY)routes.push([a,[a[0],y],[b[0],y],b]);
 let best,bestCost=Infinity;
 for(const pts of routes){
  let cost=0;
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i];
   if(x===u&&z===v)continue;
   cost+=Math.abs(x-u)+Math.abs(z-v);
   for(const chip of flowDraft.nodes){
    if(Math.max(x,u)>chip.x-4&&Math.min(x,u)<chip.x+chipWidth+4&&Math.max(z,v)>chip.y-4&&Math.min(z,v)<chip.y+chipHeight+4)cost+=5000;
   }
  }
  if(cost<bestCost){bestCost=cost;best=pts}
 }
 return [start,...best,end].map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
}
function drawLines(){
 const svg=$('flowLines'),ns='http://www.w3.org/2000/svg';svg.replaceChildren();
 const defs=document.createElementNS(ns,'defs');
 for(const [id,color] of [['yes','#8dbf7b'],['no','#91a3b9'],['traced','#d9ff75']]){
  const marker=document.createElementNS(ns,'marker'),tip=document.createElementNS(ns,'path');
  for(const [key,value] of Object.entries({id:'tip-'+id,viewBox:'0 0 8 8',refX:8,refY:4,markerUnits:'userSpaceOnUse',markerWidth:8,markerHeight:8,orient:'auto'}))marker.setAttribute(key,value);
  tip.setAttribute('d','M0 0 L8 4 L0 8 Z');tip.setAttribute('fill',color);marker.append(tip);defs.append(marker)
 }
 svg.append(defs);
 const trace=flowTest?.tanks[0].trace||[];
 for(const n of flowDraft.nodes.filter(n=>n.type==='condition'))for(const branch of ['yes','no']){
  const dest=chipById(n[branch]);if(!dest)continue;
  const d=wirePath(n,dest,branch==='yes');
  const line=document.createElementNS(ns,'path');line.setAttribute('d',d);line.setAttribute('class','wire '+branch+(trace.some(t=>t.id===n.id&&t.branch===branch)?' traced':''));
  line.setAttribute('marker-end','url(#tip-'+(line.classList.contains('traced')?'traced':branch)+')');svg.append(line);
 }
}
function drawFlow(){
 const nodes=$('flowNodes'),trace=flowTest?.tanks[0].trace||[];nodes.replaceChildren();
 board.style.width=Math.max(scrollArea.clientWidth,640,...flowDraft.nodes.map(n=>n.x+chipWidth+96))+'px';
 board.style.height=Math.max(scrollArea.clientHeight,480,...flowDraft.nodes.map(n=>n.y+chipHeight+96))+'px';
 $('flowBudget').textContent=S.cost(flowDraft)+' / '+S.chipBudget+' chips';
 for(const n of flowDraft.nodes){
  const el=document.createElement('div');el.className='flowChip '+n.type+(chipId===n.id?' chosen':'')+(trace.some(t=>t.id===n.id)?' executed':'');
  el.dataset.id=n.id;el.style.left=n.x+'px';el.style.top=n.y+'px';
  const title=document.createElement('button');title.className='chipBody';
  const kind=document.createElement('small');kind.textContent=(n.id===flowDraft.entry?'Start · ':'')+(n.type==='condition'?'Condition':'Action');
  const name=document.createElement('strong');name.textContent=chipLabel(n);title.append(kind,name);el.append(title);
  title.onclick=()=>choose(n.id);
  title.onpointerdown=e=>{
   if(e.button!==0||wireFrom)return;
   const x=e.clientX,y=e.clientY,left=n.x,top=n.y;let moved=false;
   title.setPointerCapture(e.pointerId);
   title.onpointermove=ev=>{
    if(!moved&&Math.hypot(ev.clientX-x,ev.clientY-y)<5)return;moved=true;
    n.x=snap(left+ev.clientX-x);n.y=snap(top+ev.clientY-y);el.style.left=n.x+'px';el.style.top=n.y+'px';drawLines();
   };
   const finish=()=>{title.onpointermove=null;title.onpointerup=title.onpointercancel=null;if(moved){chipId=n.id;drawFlow();inspectChip()}};
   title.onpointerup=title.onpointercancel=finish;
  };
  if(n.type==='condition')for(const branch of ['yes','no']){
   const port=document.createElement('button');port.className='port '+branch;port.textContent=branch==='yes'?'Yes ›':'No ↓';
   port.setAttribute('aria-label','Connect '+branch+' from '+chipLabel(n));
   port.onclick=()=>{wireFrom={id:n.id,branch};chipId=n.id;flowNote('Select the destination chip for '+branch.toUpperCase()+'.');drawFlow();inspectChip()};
   port.draggable=true;port.ondragstart=e=>{e.dataTransfer.setData('application/x-arena-wire',JSON.stringify({id:n.id,branch}));};
   el.append(port);
  }
  el.ondragover=e=>{if(e.dataTransfer.types.includes('application/x-arena-wire'))e.preventDefault()};
  el.ondrop=e=>{const data=e.dataTransfer.getData('application/x-arena-wire');if(!data)return;e.preventDefault();e.stopPropagation();const from=JSON.parse(data);connect(chipById(from.id),from.branch,n.id)};
  nodes.append(el);
 }
 drawLines();
}
function selectField(parent,label,entries,value,update){
 const field=document.createElement('label'),select=document.createElement('select');field.textContent=label;select.setAttribute('aria-label',label);
 for(const [key,text] of entries)option(select,key,text);
 select.value=value;select.onchange=()=>update(select.value);field.append(select);parent.append(field);
}
function inspectChip(){
 const panel=$('chipFields');panel.replaceChildren();const n=chipById(chipId);if(!n)return;
 const update=(key,value)=>{n[key]=value;changed()};
 if(n.type==='condition'){
  selectField(panel,'When',Object.entries(S.conditions).filter(([k])=>k!=='always'),n.c,c=>{
   n.c=c;delete n.op;delete n.value;if(S.resources[c]){n.op=c==='enemyAmmo'?'eq':'le';n.value=S.resources[c].initial}changed()
  });
  if(S.resources[n.c]){
   selectField(panel,'Compare',Object.entries(S.operators),n.op,v=>update('op',v));
   const label=document.createElement('label'),input=document.createElement('input');label.textContent='Value';input.type='number';input.min=0;input.max=S.resources[n.c].max;input.step=1;input.required=true;input.value=n.value;
   input.oninput=()=>{n.value=input.valueAsNumber;clearTrace();drawFlow()};label.append(input);panel.append(label);
   const tip=document.createElement('small');tip.textContent=S.sensorHelp(n.c);panel.append(tip);
  }
  for(const branch of ['yes','no']){
   const targets=flowDraft.nodes.filter(other=>other.id!==n.id).map(other=>[String(other.id),chipLabel(other)+' (#'+other.id+')']);
   selectField(panel,branch==='yes'?'Yes goes to':'No goes to',[['-1','Stop · Hold fire'],...targets],String(n[branch]),value=>connect(n,branch,Number(value)));
  }
 }else{
  selectField(panel,'Movement',Object.entries(S.moves),n.m,v=>update('m',v));
  selectField(panel,'Stance',Object.entries(S.stances),n.s,v=>update('s',v));
 }
 const start=document.createElement('button');start.textContent='Set as start';start.disabled=n.id===flowDraft.entry;start.onclick=()=>{flowDraft.entry=n.id;changed()};panel.append(start);
 const remove=document.createElement('button');remove.textContent='Remove chip';remove.disabled=flowDraft.nodes.length===1;remove.onclick=()=>{
  flowDraft.nodes=flowDraft.nodes.filter(other=>other.id!==n.id);
  for(const other of flowDraft.nodes)for(const branch of ['yes','no'])if(other[branch]===n.id)other[branch]=-1;
  if(flowDraft.entry===n.id)flowDraft.entry=flowDraft.nodes[0].id;chipId=flowDraft.entry;changed();
 };panel.append(remove);
}
function stepFlow(){
 const error=S.flowError(flowDraft);if(error){stopTrace();flowNote(error);return false}
 if(!flowTest||flowTest.done)flowTest=S.create(copy(flowDraft),copy(enemy),Number($('seed').value)||0);
 for(let i=0;i<3&&!flowTest.done;i++)S.step(flowTest);
 const t=flowTest.tanks[0];$('flowTime').textContent=(flowTest.tick/30).toFixed(1)+' s · '+S.moves[t.move]+' / '+S.stances[t.stance];
 flowNote(flowTest.done?resultLabel(flowTest.result):'Highlighted chips show the last decision.');drawFlow();if(flowTest.done)stopTrace();return true;
}
$('flowStep').onclick=()=>{stopTrace();stepFlow()};
$('flowPlay').onclick=()=>{if(flowTimer){stopTrace();return}if(stepFlow()&&!flowTest.done){flowTimer=setInterval(stepFlow,100);$('flowPlay').textContent='Pause trace'}};
$('flowApply').onclick=()=>{
 const error=S.flowError(flowDraft);if(error){flowNote(error);return}
 brain=copy(flowDraft);name='Custom';$('preset').value=name;persist();list();reset();dialog.close();$('notice').textContent='Flow brain saved. Ready for a new duel.';
};
