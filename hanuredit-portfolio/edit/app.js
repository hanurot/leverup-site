import {api,setToken,canWrite,load,history,files,commit,DIR,BRANCH} from './github.js';
import {pack} from './video.js';
const $=id=>document.getElementById(id),KEY='sua-portfolio-ma';
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mb=n=>(n/1e6).toFixed(n<1e7?1:0).replace('.',',')+' MB';
const store={get(){try{return localStorage.getItem(KEY)||sessionStorage.getItem(KEY)}catch(e){}},set(v,keep){try{(keep?localStorage:sessionStorage).setItem(KEY,v)}catch(e){}},del(){try{localStorage.removeItem(KEY);sessionStorage.removeItem(KEY)}catch(e){}}};

let D,saved='',sha,undo=[],jobs=[],dirty=false,saving=false,old=new Map();
const fresh=new Map(); // đường dẫn -> {blob,url} của file mới chưa lưu
const opened=new Set(['info']);

/* ---------- đăng nhập ---------- */
async function enter(t,keep){
 setToken(t);await canWrite();
 const r=await load();store.set(t,keep);D=r.data;sha=r.sha;saved=JSON.stringify(D);
 $('login').hidden=true;$('app').hidden=false;draw();$('pv').src='../?xem=1';mark();
}
function askLogin(msg){$('app').hidden=true;$('login').hidden=false;$('lerr').hidden=!msg;$('lerr').textContent=msg||''}
$('lf').onsubmit=async e=>{e.preventDefault();$('lgo').disabled=true;$('lgo').textContent='Đang kiểm tra…';
 try{await enter($('tk').value.trim(),$('keep').checked);$('tk').value=''}catch(err){askLogin(err.message)}
 $('lgo').disabled=false;$('lgo').textContent='Vào sửa'};

/* ---------- trạng thái ---------- */
let hide;
function state(t,kind='',bar){clearTimeout(hide);const s=$('state');s.hidden=!t;s.className=kind;s.textContent=t||'';if(bar!=null){const p=document.createElement('progress');p.max=1;p.value=bar;s.append(p)}if(kind==='ok')hide=setTimeout(()=>s.hidden=true,9000)}
function mark(){dirty=JSON.stringify(D)!==saved;$('save').disabled=!dirty||saving||jobs.some(j=>!j.err);$('undo').disabled=!undo.length||saving;preview()}
const snap=()=>{undo.push(JSON.stringify(D));if(undo.length>40)undo.shift()};
$('undo').onclick=()=>{D=JSON.parse(undo.pop());draw();mark()};
addEventListener('beforeunload',e=>{if(dirty||jobs.length)e.preventDefault()});

/* ---------- xem trước ---------- */
const at=p=>fresh.get(p)?.url||(p?'../'+p:'');
function draft(){const d=structuredClone(D);
 if(fresh.has(d.photo))d._photo=fresh.get(d.photo).url;
 
 [...d.work.flatMap(c=>c.videos),...d.clients.videos].forEach(v=>{const f=`v/${v.f}.mp4`;if(fresh.has(f))v._src={v:fresh.get(f).url,loop:fresh.get(`v/${v.f}-loop.mp4`)?.url||'',img:fresh.get(`img/${v.f}.jpg`)?.url||''}});
 return d}
let pt;function preview(){window.PREVIEW=draft();clearTimeout(pt);pt=setTimeout(()=>{try{$('pv').contentWindow.render?.(window.PREVIEW)}catch(e){}},350)}
$('t1').onclick=()=>tab(false);$('t2').onclick=()=>tab(true);
const peek=id=>{try{const w=$('pv').contentWindow;id==='info'||id==='contact'?w.scrollTo(0,0):w.document.getElementById(id)?.scrollIntoView()}catch(e){}};
function tab(v){$('app').classList.toggle('view',v);$('t1').setAttribute('aria-pressed',!v);$('t2').setAttribute('aria-pressed',v)}

