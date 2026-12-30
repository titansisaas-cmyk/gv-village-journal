// Reading counts for the live Journal only (not previews or tests)
(()=>{if(!/vercel\.app$|ginawaydaganuc\.(ca|org)$/.test(location.hostname))return;
const ID='G-09MFQGWLNC';window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){dataLayer.push(arguments)};
if(!document.querySelector('script[src*="gtag/js"]')){const s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+ID;document.head.append(s);gtag('js',new Date());gtag('config',ID);}
// Count each Journal page once per visit, after a reader stays on it for a moment
const seen=new Set();window.countPages=(ids,titles)=>{clearTimeout(window.countWait);window.countWait=setTimeout(()=>ids.forEach((n,i)=>{if(seen.has(n))return;seen.add(n);
gtag('event','page_view',{page_title:'January 2027, page '+String(n+1).padStart(2,'0')+': '+titles[i],page_location:location.origin+'/january-2027/page-'+(n+1)});}),1800)};
window.countEvent=(name)=>gtag('event',name,{issue:'January 2027'});})();
