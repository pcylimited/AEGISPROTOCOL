'use strict';
(()=>{
 const repo=document.querySelector('meta[name="arena-github"]').content;
 const issuePrefix='[AEGIS brain] ';
 let upload=null,selection=0,libraryVersion=0,busy=false;
 async function api(url,body){
  const response=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{});
  if(!response.ok)throw Error('Request failed ('+response.status+').');
  return response.json();
 }
 const connectionReady=(async()=>{
  if(repo){$('connection').textContent='GitHub exchange';return}
  if(!location.protocol.startsWith('http'))return;
  try{const status=await api('/api/status');online=status.version===1;if(online)$('connection').textContent='Exchange connected'}catch{}
 })();
 function validName(value){return typeof value==='string'&&value.trim().length>0&&value.length<=40}
 function decode(text){
  let data;
  try{data=JSON.parse(text)}catch{throw Error('Choose a JSON brain exported from the arena.')}
  if(data?.version!==1||!S.valid(data.rules))throw Error('Invalid revision or chip budget.');
  const label=data.name??'Imported brain';
  if(!validName(label))throw Error('Enter a brain name of 1–40 characters.');
  return {version:1,name:label.trim(),rules:data.rules};
 }
 function controls(){
  $('publish').disabled=busy||!(online||repo);
  $('publishUpload').disabled=$('publish').disabled||!upload;
 }
 function leaveWithRival(item){
  useRival(item.name,item.rules);$('share').close();$('notice').textContent='Imported rival ready.';
 }
 function challengeButton(item){
  const button=document.createElement('button'),label=document.createElement('span');
  label.setAttribute('translate','no');label.textContent=item.name;
  button.append('Challenge · ',label,' · '+item.chips+' chips');
  button.onclick=async()=>{
   try{
    if(repo){leaveWithRival(item);flip();return}
    const match=await api('/api/challenge',{id:item.id,rules:brain,seed:+$('seed').value});
    useRival(item.name,match.rules);expected=match;$('share').close();
    $('notice').textContent='Server duel ready. Playing the recorded opening.';flip();
   }catch(e){$('sharedMsg').textContent=e.message}
  };
  return button;
 }
 async function library(page=1){
  const lib=$('library'),version=++libraryVersion;
  if(page===1)lib.textContent='Preparing exchange…';
  await connectionReady;controls();
  if(version!==libraryVersion)return;
  if(!online&&!repo){lib.textContent='Open the included server to publish and challenge brains. File exchange works offline.';return}
  try{
   let entries,next=false;
   if(repo){
    const issues=await api('https://api.github.com/repos/'+repo+'/issues?state=open&per_page=50&page='+page);
    next=issues.length===50;entries=[];
    for(const issue of issues){
     if(issue.pull_request||!issue.title.startsWith(issuePrefix)||!issue.body||issue.body.length>10000)continue;
     try{const data=decode(issue.body);entries.push({...data,chips:S.cost(data.rules)})}catch{}
    }
   }else entries=await api('/api/brains');
   if(version!==libraryVersion)return;
   if(page===1)lib.replaceChildren();
   lib.querySelector('.moreBrains')?.remove();
   lib.append(...entries.map(challengeButton));
   if(next){
    const more=document.createElement('button');more.className='moreBrains';more.textContent='More revisions';
    more.onclick=()=>library(page+1);lib.append(more);
   }
   if(!lib.childElementCount)lib.textContent='No published revisions yet.';
  }catch(e){
   if(version!==libraryVersion)return;
   const msg=repo?'GitHub gallery unavailable. Reopen the exchange to retry.':e.message;
   if(page===1)lib.textContent=msg;else $('sharedMsg').textContent=msg;
  }
 }
 async function publish(data){
  if(busy)return;
  if(!validName(data.name)){$('sharedMsg').textContent='Enter a brain name of 1–40 characters.';return}
  if(repo){
   const url=new URL('https://github.com/'+repo+'/issues/new'),json=JSON.stringify(data);
   url.searchParams.set('title',issuePrefix+data.name);url.searchParams.set('body',json);
   const long=url.href.length>6000;
   if(long)url.searchParams.delete('body');
   $('draftJson').value=json;$('draftBody').hidden=!long;$('issueLink').href=url.href;
   $('githubDraft').hidden=false;$('sharedMsg').textContent='Submit the issue on GitHub, then reopen the exchange to see your brain.';return;
  }
  busy=true;controls();
  try{await api('/api/brains',{name:data.name,rules:data.rules});$('sharedMsg').textContent='Published an immutable revision.';await library()}
  catch(e){$('sharedMsg').textContent=e.message}
  finally{busy=false;controls()}
 }
 $('exchange').onclick=()=>{running=false;hud();$('share').showModal();$('sharedMsg').textContent='';$('githubDraft').hidden=true;controls();library()};
 $('workshop').onclick=()=>$('preset').focus();
 const current=()=>({version:1,name:$('brainName').value.trim(),rules:brain});
 $('publish').onclick=()=>publish(current());
 $('export').onclick=()=>{
  const data=current();
  if(!validName(data.name)){$('sharedMsg').textContent='Enter a brain name of 1–40 characters.';return}
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
  link.download='walker-brain.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 $('upload').onclick=()=>$('file').click();
 $('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  const token=++selection;$('file').value='';upload=null;$('uploadPreview').hidden=true;$('githubDraft').hidden=true;
  $('sharedMsg').textContent='';controls();
  try{
   if(file.size>10000)throw Error('Select a brain file under 10 KB.');
   const data=decode(await file.text());if(token!==selection)return;
   upload=data;$('uploadName').textContent=data.name;$('uploadCost').textContent=S.cost(data.rules)+' / '+S.chipBudget+' chips';
   $('uploadPreview').hidden=false;controls();
  }catch(e){if(token===selection)$('sharedMsg').textContent=e.message}
 };
 $('useUpload').onclick=()=>{if(upload)leaveWithRival(upload)};
 $('editUpload').onclick=()=>{
  if(!upload)return;
  brain=copy(upload.rules);name='Custom';$('preset').value=name;$('brainName').value=upload.name;
  $('brainName').dispatchEvent(new Event('input'));persist();list();reset();$('share').close();
  $('notice').textContent='Uploaded brain loaded.';
 };
 $('publishUpload').onclick=()=>{if(upload)publish(upload)};
})();
