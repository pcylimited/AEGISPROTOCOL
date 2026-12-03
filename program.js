(function(root){
'use strict';
const chipBudget=36;
const resources={ownHp:{label:'My HP',max:100,initial:25},ownAmmo:{label:'My ammo',max:4,initial:1},ownCells:{label:'My shield cells',max:4,initial:1},ownCharge:{label:'My shield charge %',max:100,initial:25},enemyHp:{label:'Enemy HP',max:100,initial:25},enemyAmmo:{label:'Enemy ammo',max:4,initial:0},enemyCells:{label:'Enemy shield cells',max:4,initial:1}};
const operators={eq:'=',le:'≤',ge:'≥'};
const resourceLabels=Object.fromEntries(Object.entries(resources).map(([key,sensor])=>[key,sensor.label]));
const conditions={...resourceLabels,myShield:'My shield active',ready:'My cannon ready',empty:'Magazine empty',incoming:'Shell incoming',up:'Enemy shield up',low:'Enemy charge low',near:'Enemy close',medium:'Medium range',visible:'Enemy visible',blocked:'Just blocked a shot',hurt:'Hull below half',loading:'Cannon reloading',scoring:'Ring active',always:'Otherwise'};
const moves={approach:'Approach',reverse:'Reverse away',hold:'Hold ground',search:'Search',home:'Home supply',center:'Neutral supply',cover:'Take cover',peek:'Peek out',face:'Face enemy',ring:'Score ring'};
const stances={fire:'Fire',shield:'Shield',wait:'Hold fire'};
const row=(c,m,s)=>({c,m,s});
function resourceRow(c,op,value,m,s){return {c,op,value,m,s}}
function describe(r){return Object.hasOwn(resources,r.c)?conditions[r.c]+' '+operators[r.op]+' '+r.value:conditions[r.c]}
const presets={
 Pursuer:[row('empty','home','wait'),resourceRow('enemyAmmo','eq',0,'approach','fire'),row('up','face','wait'),resourceRow('enemyHp','le',25,'approach','fire'),resourceRow('enemyCells','le',1,'approach','fire'),row('visible','face','fire'),row('always','search','wait')],
Rusher:[row('empty','home','wait'),row('visible','approach','fire'),row('always','search','wait')],
Kiter:[row('empty','home','wait'),row('up','hold','wait'),row('near','reverse','fire'),row('visible','hold','fire'),row('always','search','wait')],
Turtle:[row('empty','home','wait'),row('incoming','face','shield'),row('up','hold','wait'),row('low','face','fire'),row('scoring','ring','fire'),row('visible','face','shield'),row('always','search','wait')],
Ambusher:[row('empty','home','wait'),row('loading','cover','wait'),row('visible','hold','fire'),row('always','peek','fire')],
'Bait & punish':[row('blocked','face','fire'),row('incoming','face','shield'),row('empty','home','wait'),row('scoring','ring','fire'),row('visible','face','wait'),row('always','search','wait')]
};
const isFlow=p=>p?.kind==='flow'&&Array.isArray(p.nodes);
const cost=p=>isFlow(p)?p.nodes.reduce((sum,n)=>sum+1+(n.type==='action'&&n.s!=='wait'),0):p.reduce((sum,r)=>sum+1+(r.c!=='always')+(r.s!=='wait'),0);
function validCondition(n){
 return typeof n.c==='string'&&Object.hasOwn(conditions,n.c)&&(!Object.hasOwn(resources,n.c)||(typeof n.op==='string'&&Object.hasOwn(operators,n.op)&&Number.isInteger(n.value)&&n.value>=0&&n.value<=resources[n.c].max));
}
function flowError(p){
 if(!isFlow(p)||!p.nodes.length||p.nodes.length>chipBudget)return 'Use between 1 and '+chipBudget+' chips.';
 const byId=new Map();
 for(const n of p.nodes){
  if(!n||!Number.isSafeInteger(n.id)||n.id<0||byId.has(n.id)||![n.x,n.y].every(v=>Number.isFinite(v)&&v>=0&&v<=5000))return 'Invalid chip or position.';
  if(n.type==='condition'){if(!validCondition(n)||n.c==='always')return 'Choose a valid condition and threshold.'}
  else if(n.type!=='action'||typeof n.m!=='string'||typeof n.s!=='string'||!Object.hasOwn(moves,n.m)||!Object.hasOwn(stances,n.s))return 'Choose a movement and stance.';
  byId.set(n.id,n);
 }
 if(!byId.has(p.entry))return 'Set a start chip.';
 if(cost(p)>chipBudget)return 'The program exceeds the '+chipBudget+'-chip budget.';
 const active=new Set(),finished=new Set();
 function visit(id){
  if(id===-1||finished.has(id))return '';
  if(active.has(id))return 'Remove the cycle. Each decision must finish at an action.';
  const n=byId.get(id);if(!n)return 'A wire points to a missing chip.';
  active.add(id);
  if(n.type==='condition'){const err=visit(n.yes)||visit(n.no);if(err)return err}
  active.delete(id);finished.add(id);return '';
 }
 return visit(p.entry)||(finished.size!==p.nodes.length?'Connect or remove the unreachable chips.':'');
}
function valid(p){
 if(isFlow(p))return !flowError(p);
 return Array.isArray(p)&&p.length>0&&p.length<=chipBudget&&p.every(r=>r&&validCondition(r)&&typeof r.m==='string'&&typeof r.s==='string'&&Object.hasOwn(moves,r.m)&&Object.hasOwn(stances,r.s))&&cost(p)<=chipBudget;
}
function asFlow(p){
 if(isFlow(p))return JSON.parse(JSON.stringify(p));
 const nodes=[];let previous=null;
 for(const [i,r] of p.entries()){
  const y=28+i*108,action={id:2*i+1,type:'action',x:r.c==='always'?36:348,y,m:r.m,s:r.s};
  const first=r.c==='always'?action:{id:2*i,type:'condition',x:36,y,c:r.c,yes:action.id,no:-1};
  if(Object.hasOwn(resources,r.c))Object.assign(first,{op:r.op,value:r.value});
  if(previous)previous.no=first.id;
  if(first!==action)nodes.push(first);
  nodes.push(action);if(r.c==='always')break;previous=first;
 }
 return {kind:'flow',entry:nodes[0].id,nodes};
}

function evaluate(program,signals,contact,self){
 const values={...signals,...contact,...self};
 function matches(chip){
  if(!Object.hasOwn(resources,chip.c))return signals[chip.c]===true;
  const reading=values[chip.c];
  if(reading===undefined)return false;
  if(chip.op==='eq')return reading===chip.value;
  return chip.op==='le'?reading<=chip.value:reading>=chip.value;
 }
 if(!isFlow(program)){
  const id=program.findIndex(matches);
  return {id,action:program[id],trace:[]};
 }
 const trace=[];let id=program.entry;
 while(id!==-1){
  const chip=program.nodes.find(n=>n.id===id);
  if(chip.type==='action'){trace.push({id});return {id,action:chip,trace}}
  const branch=matches(chip)?'yes':'no';trace.push({id,branch});id=chip[branch];
 }
 return {id:-1,trace};
}
function sensorHelp(key){
 const source=key.startsWith('own')?'Own tank.':'Visible opponents only.';
 return source+(key.endsWith('Cells')?' Each cell represents up to 25 shield charge.':' Range 0–'+resources[key].max+'.');
}
const api={chipBudget,resources,operators,conditions,moves,stances,presets,cost,valid,isFlow,asFlow,flowError,evaluate,describe,sensorHelp};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ArenaProgram=api;
})(globalThis);
