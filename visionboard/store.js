/* Dữ liệu của Vision board: lưu trên máy, gộp nhiều máy, bản chụp theo thời gian.
   Mọi bản ghi đều có mốc giờ u, nên gộp hai bản bất kỳ thì bản sửa sau thắng, và
   xóa cũng được ghi lại trong del để thứ đã xóa không tự sống lại. */
const DB='leverup-vb2027',KV='kv',STATE='v2:state',MIRROR='vb2027-v2',OLD='vb2027';
export const AREAS=[
 {id:'career',name:'Sự nghiệp'},{id:'money',name:'Tài chính'},{id:'health',name:'Sức khoẻ'},{id:'learn',name:'Học tập'},
 {id:'people',name:'Gia đình và bạn bè'},{id:'self',name:'Bản thân'},{id:'travel',name:'Trải nghiệm'}];
const KINDS=[['goals','g:'],['mani','m:'],['diary','d:'],['photos','p:']];
/* hạn: 0 là cả năm 2027, 1 đến 12 là tháng của 2027, từ 13 là những năm sau */
export const HAN=['Cả năm 2027',...Array.from({length:12},(_,i)=>'Tháng '+(i+1)),'Năm 2028','Năm 2029','Năm 2030','Sau 2030'];
export const OPENS=['Tôi là','Tôi có','Tôi đang','Tôi sống','Tôi đã','Tôi được'];
const pad=n=>String(n).padStart(2,'0');
export const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
export const toDate=k=>{const[y,m,d]=k.split('-').map(Number);return new Date(y,m-1,d)};
export const isDay=k=>/^\d{4}-\d\d-\d\d$/.test(k)&&ymd(toDate(k))===k;

/* ---------- làm sạch và gộp ---------- */
const str=(v,n)=>typeof v==='string'?v.slice(0,n):'',num=v=>Number.isFinite(+v)?+v:0;
const pic=v=>typeof v==='string'&&/^(u:[\w-]{5,60}|h:[0-9a-f]{24})$/.test(v)?v:'';
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const okId=k=>/^[\w-]{1,60}$/.test(k)&&k!=='__proto__';
/* Chuỗi mục tiêu xếp từ nhỏ đến lớn theo n (0 là chưa xếp, theo thứ tự thêm vào); cái cuối cùng là đích lớn nhất. */
export const chain=s=>Object.entries(s.goals).map(([id,g])=>({id,...g})).sort((a,b)=>a.n-b.n||a.c-b.c||(a.id<b.id?-1:1));
/* đặt mục tiêu id vào vị trí k; chỉ đánh số lại cả chuỗi khi không còn chỗ chen, để hai máy ít đụng nhau */
export function place(s,id,k,t){const L=chain(s).filter(g=>g.id!==id),a=k?L[k-1].n:0,last=k>=L.length;
 if(L.every(g=>g.n>0)&&(last||L[k].n-a>1e-6)){s.goals[id]={...s.goals[id],n:last?a+1:(a+L[k].n)/2,u:t};return}
 const I=L.map(g=>g.id);I.splice(k,0,id);I.forEach((i,j)=>{if(s.goals[i].n!==j+1)s.goals[i]={...s.goals[i],n:j+1,u:t}})}
export const empty=()=>({v:2,goals:{},mani:{},diary:{},photos:{},word:{t:'',u:0},hero:{pic:'',u:0},del:{}});
export function clean(s){s=obj(s);const o=empty();
 for(const[k,g]of Object.entries(obj(s.goals))){if(!okId(k)||!g||!str(g.title,120).trim())continue;
  o.goals[k]={title:str(g.title,120),note:str(g.note,600),area:AREAS.some(a=>a.id===g.area)?g.area:'self',month:Math.min(16,Math.max(0,Math.round(num(g.month)))),n:Math.max(0,num(g.n)),status:['todo','doing','done'].includes(g.status)?g.status:'todo',pic:pic(g.pic),c:num(g.c),u:num(g.u)}}
 /* một tấm manifest là một tấm ảnh: text viết trên ảnh, more viết dưới ảnh; tấm chỉ có ảnh, chưa có chữ, vẫn được giữ */
 for(const[k,m]of Object.entries(obj(s.mani)))if(okId(k)&&m&&(str(m.text,2000).trim()||str(m.more,20000).trim()||pic(m.pic)))o.mani[k]={text:str(m.text,2000),open:m.open===''?'':OPENS.includes(m.open)?m.open:OPENS[0],more:str(m.more,20000),pic:pic(m.pic),u:num(m.u)};
 for(const[k,d]of Object.entries(obj(s.diary))){if(!isDay(k)||!d)continue;const e={t:str(d.t,20000),m:[0,1,2,3].includes(d.m)?d.m:null,pic:pic(d.pic),u:num(d.u)};if(e.t.trim()||e.m!==null||e.pic)o.diary[k]=e}
 const w=obj(s.word),b=obj(s.hero);o.word={t:str(w.t,80),u:num(w.u)};o.hero={pic:pic(b.pic),u:num(b.u)};
 for(const[k,t]of Object.entries(obj(s.del)))if(/^[gmdp]:[\w-]{1,60}$/.test(k)&&num(t)>0)o.del[k]=num(t);
 /* ảnh trên bảng của bản trước thành tấm manifest chờ viết; mã cố định nên máy nào chuyển cũng ra cùng một tấm */
 for(const[k,f]of Object.entries(obj(s.photos))){const id='m'+k,u=num(f?.u)||1;if(!okId(id)||!pic(f?.pic))continue;if(!o.mani[id]&&(o.del['m:'+id]||0)<u&&(o.del['p:'+k]||0)<u)o.mani[id]={text:'',open:'',more:'',pic:pic(f.pic),u};o.del['p:'+k]=Math.max(o.del['p:'+k]||0,u)}
 return o}
