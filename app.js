'use strict';
const S=ArenaSim,$=id=>document.getElementById(id),copy=x=>JSON.parse(JSON.stringify(x));
function option(sel,value,label){const o=document.createElement('option');o.value=value;o.textContent=label;sel.add(o)}
for(const [id,set] of [['condition',S.conditions],['move',S.moves],['stance',S.stances]])for(const [key,label] of Object.entries(set))option($(id),key,label);
for(const name of Object.keys(S.presets)){option($('preset'),name,name);option($('rival'),name,name)}option($('preset'),'Custom','Custom');
let name='Kiter',brain=copy(S.presets[name]),enemy=copy(S.presets.Rusher),editing=0;
try{const saved=JSON.parse(localStorage.getItem('circuit-brain-v1'));if(saved&&S.valid(saved.rules)){brain=saved.rules;name=S.presets[saved.name]?saved.name:'Custom'}}catch{}
$('preset').value=name;$('rival').value='Rusher';
let g,view,head=0,running=false,speed=1,acc=0,last=performance.now(),dirty=true,expected=null,online=false;
try{view=ArenaView.init($('arena'));ArenaView.portrait($('portrait'))}catch(err){$('gfxError').hidden=false;$('gfxError').textContent='3D rendering needs WebGL. Enable hardware acceleration and reopen the arena. '+err.message}
$('arena').addEventListener('webglcontextlost',e=>{e.preventDefault();running=false;$('gfxError').hidden=false;$('gfxError').textContent='Graphics context interrupted. Reload to restore the arena.';hud()});
const tankNames=['AZURE STRIDER','AMBER STRIDER'];
function resultLabel(result){
 return result==='Blue wins'?tankNames[0]+' wins':result==='Amber wins'?tankNames[1]+' wins':result;
}
const tankPlates=tankNames.map((team,i)=>{
 const plate=$('statusPlate').content.firstElementChild.cloneNode(true);
 plate.classList.add(i?'amberMark':'blueMark');
 $('unitStatus').append(plate);
 return {plate,team,bar:plate.querySelector('.hpTrack i'),pips:[...plate.querySelectorAll('.shellPips i')]};
});
function drawTankStatus(){
 const stage=$('stage'),width=stage.clientWidth,height=stage.clientHeight;
 const positions=g.tanks.map(t=>{
  const [x,y]=view.project(t);
  return {x:Math.max(24,Math.min(width-24,width*x/100)),y:Math.max(15,Math.min(height-3,height*y/100))};
 });
 const [a,b]=positions;
 if(g.tanks.every(t=>t.hp>0)&&Math.abs(a.x-b.x)<48&&Math.abs(a.y-b.y)<15){
  // Move bars apart horizontally during close passes so both hulls remain visible.
  const [left,right]=a.x<=b.x?[a,b]:[b,a];
  const mid=Math.max(48,Math.min(width-48,(left.x+right.x)/2));
  left.x=mid-24;right.x=mid+24;
 }
 g.tanks.forEach((t,i)=>{
  const {plate,team,bar,pips}=tankPlates[i],p=positions[i];
  plate.hidden=t.hp<=0;
  plate.style.left=p.x+'px';plate.style.top=p.y+'px';
  bar.style.transform='scaleX('+t.hp/100+')';
  plate.classList.toggle('critical',t.hp<=25);
  pips.forEach((pip,k)=>pip.classList.toggle('loaded',k<t.ammo));
  plate.setAttribute('aria-label',team+', '+t.hp+' of 100 HP, '+t.ammo+' of 4 shells');
 });
}
function reset(){g=S.create(copy(brain),copy(enemy),Number($('seed').value)||0);head=0;running=false;acc=0;expected=null;view?.resetFX();dirty=true;hud()}
function persist(){try{localStorage.setItem('circuit-brain-v1',JSON.stringify({name,rules:brain}))}catch{}}
function list(){const el=$('rules');el.replaceChildren();
 const graph=S.isFlow(brain);$('add').hidden=graph;
 document.querySelector('.rulesTitle strong').textContent=graph?'Flow actions':'Priority rules';
 document.querySelector('.rulesTitle small').textContent=graph?'From the diagram':'First match runs';
 if(graph){
 for(const n of brain.nodes.filter(n=>n.type==='action')){const btn=document.createElement('button');btn.className='rule';btn.dataset.chip=n.id;btn.textContent=S.moves[n.m]+' · '+S.stances[n.s];btn.onclick=()=>openFlow(n.id);el.append(btn)}
 }else brain.forEach((r,i)=>{const b=document.createElement('button');b.className='rule';b.onclick=()=>edit(i);b.innerHTML='<i></i><span><strong></strong><small></small></span><em>›</em>';b.querySelector('i').textContent=String(i+1).padStart(2,'0');b.querySelector('strong').textContent=S.describe(r);b.querySelector('small').textContent=S.moves[r.m]+' · '+S.stances[r.s];el.append(b)});$('budget').textContent=S.cost(brain)+' / '+S.chipBudget+' CHIPS'}
