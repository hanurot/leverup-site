/* Nhật ký ảnh: ghi vào máy trước (IndexedDB), rồi tự sao lưu lên kho riêng tư (cloud.js). */
import * as Cloud from './cloud.js?v=1';
const $=i=>document.getElementById(i),txt=$('txt'),day=$('day'),feed=$('feed'),DRAFT='nhatky-nhap';
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const pad=n=>String(n).padStart(2,'0'),iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const DAYS=['Chủ nhật','Thứ hai','Thứ ba','Thứ tư','Thứ năm','Thứ sáu','Thứ bảy'];
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d');
const uid=()=>Date.now().toString(36)+[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(36).padStart(2,'0')).join('');

/* ---- kho trong máy ---- */
const idb=new Promise((ok,no)=>{const r=indexedDB.open('nhatky',1);r.onupgradeneeded=()=>{r.result.createObjectStore('e',{keyPath:'id'});r.result.createObjectStore('i')};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
idb.catch(()=>{});
const tx=(s,mode,f)=>idb.then(d=>new Promise((ok,no)=>{const t=d.transaction(s,mode),r=f(t.objectStore(s));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||Error('idb'))}));
const allRows=()=>tx('e','readonly',s=>s.getAll());
const putImg=async(k,b)=>{const buf=await b.arrayBuffer();return tx('i','readwrite',s=>{s.put({buf,type:b.type},k)})};
const localImg=async k=>{const r=await tx('i','readonly',s=>s.get(k));return r?new Blob([r.buf],{type:r.type}):null};
const dropImg=ks=>tx('i','readwrite',s=>{ks.forEach(k=>s.delete(k))});

let rows=[],ready=false,rev=0,files=[],busy=false,binView=false,shown=60,editing=null,trouble='';
const els=new Map(),urls=new Map();
const clean=e=>e&&typeof e.id==='string'?{id:e.id,s:String(e.s||''),p:(Array.isArray(e.p)?e.p:[]).filter(p=>/^[a-z0-9]+$/.test(p?.id)&&/^(jpg|png|webp|gif)$/.test(p.e)).map(p=>({id:p.id,e:p.e,w:+p.w||1,h:+p.h||1})),t:+e.t||0,h:!!e.h,out:!!e.out,m:+e.m||0,...(e.x?{x:true}:{})}:null;
async function save(...list){await tx('e','readwrite',s=>{list.forEach(e=>s.put(e))});rows=Cloud.merge(rows,list);rev++;draw();later(1200)}
const change=(r,o)=>{const c=rows.find(x=>x.id===r.id)||r;return save({...c,...o,m:Math.max(Date.now(),c.m+1)})};

/* ảnh: trong máy trước, không có thì lấy từ kho riêng tư */
function url(k,store){
 if(!urls.has(k))urls.set(k,(async()=>{let b=await localImg(k);if(!b){b=await Cloud.getImg(k);if(b&&store)putImg(k,b).catch(()=>{})}if(!b)throw Error('thiếu ảnh');return URL.createObjectURL(b)})().catch(e=>{urls.delete(k);throw e}));
 return urls.get(k)
}
const fill=(im,k,store)=>url(k,store).then(u=>{im.src=u;im.classList.remove('miss')},()=>{im.classList.add('miss');im.alt='Chưa tải được ảnh này'});
const eyes=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){eyes.unobserve(e.target);fill(e.target,e.target.dataset.k,true)}}),{rootMargin:'800px'});

/* ---- sao lưu ---- */
let soon=0;
const later=ms=>{if(!Cloud.info().on)return status();clearTimeout(soon);soon=setTimeout(push,ms);status()};
const L={list:()=>rows,rev:()=>rev,img:localImg,step:s=>{$('st').textContent=s+'…'},async apply(far){
 const now=new Map(rows.map(e=>[e.id,JSON.stringify(e)])),fresh=far.map(clean).filter(e=>e&&now.get(e.id)!==JSON.stringify(e));if(!fresh.length)return;
 await tx('e','readwrite',s=>{fresh.forEach(e=>s.put(e))});rows=Cloud.merge(rows,fresh);fresh.filter(e=>e.x).forEach(forget);draw()}};
