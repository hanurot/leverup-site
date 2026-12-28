import * as St from './store.js?v=4';
import * as Cloud from './cloud.js?v=4';
import {PHOTOS,HERO,src} from './photos.js?v=4';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const DOW=['chủ nhật','thứ Hai','thứ Ba','thứ Tư','thứ Năm','thứ Sáu','thứ Bảy'],MOODS=['Mệt','Bình thường','Ổn','Rất tốt'],STT={todo:'Chưa bắt đầu',doing:'Đang làm',done:'Đã đạt'};
const pad=n=>String(n).padStart(2,'0'),today=()=>St.ymd(new Date()),addDay=(k,n)=>{const d=St.toDate(k);d.setDate(d.getDate()+n);return St.ymd(d)};
const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6),areaName=id=>St.AREAS.find(a=>a.id===id)?.name||'';
const seed=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7),tilt=(s,n=2.4)=>((seed(s)%100)/50-1)*n;
const when=t=>{const d=new Date(t),k=St.ymd(d),h=pad(d.getHours())+':'+pad(d.getMinutes());return(k===today()?'Hôm nay':k===addDay(today(),-1)?'Hôm qua':`${d.getDate()}/${d.getMonth()+1}/${d.getFullYear()}`)+' '+h};
let S=St.empty(),ready=false;

/* ---------- lưu ---------- */
let cloudT=null;
async function keep(next){S=next;draw();try{S=St.merge(S,await St.commit(S))}catch(e){toast('Máy đã hết chỗ lưu. Hãy bỏ bớt ảnh hoặc tải file sao lưu ngay.');throw e}later()}
const later=(ms=8000)=>{if(!Cloud.info().on)return;clearTimeout(cloudT);cloudT=setTimeout(push,ms)};
async function push(){clearTimeout(cloudT);cloudT=null;if(!Cloud.info().on)return;
 try{const r=await Cloud.sync(()=>S);if(r){const m=St.merge(S,r);if(!St.same(m,S)){S=m;draw()}S=St.merge(S,await St.commit(S))}}catch(e){if(Cloud.info().on)cloudT=setTimeout(push,12e4)}status()}
const edit=fn=>{const n=structuredClone(S);fn(n,Date.now());return keep(n)};
const set=(K,id,v)=>edit((n,t)=>{n[K][id]={...v,u:t};delete n.del[K[0]+':'+id]}),drop=async(K,id)=>{await St.snapshot('Trước khi xoá',S);return edit((n,t)=>{delete n[K][id];n.del[K[0]+':'+id]=t})};
function undoable(msg,before){toast(msg,()=>keep(St.revert(S,before)))}

/* ---------- ảnh ---------- */
const lost=new Set();
function img(p,w){if(p?.startsWith('u:'))return`<img src="${src(p.slice(2),w)}" alt="" decoding="async">`;return`<img data-h="${p.slice(2)}" alt="" decoding="async">`}
async function fillImgs(root=document){for(const i of root.querySelectorAll('img[data-h]')){const h=i.dataset.h;i.removeAttribute('data-h');const d=await St.getImg(h);if(d)i.src=d}}
document.addEventListener('error',e=>{if(e.target.tagName==='IMG')e.target.style.visibility='hidden'},true);
const toneOf=p=>PHOTOS.find(x=>'u:'+x.id===p)?.t||(seed(p||'')%2?'g':'b');
function shrink(file,max=1100,q=.82){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image;i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u})}