/* cùng mốc giờ mà khác nội dung thì giữ bản đầy đủ hơn */
const newer=(x,y)=>{if(!x||!y)return x||y;if(x.u!==y.u)return x.u>y.u?x:y;const a=JSON.stringify(x),b=JSON.stringify(y);return a.length!==b.length?(a.length>b.length?x:y):a>=b?x:y};
export function merge(a,b){const o=empty();
 for(const s of[a,b])for(const k in s.del)o.del[k]=Math.max(o.del[k]||0,s.del[k]);
 for(const[K,p]of KINDS)for(const id of new Set([...Object.keys(a[K]),...Object.keys(b[K])])){
  const r=newer(a[K][id],b[K][id]);if((o.del[p+id]||0)>=r.u)continue;o[K][id]=r;delete o.del[p+id]}
 o.word=newer(a.word,b.word);o.hero=newer(a.hero,b.hero);return o}
/* chuỗi JSON có thứ tự cố định, để so sánh và để đọc được bằng mắt trên GitHub */
export const text=v=>JSON.stringify(v,(k,x)=>x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.keys(x).sort().map(i=>[i,x[i]])):x,1);
export const same=(a,b)=>text(a)===text(b);
const body=r=>{const{u,...x}=r;return text(x)};
export const count=s=>({goals:Object.keys(s.goals).length,mani:Object.keys(s.mani).length,diary:Object.keys(s.diary).length,photos:Object.keys(s.photos).length});

/* Lấy lại từ một bản cũ: thứ có trong bản đó được đưa về, thứ thêm sau bản đó vẫn giữ. */
export function bringBack(cur,ver,now=Date.now()){const o=structuredClone(cur);
 for(const[K,p]of KINDS)for(const id in ver[K]){if(o[K][id]&&body(o[K][id])===body(ver[K][id]))continue;o[K][id]={...ver[K][id],u:now};delete o.del[p+id]}
 if(ver.word.t&&ver.word.t!==o.word.t)o.word={t:ver.word.t,u:now};if(ver.hero.pic&&ver.hero.pic!==o.hero.pic)o.hero={pic:ver.hero.pic,u:now};return o}
/* Hoàn tác: đưa về đúng y bản trước, kể cả bỏ những thứ vừa được thêm vào. */
export function revert(cur,before,now=Date.now()){const o=structuredClone(cur);
 for(const[K,p]of KINDS){for(const id in o[K])if(!before[K][id]){delete o[K][id];o.del[p+id]=now}
  for(const id in before[K])if(!o[K][id]||body(o[K][id])!==body(before[K][id])){o[K][id]={...before[K][id],u:now};delete o.del[p+id]}}
 if(before.word.t!==o.word.t)o.word={t:before.word.t,u:now};if(before.hero.pic!==o.hero.pic)o.hero={pic:before.hero.pic,u:now};return o}

/* ---------- IndexedDB ---------- */
let idb=null;
const open=()=>new Promise((ok,no)=>{try{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(KV);r.onsuccess=()=>{r.result.onclose=()=>{idb=null};ok(r.result)};r.onerror=()=>no(r.error)}catch(e){no(e)}});
async function tx(mode,fn){if(!idb)idb=await open();
 return new Promise((ok,no)=>{let out;const t=idb.transaction(KV,mode);t.oncomplete=()=>ok(out);t.onabort=t.onerror=()=>no(t.error||Error('idb'));fn(t.objectStore(KV),v=>{out=v})})}
const get=k=>tx('readonly',(s,done)=>{const r=s.get(k);r.onsuccess=()=>done(r.result)});
const put=(k,v)=>tx('readwrite',s=>{s.put(v,k)});
const range=p=>tx('readonly',(s,done)=>{const L=[];done(L);const r=s.openCursor(IDBKeyRange.bound(p,p+'\uffff'));r.onsuccess=()=>{const c=r.result;if(c){L.push([c.key,c.value]);c.continue()}}});

/* ---------- ảnh của người dùng ---------- */
const mem=new Map();
export async function putImg(data){const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data)))].slice(0,12).map(b=>b.toString(16).padStart(2,'0')).join('');
 mem.set(h,data);await put('img:'+h,data);return'h:'+h}
