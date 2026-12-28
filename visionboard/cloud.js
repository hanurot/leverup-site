/* Bản sao ngoài máy: một kho GitHub RIÊNG TƯ của chính người dùng.
   Mỗi lần sao lưu là một commit, nên mọi bản cũ đều còn và lấy lại được. */
import {clean,merge,text,imgRefs,getImg,putImg,isImg} from './store.js?v=8';
const KEY='vb2027-cloud',FILE='visionboard/data.json',DIR='visionboard/img';
export const REPO='hanurot/leverup-data';
let cfg=null;try{cfg=JSON.parse(localStorage.getItem(KEY)||'null')}catch(e){}
const keep=()=>{try{cfg?localStorage.setItem(KEY,JSON.stringify(cfg)):localStorage.removeItem(KEY)}catch(e){}};
export const info=()=>cfg?{on:true,at:cfg.at||0,err:cfg.err||''}:{on:false};

const say=(s,b)=>s===401?'Mã truy cập sai hoặc đã hết hạn.':/rate limit/i.test(b)?'GitHub đang giới hạn số lần gọi, lát nữa sẽ tự thử lại.':s===403||s===404?'Mã này chưa vào được kho leverup-data. Kiểm tra đã tạo kho, đã chọn đúng kho đó và quyền Contents: Read and write.':`GitHub báo lỗi ${s}, lát nữa sẽ tự thử lại.`;
async function api(path,{method='GET',body,token=cfg?.token}={}){let r;
 try{r=await fetch('https://api.github.com/repos/'+REPO+path,{method,cache:'no-store',headers:{Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',Authorization:'Bearer '+token},body:body?JSON.stringify(body):undefined})}
 catch(e){const x=Error('Đang không có mạng, có mạng sẽ tự sao lưu.');x.status=0;throw x}
 const t=await r.text();if(!r.ok){const x=Error(say(r.status,t));x.status=r.status;throw x}
 return t?JSON.parse(t):null}
const bytes=s=>Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)),utf=s=>new TextDecoder().decode(bytes(s));
const b64=s=>{const u=new TextEncoder().encode(s);let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(o)};
async function file(path,ref){let r;try{r=await api(`/contents/${path}${ref?'?ref='+ref:''}`)}catch(e){if(e.status===404)return null;throw e}
 if(!r.content)r={...r,content:(await api('/git/blobs/'+r.sha)).content};return r}

export async function connect(token){token=token.trim();const r=await api('',{token});
 if(!r.private){const e=Error('Kho leverup-data đang để công khai, ai cũng đọc được nhật ký. Vào Settings của kho đổi sang Private rồi thử lại.');throw e}
 cfg={token,at:0,err:''};keep()}
export function disconnect(){cfg=null;keep()}

let have=null;
async function remoteImgs(){if(!have)try{have=new Set((await api('/contents/'+DIR)).map(f=>f.name))}catch(e){if(e.status!==404)throw e;have=new Set}return have}
async function pullImgs(s,ref){const miss=[];for(const h of imgRefs(s))if(!await getImg(h))miss.push(h);
 for(const h of miss){const f=await file(`${DIR}/${h}.txt`,ref).catch(()=>null);if(f){const d=utf(f.content);if(isImg(d))await putImg(d)}}}
async function pushImgs(s){const R=await remoteImgs();for(const h of imgRefs(s)){if(R.has(h+'.txt'))continue;const d=await getImg(h);if(!d)continue;
 try{await api(`/contents/${DIR}/${h}.txt`,{method:'PUT',body:{message:'Thêm ảnh',content:b64(d)}})}catch(e){if(e.status!==422&&e.status!==409)throw e}R.add(h+'.txt')}}

/* Gộp với bản trên GitHub rồi mới ghi, nên điện thoại và máy tính không đè nhau. */
let running=null;
export function sync(get){if(!cfg)return Promise.resolve(null);if(running)return running.then(()=>sync(get));
 return running=(async()=>{try{for(let n=0;;n++){
   const f=await file(FILE),far=f?clean(JSON.parse(utf(f.content))):null,s=far?merge(get(),far):get(),out=text(s);
   if(far)await pullImgs(s);await pushImgs(s);
   if(!f||text(far)!==out){const d=new Date(),p=x=>String(x).padStart(2,'0');
    try{await api('/contents/'+FILE,{method:'PUT',body:{message:`Sao lưu ${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`,content:b64(out),...(f?{sha:f.sha}:{})}})}
    catch(e){if((e.status===409||e.status===422)&&n<3)continue;throw e}}
   cfg={...cfg,at:Date.now(),err:''};keep();return s}}
  catch(e){if(cfg){cfg={...cfg,err:e.message};keep()}throw e}finally{running=null}})()}

export async function versions(){return(await api(`/commits?path=${FILE}&per_page=60`)).map(c=>({key:c.sha,at:Date.parse(c.commit.committer.date)}))}
export async function version(sha){const f=await file(FILE,sha);if(!f)throw Error('Không đọc được bản này.');const s=clean(JSON.parse(utf(f.content)));await pullImgs(s);return s}