/* ---------- bảng: xếp ảnh kín khung như cắt dán ---------- */
const goals=()=>Object.entries(S.goals).map(([id,g])=>({id,...g})).sort((a,b)=>a.c-b.c||(a.id<b.id?-1:1));
let laid='';
function board(){const W=$('bang').clientWidth;if(!W)return;
 const C=W<600?4:W<1000?6:W<1560?8:10,cw=W/C,rh=Math.round(cw*(C===4?1.02:.94)),vh=innerHeight,G=goals();
 const key=text([W,vh,G,!!Object.keys(S.goals).length]);if(key===laid)return;laid=key;
 const used=new Set,cell=(x,y)=>x+','+y,free=(x,y,w,h)=>{if(x+w>C)return false;for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(used.has(cell(x+i,y+j)))return false;return true};
 const take=(x,y,w,h)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)used.add(cell(x+i,y+j))},T=[];
 const tw=4,th=3,tx=Math.floor((C-tw)/2),ty=C===4?2:1;take(tx,ty,tw,th);
 const want=C===4?[[2,2],[2,2],[2,3],[2,3],[4,3],[2,2]]:[[2,2],[2,3],[2,2],[2,3],[3,2]];let H=ty+th;
 G.forEach((g,i)=>{for(const[w,h]of[want[i%want.length],[2,2]]){let hit=null;for(let y=0;y<200&&!hit;y++)for(let x=0;x<=C-w;x++)if(free(x,y,w,h)){hit=[x,y];break}
   const[x,y]=hit;if(y>H&&w!==2)continue;take(x,y,w,h);T.push({g,x,y,w,h});H=Math.max(H,y+h);break}});
 H=Math.max(H,Math.ceil(vh/rh),C===4?11:5);
 const own=new Set(G.map(g=>g.pic)),pool=PHOTOS.filter(p=>!own.has('u:'+p.id)),fit=C===4?[[2,2],[2,3],[2,1],[1,2],[1,1]]:[[2,2],[2,3],[1,2],[2,2],[2,1],[1,1]];let n=0;
 /* mục tiêu không có ảnh riêng: mượn ảnh cùng lĩnh vực, chữ nằm trên giấy note */
 const borrow=a=>{let i=pool.findIndex(p=>p.a===a);if(i<0)i=0;return pool.length?pool.splice(i,1)[0]:PHOTOS[n++%PHOTOS.length]};
 for(const t of T)if(!t.g.pic)t.p=borrow(t.g.area);
 for(let y=0;y<H;y++)for(let x=0;x<C;x++){if(used.has(cell(x,y)))continue;const s=(x*3+y*5+n)%2,L=[...fit.slice(s),...fit];
  const[w,h]=L.find(([w,h])=>y+h<=H&&free(x,y,w,h));take(x,y,w,h);const p=pool.length?pool.shift():PHOTOS[(n*7)%PHOTOS.length];n++;T.push({p,x,y,w,h})}
 T.sort((a,b)=>a.y-b.y||a.x-b.x);
 const at=t=>`grid-area:${t.y+1}/${t.x+1}/span ${t.h}/span ${t.w}`,px=t=>Math.min(1200,Math.ceil(Math.max(t.w*cw,t.h*rh*.75)*Math.min(2,devicePixelRatio||1)/320)*320);
 const word=document.activeElement===$('word')?$('word').value:null;
 $('bang').style.gridTemplateColumns=`repeat(${C},minmax(0,1fr))`;$('bang').style.gridAutoRows=rh+'px';
 const hero=`<div class="o anh" id="ten" data-t="b" style="${at({x:tx,y:ty,w:tw,h:th})}">${img('u:'+HERO,1280)}<h1>2027</h1><input id="word" maxlength="80" aria-label="Câu chủ đề của năm 2027" placeholder="Viết câu chủ đề của năm" autocomplete="off">${G.length||!ready?'':'<p>Thích tấm ảnh nào thì bấm vào đó để viết mục tiêu đầu tiên.</p>'}</div>`;
 let done=false,h='';for(const t of T){if(!done&&(t.y>ty||(t.y===ty&&t.x>tx))){h+=hero;done=true}
  if(t.g){const g=t.g,p=g.pic||'u:'+t.p.id,sub=[g.month?'Tháng '+g.month:'',g.status==='todo'?'':STT[g.status].toLowerCase()].filter(Boolean).join(', ');
   h+=`<button type="button" class="o anh" data-g="${esc(g.id)}" data-t="${toneOf(p)}" data-s="${g.status}" style="${at(t)}" aria-label="${esc(g.title)}, ${STT[g.status].toLowerCase()}">${img(p,px(t))}${g.pic?`<span class="cap tay">${esc(g.title)}${sub?`<small>${sub}</small>`:''}</span>`:`<span class="note giay bang tay" style="--r:${tilt(g.id).toFixed(1)}deg">${esc(g.title)}${sub?`<small>${sub}</small>`:''}</span>`}</button>`}
  else h+=`<button type="button" class="o anh" data-p="${t.p.id}" data-t="${t.p.t}" style="${at(t)}" aria-label="Viết mục tiêu cho ảnh: ${esc(t.p.alt)}">${img('u:'+t.p.id,px(t))}<span class="them tay">Viết mục tiêu</span></button>`}
 if(!done)h+=hero;$('bang').innerHTML=h;const I=$('word');I.value=word??S.word.t;if(word!==null)I.focus();
 I.onchange=()=>{const t=I.value.trim();if(t!==S.word.t)edit((n,u)=>{n.word={t,u}})};I.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)I.blur()};fillImgs($('bang'))}