/* ---------- vẽ bảng sửa ---------- */
const lists=()=>[...D.work.map(c=>({t:c.title,v:c.videos})),{t:D.clients.title,v:D.clients.videos}];
const panel=(id,title,sub,body)=>`<details class="p" data-p="${id}" ${opened.has(id)?'open':''}><summary>${esc(title)} <small>${sub||''}</small></summary><div class="in">${body}</div></details>`;
const inp=(path,label,hint='')=>`<label class="f">${label}<input data-k="${path}" value="${esc(get(path))}"></label>${hint}`;
const two=(path,label)=>`<div class="g2">${inp(path,label+' <small>tiếng Anh</small>')}${inp(path+'_vi',label+' <small>tiếng Việt</small>')}</div>`;
const LIST=/^(skills|lines|facts)(_vi)?$/;
const area=(path,label,rows)=>`<label class="f">${label}<textarea data-k="${path}" rows="${rows}">${esc(LIST.test(path)?(get(path)||[]).join('\n'):get(path))}</textarea></label>`;
const twoArea=(path,label,rows,hint='')=>`<div><div class="g2">${area(path,label+' <small>tiếng Anh</small>',rows)}${area(path+'_vi',label+' <small>tiếng Việt</small>',rows)}</div>${hint?`<p class="hint" style="margin-top:6px">${hint}</p>`:''}</div>`;
const get=p=>p.split('.').reduce((o,k)=>o?.[k],D);
const put=(p,v)=>{const k=p.split('.'),l=k.pop();k.reduce((o,x)=>o[x],D)[l]=v};
function rows(li){const L=lists(),v=L[li].v;
 return `<div class="vlist">${v.map((x,n)=>`<div class="row ${fresh.has(`v/${x.f}.mp4`)&&!saved.includes(`"${x.f}"`)?'new':''}"><img class="th" src="${esc(at(`img/${x.f}.jpg`))}" alt=""><div>
  <input data-k="${li<D.work.length?`work.${li}.videos`:'clients.videos'}.${n}.name" value="${esc(x.name)}" aria-label="Tên video tiếng Anh" placeholder="Tên video (tiếng Anh)">
  <input data-k="${li<D.work.length?`work.${li}.videos`:'clients.videos'}.${n}.name_vi" value="${esc(x.name_vi)}" aria-label="Tên video tiếng Việt" placeholder="Tên video (tiếng Việt)" style="margin-top:7px">
  <div class="act"><button class="b s sq" data-a="up" data-l="${li}" data-n="${n}" aria-label="Đưa lên trước" ${n?'':'disabled'}>↑</button><button class="b s sq" data-a="down" data-l="${li}" data-n="${n}" aria-label="Đưa xuống sau" ${n<v.length-1?'':'disabled'}>↓</button><button class="b s" data-a="swap" data-l="${li}" data-n="${n}">Thay video</button><select data-a="move" data-l="${li}" data-n="${n}" aria-label="Chuyển sang mục khác">${L.map((o,i)=>`<option value="${i}" ${i===li?'selected':''}>${i===li?'Mục: ':'Chuyển sang '}${esc(o.t)}</option>`).join('')}</select><button class="b s del" data-a="del" data-l="${li}" data-n="${n}">Bỏ</button></div></div></div>`).join('')}
  ${jobs.filter(j=>j.li===li).map(j=>`<div class="job" id="${j.id}">${jobText(j)}</div>`).join('')}</div>
  <button class="b dark" data-a="add" data-l="${li}">+ Thêm video</button>`}
const jobText=j=>j.err?`<b>${esc(j.name)}</b><p class="err" style="margin-top:8px">${esc(j.err)}</p><button class="b s" data-a="jx" data-j="${j.id}" style="margin-top:9px">Đóng</button>`:`<b>${esc(j.name)}</b><br><small>${j.wait?'Đang chờ tới lượt…':`Đang nén video, ${Math.round(j.p*100)}%. Đừng đóng trang.`}</small><progress max="1" value="${j.p}"></progress>`;