const forget=e=>{const ks=e.p.flatMap(Cloud.names);ks.forEach(k=>urls.delete(k));if(ks.length)dropImg(ks).catch(()=>{})};
async function push(){clearTimeout(soon);soon=0;if(!Cloud.info().on||!ready)return status();$('st').textContent='Đang sao lưu…';
 try{await Cloud.sync(L);document.querySelectorAll('img.miss').forEach(im=>fill(im,im.dataset.k,true))}catch{soon=setTimeout(push,12e4)}status()}
function status(){
 const c=Cloud.info(),d=new Date(c.at);
 $('warn').hidden=c.on&&!c.err;$('warnT').textContent=c.on?'Chưa sao lưu được: '+c.err:'Bài ghi mới nằm trên máy này thôi. Bật sao lưu để không mất, và để mở được trên máy khác.';
 $('warnB').textContent=c.on?'Xem':'Bật sao lưu';
 $('st').textContent=!c.on?'Chưa bật sao lưu.':c.err?'Chưa sao lưu được.':c.at&&!soon?'Đã sao lưu lúc '+pad(d.getHours())+':'+pad(d.getMinutes())+(iso(d)===iso(new Date())?'':', '+d.getDate()+'/'+(d.getMonth()+1))+'.':'Đang chờ sao lưu…';
 $('setup').hidden=c.on;$('onT').hidden=!c.on
}

let tid;
function toast(s,undo){const t=$('toast'),b=t.lastElementChild;t.firstElementChild.textContent=s;b.hidden=!undo;b.onclick=()=>{t.hidden=true;undo()};t.hidden=false;clearTimeout(tid);tid=setTimeout(()=>t.hidden=true,undo?9000:4000)}
const why=e=>e?.code==='read'?e.message:e?.name==='QuotaExceededError'?'Máy hết chỗ chứa. Dọn bớt rồi thử lại.':'Chưa lưu được vào máy. Nếu đang mở ẩn danh, hãy mở ở cửa sổ thường.';

/* ---- ô viết ---- */
const when=v=>{if(!v||v===iso(new Date()))return{t:Date.now(),h:true};const[y,m,d]=v.split('-').map(Number);return{t:new Date(y,m-1,d,12).getTime(),h:false}};
function grow(){txt.style.height='auto';txt.style.height=Math.max(102,Math.ceil(txt.scrollHeight/34)*34)+'px'}
function can(){$('post').disabled=busy||!ready||!(txt.value.trim()||files.length)}
txt.oninput=()=>{grow();can();try{localStorage.setItem(DRAFT,txt.value)}catch{}};
function take(list){const a=[...list].filter(f=>f.type.startsWith('image/')||/\.(heic|heif)$/i.test(f.name));if(!a.length||busy)return;for(const f of a)files.push({f,u:URL.createObjectURL(f)});$('say').textContent='';pics()}
function pics(){$('pick').replaceChildren(...files.map(o=>{const x=el('button',{type:'button',ariaLabel:'Bỏ ảnh '+o.f.name},el('i',{textContent:'×'}));x.onclick=()=>{if(busy)return;URL.revokeObjectURL(o.u);files=files.filter(z=>z!==o);pics()};return el('div',{},el('img',{src:o.u,alt:o.f.name}),x)}));can()}
$('add').onclick=()=>$('file').click();
$('file').onchange=e=>{take(e.target.files);e.target.value=''};
addEventListener('paste',e=>{if(e.clipboardData?.files.length)take(e.clipboardData.files)});
addEventListener('dragover',e=>{e.preventDefault();$('box').classList.add('over')});
addEventListener('dragleave',e=>{if(!e.relatedTarget)$('box').classList.remove('over')});
addEventListener('drop',e=>{e.preventDefault();$('box').classList.remove('over');take(e.dataTransfer.files)});

