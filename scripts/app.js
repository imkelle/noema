const storageKey='noema-v1';
const colours={Ideas:'#b08bff',Projects:'#54dcff',Notes:'#70e4bc',Personal:'#ff9fba',Inspiration:'#ffc476'};
const categories=Object.keys(colours);
const examples=[
 ['Memory atlas','Ideas','What if I could explore notes like a constellation? Each point could be a memory, and I could follow a thread from a small idea to a finished project.',[1,2,3,4]],
 ['Interface sketches','Projects','Try translucent panels on a deep navy canvas. Keep the main controls within easy reach.',[5,6]],
 ['Linked notes','Notes','A link works both ways. Opening either memory should give me a way back to the other.',[7,8]],
 ['Night walks','Personal','The street lights looked like little islands in the mist. Capture that soft glow in a sketch.',[4,9]],
 ['Colour studies','Inspiration','Pair lavender with turquoise. Use peach for highlights against the darker areas.',[5]],
 ['Light trails','Inspiration','A slow shutter turns passing lights into threads. Try drawing a similar effect with curves.',[]],
 ['Reading tracker','Projects','Save my place in each book and add a small note about where I stopped.',[7]],
 ['Local storage','Notes','Save a small collection in the browser as JSON and read it back when the page opens.',[]],
 ['Idea journal','Ideas','Collect one question each week and link it to a possible experiment.',[9]],
 ['Sunday ritual','Personal','Make tea, open the notebook and revisit a forgotten idea.',[]]
].map(([title,category,body,links],j)=>({id:'m'+j,title,category,body,links:links.map(n=>'m'+n),demo:true,date:Date.now()-(j+1)*86400000}));
for(const item of examples)for(const id of item.links){
 const other=examples.find(m=>m.id===id);
 if(!other.links.includes(item.id))other.links.push(item.id);
}
function valid(i){
 return categories.includes(i.category)&&typeof i.body==='string'&&Array.isArray(i.links)&&i.links.every(l=>typeof l==='string')&&Number.isFinite(i.date)&&!isNaN(new Date(i.date));
}
// Keep both ends of every connection in sync and drop dangling links.
function clean(rows){
 const lookup=new Map(rows.map(i=>[i.id,new Set()]));
 for(const item of rows)for(const id of item.links){
  if(id!==item.id&&lookup.has(id)){lookup.get(item.id).add(id);lookup.get(id).add(item.id)}
 }
 return rows.map(i=>({...i,links:[...lookup.get(i.id)]}));
}
let items=loadItems(),selected=innerWidth>880?items[0]?.id:null;
let filter='All',library=false,zoom=1,offsetX=0,offsetY=0,drag=null;
const main=$('main');
main.innerHTML='<div id="space"><canvas id="sky" aria-hidden="true"></canvas><div id="nodes"></div></div><section id="top"><h1 id="heading"></h1><p class="sub" id="summary"></p><div id="filters"></div></section><div id="library" hidden></div><div id="empty" class="empty" hidden></div><div class="row" id="controls"><button aria-label="Zoom out" id="out">'+icon('minus')+'</button><span id="zoom"></span><button aria-label="Zoom in" id="in">'+icon('add')+'</button><button aria-label="Fit map" title="Fit map" id="fit">'+icon('fit')+'</button></div><small class="hint" id="hint">Drag to pan · Scroll to zoom</small><aside class="glass" id="detail" hidden></aside>';
const sky=$('sky'),ctx=sky.getContext('2d');
const tag=i=>'<span class="tag" style="--tone:'+colours[i.category]+'"><span class="dot"></span>'+i.category+'</span>';
const dateText=i=>new Date(i.date).toLocaleDateString('en-GB',{month:'short',day:'numeric',year:'numeric'});
function visible(){
 const q=$('query').value.toLowerCase().trim();
 return items.filter(i=>(filter==='All'||filter===i.category)&&(i.title+' '+i.body+' '+i.category).toLowerCase().includes(q));
}
function resetMap(){zoom=1;offsetX=offsetY=0}
function resetView(){
 $('query').value='';filter='All';resetMap();
 if(!items.some(i=>i.id===selected))selected=null;
 render();
}
function render(){
 const rows=visible();
 if(!rows.some(i=>i.id===selected))selected=null;
 const ids=new Set(rows.map(i=>i.id));
 const count=rows.reduce((n,i)=>n+i.links.filter(l=>ids.has(l)).length,0)/2;
 $('heading').textContent=library?'Memory library':'Memory map';
 $('summary').innerHTML=rows.length+(rows.length===1?' memory':' memories')+' &nbsp;·&nbsp; '+count+(count===1?' link':' links')+(items.some(i=>i.demo)?' &nbsp;·&nbsp; <button id="samples" class="sample">Sample data</button>':'');
 if($('samples'))$('samples').onclick=dataTools;
 $('home').classList.toggle('active',!library);$('other').classList.toggle('active',library);
 $('filters').innerHTML=['All',...categories].map(c=>'<button data-category="'+c+'" class="'+(filter===c?'active':'')+'">'+(c==='All'?'All':('<span class="dot" style="--tone:'+colours[c]+'"></span>'+c))+'</button>').join('');
 $('library').hidden=!library||!rows.length;
 $('space').hidden=library;
 $('controls').hidden=$('hint').hidden=library||!rows.length;
 $('empty').hidden=!!rows.length;
 if(!rows.length){
  $('empty').innerHTML=items.length?'<h2>No matches</h2><button class="secondary" id="reset">Clear filters</button>':'<h2>Start your memory map</h2><p>Capture an idea, then link it to the next one.</p><button class="primary" id="reset">New memory</button>';
  $('reset').onclick=()=>items.length?resetView():edit();
 }
 $('library').innerHTML=library?rows.map(i=>'<button class="glass note" data-open="'+i.id+'">'+tag(i)+'<h3>'+esc(i.title)+'</h3><p>'+esc(i.body)+'</p><small>'+dateText(i)+' · '+i.links.length+' linked'+(i.demo?' · Sample':'')+'</small></button>').join(''):'';
 const current=rows.find(i=>i.id===selected);
 $('detail').hidden=!current||library;
 if(!library){
  if(current)details(current);
  $('nodes').innerHTML=rows.map(i=>'<button class="node '+(selected===i.id?'chosen':'')+'" style="--tone:'+colours[i.category]+'" title="'+esc(i.title)+'" data-open="'+i.id+'"><span class="orb"></span><b>'+esc(i.title)+'</b></button>').join('');
  draw();
 }
}
function details(i){
 const links=items.filter(x=>i.links.includes(x.id));
 $('detail').innerHTML='<div class="row spread">'+tag(i)+'<button class="icon" id="dismiss" aria-label="Close memory">'+icon('close')+'</button></div><h2>'+esc(i.title)+'</h2><small>'+dateText(i)+(i.demo?' · Sample memory':'')+'</small><p>'+esc(i.body)+'</p><h3>Linked memories &nbsp; <small>'+links.length+'</small></h3>'+
 (links.map(x=>'<button class="related" data-linked="'+x.id+'"><span class="dot" style="--tone:'+colours[x.category]+'"></span><span>'+esc(x.title)+'</span>'+icon('link',15)+'</button>').join('')||'<small>Edit this memory to connect it to another.</small>')+
 '<button id="edit" class="secondary">'+icon('edit',16)+'Edit memory</button>';
 $('dismiss').onclick=()=>{selected=null;render()};
 $('edit').onclick=()=>edit(i);
}
function edit(old){
 const item=old||{id:uid(),title:'',category:'Ideas',body:'',links:[]};
 const others=items.filter(i=>i.id!==item.id);
 show(old?'Edit memory':'New memory','<form id="editor"><label>Title<input autofocus required id="title" maxlength="100" placeholder="Give your memory a name" value="'+esc(item.title)+'"></label><label>Category<select id="category">'+options(categories,item.category)+'</select></label><label>Memory<textarea id="body" required rows="4" placeholder="What do you want to remember?" maxlength="15000">'+esc(item.body)+'</textarea></label>'+
 (others.length?'<div><div class="sub" style="margin-bottom:7px">Link to other memories</div><div id="links">'+others.map(i=>'<label><input type="checkbox" value="'+i.id+'" '+(item.links.includes(i.id)?'checked':'')+'>'+esc(i.title)+'</label>').join('')+'</div></div>':'')+
 '<div class="actions">'+(old?'<button type="button" class="danger" id="remove">Delete</button>':'')+'<button class="primary">Save memory</button></div></form>');
 if(old)$('remove').onclick=()=>removeItem(old);
 $('editor').onsubmit=e=>{
  e.preventDefault();
  const title=$('title').value.trim(),body=$('body').value.trim();
  if(!title||!body)return alert('Enter a title and memory.');
  const links=Array.from(document.querySelectorAll('#links input:checked'),el=>el.value);
  const saved={id:item.id,title,body,category:$('category').value,links,date:Date.now(),demo:false};
  const rest=others.map(i=>({...i,links:i.links.filter(l=>l!==item.id)}));
  selected=saved.id;
  storeItems(clean([saved,...rest]),'Memory saved');
 };
}
$('home').onclick=()=>{library=false;resetView()};
$('other').onclick=()=>{library=true;resetView()};
main.onclick=e=>{
 const btn=e.target.closest('button');if(!btn)return;
 const d=btn.dataset;
 if(d.category){filter=d.category;resetMap();render()}
 if(d.open){
  selected=d.open;
  const fromLibrary=library;
  library=false;
  if(fromLibrary)resetMap();
  render();
  const target=Array.from($('nodes').children).find(n=>n.dataset.open===selected);
  if(target&&target.offsetTop>sky.clientHeight-60){offsetY+=sky.clientHeight/2-target.offsetTop;draw()}
 }
 if(d.linked){
  selected=d.linked;resetView();
  const target=$('nodes').querySelector('.chosen');
  if(target&&target.offsetTop>sky.clientHeight-60){offsetY+=sky.clientHeight/2-target.offsetTop;draw()}
 }
};
$('query').oninput=()=>{resetMap();render()};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!modal.open){selected=null;render()}});
// Map coordinates are visual only. Saving a link updates the two records.
const positions=[[.48,.48],[.72,.23],[.28,.28],[.32,.74],[.71,.69],[.92,.48],[.5,.08],[.08,.52],[.12,.89],[.54,.94]];
let frame;
function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
function draw(){
 if(library)return;
 const w=sky.clientWidth,h=sky.clientHeight,ratio=Math.min(2,devicePixelRatio);
 if(!w||!h)return;
 const rows=visible(),mobile=w<650;
 const panel=$('detail').hidden||w<=880?0:$('detail').offsetWidth+.04*w;
 const usable=w-panel;
 const top=$('top').offsetHeight+10;
 const avail=Math.max(180,h-top-95);
 const baseW=Math.max(180,usable-(mobile?90:135));
 const center=[usable/2,top+avail/2];
 const nodeEls=$('nodes').children;
 // In compact layouts keep labels on distinct rows.
 const cols=Math.max(2,Math.floor(baseW/(mobile?115:166)));
 const nRows=Math.ceil(rows.length/cols);
 const coords=new Map();
 rows.forEach((i,index)=>{
  let x,y;
  if(mobile||rows.length>10||usable<680||avail<300){
   const inRow=Math.min(cols,rows.length-Math.floor(index/cols)*cols);
   x=((index%cols)+.5)/inRow;
   if(rows.length>2)x+=.035*Math.sin(index*5);
   y=.5+(Math.floor(index/cols)-(Math.min(nRows,Math.max(2,Math.floor(avail/78)))-1)/2)*Math.max(78,avail/nRows)/avail+.023*Math.sin(index*2);
   if(rows.length===1)x=.5;
  }else if(rows.length===1){x=y=.5}
  else if(rows.length<=5){x=.5+.35*Math.cos(index*2*Math.PI/rows.length);y=.5+.34*Math.sin(index*2*Math.PI/rows.length)}
  else [x,y]=positions[index];
  x=center[0]+(x-.5)*baseW*zoom+offsetX;
  y=center[1]+(y-.5)*avail*zoom+offsetY;
  coords.set(i.id,{x,y});
  nodeEls[index].style.left=x+'px';nodeEls[index].style.top=y+'px';
 });
 $('zoom').textContent=Math.round(zoom*100)+'%';
 sky.width=w*ratio;sky.height=h*ratio;ctx.scale(ratio,ratio);
 // Repeatable star field, so stars stay put as you pan.
 let seed=791;
 const random=()=>{seed=seed*16807%2147483647;return seed/2147483647};
 function point(x,y,r,colour){ctx.fillStyle=colour;ctx.fillRect(x,y,r,r)}
 for(let i=0;i<w*h/490;i++)point(random()*w,random()*h,random()*1.7,'rgba(171,196,255,'+(random()*.48)+')');
 function haze(x,y,r,c){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,c+'47');g.addColorStop(.34,c+'18');g.addColorStop(1,c+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 ctx.globalCompositeOperation='lighter';
 for(const i of rows){
  const a=coords.get(i.id);
  if(a.x<-240||a.x>w+240||a.y<-240||a.y>h+240)continue;
  const c=colours[i.category],size=(mobile?72:116)*Math.sqrt(zoom)*(i.id===selected?1.48:1);
  haze(a.x,a.y,size*1.6,c);
  const phase=random()*Math.PI;
  for(let j=0;j<680;j++){
   const t=random()*6.28,r=(random()**1.6)*size;
   const dx=r*Math.cos(t),dy=r*Math.sin(t)*.56;
   const x=a.x+Math.cos(phase)*dx-Math.sin(phase)*dy;
   const y=a.y+Math.sin(phase)*dx+Math.cos(phase)*dy;
   point(x,y,random()*1.85,c+(j%5?'55':'cc'));
  }
 }
 for(const i of rows)for(const id of i.links){
  if(id<=i.id||!coords.has(id))continue;
  const a=coords.get(i.id),b=coords.get(id);
  const dx=b.x-a.x,dy=b.y-a.y;
  const bright=selected===i.id||selected===id;
  const c=colours[i.category],end=colours[rows.find(t=>t.id===id).category];
  const grad=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
  grad.addColorStop(0,c);grad.addColorStop(1,end);
  ctx.strokeStyle=grad;
  for(let k=0;k<9;k++){
   const bend=.12+(k===0?0:(random()-.5)*.21);
   const midX=a.x+.5*dx-dy*bend,midY=a.y+.5*dy+dx*bend;
   ctx.globalAlpha=k===0?(bright ? .88 : .47):.105;ctx.lineWidth=k===0?1.35:.7;
   ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.quadraticCurveTo(midX,midY,b.x,b.y);ctx.stroke();
   ctx.globalAlpha=1;
   for(let n=0;n<42;n++){
    const t=random(),s=1-t;
    const x=s*s*a.x+2*t*s*midX+t*t*b.x,y=s*s*a.y+2*t*s*midY+t*t*b.y;
    point(x+(random()-.5)*9,y+(random()-.5)*9,random()*1.8,(t<.5?c:end)+(bright?'ab':'58'));
   }
  }
 }
 ctx.globalCompositeOperation='source-over';
}
function magnify(factor){
 const next=Math.min(3,Math.max(.4,zoom*factor));
 offsetX*=next/zoom;offsetY*=next/zoom;zoom=next;schedule();
}
$('in').onclick=()=>magnify(1.2);$('out').onclick=()=>magnify(1/1.2);
$('fit').onclick=()=>{resetMap();schedule()};
sky.onwheel=e=>{e.preventDefault();magnify(e.deltaY>0 ? .9 : 1.11)};
sky.onpointerdown=e=>{
 sky.setPointerCapture(e.pointerId);
 drag=[e.clientX-offsetX,e.clientY-offsetY];
};
sky.onpointermove=e=>{
 if(!drag)return;
 offsetX=e.clientX-drag[0];offsetY=e.clientY-drag[1];schedule();
};
sky.onlostpointercapture=()=>drag=null;
window.addEventListener('resize',schedule);
render();