function draw(){
 const act=document.activeElement?.dataset?.k,sel=act&&[document.activeElement.selectionStart,document.activeElement.selectionEnd];
 $('panels').innerHTML=
 panel('info','Thông tin','tên, ảnh, giới thiệu, nhận việc',`
  ${two('name','Tên')}${two('role','Nghề')}
  <div class="pic"><img src="${esc(at(D.photo))}" alt="Ảnh chân dung"><button class="b s" data-a="photo">Đổi ảnh chân dung</button></div>
  ${twoArea('about','Giới thiệu',5)}
  ${twoArea('lines','Chữ chạy dưới ảnh',3,'Mỗi dòng một câu, viết kiểu: chữ nhỏ | CHỮ LỚN')}
  ${twoArea('skills','Kỹ năng',5,'Mỗi dòng một kỹ năng.')}
  ${twoArea('facts','Thông tin nhận việc',6,'Mỗi dòng một mục, viết kiểu: Tên mục | nội dung')}`)
 +panel('contact','Liên hệ','để trống ô nào thì ô đó ẩn trên web',`<div class="g2">${inp('contact.zalo','Số Zalo')}${inp('contact.whatsapp','Số WhatsApp')}</div><div class="g2">${inp('contact.email','Email')}${inp('contact.youtube','Link YouTube')}</div>`)
 +D.work.map((c,i)=>panel(c.id,c.title,c.videos.length+' video',`${two(`work.${i}.title`,'Tên mục')}${two(`work.${i}.sub`,'Dòng giới thiệu mục')}${rows(i)}`)).join('')
 +panel('clients',D.clients.title,D.clients.show?D.clients.videos.length+' video':'đang ẩn',`<label class="chk"><input type="checkbox" data-a="show" ${D.clients.show?'checked':''}><span>Hiện mục này trên web</span></label>
  ${two('clients.title','Tên mục')}${two('clients.note','Dòng giới thiệu mục')}${rows(D.work.length)}`)
 +panel('hist','Các bản đã lưu','quay lại bản cũ khi sửa nhầm','<div class="hist" id="hist"><small>Đang tải…</small></div>')
 +panel('more','Dung lượng và mã truy cập','',`<div id="space"><small>Đang tính…</small></div>
  <p>Khi mã truy cập hết hạn hoặc bị xóa, trang này sẽ hỏi mã mới.</p>
  <button class="b s" data-a="out" style="justify-self:start">Đăng xuất khỏi máy này</button>`);
 for(const d of document.querySelectorAll('details')){d.ontoggle=()=>{const was=opened.has(d.dataset.p);d.open?opened.add(d.dataset.p):opened.delete(d.dataset.p);if(d.open&&!was)peek(d.dataset.p);if(d.open&&d.dataset.p==='hist')drawHist();if(d.open&&d.dataset.p==='more')drawSpace()};}
 if(opened.has('hist'))drawHist();if(opened.has('more'))drawSpace();
 if(act){const e=document.querySelector(`[data-k="${act}"]`);if(e){e.focus({preventScroll:true});e.setSelectionRange?.(...sel)}}
}

/* ---------- nhập liệu ---------- */
let typing;
$('panels').addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;
 if(typing!==k){snap();typing=k}
 put(k,LIST.test(k)?e.target.value.split('\n').map(s=>s.trim()).filter(Boolean):e.target.value);mark()});
$('panels').addEventListener('focusout',()=>typing=null);
$('panels').addEventListener('change',e=>{const a=e.target.dataset.a;
 if(a==='show'){snap();D.clients.show=e.target.checked;draw();mark()}
 if(a==='move'){const L=lists(),from=L[e.target.dataset.l].v,to=+e.target.value;snap();const[x]=from.splice(e.target.dataset.n,1);L[to].v.push(x);opened.add(to<D.work.length?D.work[to].id:'clients');draw();mark()}});
$('panels').addEventListener('click',async e=>{const b=e.target.closest('button[data-a]');if(!b)return;
 const a=b.dataset.a,li=+b.dataset.l,n=+b.dataset.n,v=lists()[li]?.v;
 if(a==='up'||a==='down'){snap();const m=n+(a==='up'?-1:1);[v[n],v[m]]=[v[m],v[n]];draw();mark()}
 if(a==='del'){snap();const[x]=v.splice(n,1);draw();mark();state(`Đã bỏ “${x.name}”. Bấm Hoàn tác nếu nhầm.`,'ok')}
 if(a==='add')pickVideo(true,f=>queue(f,li));
 if(a==='swap'){const id=v[n].f;pickVideo(false,f=>queue(f,li,id))}
 if(a==='photo')pickImage(508/480,960,img=>{snap();const p=`img/anh-${Date.now().toString(36)}.jpg`;keep(p,img);D.photo=p;draw();mark()});
 if(a==='jx'){jobs=jobs.filter(j=>j.id!==b.dataset.j);draw();mark()}
 if(a==='out'){if(dirty&&!await ask('Đăng xuất?','Những thay đổi chưa lưu sẽ mất.','Đăng xuất'))return;store.del();dirty=false;jobs=[];location.reload()}
 if(a==='back')goBack(b.dataset.sha,b.dataset.t);
 if(a==='clean')clean();
});
const keep=(p,blob)=>fresh.set(p,{blob,url:URL.createObjectURL(blob)});
const pickVideo=(many,fn)=>{const i=$('fv');i.multiple=many;i.value='';i.onchange=()=>[...i.files].forEach(fn);i.click()};
function ask(q,t,yes){return new Promise(r=>{const d=$('ask');$('aq').textContent=q;$('at').textContent=t;$('ayes').textContent=yes;let ok=false;$('ayes').onclick=()=>{ok=true;d.close()};$('ano').onclick=()=>d.close();d.onclose=()=>r(ok);d.showModal()})}