export async function getImg(h){if(mem.has(h))return mem.get(h);let d='';try{d=await get('img:'+h)||''}catch(e){}if(d)mem.set(h,d);return d}
export const imgRefs=s=>new Set([...Object.values(s.goals),...Object.values(s.diary),...Object.values(s.mani),...Object.values(s.photos),s.hero].map(x=>x.pic).filter(p=>p.startsWith('h:')).map(p=>p.slice(2)));
const isImg=d=>typeof d==='string'&&/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(d);

/* ---------- dữ liệu của phiên bản trước ---------- */
async function fromOld(o,known){const s=empty(),idTime=id=>parseInt(String(id).slice(1,9),36)||1;
 for(const it of Array.isArray(o.items)?o.items:[]){if(!it||!it.id||!it.title)continue;const u=num(it.updated)||num(it.created)||1,have=known?.goals[it.id];
  if((have&&have.u>=u)||(known?.del['g:'+it.id]||0)>=u)continue;
  let p='';if(isImg(it.imgData))try{p=await putImg(it.imgData)}catch(e){}
  s.goals[it.id]={...it,pic:p,c:num(it.created),u}}
 for(const m of Array.isArray(o.manifest)?o.manifest:[])if(m&&m.id&&m.text)s.mani[m.id]={text:m.text,u:idTime(m.id)};
 for(const[k,d]of Object.entries(obj(o.diary)))s.diary[k]={...obj(d),u:num(d?.u)||1};
 if(o.word)s.word={t:o.word,u:1};return clean(s)}
async function readOld(known){const o={items:[],manifest:[],diary:{},word:''},ls=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
 let b=null,m=null;try{b=await get('board');m=await get('manifest');for(const[k,v]of await range('diary:'))o.diary[k.slice(6)]=v}catch(e){}
 b=b||ls(OLD);m=m||ls(OLD+'-manifest');
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(OLD+'-diary:'))o.diary[k.slice(OLD.length+7)]??=ls(k)}}catch(e){}
 if(b){o.items=b.items;o.word=b.word}if(m)o.manifest=m;return fromOld(o,known)}

/* ---------- đọc và ghi ---------- */
const mirror=s=>{try{localStorage.setItem(MIRROR,JSON.stringify(s));return true}catch(e){return false}};
const readMirror=()=>{try{const v=localStorage.getItem(MIRROR);return v?clean(JSON.parse(v)):null}catch(e){return null}};
export async function load(){let a=null;try{const v=await get(STATE);if(v)a=clean(v)}catch(e){}
 const b=readMirror();let s=merge(a||empty(),b||empty());s=merge(s,await readOld(s));
 await commit(s);await snapshot('Mở trang');return s}
/* ghi = đọc bản đang có rồi gộp, nên hai cửa sổ mở cùng lúc không đè mất của nhau */
export async function commit(s){let out=s,ok=false,before=null;
 try{await tx('readwrite',st=>{const r=st.get(STATE);r.onsuccess=()=>{before=r.result||null;if(before)out=merge(clean(before),s);st.put(out,STATE)}});ok=true}
 catch(e){const m=readMirror();if(m)out=merge(m,s)}
 const m=mirror(out);if(!ok&&!m)throw Error('full');
 if(before&&Date.now()-lastSnap>36e5)snapshot('Tự lưu',clean(before)).catch(()=>{});
 return out}

/* ---------- bản chụp trên máy ---------- */
let lastSnap=Date.now();
export async function snapshots(){try{return(await range('snap:')).map(([k,v])=>({key:k,at:v.at,why:v.why,state:clean(v.state)})).sort((a,b)=>b.at-a.at)}catch(e){return[]}}
export async function snapshot(why,state){lastSnap=Date.now();
 try{state=state||clean(await get(STATE));const n=count(state);if(!n.goals&&!n.mani&&!n.diary&&!n.photos&&!state.word.t)return;
  const L=await snapshots();if(L[0]&&same(L[0].state,state))return;
  const at=Math.max(Date.now(),(L[0]?.at||0)+1);await put('snap:'+at,{at,why,state});
  const days=new Set(),drop=[];L.forEach((s,i)=>{const d=ymd(new Date(s.at));if(i<40||(!days.has(d)&&days.size<90)){days.add(d);return}drop.push(s.key)});
  if(drop.length)await tx('readwrite',st=>drop.forEach(k=>st.delete(k)))}catch(e){}}

/* ---------- file sao lưu ---------- */
export async function toFile(s){const img={};for(const h of imgRefs(s)){const d=await getImg(h);if(d)img[h]=d}return JSON.stringify({app:'vision2027',v:2,at:new Date().toISOString(),state:s,img})}
export async function fromFile(raw){const d=JSON.parse(raw);if(d?.app!=='vision2027')throw Error('app');
 if(d.v===2){for(const x of Object.values(obj(d.img)))if(isImg(x))await putImg(x);return clean(d.state)}
 if(!Array.isArray(d.items))throw Error('app');return fromOld(d)}
export {isImg};
