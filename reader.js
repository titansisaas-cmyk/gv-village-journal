'use strict';
let pages=[],current=0,zoomed=false,busy=false;
const $=s=>document.querySelector(s);
const book=$('#book'),viewport=$('#viewport'),prev=$('#previous'),next=$('#next'),zoom=$('#zoom'),contents=$('#contents'),toc=$('#toc');
const mobile=()=>window.innerWidth<=760;
// Computers can show an open book or one large page. The choice is kept, and ?view=page opens on one page.
let single=false;
try{single=localStorage.getItem('gvj-view')==='page'}catch(e){}
{const v=new URLSearchParams(location.search).get('view');if(v==='page')single=true;if(v==='book')single=false;}
// Cover alone, then facing pages, then the back cover alone
function spreads(){
  if(mobile()||single)return pages.map((_,i)=>[i]);
  const s=[[0]];let i=1;
  for(;i<pages.length-2;i+=2)s.push([i,i+1]);
  for(;i<pages.length;i++)s.push([i]);
  return s;
}
const group=()=>spreads().findIndex(a=>a.includes(current));
// Each page picture is fetched once and kept. If it fails, try the backup picture, then keep trying.
const kept=new Map();
function picture(n){
  if(kept.has(n))return kept.get(n);
  const d=pages[n],img=new Image();let tries=0;img.waiting=[];img.ready=false;img.style.opacity=0;
  img.addEventListener('load',()=>{img.ready=true;img.style.opacity=1;img.waiting.splice(0).forEach(f=>f());});
  img.addEventListener('error',()=>{tries++;if(tries>8){img.waiting.splice(0).forEach(f=>f());return;}setTimeout(()=>{const u=tries%2&&d.jpg?d.jpg:d.image;img.src=tries<2?u:`${u}?r=${tries}`;},tries<2?0:1000*tries);});
  img.src=d.image;kept.set(n,img);return img;
}
function pageNode(n){
  const data=pages[n],el=document.createElement('article');el.className='leaf';el.setAttribute('aria-label',`Page ${n+1}: ${data.title}`);
  if(data.thumb)el.style.background=`#fff url(${data.thumb}) center/100% 100% no-repeat`;
  const img=picture(n);img.alt=`Page ${n+1}: ${data.title}`;img.width=1530;img.height=1980;img.draggable=false;el.append(img);
  if(!img.ready){const note=document.createElement('p');note.className='wait';note.textContent='Loading page…';el.append(note);img.waiting.push(()=>note.remove());}
  const text=document.createElement('div');text.className='sr-only';text.textContent=data.text;el.append(text);
  for(const l of data.links){
    const a=document.createElement('a');a.style.cssText=`left:${l.x}%;top:${l.y}%;width:${l.w}%;height:${l.h}%`;a.setAttribute('aria-label',l.label);a.title=l.label;
    if(l.page!==undefined){a.href=`#page-${l.page+1}`;a.addEventListener('click',e=>{e.preventDefault();go(l.page)});}
    else{a.href=l.href;if(!/^[a-z]+:/.test(l.href))a.addEventListener('click',()=>{try{sessionStorage.setItem('gvj-page',current+1)}catch(e){}});if(/^https?:/.test(l.href)){a.target='_blank';a.rel='noopener noreferrer';}}
    el.append(a);
  }
  return el;
}
function fit(){
  let width=mobile()?Math.min(560,window.innerWidth-32):Math.min(570,(window.innerWidth-120)/2,Math.max(350,(window.innerHeight-235)*612/792));
  if(single&&!mobile())width=Math.min(920,window.innerWidth-100);
  if(zoomed)width=mobile()?Math.max(740,width*2):Math.max(850,width*1.8);
  document.documentElement.style.setProperty('--pw',`${width}px`);
}
// Load the pages on screen first, then the nearest ones, two at a time
let line=0;
async function preload(){
  const mine=++line,done=n=>{const i=picture(n);return i.ready?null:new Promise(r=>{i.waiting.push(r);setTimeout(r,15000)})};
  await Promise.all(spreads()[group()].map(done));
  const order=pages.map((_,i)=>i).sort((a,b)=>(Math.abs(a-current)-(a>current?.5:0))-(Math.abs(b-current)-(b>current?.5:0)));
  for(let i=0;i<order.length;i+=2){if(mine!==line)return;await Promise.all(order.slice(i,i+2).map(done));}
}
function render(){
  const s=spreads(),g=group(),ids=s[g],last=pages.length-1;
  book.replaceChildren(...ids.map(pageNode));book.classList.toggle('spread',ids.length===2);
  prev.disabled=g===0;next.disabled=g===s.length-1;
  next.innerHTML=current===0?'Open journal <span aria-hidden="true">→</span>':'Next <span aria-hidden="true">→</span>';
  $('#position').textContent=ids.length===2?`Pages ${ids[0]+1}–${ids[1]+1} of ${last+1}`:current===0?'Front cover':current===last?'Back cover':`Page ${current+1} of ${last+1}`;
  $('#hint').textContent=current===0?'Open the cover to begin':zoomed?'Scroll to explore the page':mobile()?'Swipe to turn the page':single?'Scroll down to read the page':'An open-book view';
  try{history.replaceState(null,'',`#page-${current+1}`)}catch{}
  fit();preload();
  window.countPages?.(ids,ids.map(n=>pages[n].title));
}
async function go(n,animate=true){
  if(!pages.length||busy)return;
  n=Math.max(0,Math.min(pages.length-1,n));
  if(spreads()[group()].includes(n)){current=n;return;}
  const forward=n>current,old=book.querySelectorAll('.leaf'),clone=(forward?old[old.length-1]:old[0]).cloneNode(true),oldWidth=old[0].offsetWidth;
  current=n;render();viewport.scrollTo(0,0);
  if(single&&!mobile()){const y=viewport.getBoundingClientRect().top;if(y<0)window.scrollBy(0,y-8);return;}
  if(animate&&!zoomed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    busy=true;clone.setAttribute('aria-hidden','true');clone.inert=true;clone.classList.add('turn-sheet');if(!forward)clone.classList.add('back');
    clone.style.width=`${oldWidth}px`;clone.style.left=forward?(book.offsetWidth-oldWidth)+'px':'0px';book.append(clone);
    try{await clone.animate([{transform:'rotateY(0deg)',filter:'brightness(1)'},{transform:`rotateY(${forward?-165:165}deg)`,filter:'brightness(.75)'}],{duration:580,easing:'cubic-bezier(.25,.6,.3,1)',fill:'forwards'}).finished;}finally{clone.remove();busy=false;}
  }
}
next.addEventListener('click',()=>{const s=spreads(),g=group();if(g<s.length-1)go(s[g+1][0])});
prev.addEventListener('click',()=>{const s=spreads(),g=group();if(g>0)go(s[g-1][0])});
zoom.addEventListener('click',()=>{zoomed=!zoomed;document.body.classList.toggle('zoomed',zoomed);zoom.textContent=zoomed?'Fit pages':'Zoom in';zoom.setAttribute('aria-pressed',zoomed);render();viewport.scrollTo(0,0)});
const views=document.querySelectorAll('.views button');
function showView(){views.forEach(b=>b.setAttribute('aria-pressed',(b.dataset.view==='page')===single));document.body.classList.toggle('single',single);}
views.forEach(b=>b.addEventListener('click',()=>{const v=b.dataset.view==='page';if(v===single)return;single=v;try{localStorage.setItem('gvj-view',v?'page':'book')}catch(e){}showView();if(pages.length)render();window.countEvent?.(v?'one_page_view':'book_view');}));
showView();
function closeContents(){toc.hidden=true;contents.setAttribute('aria-expanded','false');}
contents.addEventListener('click',()=>{toc.hidden=!toc.hidden;contents.setAttribute('aria-expanded',!toc.hidden)});
$('#close-toc').addEventListener('click',()=>{closeContents();contents.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeContents();if(e.target.closest?.('#toc'))return;if(e.key==='ArrowRight'){e.preventDefault();next.click()}if(e.key==='ArrowLeft'){e.preventDefault();prev.click()}});
let start=null;
viewport.addEventListener('touchstart',e=>{start=!zoomed&&e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null},{passive:true});
viewport.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)(dx<0?next:prev).click();start=null},{passive:true});
let w=window.innerWidth;
window.addEventListener('resize',()=>{if(!pages.length)return;if(window.innerWidth!==w){w=window.innerWidth;render()}else fit()});
fetch('book/pages.json').then(r=>{if(!r.ok)throw Error('Could not load pages');return r.json()}).then(data=>{
  pages=data;const ol=toc.querySelector('ol');
  pages.forEach((p,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=`${i+1}. ${p.title}`;b.addEventListener('click',()=>{closeContents();go(i)});li.append(b);ol.append(li)});
  const m=/^#page-(\d+)$/.exec(location.hash);if(m)current=Math.max(0,Math.min(pages.length-1,m[1]-1));
  render();
}).catch(()=>{book.innerHTML='<p class="loading">The Journal could not load. Please refresh the page.</p>'});