/* ---------- video ---------- */
let busy=false;
function queue(file,li,replace){jobs.push({id:'j'+Math.random().toString(36).slice(2),name:file.name,file,li,replace,p:0,wait:true});draw();mark();work()}
async function work(){if(busy)return;const j=jobs.find(x=>x.wait);if(!j)return;busy=true;j.wait=false;
 const show=()=>{const e=$(j.id);if(e)e.innerHTML=jobText(j)};show();
 try{let last=0;
  const r=await pack(j.file,p=>{j.p=p;if(performance.now()-last>200){last=performance.now();show()}});
  const f='video-'+Date.now().toString(36);keep(`v/${f}.mp4`,r.v);keep(`v/${f}-loop.mp4`,r.loop);keep(`img/${f}.jpg`,r.img);
  snap();const v=lists()[j.li].v,at=j.replace?v.findIndex(x=>x.f===j.replace):-1;
  const t=Math.round(r.dur);if(at>=0)v[at]={...v[at],f,t};else v.push({f,t,name:j.file.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ').replace(/\s+/g,' ').trim()});
  jobs=jobs.filter(x=>x!==j);
  state(r.lostSound?`“${j.name}” đã nén xong nhưng trình duyệt không giữ được tiếng. Hãy thử bằng Chrome trên máy tính.`:`“${j.name}” đã nén xong (${mb(j.file.size)} còn ${mb(r.v.size)}). Đặt tên rồi bấm Lưu lên web.`,r.lostSound?'bad':'ok');
 }catch(err){console.error(err);j.err=err.message||'Không nén được video này.'}
 busy=false;draw();mark();work()}

/* ---------- ảnh ---------- */
function pickImage(ratio,width,done){const i=$('fi');i.value='';i.onchange=async()=>{const f=i.files[0];if(!f)return;let bmp;
 try{bmp=await createImageBitmap(f)}catch(e){state('Không mở được ảnh này. Hãy dùng ảnh JPG hoặc PNG.','bad');return}
 const c=$('cv'),g=c.getContext('2d');c.width=width;c.height=Math.round(width/ratio);let z=1,x=.5,y=.5;$('zoom').value=1;
 const paint=()=>{const k=Math.max(c.width/bmp.width,c.height/bmp.height)*z,w=bmp.width*k,h=bmp.height*k;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.drawImage(bmp,(c.width-w)*x,(c.height-h)*y,w,h);return[w,h]};
 let p;c.onpointerdown=e=>{p=[e.clientX,e.clientY];c.setPointerCapture(e.pointerId)};c.onpointerup=()=>p=null;
 c.onpointermove=e=>{if(!p)return;const s=c.width/c.clientWidth,[w,h]=paint(),cl=n=>Math.min(1,Math.max(0,n));if(w>c.width+1)x=cl(x-(e.clientX-p[0])*s/(w-c.width));if(h>c.height+1)y=cl(y-(e.clientY-p[1])*s/(h-c.height));p=[e.clientX,e.clientY];paint()};
 $('zoom').oninput=e=>{z=+e.target.value;paint()};
 $('cno').onclick=()=>$('crop').close();$('cok').onclick=()=>c.toBlob(b=>{$('crop').close();done(b)},'image/jpeg',.88);
 paint();$('crop').showModal()};i.click()}

/* ---------- lưu ---------- */
const used=d=>new Set([d.photo,...d.work.map(c=>c.cover).filter(Boolean),...[...d.work.flatMap(c=>c.videos),...d.clients.videos].flatMap(v=>[`v/${v.f}.mp4`,...(v.loop===false?[]:[`v/${v.f}-loop.mp4`]),`img/${v.f}.jpg`])]);
$('save').onclick=()=>save();
async function save(force){
 if(saving)return;saving=true;$('save').disabled=$('undo').disabled=true;state('Đang lưu…','',0);
 try{
  const out={...D,rev:Date.now().toString(36)},need=used(out),add=new Map(),reuse=new Map();
  const now=await files(BRANCH);
  for(const p of need)if(!now.has(DIR+p)){if(fresh.has(p))add.set(p,fresh.get(p).blob);else if(old.has(p))reuse.set(p,old.get(p));else throw Error(`Thiếu file ${p} trên GitHub. Hãy thay video hoặc ảnh đó bằng file mới.`)}
  add.set('data.js',new Blob(['window.DATA = '+JSON.stringify(out,null,1)+';\n'],{type:'text/plain'}));
  sha=await commit({add,reuse,message:'Sửa portfolio từ trang chỉnh sửa',expect:force?null:sha,progress:p=>state(`Đang tải lên… ${Math.round(p*100)}%`,'',p)});
  D=out;saved=JSON.stringify(D);saving=false;draw();mark();
  state('Đã lưu. Đang chờ web cập nhật, thường 1 đến 2 phút…');wait(out.rev);
 }catch(e){saving=false;mark();
  if(e.code==='changed'){state('');if(await ask('Web vừa được sửa ở nơi khác','Có một bản mới hơn bản bạn đang mở, ví dụ do sửa trên máy khác. Lưu đè lên bản đó? Bản cũ vẫn còn trong mục Các bản đã lưu.','Lưu đè'))save(true);return}
  if(e.status===401){state('Mã truy cập đã hết hạn. Mở trang này ở tab mới để nhập mã mới, rồi quay lại đây bấm Lưu.','bad');return}
  state(e.message,'bad')}
}
async function wait(rev){for(let n=0;n<60;n++){await new Promise(r=>setTimeout(r,5000));if(saving)return;
 try{const t=await(await fetch('../data.js?c='+Date.now(),{cache:'no-store'})).text();if(t.includes(`"rev": "${rev}"`)){state('Đã lên web. Khách mở link sẽ thấy bản mới.','ok');return}}catch(e){}}
 state('Đã lưu trên GitHub nhưng web cập nhật chậm hơn thường lệ. Chờ thêm vài phút rồi bấm Xem web.')}
addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)setToken(e.newValue)});