async function prep(f){
 const bad=m=>Object.assign(Error(m),{code:'read'});let b;
 try{b=await createImageBitmap(f,{imageOrientation:'from-image'})}catch{throw bad('Không đọc được ảnh “'+f.name+'”. Nếu là ảnh HEIC của iPhone, đổi sang JPG rồi thêm lại.')}
 const W=b.width,H=b.height,to=(max,q)=>new Promise((ok,no)=>{const k=Math.min(1,max/Math.max(W,H)),c=el('canvas',{width:Math.max(1,Math.round(W*k)),height:Math.max(1,Math.round(H*k))}),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(b,0,0,c.width,c.height);c.toBlob(r=>r?ok(r):no(bad('Không xử lý được ảnh “'+f.name+'”.')),'image/jpeg',q)});
 const e={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif'}[f.type],same=e&&f.size<(e==='gif'?2e7:2e6);
 const out={full:same?f:await to(2560,.9),small:await to(1100,.82),e:same?e:'jpg',w:W,h:H};b.close?.();return out
}
$('box').onsubmit=async e=>{
 e.preventDefault();if(busy||!ready||!(txt.value.trim()||files.length))return;
 busy=true;can();const p=[],w=when(day.value),s=txt.value.trim().normalize('NFC');
 try{
  for(const[i,o]of files.entries()){$('say').textContent='Đang cất ảnh '+(i+1)+'/'+files.length+'…';const a=await prep(o.f),q={id:uid(),e:a.e,w:a.w,h:a.h},[n1,n2]=Cloud.names(q);p.push(q);await putImg(n1,a.full);await putImg(n2,a.small)}
  binView=false;await save({id:uid(),s,p,...w,out:false,m:Date.now()});
  files.forEach(o=>URL.revokeObjectURL(o.u));files=[];txt.value='';day.value='';try{localStorage.removeItem(DRAFT)}catch{}
  $('say').textContent='';grow();toast('Đã ghi lại');navigator.storage?.persist?.().catch(()=>{})
 }catch(x){dropImg(p.flatMap(Cloud.names)).catch(()=>{});$('say').textContent=why(x)}
 busy=false;pics()
};

/* ---- các trang đã ghi ---- */
function make(r){
 const d=new Date(r.t),b=el('div'),a=el('div',{className:'act'}),btn=(s,f)=>{const x=el('button',{textContent:s});x.onclick=()=>f(x);a.append(x);return x},bad=e=>toast(why(e));
 if(r.s)b.append(el('p',{className:'say',textContent:r.s}));
 const one=r.p.length===1;
 if(r.p.length)b.append(el('div',{className:'pics'+(one?' one':'')},...r.p.map((p,i)=>{const im=el('img',{alt:'Ảnh '+(i+1)+', ngày '+d.toLocaleDateString('vi-VN')});im.style.aspectRatio=one?p.w+'/'+p.h:'1';im.dataset.k=Cloud.names(p)[1];eyes.observe(im);const x=el('button',{ariaLabel:'Xem ảnh '+(i+1)},im);if(one&&p.h>p.w)x.style.flexBasis='340px';x.onclick=()=>open(r,i);return x})));
 if(r.out){
  btn('Để lại vào nhật ký',()=>change(r,{out:false}).then(()=>toast('Đã để lại'),bad));
  btn('Xoá hẳn',x=>{if(!x.sure){x.sure=1;x.textContent='Bấm lần nữa để xoá hẳn, không lấy lại được';setTimeout(()=>{x.sure=0;x.textContent='Xoá hẳn'},5000);return}
   x.disabled=true;change(r,{x:true,s:''}).then(()=>{forget(r);toast('Đã xoá hẳn')},e=>{x.disabled=false;bad(e)})})
 }else{
  btn('Sửa',()=>edit(r));
  btn('Bỏ ra',()=>change(r,{out:true}).then(()=>toast('Đã bỏ ra khỏi nhật ký',()=>change(r,{out:false}).catch(bad)),bad))
 }
 b.append(a);
 return el('article',{},el('time',{dateTime:iso(d)},el('b',{textContent:d.getDate()}),el('span',{textContent:DAYS[d.getDay()]+', tháng '+(d.getMonth()+1)+' năm '+d.getFullYear()+(r.h?', '+pad(d.getHours())+':'+pad(d.getMinutes()):'')})),b)
}
function edit(r){
 const box=els.get(r.id);if(!box)return;if(editing&&editing!==r.id)stop();editing=r.id;
 const t=el('textarea',{rows:3,maxLength:2000,value:r.s,ariaLabel:'Sửa dòng tâm sự',className:'e-txt'}),d=el('input',{type:'date',value:iso(new Date(r.t)),ariaLabel:'Sửa ngày'}),ok=el('button',{className:'go',textContent:'Lưu'}),no=el('button',{className:'lo',textContent:'Thôi'});
 no.onclick=stop;
 ok.onclick=()=>{const s=t.value.trim().normalize('NFC');if(!s&&!r.p.length)return toast('Trang này chưa có chữ nào');const o={s};if(d.value&&d.value!==iso(new Date(r.t))){const[y,m,k]=d.value.split('-').map(Number);o.t=new Date(y,m-1,k,12).getTime();o.h=false}
  ok.disabled=true;change(r,o).then(()=>{stop();toast('Đã sửa')},e=>{ok.disabled=false;toast(why(e))})};
 const b=box.lastElementChild;b.querySelector('.say')?.remove();b.querySelector('.act').hidden=true;b.prepend(el('div',{className:'ed'},t,el('div',{},d,ok,no)));t.focus()
}
function stop(){const o=els.get(editing);editing=null;if(o)o.sig='';draw()}
function draw(){
 const have=rows.filter(r=>!r.x),live=have.filter(r=>!r.out),out=have.length-live.length;if(!out)binView=false;
 const ms=[...new Set(live.map(r=>iso(new Date(r.t)).slice(0,7)))].sort().reverse(),sel=$('mon'),cur=sel.value,want=['',...ms];
 if(sel.dataset.k!==want.join()){sel.dataset.k=want.join();sel.replaceChildren(...want.map(m=>el('option',{value:m,textContent:m?'Tháng '+(+m.slice(5))+' năm '+m.slice(0,4):'Mọi tháng'})));sel.value=want.includes(cur)?cur:''}
 $('find').hidden=binView||live.length<4;
 const q=$('find').hidden?'':plain($('q').value.trim()),m=$('find').hidden?'':sel.value;
 const all=(binView?have.filter(r=>r.out):live).filter(r=>(!q||plain(r.s).includes(q))&&(!m||iso(new Date(r.t)).startsWith(m))).sort((a,b)=>b.t-a.t),L=all.slice(0,shown);
 L.forEach((r,i)=>{const sig=JSON.stringify(r);let e=els.get(r.id);if(!e||(e.sig!==sig&&editing!==r.id)){const n=make(r);n.sig=sig;if(e?.isConnected)e.replaceWith(n);els.set(r.id,n);e=n}if(feed.children[i]!==e)feed.insertBefore(e,feed.children[i]||null)});
 while(feed.children.length>L.length)feed.lastElementChild.remove();
 $('more').hidden=all.length<=shown;$('bin').hidden=!out;$('bin').textContent=binView?'Quay lại nhật ký':'Trang đã bỏ ra ('+out+')';
 const n=$('none'),[h,p]=n.children;n.hidden=L.length>0;
 if(!n.hidden){const s=trouble?['Chưa mở được nhật ký',trouble]:!ready?['Đang mở nhật ký…','']:q||m?['Không thấy trang nào','Thử một từ khác, hoặc chọn mọi tháng.']:['Trang đầu còn trống','Một tấm ảnh cũ, hoặc chỉ một dòng cho hôm nay cũng được. Ảnh thì kéo thả hoặc dán thẳng vào đây.'];h.textContent=s[0];p.textContent=s[1]}
}
$('q').oninput=$('mon').onchange=()=>{shown=60;draw()};
$('more').onclick=()=>{shown+=60;draw()};
$('bin').onclick=()=>{binView=!binView;shown=60;draw();feed.scrollIntoView({block:'start'})};

/* ---- xem ảnh lớn ---- */
const reel=$('reel');let seen=null;
const give=(b,name)=>{const u=URL.createObjectURL(b),a=el('a',{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4)};
const at=()=>Math.round(reel.scrollLeft/(reel.clientWidth||1));
const step=k=>reel.scrollTo({left:(at()+k)*reel.clientWidth,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});
function open(r,i){seen=r;reel.replaceChildren(...r.p.map((p,k)=>{const im=el('img',{alt:'Ảnh '+(k+1)}),[a,b]=Cloud.names(p);url(b,true).then(u=>{if(!im.src)im.src=u},()=>{}).then(()=>fill(im,a));return im}));$('cap').textContent=r.s;$('prev').hidden=$('next').hidden=r.p.length<2;$('view').showModal();reel.scrollLeft=i*reel.clientWidth;reel.focus()}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);$('shut').onclick=()=>$('view').close();
$('view').onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();step(-1)}if(e.key==='ArrowRight'){e.preventDefault();step(1)}};
$('view').onclose=()=>reel.replaceChildren();
$('save').onclick=async()=>{const i=at(),p=seen.p[i],k=Cloud.names(p)[0];try{give(await(await fetch(await url(k))).blob(),'nhat-ky-'+iso(new Date(seen.t))+'-'+(i+1)+'.'+p.e)}catch{toast('Chưa tải được ảnh này')}};

