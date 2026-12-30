// "Back to the Journal" bar: returns readers to the page they came from
(()=>{const a=document.getElementById('gvback');if(!a)return;let n=0;
try{n=+sessionStorage.getItem('gvj-page')||0}catch(e){}
if(!n)n=+a.dataset.page;
a.href='index.html#page-'+n;a.textContent='← Back to page '+n+' of the Journal';})();
