/* Draws the page from data.js. The edit page calls render() with a draft to preview it.
   Every text field can have a Vietnamese twin named <field>_vi; an empty twin falls back to the first one. */
const $=id=>document.getElementById(id);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const full=$('full'),dlg=$('dlg'),seen=new Set();
const UI={
 en:{zalo:'Message on Zalo',wa:'Message on WhatsApp',mail:'Send an email',copy:'Copy',copied:'Copied',skills:'Skills',facts:'Working with me',play:'Play video',close:'Close',prev:'Previous video',next:'Next video',nav:'Work categories',photo:'Portrait of '},
 vi:{zalo:'Nhắn Zalo',wa:'Nhắn WhatsApp',mail:'Gửi email',copy:'Chép',copied:'Đã chép',skills:'Kỹ năng',facts:'Thông tin nhận việc',play:'Xem video',close:'Đóng',prev:'Video trước',next:'Video sau',nav:'Các loại video',photo:'Ảnh chân dung '}
};
let all=[],cards=[],i=0,data,lang='en';
try{lang=new URLSearchParams(location.search).get('lang')||localStorage.getItem('hanur-lang')||''}catch(e){lang=''}
if(!UI[lang])lang=/^vi/i.test(navigator.language)?'vi':'en';

const tr=(o,k)=>{const v=lang==='vi'?o[k+'_vi']:null;return (Array.isArray(v)?v.length:v)?v:o[k]};
const src=v=>v._src||{v:`v/${v.f}.mp4`,loop:v.loop===false?'':`v/${v.f}-loop.mp4`,img:`img/${v.f}.jpg`};
const time=s=>s?`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`:'';
const fit=(t,max,width,em)=>`font-size:min(${max}px,${(width/(Math.max(t.length,1)*em)).toFixed(2)}cqi)`;
const vid=v=>{const s=src(v),n=tr(v,'name');all.push(v);return `<figure><button class="vid" aria-label="${esc(UI[lang].play+': '+n)}"><img src="${esc(s.img)}" alt="" loading="lazy" width="540" height="960">${s.loop?`<video muted loop playsinline preload="none" src="${esc(s.loop)}" tabindex="-1" aria-hidden="true"></video>`:''}<i></i></button><figcaption>${esc(n)}${v.t?` <time>${time(v.t)}</time>`:''}</figcaption></figure>`};

/* looping previews play only while they are on screen */
const roll=c=>{const v=c.querySelector('video');if(!v)return;v.muted=true;v.play().then(()=>c.classList.add('on')).catch(()=>{})};
const rest=c=>c.querySelector('video')?.pause();
const io=new IntersectionObserver(es=>es.forEach(e=>{const c=e.target;if(e.isIntersecting){seen.add(c);if(!dlg.open)roll(c)}else{seen.delete(c);rest(c)}}),{threshold:.35});

/* captions under the portrait: two passes, then rest on the first line */
let capT;
function captions(lines){clearTimeout(capT);const L=(lines||[]).map(l=>l.split('|').map(s=>s.trim())).filter(l=>l[0]);const box=$('l3');box.hidden=!L.length;if(!L.length)return;
 let n=0;const show=go=>{const[a,b='']=L[n%L.length];let w=0;const words=t=>t.split(/\s+/).map(x=>`<span style="--i:${w++}">${esc(x)}</span>`).join(' ');
  box.className='l3'+(go?' go':'');box.innerHTML=(b?`<small>${words(a)}</small>`:'')+`<b style="${fit(b||a,36,90,.86)}">${words(b||a)}</b>`};
 show(!still);if(still||L.length<2)return;
 const step=()=>{n++;show(true);if(n<L.length*2)capT=setTimeout(step,2300)};capT=setTimeout(step,2600)}

function contact(c){const u=UI[lang],out=[],num=s=>(s||'').replace(/[^\d+]/g,''),z=num(c.zalo).replace('+',''),w=num(c.whatsapp).replace(/^0/,'84').replace('+',''),m=(c.email||'').trim(),y=(c.youtube||'').trim();
 const zb=z&&[u.zalo,`https://zalo.me/${z}`],wb=w&&[u.wa,`https://wa.me/${w}`];
 [...(lang==='vi'?[zb,wb]:[wb,zb]),m&&[u.mail,`mailto:${m}`]].filter(Boolean).forEach(([t,h],k)=>out.push(`<a class="btn${k?'':' main'}" href="${esc(h)}">${esc(t)}</a>`));
 if(m)out.push(`<button class="btn copy" data-m="${esc(m)}">${esc(u.copy+' '+m)}</button>`);
 if(y)out.push(`<a class="btn copy" href="https://${esc(y.replace(/^https?:\/\//i,''))}">YouTube</a>`);
 return out.join('')}

