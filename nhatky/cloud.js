/* Nơi lưu ngoài máy: kho GitHub RIÊNG TƯ leverup-data, thư mục nhatky/.
   Kho leverup-site là công khai nên không bao giờ ghi chữ hay ảnh của nhật ký vào đó. */
const KEY='nhatky-cloud',VB='vb2027-cloud',REPO='hanurot/leverup-data',DATA='nhatky/data.json',IMG='nhatky/img/';
const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch{return null}};
let cfg=read(KEY),checked=false;
/* Máy nào đã bật sao lưu cho Vision board thì dùng luôn mã đó, khỏi dán lại. */
if(!cfg){const v=read(VB);if(v?.token)cfg={token:v.token,at:0,err:''}}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(cfg))}catch{}};
export const info=()=>({on:!!cfg?.token,at:cfg?.at||0,err:cfg?.err||''});

const say=(s,b)=>s===401?'Mã truy cập sai hoặc đã hết hạn.':/rate limit/i.test(b)?'GitHub đang giới hạn số lần gọi, lát nữa sẽ tự thử lại.':s===403||s===404?'Mã này chưa vào được kho leverup-data. Kiểm tra đã tạo kho, đã chọn đúng kho đó và quyền Contents: Read and write.':`GitHub báo lỗi ${s}, lát nữa sẽ tự thử lại.`;
async function api(path,{method='GET',body,token=cfg?.token,raw}={}){
 let r;
 try{r=await fetch('https://api.github.com/repos/'+REPO+path,{method,cache:'no-store',headers:{Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined})}
 catch{throw Object.assign(Error('Đang không có mạng, có mạng sẽ tự sao lưu.'),{status:0})}
 if(!r.ok)throw Object.assign(Error(say(r.status,await r.text())),{status:r.status});
 return raw?r.blob():r.status===204?null:r.json();
}
const bytes=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0));
const b64=b=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(Error('Không đọc được ảnh để sao lưu.'));r.readAsDataURL(b)});
const mine=r=>{if(!r.private)throw Error('Kho leverup-data đang để công khai nên chưa sao lưu nhật ký vào đó. Vào Settings của kho, đổi sang Private rồi thử lại.')};

export async function connect(token){token=token.trim();mine(await api('',{token}));cfg={token,at:0,err:''};checked=true;keep()}
export function disconnect(){cfg={token:'',at:0,err:''};keep()}

export const names=p=>[p.id+'.'+p.e,p.id+'-s.jpg'];
const MIME={jpg:'image/jpeg',png:'image/png',webp:'image/webp',gif:'image/gif'};
export async function getImg(name){if(!cfg?.token)return null;const b=await api('/contents/'+IMG+name,{raw:true});return new Blob([b],{type:MIME[name.split('.').pop()]||'image/jpeg'})}

async function data(){
 let r;try{r=await api('/contents/'+DATA)}catch(e){if(e.status===404)return null;throw e}
 const c=r.content||(await api('/git/blobs/'+r.sha)).content;return{sha:r.sha,text:new TextDecoder().decode(bytes(c))}
}
async function tree(){try{return new Map((await api('/git/trees/HEAD?recursive=1')).tree.map(t=>[t.path,t.sha]))}catch(e){if(e.status===404||e.status===409)return new Map();throw e}}
const put=async(path,blob,message,sha)=>api('/contents/'+path,{method:'PUT',body:{message,content:await b64(blob),...(sha?{sha}:{})}});
const busy=e=>e.status===409||e.status===422;
async function tries(f){for(let n=0;;n++)try{return await f()}catch(e){if(e.status!==409||n>3)throw e;await new Promise(z=>setTimeout(z,400*(n+1)))}}

/* Mỗi trang ghi có giờ sửa m; hai máy cùng sửa thì bản sửa sau thắng. Trang đã xoá để lại dấu x để máy khác xoá theo. */
export function merge(a,b){const o=new Map(a.map(e=>[e.id,e]));for(const e of b){const c=o.get(e.id);if(!c||e.m>c.m)o.set(e.id,e)}return[...o.values()].sort((p,q)=>p.t-q.t||(p.id<q.id?-1:1))}

/* L: {list, apply, img, rev, step} do app.js đưa vào */
let running=null;
export function sync(L){
 if(!cfg?.token)return Promise.resolve();
 if(running)return running;
 return running=(async()=>{
  try{
   if(!checked){mine(await api(''));checked=true}
   for(let n=0;;n++){
    const rev=L.rev(),f=await data(),far=f?JSON.parse(f.text).entries||[]:[],all=merge(L.list(),far);
    await L.apply(all);
    const T=await tree(),up=[];
    for(const e of all)for(const p of e.p||[])for(const k of names(p)){
     const sha=T.get(IMG+k);
     if(e.x){if(sha)await tries(()=>api('/contents/'+IMG+k,{method:'DELETE',body:{message:'Xoá ảnh',sha}})).catch(x=>{if(x.status!==404)throw x})}
     else if(!sha)up.push(k)
    }
    let i=0;for(const k of up){const b=await L.img(k);i++;if(!b)continue;L.step(`Đang sao lưu ảnh, ${i}/${up.length}`);await tries(()=>put(IMG+k,b,'Thêm ảnh')).catch(x=>{if(x.status!==422)throw x})}
    const text=JSON.stringify({v:1,entries:all});
    if(!f||f.text!==text)try{await put(DATA,new Blob([text]),'Nhật ký',f?.sha)}catch(e){if(busy(e)&&n<5)continue;throw e}
    if(L.rev()!==rev&&n<5)continue;
    break
   }
   cfg={...cfg,at:Date.now(),err:''};keep()
  }catch(e){if(cfg?.token){cfg={...cfg,err:e.message};keep()}throw e}
  finally{running=null}
 })()
}
