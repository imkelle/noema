// Shared UI and offline storage. No third-party scripts or analytics.
const $ = id => document.getElementById(id);
const shapes = {
 add:'M12 5v14M5 12h14', minus:'M5 12h14', close:'M6 6l12 12M18 6L6 18',
 search:'M18 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M16 16l5 5',
 edit:'M15 5l4 4M4 20l5-1 12-12-4-4L5 15Z', check:'M4 12l5 5L20 6',
 list:'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 graph:'M10 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M17 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 18h10M11 7 6 16M13 7l5 9',
 stats:'M5 20V9m7 11V4m7 16v-7', play:'M6 4l13 8-13 8Z',
 data:'M4 6a8 3 0 1 1 16 0 8 3 0 1 1-16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',
 fit:'M3 9V4h6M15 4h6v5M21 15v5h-6M9 20H3v-5',
 star:'m12 3 3 6 6 .7-4.5 4.2 1.2 6-5.7-3-5.7 3 1.2-6L3 9.7 9 9Z',
 link:'M8 15l8-7M10 6l2-2a5 5 0 0 1 7 7l-2 2M14 18l-2 2a5 5 0 0 1-7-7l2-2',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14'
};
function icon(key,size=18){
 return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[key]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
function esc(value){
 const node=document.createElement('span');
 node.textContent=String(value);
 return node.innerHTML.replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
const modal=$('modal');
function show(title,content){
 modal.innerHTML='<div class="row spread"><h2 id="dialogTitle">'+esc(title)+'</h2><button class="icon" aria-label="Close" id="closeDialog">'+icon('close')+'</button></div>'+content;
 $('closeDialog').onclick=()=>modal.close();
 if(!modal.open)modal.showModal();
 modal.querySelector('[autofocus]')?.focus();
}
let timer;
function toast(text){
 clearTimeout(timer);
 $('toast').textContent=text;
 $('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,2900);
}
const uid=()=>crypto.randomUUID();
const options=(items,selected)=>items.map(item=>'<option '+(item===selected?'selected':'')+'>'+esc(item)+'</option>').join('');
function loadItems(){
 try {
  const raw=localStorage.getItem(storageKey);
  if(raw!==null)return JSON.parse(raw);
 } catch {alert('Browser storage unavailable. Enable site storage to save changes.')}
 return examples;
}
function storeItems(next,message){
 try {localStorage.setItem(storageKey,JSON.stringify(next))}
 catch {alert('Could not save. Check browser storage space and permissions.');return false}
 items=next;
 modal.close();
 resetView();
 if(message)toast(message);
 return true;
}
function removeItem(item){
 if(confirm('Delete “'+item.title+'”?'))storeItems(clean(items.filter(i=>i.id!==item.id)),'Deleted');
}
function dataTools(){
 const count=items.filter(i=>i.demo).length;
 show('Your data','<div class="stack"><p>Entries stay in this browser on this device. Clearing site data removes them. Anyone using this browser profile could read them.</p><p class="sub">Backups are unencrypted JSON files. Keep them private and out of public repositories.</p><button class="secondary" id="backup">Export backup</button><button class="secondary" id="restore">Restore from file</button><input hidden id="file" type="file" accept=".json">'+(count?'<button class="danger" id="clear">Remove '+count+' sample entries</button>':'')+'</div>');
 $('backup').onclick=()=>{
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify({app:storageKey,items},null,2)],{type:'application/json'}));
  link.href=url;link.download=storageKey+'-backup.json';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),5000);
 };
 $('restore').onclick=()=>$('file').click();
 $('file').onchange=async e=>{
  const file=e.target.files[0];if(!file)return;
  try {
   if(file.size>12000000)throw Error();
   const data=JSON.parse(await file.text());
   if(data.app!==storageKey||!Array.isArray(data.items)||data.items.length>5000||!data.items.every(i=>
    i&&typeof i.id==='string'&&/^[a-zA-Z0-9-]+$/.test(i.id)&&typeof i.title==='string'&&i.title.trim()&&i.title.length<=100&&
    typeof i.demo==='boolean'&&valid(i))||new Set(data.items.map(i=>i.id)).size!==data.items.length)throw Error();
   if(confirm('Replace the current entries with '+data.items.length+' from this backup?'))storeItems(clean(data.items),'Restored');
  }catch{alert('Choose a valid backup exported from this app.')}
 };
 if(count)$('clear').onclick=()=>{
  if(confirm('Remove sample entries? Your own entries will stay.'))storeItems(clean(items.filter(i=>!i.demo)),'Samples removed');
 };
}
$('data').onclick=dataTools;
$('new').onclick=()=>edit();
$('query').oninput=()=>render();
window.addEventListener('storage',e=>{if(e.key===storageKey&&!modal.open){items=loadItems();resetView()}});