for(const [key,label] of Object.entries(S.operators))option($('operator'),key,label);
function showResource(r){
 const sensor=S.resources[$('condition').value];
 $('resourceTest').hidden=!sensor;
 if(!sensor)return;
 $('operator').value=r?.op||($('condition').value==='enemyAmmo'?'eq':'le');
 $('threshold').max=sensor.max;
 $('threshold').value=r?.value??sensor.initial;
 $('sensorHelp').textContent=S.sensorHelp($('condition').value);
}
$('condition').onchange=()=>showResource();
function edit(i){running=false;hud();editing=i;const r=brain[i]||{c:'incoming',m:'face',s:'shield'};$('editTitle').textContent=brain[i]?'Edit rule '+(i+1):'Add rule';$('condition').value=r.c;showResource(r);$('move').value=r.m;$('stance').value=r.s;$('deleteRule').disabled=!brain[i]||brain.length===1;$('upRule').disabled=i===0||!brain[i];$('downRule').disabled=i>=brain.length-1;$('editMsg').textContent='';$('edit').showModal()}
function apply(next){if(!S.valid(next)){$('editMsg').textContent='This brain must fit within '+S.chipBudget+' chips.';return}brain=next;name='Custom';$('preset').value=name;persist();list();reset();$('edit').close();$('notice').textContent='Brain saved. Ready for a new duel.'}
$('saveRule').onclick=()=>{const next=copy(brain),r={c:$('condition').value,m:$('move').value,s:$('stance').value};if(Object.hasOwn(S.resources,r.c)){
 if(!$('threshold').reportValidity())return;
 r.op=$('operator').value;r.value=$('threshold').valueAsNumber;
 }if(editing===next.length&&r.c!=='always'){
 const insert=next.findIndex(existing=>existing.c==='always'||(Object.hasOwn(S.resources,r.c)&&existing.c==='visible'));
 next.splice(insert<0?next.length:insert,0,r);
 }else next[editing]=r;
 apply(next)};
