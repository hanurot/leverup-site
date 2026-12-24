/* Draws the page from data.js. The edit page calls render() with a draft to preview it. */
const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const full=$('full'),dlg=$('dlg'),seen=new Set();
let all=[],cards=[],i=0;

const src=v=>v._src||{v:`v/${v.f}.mp4`,loop:v.loop===false?'':`v/${v.f}-loop.mp4`,img:`img/${v.f}.jpg`};
const vid=v=>{const s=src(v);all.push(v);return `<button class="vid" aria-label="Play video: ${esc(v.name)}"><img src="${esc(s.img)}" alt="" loading="lazy" width="540" height="960">${s.loop?`<video muted loop playsinline preload="none" src="${esc(s.loop)}" tabindex="-1" aria-hidden="true"></video>`:''}<i></i></button>`};
const roll=c=>{const v=c.querySelector('video');if(!v)return;v.muted=true;v.play().then(()=>c.classList.add('on')).catch(()=>{})};
const rest=c=>c.querySelector('video')?.pause();
const io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target;if(e.isIntersecting){seen.add(c);if(!dlg.open)roll(c)}else{seen.delete(c);rest(c)}}),{threshold:.35});

function contact(c){
 const out=[],yt=(c.youtube||'').trim(),wa=(c.whatsapp||'').replace(/\D/g,'');
 if(c.email)out.push(`<a href="mailto:${esc(c.email.trim())}">${esc(c.email)}</a>`);
 if(wa)out.push(`<a href="https://wa.me/${wa}">WhatsApp ${esc(c.whatsapp)}</a>`);
 if(yt)out.push(`<a href="https://${esc(yt.replace(/^https?:\/\//i,''))}">${esc(yt.replace(/^https?:\/\/(www\.)?/i,'').replace(/\/$/,''))}</a>`);
 return out.join('<span>//</span>');
}

window.render=function(D){
 io.disconnect();seen.clear();all=[];
 $('name').textContent=D.name;$('name').style.fontSize=D.name.length>18?`calc(${(23.5*18/D.name.length).toFixed(1)}*var(--u))`:'';
 $('role').textContent=D.role;$('role').style.fontSize=D.role.length>12?`calc(${(19*12/D.role.length).toFixed(1)}*var(--u))`:'';
 $('me').src=D._photo||D.photo;$('me').alt='Portrait of '+D.name;
 $('skills').innerHTML=D.skills.map(s=>`<li>${esc(s)}</li>`).join('');
 $('about').innerHTML=esc(D.about).replace(/full-time/g,'<span style="white-space:nowrap">full-time</span>').replace(/\n/g,'<br>');
 const w=D.work.filter(c=>c.videos.length);
 $('covers').innerHTML=w.map(c=>`<a class="cover" href="#${esc(c.id)}"><img src="${esc(c._cover||c.cover)}" width="880" height="688" alt=""><b>${esc(c.title)}</b><small>${esc(c.sub)}</small></a>`).join('');
 $('cols').innerHTML=w.map(c=>`<section class="col" id="${esc(c.id)}"><h3>${esc(c.title)}</h3><div class="vids">${c.videos.map(vid).join('')}</div></section>`).join('');
 const k=D.clients;$('clients').firstElementChild.querySelectorAll('#ctitle,#grid6,#cnote').forEach(e=>e.hidden=!k.show||!k.videos.length);
 $('ctitle').textContent=k.title;$('cnote').textContent=k.note;if(!k.note)$('cnote').hidden=true;
 $('grid6').innerHTML=k.show?k.videos.map(v=>`<figure>${vid(v)}<figcaption>${esc(v.name)}</figcaption></figure>`).join(''):'';
 const ct=contact(D.contact);document.querySelectorAll('.contact').forEach(e=>{e.innerHTML=ct;e.hidden=!ct});
 cards=[...document.querySelectorAll('.vid')];
 cards.forEach((c,n)=>{c.onclick=()=>open_(n);if(!still)io.observe(c)});
};

const open_=k=>{i=(k+all.length)%all.length;const s=src(all[i]);full.style.removeProperty('--ar');full.poster=s.img;full.src=s.v;dlg.setAttribute('aria-label',all[i].name);if(!dlg.open)dlg.showModal();cards.forEach(rest);full.play().catch(()=>{})};
full.addEventListener('loadedmetadata',()=>{if(full.videoWidth)full.style.setProperty('--ar',full.videoWidth/full.videoHeight)});
$('x').onclick=()=>dlg.close();$('p').onclick=()=>open_(i-1);$('n').onclick=()=>open_(i+1);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();open_(i+1)}if(e.key==='ArrowLeft'){e.preventDefault();open_(i-1)}});
dlg.addEventListener('close',()=>{full.pause();full.removeAttribute('src');full.load();cards[i]?.focus({preventScroll:true});seen.forEach(roll)});

let draft;try{if(parent!==window)draft=parent.PREVIEW}catch(e){}
render(draft||window.DATA);
if(location.hash)document.getElementById(location.hash.slice(1))?.scrollIntoView();