const text=St.text;
$('bang').addEventListener('click',e=>{const b=e.target.closest('[data-g],[data-p]');if(!b||!ready)return;if(b.dataset.g)openGoal(b.dataset.g);else{const p=PHOTOS.find(x=>x.id===b.dataset.p);openGoal(null,{pic:'u:'+p.id,area:p.a})}});

/* ---------- mục tiêu ---------- */
let cur=null,pic='';
$('gL').innerHTML=St.AREAS.map(a=>`<option value="${a.id}">${a.name}</option>`).join('');
$('gM').innerHTML=['Cả năm',...Array.from({length:12},(_,i)=>'Tháng '+(i+1))].map((m,i)=>`<option value="${i}">${m}</option>`).join('');
const stNow=()=>document.querySelector('[name=st]:checked')?.value||'todo';
function view(){const show=pic||'u:'+(PHOTOS.find(p=>p.a===$('gL').value)||PHOTOS[0]).id,A=$('gA');A.dataset.t=toneOf(show);A.dataset.s=stNow();$('gC').textContent=$('gT').value||'';
 if($('gI').dataset.p!==show){$('gI').dataset.p=show;$('gI').style.visibility='';if(show.startsWith('u:'))$('gI').src=src(show.slice(2),960);else St.getImg(show.slice(2)).then(d=>{if($('gI').dataset.p===show)$('gI').src=d})}
 $('gP').querySelectorAll('[data-u]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.u===pic))}
function strip(){const a=$('gL').value,L=[...PHOTOS.filter(p=>p.a===a),...PHOTOS.filter(p=>p.a!==a)].map(p=>['u:'+p.id,p.alt]);if(pic.startsWith('h:'))L.unshift([pic,'Ảnh của bạn']);
 $('gP').innerHTML=`<label>Ảnh của bạn<input type="file" accept="image/*" id="gF" aria-label="Chọn ảnh của bạn"></label>`+L.map(([u,t])=>`<button type="button" class="anh" data-s="done" data-u="${u}" aria-label="${esc(t)}" aria-pressed="false">${img(u,160)}</button>`).join('');fillImgs($('gP'));$('gP').scrollLeft=0;
 $('gF').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;$('gE').textContent='';try{pic=await St.putImg(await shrink(f));strip();view()}catch(err){$('gE').textContent='Không đọc được ảnh này, thử ảnh khác nhé.'}}}
function openGoal(id,pre={}){cur=id;const g=id?S.goals[id]:null;pic=g?g.pic:pre.pic||'';$('gH').textContent=g?'Mục tiêu của bạn':'Mục tiêu mới';$('gT').value=g?.title||'';$('gN').value=g?.note||'';$('gL').value=g?.area||pre.area||'career';$('gM').value=g?.month||0;
 document.querySelector(`[name=st][value=${g?.status||'todo'}]`).checked=true;$('gD').hidden=!g;$('gE').textContent='';strip();view();$('gd').showModal();$('gd').scrollTop=0;if(!g&&matchMedia('(hover:hover)').matches)$('gT').focus();else $('gX').focus()}
$('gP').addEventListener('click',e=>{const b=e.target.closest('[data-u]');if(b){pic=pic===b.dataset.u?'':b.dataset.u;view()}});
$('gS').addEventListener('change',view);$('gT').addEventListener('input',view);$('gL').addEventListener('change',()=>{strip();view()});$('gX').onclick=()=>$('gd').close();
$('gf').addEventListener('submit',async e=>{e.preventDefault();const title=$('gT').value.trim();if(!title){$('gE').textContent='Bạn chưa viết mục tiêu.';$('gT').focus();return}
 const old=cur&&S.goals[cur],st=stNow(),v={title,note:$('gN').value.trim(),area:$('gL').value,month:+$('gM').value,status:st,pic,c:old?.c||Date.now()};$('gd').close();
 await set('goals',cur||uid('g'),v);if(st==='done'&&old?.status!=='done')toast('Đã đạt “'+title+'”. Tấm ảnh đã sáng màu thật.')});
$('gD').onclick=async()=>{const b=S,t=S.goals[cur]?.title;$('gd').close();await drop('goals',cur);undoable('Đã xoá “'+t+'”.',b)};
$('moi').onclick=()=>{if(ready)openGoal(null)};

/* ---------- manifest ---------- */
const cleanM=s=>s.normalize('NFC').replace(/\s+/g,' ').trim().replace(/^[-–•*]+\s*/,'').replace(/^t[ôo]i\s+l[àa](?=[\s:.…]|$)[\s:.…]*/iu,'');
const grow=t=>{if(!t?.offsetParent)return;t.style.height='auto';t.style.height=t.scrollHeight+'px'},enter=e=>e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&e.keyCode!==229;
const size=t=>t.length<34?42:t.length<64?36:t.length<120?29:23,BACK=['b','anh','','g','anh2'],MP=['1780203938321-8d4869e0358f','1694347211886-03c47ce89c73','1627244714766-94dab62ed964','1766514855618-5221f47c0241','1532714502214-581d998d4c64','1783490244502-cd5f236e3780'];
let maniKey='';
function manifest(){const L=Object.entries(S.mani).sort((a,b)=>a[0]<b[0]?-1:1),key=text(L);if(key===maniKey)return;maniKey=key;const draft=$('mNew')?.value||'',foc=document.activeElement===$('mNew');
 $('mani').innerHTML=`<div class="to moi giay"><span class="tay" aria-hidden="true">Tôi là</span><textarea id="mNew" rows="1" maxlength="2000" enterkeyhint="done" aria-label="Viết tiếp câu: Tôi là" placeholder="editor có thu nhập 2.000$/tháng"></textarea><button type="button" class="btn" id="mAdd">Dán lên tường</button></div>`+
 L.map(([id,m],i)=>{const k=BACK[i%BACK.length],ph=k.startsWith('anh'),n=Math.floor(i/BACK.length)*2+(k==='anh2'?1:0),p=MP[n%MP.length];return`<article class="to ${ph?'':k}" data-m="${esc(id)}">${ph?`<div class="anh" data-t="${toneOf('u:'+p)}">${img('u:'+p,800)}</div>`:''}<button type="button" class="goc" data-x aria-label="Gỡ câu: Tôi là ${esc(m.text)}">✕</button><span class="tay" aria-hidden="true">Tôi là</span><button type="button" class="cau" style="--c:${size(m.text)}px" aria-label="Sửa câu: Tôi là ${esc(m.text)}">${esc(m.text)}</button></article>`}).join('');
 const T=$('mNew');T.value=draft;T.oninput=()=>grow(T);T.onkeydown=e=>{if(enter(e)){e.preventDefault();add()}};$('mAdd').onclick=add;grow(T);if(foc)T.focus()}
async function add(){if(!ready)return;const L=$('mNew').value.split(/\n+/).map(cleanM).filter(Boolean);$('mNew').value='';if(!L.length){$('mNew').focus();return}
 await edit((n,t)=>L.forEach((x,i)=>{n.mani['m'+t.toString(36)+String(i).padStart(2,'0')+Math.random().toString(36).slice(2,5)]={text:x,u:t}}));$('mNew').focus()}
$('mani').addEventListener('click',async e=>{const c=e.target.closest('[data-m]');if(!c||!ready)return;const id=c.dataset.m;
 if(e.target.closest('[data-x]')){const b=S;await drop('mani',id);undoable('Đã gỡ một câu manifest.',b);return}
 const q=e.target.closest('.cau');if(!q)return;const t=document.createElement('textarea');t.maxLength=2000;t.value=S.mani[id].text;t.enterKeyHint='done';t.setAttribute('aria-label','Sửa câu: Tôi là');t.style.fontSize=q.style.getPropertyValue('--c');q.replaceWith(t);grow(t);t.focus();t.setSelectionRange(t.value.length,t.value.length);let over=false;
 const end=async ok=>{if(over)return;over=true;const v=cleanM(t.value);maniKey='';if(ok&&v&&v!==S.mani[id]?.text)await set('mani',id,{text:v});else manifest()};
 t.oninput=()=>grow(t);t.onblur=()=>end(true);t.onkeydown=x=>{if(enter(x)){x.preventDefault();end(true)}else if(x.key==='Escape')end(false)}});

/* ---------- nhật ký ---------- */
let day=today(),lastT=day,dTm=null,listKey='';
const full=k=>{const d=St.toDate(k);return DOW[d.getDay()].replace(' ','\u00a0')+', '+d.getDate()+'\u00a0tháng\u00a0'+(d.getMonth()+1)+(d.getFullYear()===new Date().getFullYear()?'':', '+d.getFullYear())},cap=s=>s[0].toUpperCase()+s.slice(1);
const entry=()=>({t:'',m:null,pic:'',...S.diary[day]});
/* chữ đang gõ được đưa vào S ngay, ghi xuống máy sau 0,4 giây */
function write(part,now){const old=entry();if(part.t!==undefined&&old.t.length>30&&part.t.length<old.t.length/2)St.snapshot('Trước khi xoá chữ',S);const e={...old,...part},n=structuredClone(S),t=Date.now();if(e.t.trim()||e.m!==null||e.pic){n.diary[day]={...e,u:t};delete n.del['d:'+day]}else{delete n.diary[day];n.del['d:'+day]=t}S=n;$('dS').textContent='Đang lưu…';clearTimeout(dTm);dTm=setTimeout(flush,now?0:400)}
async function flush(){if(dTm===null)return;clearTimeout(dTm);dTm=null;try{const r=await St.commit(S);S=St.merge(S,r);if(dTm===null){const d=new Date;$('dS').textContent='Đã lưu lúc '+pad(d.getHours())+':'+pad(d.getMinutes())+'.'}later()}catch(e){$('dS').textContent='Chưa lưu được. Hãy chép lại phần vừa viết.'}}
function openDay(k,quiet){flush();const T=today();day=k>T?T:k;lastT=T;$('dH').textContent=day===T?'Hôm nay, '+full(day):day===addDay(T,-1)?'Hôm qua, '+full(day):cap(full(day));$('dPick').value=day;$('dPick').max=T;$('dNext').disabled=day===T;if(!quiet)$('dS').textContent='Viết đến đâu tự lưu đến đó.';diary()}
function diary(){const e=entry();if($('dT').value!==e.t)$('dT').value=e.t;grow($('dT'));
 $('dM').innerHTML=MOODS.map((m,i)=>`<button type="button" data-m="${i}" aria-pressed="${e.m===i}"><svg viewBox="0 0 100 48" preserveAspectRatio="none" aria-hidden="true"><path vector-effect="non-scaling-stroke" d="M62 5C28 0 5 11 5 25s24 19 50 18 41-9 40-20S72 4 36 8"/></svg>${m}</button>`).join('');
 const A=$('dA'),K=A.querySelector('.khung');A.classList.toggle('co',!!e.pic);K.innerHTML=e.pic?img(e.pic,700):'<span class="tay">Dán một tấm ảnh của ngày này</span>';fillImgs(K);$('dAc').textContent=e.pic?St.toDate(day).getDate()+' tháng '+(St.toDate(day).getMonth()+1):'';$('dX').hidden=!e.pic;older()}
function older(){const all=Object.keys(S.diary).filter(k=>k!==day).sort().reverse(),q=$('dQ').value.trim().toLowerCase();$('dQ').hidden=all.length<5&&!q;$('cu').hidden=!all.length;
 const ks=q?all.filter(k=>(S.diary[k].t+' '+full(k).replace(/\u00a0/g,' ')).toLowerCase().includes(q)):all,key=text([ks,ks.map(k=>S.diary[k].u)]);if(key===listKey)return;listKey=key;
 $('dL').innerHTML=ks.map(k=>{const e=S.diary[k],d=St.toDate(k);return`<button type="button" class="la giay bang" data-day="${k}" style="--r:${tilt(k,2).toFixed(1)}deg">${e.pic?img(e.pic,500):''}<b>${d.getDate()} tháng ${d.getMonth()+1}</b><i>${cap(DOW[d.getDay()])}${e.m!==null?', '+MOODS[e.m].toLowerCase():''}</i>${e.t.trim()?`<span>${esc(e.t.trim())}</span>`:''}</button>`}).join('')||'<p>Không có ngày nào khớp.</p>';fillImgs($('dL'))}
$('dT').addEventListener('input',e=>{grow(e.target);write({t:e.target.value})});$('dT').addEventListener('blur',flush);
$('dM').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b||!ready)return;const m=+b.dataset.m;write({m:entry().m===m?null:m},true);diary();$('dM').children[m].focus()});
$('dF').addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(!f||!ready)return;try{const p=await St.putImg(await shrink(f));write({pic:p},true);diary()}catch(x){toast('Không đọc được ảnh này, thử ảnh khác nhé.')}});
$('dX').onclick=()=>{const b=S;write({pic:''},true);diary();undoable('Đã gỡ ảnh.',b)};
$('dPrev').onclick=()=>openDay(addDay(day,-1));$('dNext').onclick=()=>openDay(addDay(day,1));$('dPick').addEventListener('change',e=>{if(St.isDay(e.target.value))openDay(e.target.value)});
$('dQ').addEventListener('input',older);$('dL').addEventListener('click',e=>{const b=e.target.closest('[data-day]');if(b){openDay(b.dataset.day);scrollTo({top:0})}});