$('deleteRule').onclick=()=>apply(brain.filter((_,i)=>i!==editing));for(const [id,d] of [['upRule',-1],['downRule',1]])$(id).onclick=()=>{const next=copy(brain);[next[editing],next[editing+d]]=[next[editing+d],next[editing]];apply(next)};
$('add').onclick=()=>edit(brain.length);$('preset').onchange=()=>{if($('preset').value==='Custom'){$('preset').value=name;return}name=$('preset').value;brain=copy(S.presets[name]);persist();list();reset();$('notice').textContent='Preset loaded.'};
$('rival').onchange=()=>{enemy=copy(S.presets[$('rival').value]||imported);reset()};
const time=t=>new Date(Math.floor(t/30)*1000).toISOString().slice(14,19);
function hud(){if(!g)return;const [a,b]=g.tanks;$('clock').textContent=time(g.tick);$('state').textContent='◉ '+(g.done?resultLabel(g.result):running?'LIVE DUEL':g.tick?'PAUSED':'READY').toUpperCase();
 $('run').textContent=g.done?'↺ Rematch':running?'Ⅱ Pause':g.tick?'▶ Resume':'▶ Start duel';$('step').disabled=g.done;$('time').max=head;$('time').value=g.tick;$('time').disabled=!head;
 $('blueStats').textContent=a.hp+' HP · '+a.ammo+'/4';$('amberStats').textContent=b.hp+' HP · '+b.ammo+'/4';
 Array.from($('rules').children).forEach((el,i)=>el.classList.toggle('active',a.row===(el.dataset.chip===undefined?i:Number(el.dataset.chip))));
 const trace=$('trace');trace.replaceChildren();const ev=g.events.filter(e=>e.i!==1).slice(-2);
 if(!ev.length)trace.textContent='Start the duel to inspect the first decision.';
 for(const e of ev){const line=document.createElement('div'),tm=document.createElement('time');tm.textContent=time(e.tick);line.append(tm,document.createTextNode(resultLabel(e.msg)));trace.append(line)}
 if(g.tick){const detail=document.createElement('div');detail.textContent=tankNames[0]+' · '+a.reason+'  /  charge '+Math.round(a.charge)+'%'+(g.tick>=1800?'  /  ring '+Math.floor(a.score/30)+'–'+Math.floor(b.score/30):'');trace.append(detail);const contact=document.createElement('div');contact.textContent=a.contact?'Enemy · '+a.contact.enemyHp+' HP · '+a.contact.enemyAmmo+'/4 shells · '+a.contact.enemyCells+'/4 shield cells':'Enemy · Out of sight';trace.append(contact)}
 const banner=$('resultBanner');
 if(g.done&&banner.hidden){
  const outcome=g.result==='Blue wins'?'Victory':g.result==='Amber wins'?'Defeat':'Draw';
  banner.dataset.outcome=outcome;
  $('resultTitle').textContent=outcome;
  $('resultReason').textContent=!a.hp&&!b.hp?'Both tanks destroyed':!b.hp?'Opponent destroyed':!a.hp?'Your tank was destroyed':'Time limit reached';
 }
 banner.hidden=!g.done;
 if(g.done&&expected)$('notice').textContent=g.result===expected.result&&g.tick===expected.tick?'Server result verified · '+resultLabel(g.result):'Replay differs from server result.';
}
function advance(){S.step(g);head=Math.max(head,g.tick);view?.consume(g.effects);dirty=true;if(g.done)running=false}
function flip(){if(g.done)reset();running=!running;last=performance.now();hud()}
$('run').onclick=flip;$('reset').onclick=reset;$('step').onclick=()=>{running=false;for(let k=0;k<3&&!g.done;k++)advance();hud()};
$('speed').onclick=()=>{speed=speed===1?2:speed===2?4:1;$('speed').textContent=speed+'×'};
$('time').oninput=()=>{running=false;const target=+$('time').value;g=S.create(copy(brain),copy(enemy),+$('seed').value);while(g.tick<target&&!g.done)S.step(g);view?.resetFX();dirty=true;hud()};
$('seed').onchange=()=>{$('seed').value=Math.min(999999,Math.max(0,Math.floor(+$('seed').value||0)));reset()};$('shuffle').onclick=()=>{$('seed').value=Math.floor(Math.random()*1000000);reset()};
$('orbit').onclick=()=>{view?.orbit();dirty=true};$('zoom').onclick=()=>{view?.zoom();dirty=true};
window.addEventListener('resize',()=>dirty=true);new ResizeObserver(()=>dirty=true).observe($('stage'));
let tail=0;function loop(now){const dt=Math.min(.12,(now-last)/1000);last=now;
 if(running){acc+=dt*speed;while(acc>=1/30&&running){advance();acc-=1/30}if(g.tick%3===0||g.done)hud();tail=.4}
 if(dirty||tail>0){dirty=Boolean(view?.render(g,running?dt*speed:dt,dt));if(view)drawTankStatus();tail-=dt}
 requestAnimationFrame(loop)}
let imported=null;function useRival(label,rules){imported=copy(rules);let o=$('rival').querySelector('option[value="shared"]');if(!o){option($('rival'),'shared',label);o=$('rival').lastChild}o.setAttribute('translate','no');o.textContent=label;$('rival').value='shared';enemy=copy(rules);reset()}
list();reset();requestAnimationFrame(loop);
