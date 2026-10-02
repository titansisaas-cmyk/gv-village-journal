'use strict';
let pages=[],current=0,zoomed=false,busy=false;
const book=document.querySelector('#book'),viewport=document.querySelector('#viewport');
const prev=document.querySelector('#previous'),next=document.querySelector('#next');
const zoom=document.querySelector('#zoom'),contents=document.querySelector('#contents'),toc=document.querySelector('#toc');
const mobile=()=>window.innerWidth<=760;
const spreads=()=>mobile()?pages.map((_,i)=>[i]):[[0],[1,2],[3,4],[5,6],[7]];
const group=()=>spreads().findIndex(a=>a.includes(current));
function pageNode(n){
  const data=pages[n],el=document.createElement('article');el.className='leaf';el.setAttribute('aria-label',`Page ${n+1}: ${data.title}`);
  const img=document.createElement('img');img.src=data.image;img.alt=`Page ${n+1}: ${data.title}`;img.width=1530;img.height=1980;img.draggable=false;el.append(img);
  const text=document.createElement('div');text.className='sr-only';text.textContent=data.text;el.append(text);
  for(const l of data.links){const a=document.createElement('a');a.style.cssText=`left:${l.x}%;top:${l.y}%;width:${l.w}%;height:${l.h}%`;a.setAttribute('aria-label',l.label);a.title=l.label;
    if(l.page!==undefined){a.href=`#page-${l.page+1}`;a.addEventListener('click',e=>{e.preventDefault();go(l.page)});}
    else{a.href=l.href;a.target='_blank';a.rel='noopener noreferrer';}
    el.append(a);
  }return el;
}
function fit(){
  const count=spreads()[group()]?.length||1;
  let width=mobile()?Math.min(560,window.innerWidth-32):Math.min(570,(window.innerWidth-120)/2,Math.max(350,(window.innerHeight-235)*612/792));
  if(zoomed)width=mobile()?Math.max(740,width*2):Math.max(850,width*1.8);
  document.documentElement.style.setProperty('--pw',`${width}px`);
}
function render(){
  const ids=spreads()[group()];book.replaceChildren(...ids.map(pageNode));book.classList.toggle('spread',ids.length===2);
  const g=group();prev.disabled=g===0;next.disabled=g===spreads().length-1;
  next.innerHTML=current===0?'Open journal <span aria-hidden="true">→</span>':'Next <span aria-hidden="true">→</span>';
  document.querySelector('#position').textContent=ids.length===2?`Pages ${ids[0]+1}–${ids[1]+1} of 8`:current===0?'Front cover':current===7?'Back cover':`Page ${current+1} of 8`;
  document.querySelector('#hint').textContent=current===0?'Open the cover to begin':zoomed?'Scroll to explore the page':mobile()?'Swipe to turn the page':'An open-book view';
  fit();
}
async function go(n,animate=true){
  if(!pages.length||busy)return;
  n=Math.max(0,Math.min(7,n));if(n===current)return;
  const forward=n>current,old=book.querySelectorAll('.leaf'),clone=(forward?old[old.length-1]:old[0]).cloneNode(true);
  const oldWidth=old[0].offsetWidth;current=n;render();viewport.scrollTo(0,0);
  if(animate&&!zoomed&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    busy=true;clone.setAttribute('aria-hidden','true');clone.inert=true;clone.classList.add('turn-sheet');if(!forward)clone.classList.add('back');
    clone.style.width=`${oldWidth}px`;clone.style.left=forward?(book.offsetWidth-oldWidth)+'px':'0px';book.append(clone);
    try{await clone.animate([{transform:'rotateY(0deg)',filter:'brightness(1)'},{transform:`rotateY(${forward?-165:165}deg)`,filter:'brightness(.75)'}],{duration:580,easing:'cubic-bezier(.25,.6,.3,1)',fill:'forwards'}).finished;}finally{clone.remove();busy=false;}
  }
}
next.addEventListener('click',()=>{const s=spreads(),g=group();if(g<s.length-1)go(s[g+1][0])});
prev.addEventListener('click',()=>{const s=spreads(),g=group();if(g>0)go(s[g-1][0])});
zoom.addEventListener('click',()=>{zoomed=!zoomed;document.body.classList.toggle('zoomed',zoomed);zoom.textContent=zoomed?'Fit pages':'Zoom in';zoom.setAttribute('aria-pressed',zoomed);render();viewport.scrollTo(0,0)});
function closeContents(){toc.hidden=true;contents.setAttribute('aria-expanded','false');}
contents.addEventListener('click',()=>{toc.hidden=!toc.hidden;contents.setAttribute('aria-expanded',!toc.hidden)});
document.querySelector('#close-toc').addEventListener('click',()=>{closeContents();contents.focus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeContents();if(e.target.closest('#toc'))return;if(e.key==='ArrowRight'){e.preventDefault();next.click()}if(e.key==='ArrowLeft'){e.preventDefault();prev.click()}});
let start=null;
viewport.addEventListener('touchstart',e=>{if(!zoomed&&e.touches.length===1)start=[e.touches[0].clientX,e.touches[0].clientY];else start=null},{passive:true});
viewport.addEventListener('touchend',e=>{if(!start)return;const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)(dx<0?next:prev).click();start=null},{passive:true});
window.addEventListener('resize',()=>{if(pages.length)render()});
fetch('book/pages.json?v=001-final-2',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Could not load pages');return r.json()}).then(data=>{
  pages=data;const ol=toc.querySelector('ol');
  pages.forEach((p,i)=>{const li=document.createElement('li'),b=document.createElement('button');b.textContent=`${i+1}. ${p.title}`;b.addEventListener('click',()=>{closeContents();go(i);});li.append(b);ol.append(li);});
  render();
}).catch(()=>{book.innerHTML='<p class="loading">The reader could not load. <a href="book/journal.pdf" target="_blank" rel="noopener noreferrer">Open the PDF journal instead.</a></p>';});