window.render=function(D){
 data=D;const u=UI[lang];io.disconnect();seen.clear();all=[];
 document.documentElement.lang=lang;
 document.querySelectorAll('#lang button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===lang));
 const name=tr(D,'name');
 $('name').textContent=name;$('name').style=fit(name,34,84,.75);
 $('role').textContent=tr(D,'role');
 $('me').src=D._photo||D.photo;$('me').alt=u.photo+name;
 $('about').innerHTML=esc(tr(D,'about')).replace(/\n/g,'<br>');
 captions(tr(D,'lines'));
 const k=D.clients,secs=[...D.work,...(k.show?[{...k,id:'clients',sub:k.note,sub_vi:k.note_vi}]:[])].filter(c=>c.videos.length);
 $('nav').setAttribute('aria-label',u.nav);
 $('nav').innerHTML=secs.map(c=>`<a href="#${esc(c.id)}">${esc(tr(c,'title'))} ${c.videos.length}</a>`).join('');
 $('cols').innerHTML=secs.map(c=>`<section id="${esc(c.id)}"><h2 class="wide">${esc(tr(c,'title'))}</h2><p class="sub">${esc(tr(c,'sub'))}</p><div class="vids">${c.videos.map(vid).join('')}</div></section>`).join('');
 const rows=(tr(D,'facts')||[]).map(l=>l.split('|').map(s=>s.trim())),sk=tr(D,'skills')||[];if(sk.length)rows.splice(1,0,[u.skills,sk.join(', ')]);
 $('facts').innerHTML=`<h2 class="wide">${esc(u.facts)}</h2><dl>${rows.map(([a,b])=>`<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>`;
 const ct=contact(D.contact);document.querySelectorAll('.contact').forEach(e=>{e.innerHTML=ct;e.hidden=!ct});
 [['x',u.close],['p',u.prev],['n',u.next]].forEach(([b,t])=>$(b).setAttribute('aria-label',t));
 cards=[...document.querySelectorAll('.vid')];
 cards.forEach((c,n)=>{c.onclick=()=>open_(n);if(!still)io.observe(c)});
 spy();
};

/* language, copy, sticky bar, current category */
$('lang').onclick=e=>{const l=e.target.dataset.l;if(!l||l===lang)return;lang=l;try{localStorage.setItem('hanur-lang',l)}catch(_){}render(data)};
document.addEventListener('click',async e=>{const b=e.target.closest('button.copy');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.m);b.textContent=UI[lang].copied;setTimeout(()=>b.textContent=UI[lang].copy+' '+b.dataset.m,1800)}catch(_){location.href='mailto:'+b.dataset.m}});
new IntersectionObserver(([e])=>$('dock').classList.toggle('up',!e.isIntersecting&&e.boundingClientRect.top<0)).observe($('contact'));
let tick;function spy(){tick=0;const links=[...$('nav').children];let on=links[0];links.forEach(a=>{if($(a.hash.slice(1))?.getBoundingClientRect().top<innerHeight*.4)on=a});
 links.forEach(a=>{const was=a.classList.contains('on');a.classList.toggle('on',a===on);if(a===on&&!was)$('nav').scrollTo({left:a.offsetLeft-20,behavior:still?'auto':'smooth'})})}
addEventListener('scroll',()=>{tick||=requestAnimationFrame(spy)},{passive:true});

/* player */
const open_=k=>{i=(k+all.length)%all.length;const s=src(all[i]),n=tr(all[i],'name');full.style.removeProperty('--ar');full.poster=s.img;full.src=s.v;$('cap').textContent=n;dlg.setAttribute('aria-label',n);if(!dlg.open)dlg.showModal();cards.forEach(rest);full.play().catch(()=>{})};
full.addEventListener('loadedmetadata',()=>{if(full.videoWidth)full.style.setProperty('--ar',full.videoWidth/full.videoHeight)});
$('x').onclick=()=>dlg.close();$('p').onclick=()=>open_(i-1);$('n').onclick=()=>open_(i+1);
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();open_(i+1)}if(e.key==='ArrowLeft'){e.preventDefault();open_(i-1)}});
dlg.addEventListener('close',()=>{full.pause();full.removeAttribute('src');full.load();cards[i]?.focus({preventScroll:true});seen.forEach(roll)});

let draft;try{if(parent!==window)draft=parent.PREVIEW}catch(e){}
render(draft||window.DATA);
if(location.hash)$(location.hash.slice(1))?.scrollIntoView();
