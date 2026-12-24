/* Đọc và ghi kho GitHub. Mỗi lần lưu là một commit gồm mọi thay đổi. */
export const REPO='hanurot/leverup-site',DIR='hanuredit-portfolio/',BRANCH='main';
const API='https://api.github.com/repos/'+REPO;
let token='';
export const setToken=t=>token=t;

const say=(s,b)=>s===401?'Mã truy cập sai hoặc đã hết hạn.':s===403||s===404?(/rate limit/i.test(b)?'GitHub đang giới hạn số lần gọi, chờ vài phút rồi thử lại.':'Mã này chưa có quyền ghi vào leverup-site. Tạo lại mã, nhớ chọn đúng kho leverup-site và quyền Contents: Read and write.'):s===413||s===422?'GitHub không nhận dữ liệu này (có thể file quá nặng).':`GitHub báo lỗi ${s}. Thử lại sau ít phút.`;
export class GitError extends Error{constructor(s,b){super(say(s,b));this.status=s}}

export function api(path,{method='GET',body,progress}={}){
 return new Promise((ok,no)=>{
  const x=new XMLHttpRequest();x.open(method,API+path+(method==='GET'?(path.includes('?')?'&':'?')+'_='+Date.now():''));
  x.setRequestHeader('Accept','application/vnd.github+json');x.setRequestHeader('X-GitHub-Api-Version','2022-11-28');
  if(token)x.setRequestHeader('Authorization','Bearer '+token);
  if(progress)x.upload.onprogress=e=>e.lengthComputable&&progress(e.loaded/e.total);
  x.onload=()=>{x.status<300?ok(x.responseText?JSON.parse(x.responseText):null):no(new GitError(x.status,x.responseText))};
  x.onerror=()=>no(Error('Không kết nối được GitHub. Kiểm tra mạng rồi thử lại.'));
  x.send(body?JSON.stringify(body):null);
 });
}
const b64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.slice(r.result.indexOf(',')+1));r.onerror=()=>no(Error('Không đọc được file.'));r.readAsDataURL(blob)});
const text=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g,'')),c=>c.charCodeAt(0)));
export const parse=t=>JSON.parse(t.slice(t.indexOf('{'),t.lastIndexOf('}')+1));

export const canWrite=()=>api('/git/blobs',{method:'POST',body:{content:'ok',encoding:'utf-8'}});
export async function load(ref=BRANCH){const r=await api(`/contents/${DIR}data.js?ref=${ref}`);return{data:parse(text(r.content)),sha:r.sha}}
export const history=()=>api(`/commits?path=${DIR}data.js&sha=${BRANCH}&per_page=20`);
export async function files(ref){const r=await api(`/git/trees/${ref}?recursive=1`);return new Map(r.tree.filter(t=>t.type==='blob').map(t=>[t.path,t]))}

/* add: Map đường dẫn -> Blob; reuse: Map đường dẫn -> sha có sẵn; drop: danh sách đường dẫn cần xóa */
export async function commit({add,reuse=new Map(),drop=[],message,expect,progress}){
 const total=[...add.values()].reduce((a,b)=>a+b.size,0)||1;let done=0;const tree=[];
 for(const[path,blob]of add){
  const r=await api('/git/blobs',{method:'POST',body:{content:await b64(blob),encoding:'base64'},progress:p=>progress((done+blob.size*p)/total)});
  done+=blob.size;progress(done/total);tree.push({path:DIR+path,mode:'100644',type:'blob',sha:r.sha});
 }
 for(const[path,sha]of reuse)tree.push({path:DIR+path,mode:'100644',type:'blob',sha});
 for(const path of drop)tree.push({path:DIR+path,mode:'100644',type:'blob',sha:null});
 for(let n=0;;n++){
  const head=(await api('/git/ref/heads/'+BRANCH)).object.sha;
  if(expect){const now=(await api(`/contents/${DIR}data.js?ref=${head}`)).sha;if(now!==expect){const e=Error('changed');e.code='changed';throw e}}
  const base=(await api('/git/commits/'+head)).tree.sha;
  const t=await api('/git/trees',{method:'POST',body:{base_tree:base,tree}});
  const c=await api('/git/commits',{method:'POST',body:{message,tree:t.sha,parents:[head]}});
  try{await api('/git/refs/heads/'+BRANCH,{method:'PATCH',body:{sha:c.sha}});return tree.find(f=>f.path===DIR+'data.js')?.sha}
  catch(e){if(e.status!==422||n>2)throw e}
 }
}
