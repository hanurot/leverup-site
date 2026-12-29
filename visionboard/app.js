import * as St from './store.js?v=9';
import * as Cloud from './cloud.js?v=9';
import {PHOTOS,HERO,src} from './photos.js?v=9';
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
/* dải chọn ảnh dùng chung cho mục tiêu và manifest */
const ownPics=()=>[...new Set([...Object.values(S.goals),...Object.values(S.mani),...Object.values(S.diary)].map(x=>x.pic).filter(p=>p.startsWith('h:')))];
function picker(P,o){const a=o.area?.(),L=[...PHOTOS.filter(p=>p.a===a),...PHOTOS.filter(p=>p.a!==a)].map(p=>['u:'+p.id,p.alt]),mine=ownPics(),c=o.get();if(c.startsWith('h:'))mine.unshift(c);
 P.innerHTML=`<label>Tải ảnh lên<input type="file" accept="image/*" aria-label="Tải ảnh của bạn lên"></label>`+[...[...new Set(mine)].map(p=>[p,'Ảnh của bạn']),...L].map(([u,t])=>`<button type="button" class="anh" data-s="done" data-u="${u}" aria-label="${esc(t)}" aria-pressed="${u===c}">${img(u,160)}</button>`).join('');fillImgs(P);P.scrollLeft=0;
 P.querySelector('input').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;o.err('');try{o.set(await St.putImg(await shrink(f)));picker(P,o)}catch(x){o.err('Không đọc được ảnh này, thử ảnh khác nhé.')}};
 P.onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;o.set(o.get()===b.dataset.u?'':b.dataset.u);P.querySelectorAll('[data-u]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.u===o.get()))}}
function shrink(file,max=1100,q=.82){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image;i.onload=()=>{const s=Math.min(1,max/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.round(i.width*s);c.height=Math.round(i.height*s);c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',q))};i.onerror=()=>{URL.revokeObjectURL(u);no()};i.src=u})}

/* ---------- bảng: xếp ảnh kín khung như cắt dán ---------- */
const goals=()=>Object.entries(S.goals).map(([id,g])=>({id,...g})).sort((a,b)=>a.c-b.c||(a.id<b.id?-1:1));
let laid='';
function board(){const W=$('bang').clientWidth;if(!W)return;
 const C=W<600?4:W<1000?6:W<1560?8:10,cw=W/C,rh=Math.round(cw*(C===4?1.02:.94)),rows=Math.ceil(innerHeight/rh),G=goals();
 const M=tams(),heroPic=S.hero.pic||'u:'+HERO;
 const key=text([W,C===4?0:rows,G,M,heroPic,ready]);if(key===laid)return;laid=key;
 const used=new Set,cell=(x,y)=>x+','+y,free=(x,y,w,h)=>{if(x+w>C)return false;for(let i=0;i<w;i++)for(let j=0;j<h;j++)if(used.has(cell(x+i,y+j)))return false;return true};
 const take=(x,y,w,h)=>{for(let i=0;i<w;i++)for(let j=0;j<h;j++)used.add(cell(x+i,y+j))},T=[];
 /* khung 2027 cao đủ chứa chữ và các nút, máy nhỏ thì thêm một hàng */
 const tw=4,th=Math.max(3,Math.ceil((206+(G.length||M.length||!ready?0:50)+(S.hero.pic&&4*cw<430?52:0))/rh)),tx=Math.floor((C-tw)/2),ty=C===4?2:1;take(tx,ty,tw,th);
 const want=C===4?[[2,2],[2,2],[2,3],[2,3],[4,3],[2,2]]:[[2,2],[2,3],[2,2],[2,3],[3,2]];let H=ty+th;
 [...G.map(g=>({g})),...M.map(m=>({m}))].forEach((it,i)=>{for(const[w,h]of[want[i%want.length],[2,2]]){let hit=null;for(let y=0;y<200&&!hit;y++)for(let x=0;x<=C-w;x++)if(free(x,y,w,h)){hit=[x,y];break}
   const[x,y]=hit;if(y>H&&w!==2)continue;take(x,y,w,h);T.push({...it,x,y,w,h});H=Math.max(H,y+h);break}});
 H=Math.max(H,rows,C===4?11:5);
 const own=new Set([...G.map(g=>g.pic),...M.map(picOf)]),pool=PHOTOS.filter(p=>!own.has('u:'+p.id)),fit=C===4?[[2,2],[2,3],[2,1],[1,2],[1,1]]:[[2,2],[2,3],[1,2],[2,2],[2,1],[1,1]];let n=0;
 /* mục tiêu không có ảnh riêng: mượn ảnh cùng lĩnh vực, chữ nằm trên giấy note */
 const borrow=a=>{let i=pool.findIndex(p=>p.a===a);if(i<0)i=0;return pool.length?pool.splice(i,1)[0]:PHOTOS[n++%PHOTOS.length]};
 for(const t of T)if(t.g&&!t.g.pic)t.p=borrow(t.g.area);
 for(let y=0;y<H;y++)for(let x=0;x<C;x++){if(used.has(cell(x,y)))continue;const s=(x*3+y*5+n)%2,L=[...fit.slice(s),...fit];
  const[w,h]=L.find(([w,h])=>y+h<=H&&free(x,y,w,h));take(x,y,w,h);const p=pool.length?pool.shift():PHOTOS[(n*7)%PHOTOS.length];n++;T.push({p,x,y,w,h})}
 T.sort((a,b)=>a.y-b.y||a.x-b.x);
 const at=t=>`grid-area:${t.y+1}/${t.x+1}/span ${t.h}/span ${t.w}`,px=t=>Math.min(1200,Math.ceil(Math.max(t.w*cw,t.h*rh*.75)*Math.min(2,devicePixelRatio||1)/320)*320);
 const word=document.activeElement===$('word')?$('word').value:null;
 $('bang').style.gridTemplateColumns=`repeat(${C},minmax(0,1fr))`;$('bang').style.gridAutoRows=rh+'px';
 const hero=`<div class="o anh" id="ten" data-t="b" style="${at({x:tx,y:ty,w:tw,h:th})}">${img(heroPic,1280)}<h1>2027</h1><input id="word" maxlength="80" aria-label="Câu chủ đề của năm 2027" placeholder="Viết câu chủ đề của năm" autocomplete="off">${G.length||M.length||!ready?'':'<p>Bấm vào tấm ảnh nào là viết lời manifest lên tấm đó.</p>'}<div class="nut"><label>Tải ảnh lên bảng<input type="file" accept="image/*" multiple id="bF"></label><label>Đổi ảnh nền<input type="file" accept="image/*" id="hF"></label>${S.hero.pic?'<button type="button" id="hX">Về ảnh Sài Gòn</button>':''}</div></div>`;
 let done=false,h='';for(const t of T){if(!done&&(t.y>ty||(t.y===ty&&t.x>tx))){h+=hero;done=true}
  if(t.g){const g=t.g,p=g.pic||'u:'+t.p.id,sub=[g.month?St.HAN[g.month]:'',g.status==='todo'?'':STT[g.status].toLowerCase()].filter(Boolean).join(', ');
   h+=`<button type="button" class="o anh" data-g="${esc(g.id)}" data-t="${toneOf(p)}" data-s="${g.status}" style="${at(t)}" aria-label="${esc(g.title)}, ${STT[g.status].toLowerCase()}">${img(p,px(t))}${g.pic?`<span class="cap tay">${esc(g.title)}${sub?`<small>${sub}</small>`:''}</span>`:`<span class="note giay bang tay" style="--r:${tilt(g.id).toFixed(1)}deg">${esc(g.title)}${sub?`<small>${sub}</small>`:''}</span>`}</button>`}
  else if(t.m){const m=t.m,p=picOf(m),w=loi(m).trim(),b=m.more.trim();
   h+=`<button type="button" class="o anh" data-m="${esc(m.id)}" data-t="${toneOf(p)}" data-s="${m.pic.startsWith('h:')?'done':'doing'}" style="${at(t)}" aria-label="${esc(w||b||'Ảnh của bạn, bấm để viết lên')}">${img(p,px(t))}${w||b?`<span class="cap tay"><span class="cat">${esc(w||b)}</span></span>`:'<span class="them tay cho">Viết lên ảnh</span>'}</button>`}
  else h+=`<button type="button" class="o anh" data-p="${t.p.id}" data-t="${t.p.t}" style="${at(t)}" aria-label="Viết lên ảnh: ${esc(t.p.alt)}">${img('u:'+t.p.id,px(t))}<span class="them tay">Viết lên ảnh</span></button>`}
 if(!done)h+=hero;$('bang').innerHTML=h;const I=$('word');I.value=word??S.word.t;if(word!==null)I.focus();
 I.onchange=()=>{const t=I.value.trim();if(t!==S.word.t)edit((n,u)=>{n.word={t,u}})};I.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)I.blur()};
 $('bF').onchange=e=>addPhotos([...e.target.files]);$('hF').onchange=async e=>{const f=e.target.files?.[0];if(!f||!ready)return;try{const p=await St.putImg(await shrink(f,1600)),b=S;await edit((n,u)=>{n.hero={pic:p,u}});undoable('Đã đổi ảnh nền 2027.',b)}catch(x){toast('Không đọc được ảnh này, thử ảnh khác nhé.')}};
 if($('hX'))$('hX').onclick=()=>{const b=S;edit((n,u)=>{n.hero={pic:'',u}});undoable('Đã về ảnh Sài Gòn.',b)};fillImgs($('bang'))}
/* mỗi ảnh tải lên là một tấm manifest chờ viết */
async function addPhotos(L){if(!L.length||!ready)return;const b=S,P=[];let bad=0;for(const[i,f]of L.entries()){if(L.length>1)toast(`Đang thêm ảnh ${i+1} trên ${L.length}…`);try{P.push(await St.putImg(await shrink(f)))}catch(e){bad++}}
 const ids=P.map((_,i)=>'m'+Date.now().toString(36)+String(i).padStart(2,'0')+Math.random().toString(36).slice(2,5));
 if(P.length)await edit((n,t)=>P.forEach((p,i)=>{n.mani[ids[i]]={text:'',open:'',more:'',pic:p,u:t}}));
 const m=(P.length?`Đã thêm ${P.length} ảnh. Bấm vào ảnh để viết.`:'')+(bad?` ${bad} file không đọc được.`:'');P.length?undoable(m.trim(),b):toast(m.trim());
 if(P.length&&now()==='manifest')$('mani').querySelector(`[data-m="${ids[0]}"]`)?.scrollIntoView({block:'center',behavior:calm()})}
const text=St.text;
$('bang').addEventListener('click',e=>{const b=e.target.closest('[data-g],[data-p],[data-m]');if(!b||!ready)return;if(b.dataset.g)openGoal(b.dataset.g);else openTam(b.dataset.m||null,b.dataset.p&&'u:'+b.dataset.p)});

/* ---------- mục tiêu ---------- */
let cur=null,pic='',cho=0;
$('gL').innerHTML=St.AREAS.map(a=>`<option value="${a.id}">${a.name}</option>`).join('');
$('gM').innerHTML=St.HAN.map((m,i)=>`<option value="${i}">${m}</option>`).join('');
const stNow=()=>document.querySelector('[name=st]:checked')?.value||'todo';
function view(){const show=pic||'u:'+(PHOTOS.find(p=>p.a===$('gL').value)||PHOTOS[0]).id,A=$('gA');A.dataset.t=toneOf(show);A.dataset.s=stNow();$('gC').textContent=$('gT').value||'';
 if($('gI').dataset.p!==show){$('gI').dataset.p=show;$('gI').style.visibility='';if(show.startsWith('u:'))$('gI').src=src(show.slice(2),960);else St.getImg(show.slice(2)).then(d=>{if($('gI').dataset.p===show)$('gI').src=d})}}
const strip=()=>picker($('gP'),{area:()=>$('gL').value,get:()=>pic,set:p=>{pic=p;view()},err:t=>{$('gE').textContent=t}});
function openGoal(id,pre={}){cur=id;const g=id?S.goals[id]:null;pic=g?g.pic:pre.pic||'';$('gH').textContent=g?'Mục tiêu của bạn':'Mục tiêu mới';$('gT').value=g?.title||'';$('gN').value=g?.note||'';$('gL').value=g?.area||pre.area||'career';$('gM').value=g?.month||0;
 const O=St.chain(S).filter(x=>x.id!==id),ngan=t=>t.length>42?t.slice(0,40).trim()+'…':t;$('gVo').hidden=!O.length;
 $('gV').innerHTML=[...O,null].map((x,i)=>`<option value="${i}">${!x?'Lớn nhất, là đích cuối cùng':!i?'Nhỏ nhất, làm trước tiên':'Sau “'+esc(ngan(O[i-1].title))+'”'}</option>`).reverse().join('');cho=g?St.chain(S).findIndex(x=>x.id===id):pre.at??Math.max(0,O.length-1);$('gV').value=cho;
 document.querySelector(`[name=st][value=${g?.status||'todo'}]`).checked=true;$('gD').hidden=!g;$('gE').textContent='';strip();view();$('gd').showModal();$('gd').scrollTop=0;if(!g&&matchMedia('(hover:hover)').matches)$('gT').focus();else $('gX').focus()}
$('gS').addEventListener('change',view);$('gT').addEventListener('input',view);$('gL').addEventListener('change',()=>{strip();view()});$('gX').onclick=()=>$('gd').close();
$('gf').addEventListener('submit',async e=>{e.preventDefault();const title=$('gT').value.trim();if(!title){$('gE').textContent='Bạn chưa viết mục tiêu.';$('gT').focus();return}
 const old=cur&&S.goals[cur],st=stNow(),v={title,note:$('gN').value.trim(),area:$('gL').value,month:+$('gM').value,status:st,pic,c:old?.c||Date.now(),n:old?.n||0},k=+$('gV').value,id=cur||uid('g');$('gd').close();
 await edit((n,t)=>{n.goals[id]={...v,u:t};delete n.del['g:'+id];if(!old||k!==cho)St.place(n,id,k,t)});if(now()==='chuoi')toi(id);if(st==='done'&&old?.status!=='done')toast('Đã đạt “'+title+'”. Tấm ảnh đã sáng màu thật.')});
$('gD').onclick=async()=>{const b=S,t=S.goals[cur]?.title;$('gd').close();await drop('goals',cur);undoable('Đã xoá “'+t+'”.',b)};
$('moi').onclick=()=>{if(ready)openGoal(null)};

/* ---------- chuỗi mục tiêu: việc nhỏ nhất ở dưới, nối dần lên đích lớn nhất ở trên ---------- */
const TICK='<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4.500 5.200c6-.7 13-.5 19-.2.400 6 .3 12-.2 18.400-6 .5-12.600.4-18.600 0-.5-6-.6-12-.2-18.200z"/><path class="v" d="M6 14.500c2.500 2 4.300 4.500 5.600 7C14.500 14 19 7.500 26 2"/></svg>';
let veKey='',vua='';
const hanOf=g=>g.month?St.HAN[g.month]+(g.month<13?', 2027':''):'';
const toi=id=>$('ch').querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({block:'center',behavior:calm()});
/* đoạn dây nối việc dưới lên việc trên; việc dưới xong thì đoạn dây sáng */
const noi=(d,duoi,tren,sang,day,nut)=>`<div class="noi${sang?' sang':''}${sang&&vua===d?' vua':''}" data-d="${esc(d)}" style="--d:${day.toFixed(1)}px"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${duoi} 100C${duoi} 50 ${tren} 50 ${tren} 0"/>${sang?`<path class="s" d="M${duoi} 100C${duoi} 50 ${tren} 50 ${tren} 0"/>`:''}</svg>${nut}</div>`;
function chuoi(){const L=St.chain(S),N=L.length,hep=$('ch').clientWidth<700,key=text([L,hep,ready]);if(key===veKey)return;veKey=key;
 const big=L[N-1],B=L.slice(0,-1),xong=B.filter(g=>g.status==='done').length,nay=L.find(g=>g.status!=='done'),p=big?.pic||'u:'+(big?(PHOTOS.find(x=>x.a===big.area)||PHOTOS[0]).id:'1766514855618-5221f47c0241');
 const hoi=(q,ph,nut)=>`<form class="hoi1"><label for="cT0">${q}</label><div><input id="cT0" maxlength="120" autocomplete="off" placeholder="${ph}"><button class="btn">${nut}</button></div></form>`;
 let h=`<div class="dinh anh" data-t="${toneOf(p)}" data-s="${big?.status==='done'?'done':'doing'}"${big?` data-id="${esc(big.id)}"`:''}>${img(p,1280)}<div class="dn">`;
 if(!ready)h+='</div></div>';
 else if(!N)h+=hoi('Mục tiêu lớn nhất của bạn là gì?','Có studio dựng phim của riêng mình','Đặt làm đích')+'</div></div>'+noi('',50,50,false,5,'')+'<p class="dau0 tay">Đặt đích xong, bạn nối những việc nhỏ dẫn tới nó ở đây.</p>';
 else{const dong=!B.length?'':big.status==='done'?'Bạn đã tới đích.':xong===B.length?'Mọi việc phía trước đã xong, chỉ còn đích này.':`Đã xong ${xong} trên ${B.length} việc dẫn tới đây.`;
  h+=`<p>Mục tiêu lớn nhất</p><h2><button type="button" data-g="${esc(big.id)}">${esc(big.title)}</button></h2>${hanOf(big)||big.note?`<p class="gc">${esc([hanOf(big),big.note].filter(Boolean).join('. '))}</p>`:''}<div class="dk"><button type="button" class="btn${big.status==='done'?'':' phu'}" data-k="${esc(big.id)}" aria-pressed="${big.status==='done'}">${big.status==='done'?'Đã đạt':'Đánh dấu đã đạt'}</button><span>${dong}${nay&&nay!==big&&big.status!=='done'?` <button type="button" class="lnk" data-toi="${esc(nay.id)}">Tới việc cần làm bây giờ</button>`:''}</span></div></div></div>`;
  /* càng gần đích, tấm càng rộng, chữ và dây càng lớn */
  const t=i=>i/Math.max(1,B.length-1),w=i=>hep?70+22*t(i):36+22*t(i),l=i=>(B.length-1-i)%2?(hep?100-w(i):93-w(i)):(hep?0:7),g=i=>i===B.length?50:+(l(i)+w(i)/2).toFixed(2);
  const them=(k,chu,nhan,x)=>`<button type="button" class="cg${chu?' chu':''}" data-them="${k}" style="left:${x}%" aria-label="${esc(nhan)}">+${chu?` <span>${chu}</span>`:''}</button>`;
  h+='<div class="cot">';
  if(!B.length)h+=noi('',50,50,false,6,'')+`<div class="nac giay bang" style="--w:${hep?100:62}%;--l:${hep?0:19}%;--r:-.6deg">${hoi('Việc nhỏ nhất bạn làm được ngay để tiến tới đó?','Dựng xong 1 video mẫu','Nối vào chuỗi')}</div>`;
  else{for(let i=B.length-1;i>=0;i--){const s=B[i],cn=s===nay,ok=s.status==='done',ph=[hanOf(s),s.status==='doing'&&!cn?'Đang làm':''].filter(Boolean).join(', ');
    h+=noi(s.id,g(i),g(i+1),ok,4+5*t(i),them(i+1,N<4?'Thêm việc ở giữa':'',`Thêm việc vào giữa “${s.title}” và “${L[i+1].title}”`,(g(i)+g(i+1))/2));
    h+=`<article class="nac bang ${ok?'giay xong':cn?'giay nay':'cho'}" data-id="${esc(s.id)}" style="--w:${w(i).toFixed(1)}%;--l:${l(i).toFixed(1)}%;--f:${(29+(hep?11:19)*t(i)).toFixed(1)}px;--r:${tilt(s.id,.9).toFixed(1)}deg">${s.pic?`<div class="anh" data-t="${toneOf(s.pic)}" data-s="${s.status}">${img(s.pic,640)}</div>`:''}${cn?'<p class="nhan">Việc cần làm bây giờ</p>':''}<div class="hg"><button type="button" class="hop" data-k="${esc(s.id)}" aria-pressed="${ok}" aria-label="Đã xong: ${esc(s.title)}">${TICK}</button><button type="button" class="ten" data-g="${esc(s.id)}"><mark>${esc(s.title)}</mark></button><button type="button" class="keo" data-keo="${esc(s.id)}" aria-label="Đổi chỗ “${esc(s.title)}”: kéo, hoặc bấm phím mũi tên lên xuống"><svg viewBox="0 0 20 28" aria-hidden="true"><path d="M10 3v22M4.500 8.500 10 3l5.500 5.500M4.500 19.500 10 25l5.500-5.500"/></svg></button></div>${ph||s.note?`<p class="gc">${ph?`<b>${esc(ph)}</b> `:''}${esc(s.note)}</p>`:''}</article>`}
   h+=noi('',50,g(0),true,4,them(0,'Thêm việc nhỏ hơn, làm trước','Thêm việc nhỏ hơn vào đầu chuỗi',50))}
  h+='</div>'}
 vua='';$('ch').innerHTML=h;fillImgs($('ch'))}
$('ch').addEventListener('submit',async e=>{e.preventDefault();const t=$('cT0').value.trim();if(!t||!ready){$('cT0').focus();return}const b=S,id=uid('g'),dau=!Object.keys(S.goals).length;
 await edit((n,u)=>{n.goals[id]={title:t,note:'',area:'career',month:0,status:'todo',pic:'',c:u,n:0,u};St.place(n,id,0,u)});undoable(dau?'Đã đặt đích.':'Đã nối việc đầu tiên vào chuỗi.',b);if(dau&&matchMedia('(hover:hover)').matches)$('cT0')?.focus()});
$('ch').addEventListener('click',async e=>{if(!ready)return;const q=s=>e.target.closest(s),g=q('[data-g]'),k=q('[data-k]'),m=q('[data-them]'),x=q('[data-toi]');
 if(g)return openGoal(g.dataset.g);if(m)return openGoal(null,{at:+m.dataset.them});if(x)return toi(x.dataset.toi);if(!k)return;
 const id=k.dataset.k,v=S.goals[id],b=S,on=v.status!=='done';vua=on?id:'';await set('goals',id,{...v,status:on?'done':'doing'});$('ch').querySelector(`[data-k="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
 if(on){const sau=St.chain(S).find(y=>y.status!=='done');undoable('Đã xong “'+v.title+'”.'+(sau?' Tiếp theo: '+sau.title:' Cả chuỗi đã xong.'),b)}});
async function doi(id,k){const b=S,L=St.chain(S),i=L.findIndex(g=>g.id===id);if(k<0||k>=L.length||k===i)return;await edit((n,t)=>St.place(n,id,k,t));undoable(k===L.length-1?'“'+L[i].title+'” giờ là mục tiêu lớn nhất.':'Đã đổi chỗ “'+L[i].title+'”.',b);($('ch').querySelector(`[data-keo="${CSS.escape(id)}"]`)||$('ch').querySelector('.dinh [data-g]')).focus({preventScroll:true});toi(id)}
$('ch').addEventListener('keydown',e=>{const h=e.target.closest('[data-keo]');if(!h||!/^Arrow(Up|Down)$/.test(e.key))return;e.preventDefault();doi(h.dataset.keo,St.chain(S).findIndex(g=>g.id===h.dataset.keo)+(e.key==='ArrowUp'?1:-1))});
/* kéo: vị trí mới là số tấm nằm dưới đầu ngón tay */
$('ch').addEventListener('pointerdown',e=>{const h=e.target.closest('[data-keo]');if(!h||!ready||e.button)return;e.preventDefault();h.focus({preventScroll:true});
 const id=h.dataset.keo,el=h.closest('.nac'),R=$('ch'),y0=e.clientY+scrollY,O=[...R.querySelectorAll('[data-id]')].filter(x=>x!==el),dau=St.chain(S).findIndex(g=>g.id===id);let y=e.clientY,k=dau,on=true;h.setPointerCapture(e.pointerId);el.classList.add('bay');
 const xem=()=>{el.style.translate=`0 ${y+scrollY-y0}px`;k=O.filter(x=>{const r=x.getBoundingClientRect();return(x.matches('.dinh')?r.bottom-40:r.top+r.height/2)>y}).length;R.querySelectorAll('.dich').forEach(x=>x.classList.remove('dich'));if(k===dau)return;
  const duoi=St.chain(S).filter(g=>g.id!==id)[k-1]?.id||'';(k===O.length?R.querySelector('.dinh'):R.querySelector(`.noi[data-d="${CSS.escape(duoi)}"]`))?.classList.add('dich')};
 const cuon=()=>{if(!on)return;const v=y<90?y-90:y>innerHeight-150?y-innerHeight+150:0;if(v){scrollBy(0,v/6);xem()}requestAnimationFrame(cuon)};requestAnimationFrame(cuon);
 const di=v=>{y=v.clientY;xem()},het=v=>{on=false;h.removeEventListener('pointermove',di);h.removeEventListener('pointerup',het);h.removeEventListener('pointercancel',het);el.classList.remove('bay');el.style.translate='';R.querySelectorAll('.dich').forEach(x=>x.classList.remove('dich'));if(v.type==='pointerup')doi(id,k)};
 h.addEventListener('pointermove',di);h.addEventListener('pointerup',het);h.addEventListener('pointercancel',het)});

/* ---------- manifest: mỗi tấm ảnh là một lời, viết thẳng lên ảnh (text) hoặc xuống dưới ảnh (more) ---------- */
const grow=t=>{if(!t?.offsetParent)return;t.style.height='auto';t.style.height=t.scrollHeight+'px'},calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
const NEN=['1627244714766-94dab62ed964','1780203938338-4b9f87d5a91b','1564078516393-cf04bd966897','1662589536685-9aa2333e24ad','1766514855618-5221f47c0241','1532714502214-581d998d4c64'];
/* ảnh có sẵn kèm câu gợi ý, viết vào là thành tấm của mình */
const GOI=[['1564078516393-cf04bd966897','Tôi có căn phòng, chiếc xe nào?'],['1627244714766-94dab62ed964','Tôi đang làm nghề ra sao?'],['1780203938338-4b9f87d5a91b','Tôi sống ở đâu, cùng với ai?'],['1662589536685-9aa2333e24ad','Tôi đã làm được điều gì?'],['1617085698366-21efd98b43e5','Tôi được ai tin tưởng giao việc?'],['1699811250840-ccdc93e869f0','Tôi là người thế nào với bạn bè?'],['1623428187969-5da2dcea5ebf','Tôi có sức khoẻ ra sao?'],['1565444007614-6b38c78224df','Tôi đang bay tới đâu?']];
const tams=()=>Object.entries(S.mani).map(([id,m])=>({id,...m})).sort((a,b)=>a.id<b.id?-1:1),loi=m=>(m.open?m.open+' ':'')+m.text,picOf=m=>m.pic||'u:'+NEN[seed(m.id)%NEN.length];
const co=t=>(t.length<24?54:t.length<52?45:t.length<110?36:29)+'px';
function tam(m,p,hint='Viết lên ảnh…',xong){const own=p.startsWith('h:');return`<article class="tm" data-m="${esc(m?.id||'')}" data-pic="${esc(p)}"><div class="anh" data-t="${toneOf(p)}" data-s="${own?'done':m?'doing':'todo'}">${img(p,own?1100:800)}<textarea class="tren" rows="1" maxlength="2000" aria-label="Viết lên ảnh" placeholder="${esc(hint)}"></textarea></div><textarea class="duoi" rows="1" maxlength="20000" aria-label="Viết dưới ảnh" placeholder="Viết dưới ảnh…"></textarea><div class="cong"><small class="luu" role="status"></small><label>Đổi ảnh<input type="file" accept="image/*" aria-label="Đổi ảnh của tấm này"></label><button type="button" data-x>Gỡ</button>${xong?'<button type="button" data-xong>Xong</button>':''}</div></article>`}
const look=el=>{const t=el.querySelector('.tren'),d=el.querySelector('.duoi');el.classList.toggle('c1',!!t.value.trim());el.classList.toggle('c2',!!d.value.trim());el.querySelector('[data-x]').hidden=!el.dataset.m;t.style.setProperty('--c',co(t.value||t.placeholder));grow(t);grow(d)};
function fill(el,m){const t=el.querySelector('.tren'),d=el.querySelector('.duoi'),a=m?loi(m):'',b=m?.more||'';if(t.value!==a)t.value=a;if(d.value!==b)d.value=b;look(el)}
const node=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
/* xếp tường ảnh: tấm nào đang có thì giữ nguyên chỗ, nên đang viết không bị nhảy */
let wall=[];
function manifest(){const W=$('mani');if(!ready||W.contains(document.activeElement)&&document.activeElement.tagName==='TEXTAREA')return;
 if(!$('mF')){W.innerHTML='<label class="themtam giay"><span class="tay">Thêm ảnh</span><span>Mỗi tấm ảnh là một lời manifest. Chạm vào ảnh để viết lên, hoặc viết ở phần giấy bên dưới. Viết đến đâu tự lưu đến đó.</span><input type="file" accept="image/*" multiple id="mF" aria-label="Thêm ảnh để viết manifest"></label>';$('mF').onchange=e=>{const L=[...e.target.files];e.target.value='';addPhotos(L)}}
 const M=new Map(tams().map(m=>[m.id,m])),cols=getComputedStyle(W).gridTemplateColumns.split(' ').length,used=new Set([...M.values()].map(picOf)),n0=M.size+(cols>1?1:0),all=cols===1?Math.max(4,n0+1):Math.max(cols*2,Math.ceil(n0/cols)*cols);
 const goi=GOI.filter(([p])=>!used.has('u:'+p)).slice(0,Math.max(0,all-n0)).map(([p])=>'u:'+p);
 wall=wall.filter(k=>M.has(k)||goi.includes(k));const at=wall.findIndex(k=>!M.has(k)),them=[...M.keys()].filter(k=>!wall.includes(k));wall.splice(at<0?wall.length:at,0,...them);wall.push(...goi.filter(k=>!wall.includes(k)));
 const old=new Map([...W.querySelectorAll('.tm')].map(el=>[el.dataset.m||el.dataset.pic,el]));let prev=W.firstElementChild;
 for(const k of wall){const m=M.get(k),p=m?picOf(m):k;let el=old.get(k);if(el&&el.dataset.pic!==p){el.remove();el=null}old.delete(k);
  if(!el){el=node(tam(m,p,m?undefined:GOI.find(g=>'u:'+g[0]===k)[1]));prev.after(el);fillImgs(el)}else if(prev.nextElementSibling!==el)prev.after(el);fill(el,m);prev=el}
 old.forEach(el=>el.remove())}
/* gõ tới đâu ghi tới đó; ảnh có sẵn chỉ thành tấm của mình khi đã có chữ */
function jot(el,part){const was=el.dataset.m,id=was||uid('m'),o=S.mani[id]||{text:'',open:'',more:'',pic:was?'':el.dataset.pic},e={...o,...part},t=Date.now(),n=structuredClone(S);
 for(const k of['text','more'])if(k in part&&o[k].length>30&&part[k].length<o[k].length/2)St.snapshot('Trước khi xoá chữ',S);
 if(e.text.trim()||e.more.trim()||e.pic.startsWith('h:')){n.mani[id]={...e,u:t};delete n.del['m:'+id]}else{delete n.mani[id];if(was)n.del['m:'+id]=t}
 if(!was){const i=wall.indexOf(el.dataset.pic);if(i>=0&&el.closest('#mani'))wall[i]=id;el.dataset.m=id}S=n;soon()}
function wire(R){
 R.addEventListener('input',e=>{const el=e.target.closest('.tm');if(!el||!ready||e.target.tagName!=='TEXTAREA')return;jot(el,e.target.className==='tren'?{text:e.target.value,open:''}:{more:e.target.value});look(el)});
 R.addEventListener('focusin',e=>act(e.target.closest('.tm')));
 R.addEventListener('focusout',e=>{if(e.target.tagName==='TEXTAREA')flush()});
 R.addEventListener('click',async e=>{const el=e.target.closest('.tm');if(!el||!ready)return;act(el);if(e.target.closest('[data-xong]')){$('vd').close();return}
  if(e.target.closest('[data-x]')){const id=el.dataset.m,b=S;if(!S.mani[id])return;if($('vd').open)$('vd').close();await drop('mani',id);undoable('Đã gỡ một tấm.',b);return}
  if(e.target.closest('.anh')&&e.target.tagName!=='TEXTAREA')el.querySelector('.tren').focus()});
 R.addEventListener('change',async e=>{const el=e.target.closest('.tm');if(!el||e.target.type!=='file')return;const f=e.target.files?.[0];e.target.value='';if(!f||!ready)return;const b=S;
  try{const p=await St.putImg(await shrink(f));jot(el,{pic:p});const m={id:el.dataset.m,...S.mani[el.dataset.m]},x=node(tam(m,p,undefined,R===$('vd')));el.replaceWith(x);fillImgs(x);fill(x,m);act(x);undoable('Đã đổi ảnh.',b)}catch(x){toast('Không đọc được ảnh này, thử ảnh khác nhé.')}});
 /* ảnh của mình giữ đúng dáng ngang hay dọc */
 R.addEventListener('load',e=>{const i=e.target,el=i.closest?.('.tm');if(i.tagName==='IMG'&&el?.dataset.pic.startsWith('h:'))i.parentElement.style.aspectRatio=Math.min(1.5,Math.max(.75,i.naturalWidth/i.naturalHeight))},true)}
const act=el=>{if(!el||el.classList.contains('dang'))return;document.querySelectorAll('.tm.dang').forEach(x=>x.classList.remove('dang'));el.classList.add('dang')};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.tm'))document.querySelectorAll('.tm.dang').forEach(x=>x.classList.remove('dang'))});
wire($('mani'));wire($('vd'));
/* bấm một tấm trên Bảng: mở lớn đúng tấm đó để viết */
function openTam(id,p){const m=id&&S.mani[id]?{id,...S.mani[id]}:null;p=m?picOf(m):p;const D=$('vd');D.innerHTML=tam(m,p,undefined,true);const el=D.firstElementChild;fillImgs(el);D.showModal();D.scrollTop=0;fill(el,m);act(el);if(!m||!(loi(m)+m.more).trim())el.querySelector('.tren').focus({preventScroll:true});else el.querySelector('[data-xong]').focus()}
$('vd').addEventListener('close',()=>{$('vd').innerHTML='';flush();draw()});
/* câu đang viết dở ở khung nhập của bản trước thành một tấm, không để mất */
async function draftOld(){try{const K='vb2027-nhap',d=JSON.parse(localStorage.getItem(K)||'null');if(!d)return;const t=String(d.t||'').trim(),more=String(d.m||'').trim(),p=/^(h:[0-9a-f]{24}|u:[\w-]{5,60})$/.test(d.p)?d.p:'';
 if(t||more||p.startsWith('h:'))await edit((n,u)=>{n.mani[uid('m')]={text:t,open:t&&St.OPENS.includes(d.o)?d.o:'',more,pic:p,u}});localStorage.removeItem(K)}catch(e){}}

/* ---------- nhật ký ---------- */
let day=today(),lastT=day,dTm=null,listKey='';
const full=k=>{const d=St.toDate(k);return DOW[d.getDay()].replace(' ','\u00a0')+', '+d.getDate()+'\u00a0tháng\u00a0'+(d.getMonth()+1)+(d.getFullYear()===new Date().getFullYear()?'':', '+d.getFullYear())},cap=s=>s[0].toUpperCase()+s.slice(1);
const entry=()=>({t:'',m:null,pic:'',...S.diary[day]});
/* chữ đang gõ được đưa vào S ngay, ghi xuống máy sau 0,4 giây */
function write(part,now){const old=entry();if(part.t!==undefined&&old.t.length>30&&part.t.length<old.t.length/2)St.snapshot('Trước khi xoá chữ',S);const e={...old,...part},n=structuredClone(S),t=Date.now();if(e.t.trim()||e.m!==null||e.pic){n.diary[day]={...e,u:t};delete n.del['d:'+day]}else{delete n.diary[day];n.del['d:'+day]=t}S=n;soon(now)}
const bao=t=>{$('dS').textContent=t;document.querySelectorAll('.luu').forEach(x=>{x.textContent=t.startsWith('Đã lưu')?'Đã lưu':t})};
function soon(now){bao('Đang lưu…');clearTimeout(dTm);dTm=setTimeout(flush,now?0:400)}
async function flush(){if(dTm===null)return;clearTimeout(dTm);dTm=null;try{const r=await St.commit(S);S=St.merge(S,r);if(dTm===null){const d=new Date;bao('Đã lưu lúc '+pad(d.getHours())+':'+pad(d.getMinutes())+'.')}later()}catch(e){bao('Chưa lưu được. Hãy chép lại phần vừa viết.')}}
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
 $('tH').textContent=!G.length?'Chưa có mục tiêu nào trên bảng.':n===G.length?`Đã đạt cả ${n} mục tiêu.`:n?`Đã đạt ${n} trên ${G.length} mục tiêu.`:`${G.length} mục tiêu đang chờ được thắp sáng.`;
 $('tP').textContent=G.length?'Đánh dấu một mục tiêu là tấm ảnh của nó trên bảng sáng lên màu thật.':'Mở mục Mục tiêu ở thanh dưới để viết cái đầu tiên.';
 $('ds').innerHTML=St.AREAS.map(a=>{const L=G.filter(g=>g.area===a.id);if(!L.length)return'';return`<section class="tam giay dan0 bang" style="--r:${tilt(a.id,1.3).toFixed(1)}deg"><h3 class="tay">${a.name}<small>${L.filter(g=>g.status==='done').length}/${L.length}</small></h3><ul>${L.map(g=>`<li class="${g.status==='done'?'xong':''}"><button type="button" class="hop" data-k="${esc(g.id)}" aria-pressed="${g.status==='done'}" aria-label="Đã đạt: ${esc(g.title)}">${TICK}</button><button type="button" class="ten" data-g="${esc(g.id)}"><mark>${esc(g.title)}</mark></button></li>`).join('')}</ul></section>`}).join('')}
$('ds').addEventListener('click',async e=>{const k=e.target.closest('[data-k]'),g=e.target.closest('[data-g]');if(g)return openGoal(g.dataset.g);if(!k||!ready)return;const id=k.dataset.k,v=S.goals[id],b=S,on=v.status!=='done';await set('goals',id,{...v,status:on?'done':'doing'});$('ds').querySelector(`[data-k="${CSS.escape(id)}"]`)?.focus();if(on)undoable('Đã đạt “'+v.title+'”.',b)});

/* ---------- sao lưu ---------- */
function status(){const c=Cloud.info(),n=St.count(S),has=n.goals+n.mani+n.diary>0;
 const line=c.on?(c.err?`<b>Sao lưu lên mạng đang dừng.</b> ${esc(c.err)}`:c.at?`Đã sao lưu lên mạng: ${when(c.at)}.`:'Đang sao lưu lên mạng lần đầu…'):has?'Dữ liệu mới chỉ nằm trên máy này. <button type="button" class="lnk">Bật sao lưu lên mạng</button>':'Dữ liệu lưu trên máy này.';if($('tt').dataset.h!==line){$('tt').dataset.h=line;$('tt').innerHTML=line}
 $('s2').textContent=c.on?(c.err||(c.at?`Đang bật. Mỗi lần bạn sửa là tự gửi lên. Lần gần nhất: ${when(c.at)}.`:'Đang bật, đang gửi bản đầu tiên…')):'Chưa bật. Nếu mất máy hoặc xoá dữ liệu trình duyệt, chỉ lớp này cứu được.';
 $('sI').innerHTML=c.on&&!c.err?'<path d="M4 14l6 6L22 6"/>':'<circle class="tat" cx="13" cy="13" r="9"/>';$('cS').hidden=c.on&&!/Mã/.test(c.err);$('cN').hidden=$('cT').hidden=!c.on}
async function lists(){const L=await St.snapshots();$('s1').textContent=`Tự lưu khi bạn viết, và giữ lại ${L.length||'các'} bản chụp theo thời gian để quay lại khi lỡ xoá.`;let R=[];
 const row=(x,w)=>{const n=x.state&&St.count(x.state);return`<li><span>${when(x.at)}<small>${w}${n?`: ${n.goals} mục tiêu, ${n.mani} tấm manifest, ${n.diary} ngày nhật ký`:''}</small></span><button type="button" class="lnk" data-${x.state?'s':'c'}="${x.key}">Lấy lại</button></li>`};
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
function draw(){const p=now();if(p==='muc-tieu')board();if(p==='chuoi')chuoi();if(p==='manifest')manifest();if(p==='nhat-ky')diary();if(p==='tien-do')progress();status()}
function show(){const h=location.hash.slice(1),c=PANES.some(p=>p.dataset.pane===h)?h:'muc-tieu';flush();wall=[];PANES.forEach(p=>{p.hidden=p.dataset.pane!==c});$('the').querySelectorAll('a').forEach(a=>a.hash==='#'+c?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));$('moi').hidden=c==='manifest'||c==='nhat-ky';scrollTo(0,0);draw()}
const regrow=()=>{grow($('dT'));document.querySelectorAll('.tm').forEach(look)};
addEventListener('hashchange',show);let rT;addEventListener('resize',()=>{clearTimeout(rT);rT=setTimeout(()=>{if(now()==='muc-tieu')board();if(now()==='chuoi')chuoi();if(now()==='manifest')manifest();regrow()},120)});
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d&&d.id==='sd'){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}}));
document.addEventListener('visibilitychange',async()=>{if(!ready)return;if(document.hidden){await flush();if(cloudT)push();return}
 try{S=St.merge(S,await St.commit(S))}catch(e){}if(dTm===null)openDay(day===lastT?today():day,true);draw();if(Cloud.info().on)push()});
addEventListener('pagehide',flush);addEventListener('online',()=>later(500));
(async()=>{show();S=await St.load();ready=true;$('dT').readOnly=false;laid='';openDay(today());draw();await draftOld();document.fonts?.ready.then(regrow);try{navigator.storage?.persist?.()}catch(e){}if(Cloud.info().on)push()})();
if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
