/* Nén video ngay trong trình duyệt: bản xem đầy đủ, đoạn xem trước 5 giây, và ảnh bìa. */
const MAX=20e6; // mỗi video tối đa khoảng 20 MB
let lib;

export async function pack(file,progress){
 lib??=await import('./mediabunny.js');
 const {Input,Output,Conversion,BlobSource,BufferTarget,Mp4OutputFormat,CanvasSink,ALL_FORMATS}=lib;
 const input=new Input({source:new BlobSource(file),formats:ALL_FORMATS});
 let track;
 try{track=await input.getPrimaryVideoTrack()}catch(e){}
 if(!track)throw Error('Không đọc được file này. Hãy xuất video dạng MP4 (H.264) rồi thử lại.');
 if(!await track.canDecode())throw Error('Trình duyệt không mở được định dạng video này. Hãy xuất MP4 (H.264) trong DaVinci rồi thử lại.');
 const w=await track.getDisplayWidth(),h=await track.getDisplayHeight(),dur=await input.computeDuration();
 const size=short=>{const k=Math.min(1,short/Math.min(w,h)),even=n=>Math.max(2,Math.round(n*k/2)*2);return{width:even(w),height:even(h)}};
 const run=async(opt,from,to)=>{
  const target=new BufferTarget();
  const c=await Conversion.init({input,output:new Output({format:new Mp4OutputFormat({fastStart:'in-memory'}),target}),tracks:'primary',tags:{},showWarnings:false,...opt});
  if(!c.isValid||!c.utilizedTracks.some(t=>t.type==='video'))throw Error('Trình duyệt này không nén được video. Hãy mở trang bằng Chrome trên máy tính.');
  const lostSound=c.discardedTracks.some(d=>d.track.type==='audio'&&d.reason!=='discarded_by_user');
  c.onProgress=p=>progress(from+(to-from)*p);
  await c.execute();
  return{blob:new Blob([target.buffer],{type:'video/mp4'}),lostSound};
 };
 const rate=Math.min(2.3e6,Math.max(5e5,MAX*8/dur-128e3));
 const main=await run({video:{...size(720),fit:'fill',codec:'avc',bitrate:Math.round(rate),keyFrameInterval:2,forceTranscode:true},audio:{codec:'aac'}},0,.88);
 const start=dur>6.5?1:0;
 const loop=await run({video:{...size(360),fit:'fill',codec:'avc',bitrate:5e5,forceTranscode:true},audio:{discard:true},trim:{start,end:Math.min(dur,start+5)}},.88,.98);
 const shot=await new CanvasSink(track,{...size(540),fit:'fill'}).getCanvas(await track.getFirstTimestamp()+start);
 const cv=document.createElement('canvas');cv.width=shot.canvas.width;cv.height=shot.canvas.height;cv.getContext('2d').drawImage(shot.canvas,0,0);
 const img=await new Promise(r=>cv.toBlob(r,'image/jpeg',.86));
 input.dispose?.();progress(1);
 return{v:main.blob,loop:loop.blob,img,lostSound:main.lostSound,dur};
}