/* ---------- bản cũ, dung lượng ---------- */
async function drawHist(){const h=$('hist');try{const c=await history();h.innerHTML=c.map((x,i)=>{const t=new Date(x.commit.committer.date).toLocaleString('vi-VN',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'});return `<div><span>${t}${i?'':' <small>(bản đang dùng)</small>'}</span>${i?`<button class="b s" data-a="back" data-sha="${x.sha}" data-t="${t}">Lấy lại bản này</button>`:''}</div>`}).join('')||'<small>Chưa có bản nào.</small>'}catch(e){h.innerHTML=`<p class="err">${esc(e.message)}</p>`}}
async function goBack(ref,t){state('Đang lấy bản cũ…');try{const r=await load(ref),f=await files(ref);f.forEach((x,p)=>{if(p.startsWith(DIR))old.set(p.slice(DIR.length),x.sha)});snap();D={...r.data};draw();mark();state(`Đã mở bản lưu lúc ${t}. Xem lại rồi bấm Lưu lên web để dùng bản này.`,'ok')}catch(e){state(e.message,'bad')}}
async function spare(){const all=await files(BRANCH),need=used(D);let total=0,junk=[];all.forEach((x,p)=>{total+=x.size;if(p.startsWith(DIR)){const q=p.slice(DIR.length);if(/^(v|img)\//.test(q)&&!/^img\/share/.test(q)&&!need.has(q)&&!used(JSON.parse(saved)).has(q))junk.push([q,x.size,x.sha])}});return{total,junk}}
async function drawSpace(){const s=$('space');try{const{total,junk}=await spare(),j=junk.reduce((a,b)=>a+b[1],0);s.innerHTML=`<p>Trang đang dùng <b>${mb(total)}</b> trong khoảng 1000 MB mà GitHub cho phép.</p>${junk.length?`<p style="margin-top:8px">Có ${mb(j)} video và ảnh cũ không còn dùng. <button class="b s" data-a="clean">Dọn đi</button></p>`:''}`}catch(e){s.innerHTML=`<p class="err">${esc(e.message)}</p>`}}
async function clean(){if(dirty){state('Hãy lưu thay đổi trước khi dọn.','bad');return}
 const{junk}=await spare();if(!junk.length||!await ask('Dọn file cũ?',`Bỏ ${junk.length} file không còn dùng khỏi trang. Bạn vẫn lấy lại được từ mục Các bản đã lưu.`,'Dọn đi'))return;
 state('Đang dọn…');try{await commit({add:new Map(),drop:junk.map(x=>x[0]),message:'Dọn video và ảnh không còn dùng',progress(){}});state('Đã dọn xong.','ok');drawSpace()}catch(e){state(e.message,'bad')}}

const t=store.get();
if(t)enter(t,(()=>{try{return !!localStorage.getItem(KEY)}catch(e){}})()).catch(e=>askLogin(e.message));else askLogin();