/* ---- bảng sao lưu ---- */
$('warnB').onclick=$('bk').onclick=()=>{status();$('sd').showModal()};
$('sX').onclick=()=>$('sd').close();
$('cF').onsubmit=async e=>{e.preventDefault();const k=$('cK').value.trim(),b=$('cG'),m=$('cE');m.textContent='';if(!k){m.textContent='Dán mã vào ô trên đã nhé.';return}
 b.disabled=true;b.textContent='Đang kiểm tra…';try{await Cloud.connect(k);$('cK').value='';await push();const c=Cloud.info();if(c.err)m.textContent=c.err;else{$('sd').close();toast('Đã bật sao lưu')}}catch(x){m.textContent=x.message}b.disabled=false;b.textContent='Bật sao lưu'};
$('now').onclick=()=>push();
$('off').onclick=()=>{Cloud.disconnect();clearTimeout(soon);soon=0;status();toast('Đã tắt trên máy này, bản đã sao lưu vẫn còn')};
$('dlF').onclick=async()=>{const b=$('dlF');b.disabled=true;try{
  const b64=x=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(x)}),have=rows.filter(r=>!r.x),img={};
  for(const k of have.flatMap(r=>r.p.flatMap(Cloud.names)))img[k]=await b64(await(await fetch(await url(k))).blob());
  give(new Blob([JSON.stringify({v:1,entries:have,img})],{type:'application/json'}),'nhat-ky-anh-'+iso(new Date())+'.json')
 }catch{toast('Chưa tải đủ ảnh để tạo file')}b.disabled=false};