/* ---------- tiến độ ---------- */
function progress(){const G=goals(),n=G.filter(g=>g.status==='done').length;
 $('tH').textContent=!G.length?'Chưa có mục tiêu nào trên bảng.':n===G.length?`Đã đạt cả ${n} mục tiêu của năm 2027.`:n?`Đã đạt ${n} trên ${G.length} mục tiêu.`:`${G.length} mục tiêu đang chờ được thắp sáng.`;
 $('tP').textContent=G.length?'Đánh dấu một mục tiêu là tấm ảnh của nó trên bảng sáng lên màu thật.':'Sang mục Bảng, bấm vào một tấm ảnh để viết mục tiêu đầu tiên.';
 $('ds').innerHTML=St.AREAS.map(a=>{const L=G.filter(g=>g.area===a.id);if(!L.length)return'';return`<section class="tam giay dan0 bang" style="--r:${tilt(a.id,1.3).toFixed(1)}deg"><h3 class="tay">${a.name}<small>${L.filter(g=>g.status==='done').length}/${L.length}</small></h3><ul>${L.map(g=>`<li class="${g.status==='done'?'xong':''}"><button type="button" class="hop" data-k="${esc(g.id)}" aria-pressed="${g.status==='done'}" aria-label="Đã đạt: ${esc(g.title)}"><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4.500 5.200c6-.7 13-.5 19-.2.400 6 .3 12-.2 18.400-6 .5-12.600.4-18.600 0-.5-6-.6-12-.2-18.200z"/><path class="v" d="M6 14.500c2.500 2 4.300 4.500 5.600 7C14.500 14 19 7.500 26 2"/></svg></button><button type="button" class="ten" data-g="${esc(g.id)}"><mark>${esc(g.title)}</mark></button></li>`).join('')}</ul></section>`}).join('')}
$('ds').addEventListener('click',async e=>{const k=e.target.closest('[data-k]'),g=e.target.closest('[data-g]');if(g)return openGoal(g.dataset.g);if(!k||!ready)return;const id=k.dataset.k,v=S.goals[id],b=S,on=v.status!=='done';await set('goals',id,{...v,status:on?'done':'doing'});document.querySelector(`[data-k="${CSS.escape(id)}"]`)?.focus();if(on)undoable('Đã đạt “'+v.title+'”.',b)});

/* ---------- sao lưu ---------- */
function status(){const c=Cloud.info(),n=St.count(S),has=n.goals+n.mani+n.diary>0;
 const line=c.on?(c.err?`<b>Sao lưu lên mạng đang dừng.</b> ${esc(c.err)}`:c.at?`Đã sao lưu lên mạng: ${when(c.at)}.`:'Đang sao lưu lên mạng lần đầu…'):has?'Dữ liệu mới chỉ nằm trên máy này. <button type="button" class="lnk">Bật sao lưu lên mạng</button>':'Dữ liệu lưu trên máy này.';if($('tt').dataset.h!==line){$('tt').dataset.h=line;$('tt').innerHTML=line}
 $('s2').textContent=c.on?(c.err||(c.at?`Đang bật. Mỗi lần bạn sửa là tự gửi lên. Lần gần nhất: ${when(c.at)}.`:'Đang bật, đang gửi bản đầu tiên…')):'Chưa bật. Nếu mất máy hoặc xoá dữ liệu trình duyệt, chỉ lớp này cứu được.';
 $('sI').innerHTML=c.on&&!c.err?'<path d="M4 14l6 6L22 6"/>':'<circle class="tat" cx="13" cy="13" r="9"/>';$('cS').hidden=c.on&&!/Mã/.test(c.err);$('cN').hidden=$('cT').hidden=!c.on}
async function lists(){const L=await St.snapshots();$('s1').textContent=`Tự lưu khi bạn viết, và giữ lại ${L.length||'các'} bản chụp theo thời gian để quay lại khi lỡ xoá.`;let R=[];
 const row=(x,w)=>{const n=x.state&&St.count(x.state);return`<li><span>${when(x.at)}<small>${w}${n?`: ${n.goals} mục tiêu, ${n.mani} câu manifest, ${n.diary} ngày nhật ký`:''}</small></span><button type="button" class="lnk" data-${x.state?'s':'c'}="${x.key}">Lấy lại</button></li>`};
 const show=()=>{$('bans').innerHTML=[...L.map(x=>[x,'Trên máy này']),...R.map(x=>[x,'Trên mạng'])].sort((a,b)=>b[0].at-a[0].at).map(([x,w])=>row(x,w)).join('')||'<li>Chưa có bản nào. Viết gì đó rồi quay lại đây.</li>'};show();
 if(Cloud.info().on)try{R=await Cloud.versions();show()}catch(e){}}
function openSafe(){status();$('sE').textContent='';$('cE').textContent='';lists();$('sd').showModal();$('sd').scrollTop=0}
$('mo').onclick=openSafe;$('tt').onclick=e=>{if(e.target.closest('button'))openSafe()};$('sX').onclick=()=>$('sd').close();$('cN').onclick=async()=>{$('cN').disabled=true;await push();$('cN').disabled=false;lists()};
$('cT').onclick=()=>{Cloud.disconnect();status();lists();$('sE').textContent='Đã tắt trên máy này. Các bản trên GitHub vẫn còn.'};
$('cF').addEventListener('submit',async e=>{e.preventDefault();const k=$('cK').value.trim();if(!k){$('cE').textContent='Bạn chưa dán mã.';return}$('cG').disabled=true;$('cG').textContent='Đang kiểm tra…';$('cE').textContent='';
 try{await Cloud.connect(k);$('cK').value='';status();await push();const c=Cloud.info();if(c.err)$('cE').textContent=c.err;lists()}catch(x){$('cE').textContent=x.message}$('cG').disabled=false;$('cG').textContent='Bật sao lưu'});
async function back(ver,name){const b=S;await St.snapshot('Trước khi khôi phục',S);const n=St.bringBack(S,ver);if(St.same(n,S)){$('sE').textContent='Bản này không có gì khác với hiện tại.';return}await keep(n);$('sd').close();undoable('Đã lấy lại '+name+'.',b)}
$('bans').addEventListener('click',async e=>{const s=e.target.closest('[data-s]'),c=e.target.closest('[data-c]');if(!s&&!c)return;(s||c).disabled=true;try{if(s){const x=(await St.snapshots()).find(v=>v.key===s.dataset.s);await back(x.state,'bản '+when(x.at).toLowerCase())}else await back(await Cloud.version(c.dataset.c),'bản trên mạng')}catch(x){$('sE').textContent=x.message}(s||c).disabled=false});
$('bk').onclick=async()=>{const u=URL.createObjectURL(new Blob([await St.toFile(S)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='vision-board-2027-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),4000)};
$('rs').addEventListener('change',async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;let v;try{v=await St.fromFile(await f.text())}catch(x){$('sE').textContent='File này không phải bản sao lưu của Vision board.';return}await back(v,'dữ liệu từ file')});

/* ---------- chung ---------- */
let tT;function toast(m,fn){$('tM').textContent=m;$('tU').hidden=!fn;$('toast').classList.add('on');clearTimeout(tT);const off=()=>$('toast').classList.remove('on');$('tU').onclick=()=>{off();fn?.()};tT=setTimeout(off,fn?8000:3600)}
const PANES=[...document.querySelectorAll('[data-pane]')],now=()=>PANES.find(p=>!p.hidden)?.dataset.pane;
function draw(){const p=now();if(p==='muc-tieu')board();if(p==='manifest')manifest();if(p==='nhat-ky')diary();if(p==='tien-do')progress();status()}
function show(){const h=location.hash.slice(1),c=PANES.some(p=>p.dataset.pane===h)?h:'muc-tieu';flush();PANES.forEach(p=>{p.hidden=p.dataset.pane!==c});$('the').querySelectorAll('a').forEach(a=>a.hash==='#'+c?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));$('moi').hidden=c!=='muc-tieu'&&c!=='tien-do';scrollTo(0,0);draw();if(c==='manifest')grow($('mNew'))}
addEventListener('hashchange',show);let rT;addEventListener('resize',()=>{clearTimeout(rT);rT=setTimeout(()=>{if(now()==='muc-tieu')board();grow($('dT'));grow($('mNew'))},120)});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&d.id==='sd'){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
document.addEventListener('visibilitychange',async()=>{if(!ready)return;if(document.hidden){await flush();if(cloudT)push();return}
 try{S=St.merge(S,await St.commit(S))}catch(e){}if(dTm===null)openDay(day===lastT?today():day,true);draw();if(Cloud.info().on)push()});
addEventListener('pagehide',flush);addEventListener('online',()=>later(500));
(async()=>{show();S=await St.load();ready=true;$('dT').readOnly=false;laid='';maniKey='';openDay(today());draw();document.fonts?.ready.then(()=>{grow($('dT'));grow($('mNew'))});try{navigator.storage?.persist?.()}catch(e){}if(Cloud.info().on)push()})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