$('upF').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{
  const o=JSON.parse(await f.text()),list=o.entries.map(clean).filter(Boolean),old=new Map(rows.map(r=>[r.id,r]));
  for(const[k,u]of Object.entries(o.img||{}))if(/^[a-z0-9]+(-s)?\.(jpg|png|webp|gif)$/.test(k)&&/^data:image\/(jpeg|png|webp|gif);base64,/.test(u)){const[h,c]=u.split(',');await putImg(k,new Blob([Uint8Array.from(atob(c),z=>z.charCodeAt(0))],{type:h.slice(5,h.indexOf(';'))}))}
  const back=list.filter(r=>{const c=old.get(r.id);return!c||c.x||c.m<r.m}).map(r=>old.get(r.id)?.x?{...r,m:Date.now()}:r);if(back.length)await save(...back);$('sd').close();toast(back.length?'Đã lấy lại '+back.length+' trang':'Trong máy đã có đủ các trang này')
 }catch{toast('File này không phải bản sao nhật ký')}};

/* ---- mở trang ---- */
(async()=>{
 try{txt.value=localStorage.getItem(DRAFT)||''}catch{}grow();status();
 try{rows=Cloud.merge([],(await allRows()).map(clean).filter(Boolean));ready=true}catch{trouble='Trình duyệt này không cho lưu dữ liệu. Nếu đang mở ẩn danh, hãy mở ở cửa sổ thường.'}
 can();draw();if(ready)push();document.fonts?.ready.then(grow)
})();
document.addEventListener('visibilitychange',async()=>{if(!ready)return;if(document.hidden){if(soon)push();return}
 try{rows=Cloud.merge(rows,(await allRows()).map(clean).filter(Boolean));draw()}catch{}push()});
addEventListener('online',()=>push());
