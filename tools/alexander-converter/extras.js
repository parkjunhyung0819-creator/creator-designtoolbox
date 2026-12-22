'use strict';
function parsePages(s,n){
 if(!s.trim())return Array.from({length:n},(_,i)=>i+1);
 let a=[];for(let t of s.replace(/\s/g,'').split(',')){
 if(t==='0'){a.push(0);continue}
 if(!/^\d+(-\d+)?$/.test(t))throw Error('페이지 예시 1-3,5,4,0');
 let [x,y]=t.split('-').map(Number);y??=x;if(x<1||y<1||x>n||y>n||a.length+Math.abs(x-y)>5000)throw Error('페이지 범위를 확인하세요. 총 '+n+'페이지입니다.');
 for(let i=x;;i+=Math.sign(y-x)){a.push(i);if(i===y)break}
 }return a
}
async function pdfJob(files,o){
 let op=o.pdfOp,results=[],doc=await PDFLib.PDFDocument.create(),base=stem(files[0].name),result=(data,suffix='',e='pdf',info='')=>results.push({base:base+suffix,ext:e,file:asBlob(data,e==='pdf'?'application/pdf':undefined),info});
 let range=o.pages;
 if(op==='images'){
 for(let f of files){await checkpoint();let c=await imageCanvas(f),im=await doc.embedPng(await png(c)),w=c.width*72/o.ppi,h=c.height*72/o.ppi,p=doc.addPage([w,h]);p.drawImage(im,{width:w,height:h})}
 }else if(['png','jpg','tiff','text','ocr','compress','gray','extract'].includes(op)){
 let src=await pdfOpen(files[0]),ids=parsePages(range,src.numPages).filter(Boolean);if(!ids.length)throw Error('입력 PDF에서 한 페이지 이상 고르세요.');
 let text=[],serial=0;
 if(op==='compress'||op==='gray'){
 let attempt=async (dpi,quality)=>{let dst=await PDFLib.PDFDocument.create();for(let i of ids){await checkpoint();let pg=await src.getPage(i),v=pg.getViewport({scale:1}),c=await pdfRaster(src,i,dpi/72);
 if(op==='gray'){let t=ctx(c);t.filter='grayscale(1)';t.drawImage(toCanvas(c),0,0)}
 let im=await dst.embedJpg(await buf(await blob(c,'image/jpeg',quality))),p=dst.addPage([v.width,v.height]);p.drawImage(im,{width:v.width,height:v.height})}return dst.save()};
 let dpi=o.dpi,q=o.quality/100,res;for(let j=0;j<7;j++){res=await attempt(dpi,q);if(!o.pdfMB||res.length<=o.pdfMB*1e6)break;if(dpi<=48&&q<=.3||j===6)break;q=Math.max(.3,q*.84);dpi=Math.max(48,Math.round(dpi*.83))}
 result(res,'_압축','pdf',dpi+' ppi · '+(o.pdfMB&&res.length>o.pdfMB*1e6?'목표 초과':'래스터 PDF'));src.destroy();return results
 }
 for(let i of ids){await checkpoint();let pg=await src.getPage(i),suffix='_p'+String(i).padStart(3,'0');
 if(op==='text')text.push((await pg.getTextContent()).items.map(v=>v.str+(v.hasEOL?'\n':' ')).join(''));
 else if(op==='extract'){
 let ops=await pg.getOperatorList();for(let [k,fn] of ops.fnArray.entries()){if(![pdfjsLib.OPS.paintImageXObject,pdfjsLib.OPS.paintInlineImageXObject].includes(fn))continue;let id=ops.argsArray[k][0],im=typeof id==='string'?await new Promise(r=>(id.startsWith('g_')?pg.commonObjs:pg.objs).get(id,r)):id; if(!im)continue;
 let c=canvas(im.width,im.height),t=ctx(c);if(im.bitmap)t.drawImage(im.bitmap,0,0);else if(im.data){let d=t.createImageData(c.width,c.height);if(im.data.length===d.data.length)d.data.set(im.data);else if(im.data.length===c.width*c.height*3){for(let j=0,h=0;j<im.data.length;j+=3,h+=4){d.data[h]=im.data[j];d.data[h+1]=im.data[j+1];d.data[h+2]=im.data[j+2];d.data[h+3]=255}}else continue;t.putImageData(d,0,0)}else continue;result(await blob(c),suffix+'_'+(++serial),'png',c.width+' × '+c.height)}
 }else{let c=await pdfRaster(src,i,o.dpi/72);if(op==='ocr')text.push(await recognize(c));else result(await encode(c,{format:op,ppi:o.dpi},o.quality/100),suffix,op,c.width+' × '+c.height)}}
 if(text.length)result(text.join('\n\n\f\n\n'),'_본문','txt');src.destroy();if(!results.length)throw Error('추출 가능한 이미지가 없어요. 페이지를 PNG로 저장해 보세요.');return results
 }else{
 for(let f of files){await checkpoint();let d=await PDFLib.PDFDocument.load(await f.arrayBuffer(),{updateMetadata:false}),ids=parsePages(range,d.getPageCount());
 if(op==='reverse')ids.reverse();if(op==='odd'||op==='even')ids=ids.filter(i=>i%2===(op==='odd'?1:0));
 let cp=await doc.copyPages(d,ids.filter(Boolean).map(i=>i-1));for(let id of ids){let p=id?doc.addPage(cp.shift()):doc.addPage([210*P,297*P]);if(o.rotate)p.setRotation(PDFLib.degrees((p.getRotation().angle+o.rotate)%360))}
 }}
 if(!doc.getPageCount())throw Error('출력할 페이지가 없어요.');
 let n=doc.getPageCount();
 if(['split','cover','groups'].includes(op)){
 let chunks=op==='cover'?[[0],Array.from({length:n-1},(_,i)=>i+1)]:[],size=op==='groups'?o.group:1;
 if(op!=='cover')for(let i=0;i<n;i+=size)chunks.push(Array.from({length:Math.min(size,n-i)},(_,j)=>i+j));
 for(let [j,ids] of chunks.entries()){if(!ids.length)continue;let d=await PDFLib.PDFDocument.create();for(let p of await d.copyPages(doc,ids))d.addPage(p);result(await d.save(),op==='cover'?(j===0?'_표지':'_내지'):'_'+String(j+1).padStart(3,'0'))}return results
 }
 if(['spread','nup','paper','join'].includes(op)){
 let d=await PDFLib.PDFDocument.create(),m=o.margin*P;let p;
 for(let [i,a] of doc.getPages().entries()){
 if(a.getRotation().angle%360)throw Error('회전 속성이 있는 페이지예요. 먼저 압축으로 방향을 고정하고 다시 시도하세요.');
 let {x,y,width:w,height:h}=a.getCropBox();
 if(op==='spread'){for(let k=0;k<2;k++){p=d.addPage([w/2,h]);if(a.node.Contents())p.drawPage(await d.embedPage(a,{left:x+k*w/2,bottom:y,right:x+(k+1)*w/2,top:y+h}))}}
 else{
 let count=op==='nup'?Number(o.nup):op==='join'?2:1,cols=count===1?1:count===9?3:2,rows=count/cols;
 if(i%count===0){let [W,H]=paper[o.sheet].map(x=>x*P);if(o.land)[W,H]=[H,W];if(op==='join'){W=w*2+2*m;H=h+2*m}p=d.addPage([W,H])}
 let cw=(p.getWidth()-2*m)/cols,ch=(p.getHeight()-2*m)/rows,s=Math.min(cw/w,ch/h);if(s<=0)throw Error('여백 설정을 줄여 주세요.');
 if(a.node.Contents())p.drawPage(await d.embedPage(a,{left:x,bottom:y,right:x+w,top:y+h}),{x:m+i%cols*cw+(cw-w*s)/2,y:p.getHeight()-m-(Math.floor(i%count/cols)+1)*ch+(ch-h*s)/2,width:w*s,height:h*s})
 }}
 doc=d
 }
 if(o.numbers){let font=await doc.embedFont(PDFLib.StandardFonts.Helvetica);doc.getPages().forEach((a,i)=>{let t=String(i+o.first);a.drawText(t,{x:(a.getWidth()-font.widthOfTextAtSize(t,10))/2,y:12,size:10,font})})}
 if(o.pdfMark){let c=canvas(1400,150),t=ctx(c);t.font='bold 100px "Noto Sans KR Variable", sans-serif';t.textAlign='center';t.fillStyle='#444';t.fillText(o.pdfMark,700,110,1360);let img=await doc.embedPng(await png(c));for(let a of doc.getPages())a.drawImage(img,{x:a.getWidth()*.1,y:a.getHeight()*.46,width:a.getWidth()*.8,height:a.getWidth()*.086,opacity:.27})}
 if(o.title)doc.setTitle(o.title);if(o.author)doc.setAuthor(o.author);
 result(await doc.save(),'_편집','pdf',doc.getPageCount()+'페이지');return results
}
let ocrWorker;
async function recognize(c){
 if(!ocrWorker){await Promise.all([use('ocr'),use('ocrdata')]);let url=URL.createObjectURL(new Blob([OCRSOURCE],{type:'text/javascript'}));ocrWorker=await Tesseract.createWorker(['kor','eng'].map(code=>({code,data:b64bytes(LANGS[code])})),1,{workerPath:url,workerBlobURL:false,cacheMethod:'none',errorHandler:e=>console.warn(e)});URL.revokeObjectURL(url)}
 return (await ocrWorker.recognize(c)).data.text
}
let currentWorker=null;
async function mediaJob(files,o){
 let op=o.mediaOp,e=o.codec,inputs=[],args=['-hide_banner','-loglevel','error'],f=files[0],ext0=ext(f.name),base=stem(f.name),multi=op==='frames';
 if(op==='sequence'||op==='scan'){files=[...files].sort((a,b)=>Number(seqName(a))-Number(seqName(b))||a.name.localeCompare(b.name,undefined,{numeric:true}));let nums=files.map((f,i)=>Number(seqName(f,i))),missing=[],dup=[],bad=[];
 for(let i=0;i<nums.length;i++){if(i&&nums[i]===nums[i-1])dup.push(nums[i]);if(i)for(let n=nums[i-1]+1;n<nums[i]&&missing.length<10000;n++)missing.push(n)}
 if(op==='scan'){for(let a of files){await checkpoint();try{if(['exr','hdr'].includes(ext(a.name))){if(a.size<16)bad.push(a.name)}else await imageOf(a)}catch{bad.push(a.name)}}let info=`${files.length}장 · ${fmt(files.length/o.fps)}초 · 누락 ${missing.length} · 번호 중복 ${dup.length} · 읽기 실패 ${bad.length}`;return [{base:'시퀀스_검사',ext:'txt',file:asBlob(info+'\n누락 (최대 1만 건) '+missing.join(', ')+'\n번호 중복 '+dup.join(', ')+'\n읽기 실패 '+bad.join(', ')+'\nEXR·HDR은 파일 크기만 검사합니다.'),info:info+(missing.length?' / '+missing.slice(0,20).join(', '):'')}]}
 if(files.some(a=>ext(a.name)!==ext0))throw Error('같은 형식의 시퀀스만 선택하세요.');args.push('-framerate',String(o.fps),'-i','in%06d.'+ext0)
 }else if(op==='concat'){args.push('-f','concat','-safe','1','-i','list.txt');inputs.push({name:'list.txt',bytes:new TextEncoder().encode(files.map((a,i)=>'file in'+String(i).padStart(6,'0')+'.'+ext(a.name)).join('\n'))})}
 else{if(o.begin>0)args.push('-ss',String(o.begin));args.push('-i','in000000.'+ext0);if(o.duration>0)args.push('-t',String(o.duration))}
 if(files.reduce((s,f)=>s+f.size,0)>420*1048576)throw Error('브라우저 메모리를 위해 420 MiB 이하로 나눠 주세요.');
 for(let [i,a] of files.entries()){if(!/^[a-z0-9]+$/.test(ext(a.name)))throw Error('확장자를 확인해 주세요.');inputs.push({name:'in'+String(i).padStart(6,'0')+'.'+ext(a.name),bytes:await buf(a)})}
 let video=['mp4','mov','webm','mkv','gif','avi'].includes(e),vf=[],af=[];
 if(o.vw||o.vh){let w=o.vw||-2,h=o.vh||-2;vf.push(o.letter&&o.vw&&o.vh?`scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2`:`scale=${w}:${h}`)}
 if(o.vrot)vf.push(o.vrot==='180'?'hflip,vflip':o.vrot==='90'?'transpose=1':'transpose=2');
 if(o.reverse){vf.push('reverse');af.push('areverse')}
 if(+o.speed!==1){vf.push('setpts=PTS/'+o.speed);af.push('atempo='+o.speed)}
 if(o.normalize)af.push('loudnorm=I='+o.lufs+':TP=-1.5:LRA=11');
 if(o.fade>0)af.push('afade=t=in:st=0:d='+o.fade);if(o.fadeOut&&o.duration>o.fadeOut)af.push('afade=t=out:st='+(o.duration-o.fadeOut)+':d='+o.fadeOut);
 if(o.silence)af.push('silenceremove=start_periods=1:start_duration=0.1:start_threshold=-45dB');
 if(op==='wave'){e='png';args.push('-filter_complex','showwavespic=s=1600x360:colors=0x997aff','-frames:v','1')}
 else if(op==='thumb'||multi){e='png';if(multi)vf.unshift('fps=1/'+o.interval);else args.push('-frames:v','1');if(vf.length)args.push('-vf',vf.join(','));args.push('-an')}
 else if(op==='subtitle'){e='srt';args.push('-map','0:s:0')}
 else{
 if(video){
 let vc=e==='gif'?'gif':e==='webm'?'libvpx-vp9':e==='avi'?'mpeg4':e==='mov'&&o.videoCodec==='prores_ks'?'prores_ks':o.videoCodec==='prores_ks'?'libx264':o.videoCodec;
 if(vc!=='gif')vf.push('scale=trunc(iw/2)*2:trunc(ih/2)*2');if(o.forceFPS||op==='sequence')vf.push('fps='+o.fps);
 if(vf.length)args.push('-vf',vf.join(','));args.push('-c:v',vc);
 if(vc==='libx264'||vc==='libx265')args.push('-preset','ultrafast','-pix_fmt','yuv420p');if(vc==='libvpx-vp9')args.push('-deadline','realtime','-cpu-used','6');
 if(vc!=='gif'&&vc!=='prores_ks'){let rate=o.vtarget&&o.duration?Math.max(60,Math.floor(o.vtarget*8192*.96/o.duration-o.ab)):o.vb;args.push('-b:v',rate+'k')}
 if(o.mute||e==='gif'||op==='sequence')args.push('-an');else args.push('-c:a',e==='webm'?'libopus':'aac','-b:a',o.ab+'k')
 }else{
 args.push('-vn','-c:a',({wav:'pcm_s'+o.depth+'le',mp3:'libmp3lame',flac:'flac',m4a:'aac',aac:'aac',opus:'libopus',ogg:'libvorbis',aiff:'pcm_s16be'})[e]);if(!['wav','flac','aiff'].includes(e))args.push('-b:a',o.ab+'k')
 }
 if(!video||!o.mute&&e!=='gif'&&op!=='sequence'){if(af.length)args.push('-af',af.join(','));if(o.channels!=='keep')args.push('-ac',o.channels);if(o.sr!=='keep')args.push('-ar',e==='opus'||e==='webm'?'48000':o.sr)}
 }
 let out=multi?'frame%06d.png':'out.'+e;args.push('-map_metadata','-1','-threads','1',out);await use('ff');
 let src=URL.createObjectURL(new Blob([FF_SRC],{type:'text/javascript'})),worker=currentWorker=new Worker(src),wasm=b64bytes(FF_WASM);
 try{let arr=await new Promise((res,rej)=>{worker.onmessage=({data})=>{if(data.arr)res(data.arr);else if(data.error)rej(Error(data.error));else if(data.progress>0&&data.progress<=1)txt('progress','미디어 변환 '+Math.round(data.progress*100)+'%')};worker.onerror=e=>rej(Error(e.message||'미디어 엔진 실행 실패'));worker.cancel=()=>rej(Error('중단됨'));worker.postMessage({inputs,wasm,args,out,multi},[wasm.buffer,...inputs.map(a=>a.bytes.buffer)])});if(multi){let z=new JSZip();arr.forEach(a=>z.file(a.name,a.data));return [{base:base+'_frames',ext:'zip',file:await zipBlob(z),info:arr.length+'프레임'}]}
 if(!arr[0].data.length)throw Error('해당 구간에 출력할 데이터가 없어요.');return [{base,ext:e,file:asBlob(arr[0].data),info:op==='sequence'?files.length+'장 → '+fmt(files.length/o.fps)+'초':e.toUpperCase()}]}finally{worker.terminate();currentWorker=null;URL.revokeObjectURL(src)}
}

let cpTable;
function encode949(s){if(!cpTable){cpTable=new Map();let dec=new TextDecoder('euc-kr');for(let i=129;i<=254;i++)for(let j=65;j<=254;j++){let v=dec.decode(new Uint8Array([i,j]));if(v.length===1&&v!=='�')cpTable.set(v,[i,j])}}
 let a=[];for(let ch of s){if(ch.charCodeAt(0)<128)a.push(ch.charCodeAt(0));else if(cpTable.has(ch))a.push(...cpTable.get(ch));else throw Error('CP949로 표현할 수 없는 문자 '+ch)}return new Uint8Array(a)}
function subtitles(s,o,e){
 let stamp=t=>{let x=t.replace(',','.').split(':').map(Number);return x.reduce((v,n)=>v*60+n,0)},fmtT=t=>{let n=Math.round(1000*Math.max(0,t*o.fpsFrom/o.fpsTo+o.sync));return [Math.floor(n/3600000),Math.floor(n/60000)%60,Math.floor(n/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+(o.docOp==='srt'?',':'.')+String(n%1000).padStart(3,'0')};
 let rows=[];if(e==='ass'){for(let l of s.split('\n'))if(/^Dialogue:/i.test(l)){let a=l.split(',');rows.push([stamp(a[1]),stamp(a[2]),a.slice(9).join(',').replace(/\\N/g,'\n').replace(/\{.*?\}/g,'')])}}
 else if(e==='smi'){let m=[...s.matchAll(/<sync[^>]*start\s*=\s*["']?(\d+)[^>]*>([\s\S]*?)(?=<sync|$)/gi)];for(let [i,r] of m.entries()){let t=r[2].replace(/<br\s*\/?>/gi,'\n').replace(/<[^>]+>|&nbsp;/gi,'').trim();if(t)rows.push([r[1]/1000,m[i+1]?m[i+1][1]/1000:r[1]/1000+2,t])}}
 else for(let q of s.split(/\n\s*\n/)){let a=q.match(/([\d:]+[,.]\d+)\s*-->\s*([\d:]+[,.]\d+)[^\n]*\n([\s\S]*)/);if(a)rows.push([stamp(a[1]),stamp(a[2]),a[3].trim()])}
 if(!rows.length)throw Error('시간 코드가 있는 자막을 확인하세요.');return (o.docOp==='vtt'?'WEBVTT\n\n':'')+rows.map(([a,b,t],i)=>o.docOp==='dialogue'?t:(o.docOp==='srt'?i+1+'\n':'')+fmtT(a)+' --> '+fmtT(b)+'\n'+t).join('\n\n')
}
async function documentJob(f,o){
 let op=o.docOp,e=ext(f.name),t='',data,info='',out='txt',u=await buf(f);
 if(['xlsx','xls'].includes(e)||op==='xlsx'){await use('xlsx');let d=XLSX.read(u,{type:'array',codepage:65001});if(op==='xlsx'){data=XLSX.write(d,{type:'array',bookType:'xlsx'});out='xlsx'}else{t=XLSX.utils.sheet_to_csv(d.Sheets[d.SheetNames[0]]);out='csv';info='첫 번째 시트'}}
 else if(['docx','hwpx','pptx','epub'].includes(e)){let z=await JSZip.loadAsync(u),pattern={docx:/^word\/document\.xml$/,hwpx:/^Contents\/section\d+\.xml$/,pptx:/^ppt\/slides\/slide\d+\.xml$/,epub:/\.x?html?$/i}[e];for(let n of Object.keys(z.files).filter(x=>pattern.test(x)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))){let raw=await z.file(n).async('string'),dom=new DOMParser().parseFromString(raw,'application/xml');let nodes=Array.from(dom.getElementsByTagNameNS('*','p'));t+=(nodes.length?nodes.map(x=>x.textContent).join('\n'):dom.documentElement.textContent)+'\n\n'}if(!t.trim())throw Error('본문을 찾지 못했어요.');info='텍스트 추출 · 서식 제외'}
 else{t=new TextDecoder(o.inputEnc).decode(u).replace(/\r\n?/g,'\n');
 if(['srt','vtt','dialogue'].includes(op)){t=subtitles(t,o,e);out=op==='dialogue'?'txt':op}
 if(op==='json'){if(e==='xml'){let dom=new DOMParser().parseFromString(t,'application/xml'),asObj=node=>({name:node.nodeName,attributes:Object.fromEntries([...node.attributes].map(a=>[a.name,a.value])),value:node.children.length?[...node.children].map(asObj):node.textContent});t=JSON.stringify(asObj(dom.documentElement),null,2)}else t=JSON.stringify(Papa.parse(t,{header:true,skipEmptyLines:true}).data,null,2);out='json'}
 if(op==='csv'){t=Papa.unparse(JSON.parse(t),{escapeFormulae:true});out='csv'}
 if(op==='table'){let a=Papa.parse(t,{skipEmptyLines:true}).data;let rows=a.map(row=>'| '+row.map(s=>s.replaceAll('|','\\|')).join(' | ')+' |');rows.splice(1,0,'| '+a[0].map(()=> '---').join(' | ')+' |');t=rows.join('\n');out='md'}
 if(op==='html'){await use('marked');let h=marked.parse(t);t='<!doctype html><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><style>body{font:16px/1.7 sans-serif;max-width:48rem;margin:2rem auto}</style>'+h;out='html'}
 if(op==='clean'||op==='md'||op==='pdf'){if(['html','htm'].includes(e))t=t.replace(/<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>/gi,'').replace(/<(br|\/p|\/div)[^>]*>/gi,'\n').replace(/<[^>]*>/g,'');if(op==='md')out='md';
 t=t.normalize(o.norm);if(o.spaces)t=t.replace(/[ \t]+/g,' ').replace(/\n{3,}/g,'\n\n');if(o.uniq)t=[...new Set(t.split('\n'))].join('\n');if(o.lower==='upper')t=t.toUpperCase();if(o.lower==='lower')t=t.toLowerCase();if(o.find)t=o.regex?t.replace(new RegExp(o.find,'gu'),o.replace):t.replaceAll(o.find,o.replace);if(o.number)t=t.split('\n').map((x,i)=>(i+1)+'. '+x).join('\n');
 }}
 if(op==='pdf'){await document.fonts.ready;let doc=await PDFLib.PDFDocument.create(),a=canvas(1240,1754),c=ctx(a),y=102;
 function clear(){c.fillStyle='#fff';c.fillRect(0,0,a.width,a.height);c.fillStyle='#111';c.font='26px "Noto Sans KR Variable",sans-serif';y=102}
 async function flush(){let p=doc.addPage([210*P,297*P]);p.drawImage(await doc.embedPng(await png(a)),{width:p.getWidth(),height:p.getHeight()});clear()}
 clear();for(let line of t.split('\n')){let part='',w=0;for(let ch of line){let cw=c.measureText(ch).width;if(w+cw>1080){c.fillText(part,80,y);y+=42;part='';w=0;if(y>1660)await flush()}part+=ch;w+=cw}c.fillText(part,80,y);y+=42;if(y>1660)await flush()}if(y>102||!doc.getPageCount())await flush();out='pdf';data=await doc.save();info='텍스트 재조판 · '+doc.getPageCount()+'쪽'}
 if(!data){info=info||[...t].length+'자 · '+t.split(/\s+/).filter(Boolean).length+'단어 · 원고지 '+Math.ceil([...t].length/200)+'매';data=o.outEnc==='cp949'?encode949(t):(out==='csv'?'\ufeff':'')+t}
 return [{base:stem(f.name),ext:out,file:asBlob(data),info}]
}
async function fontJob(f,o){
 let a=await buf(f),e=ext(f.name),out=o.fontOp;
 if(e==='woff2'||out==='woff2')await use('woff');if(e==='woff2')a=await Woff.decompress(a);
 let result=(file,ext,info)=>[{file:asBlob(file),ext,base:stem(f.name),info}];
 if(out==='woff2'){if(e==='woff')throw Error('웹폰트 생성에는 원본 TTF·OTF를 사용하세요.');return result(await Woff.compress(a),'woff2','WOFF2 웹폰트')}
 if(out==='restore'){if(e!=='woff2')throw Error('복원할 WOFF2를 선택하세요.');return result(a,String.fromCharCode(...a.slice(0,4))==='OTTO'?'otf':'ttf','원본 컨테이너 복원')}
 await use('opentype');let ft=opentype.parse(a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)),miss=[...new Set([...o.sentence].filter(ch=>!ft.charToGlyphIndex(ch)))],n=ft.names.familyName||ft.names.fontFamily||{},name=n.ko||n.en||stem(f.name);
 if(out==='css')return result("@font-face {\n font-family: '"+name.replaceAll("'","\\'")+"';\n src: url('./"+encodeURIComponent(f.name)+"');\n font-display: swap;\n}",'css',name);
 let count=0;for(let k=0xac00;k<=0xd7a3;k++)if(ft.charToGlyphIndex(String.fromCharCode(k)))count++;
 return result(JSON.stringify({name,hangulSyllables:count,numGlyphs:ft.numGlyphs,missing:miss,axes:ft.tables.fvar?.axes,names:ft.names},null,2),'json',name+' · 한글 '+count+'자 · 누락 '+(miss.join(' ')||'없음'))
}
async function fileJobs(fs,o){
 let out=[],seen=new Set(),rows=[['경로','바이트','확장자','실제 형식','검사']],ordered=[...fs];if(o.order==='name')ordered.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));if(o.order==='date')ordered.sort((a,b)=>a.lastModified-b.lastModified);
 for(let [i,f] of ordered.entries()){
 await checkpoint();let e=ext(f.name),base=stem(f.name).normalize('NFC'),dir=o.tree&&f.webkitRelativePath?f.webkitRelativePath.split('/').slice(0,-1).map(safe).join('/')+'/':'';
 if(o.fileOp==='unzip'){let z=await JSZip.loadAsync(f);for(let [path,zf] of Object.entries(z.files)){if(zf.dir)continue;let arr=path.split('/').map(safe),last=arr.pop();out.push({file:await zf.async('blob'),ext:last.includes('.')?ext(last):'',base:last.includes('.')?stem(last):last,dir:arr.length?arr.join('/')+'/':''})}continue}
 if(['audit','dedup'].includes(o.fileOp)){
 let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))).join('-'),dup=seen.has(hash);seen.add(hash);if(o.fileOp==='dedup'&&dup)continue;
 let h=await buf(f.slice(0,20)),s=String.fromCharCode(...h),actual=s.startsWith('\x89PNG')?'png':h[0]===255&&h[1]===216?'jpg':s.startsWith('%PDF')?'pdf':s.startsWith('8BPS')?'psd':s.startsWith('GIF')?'gif':s.includes('WEBP')?'webp':s.startsWith('PK')?'zip':'',stat=[dup?'중복':'',!f.size?'빈 파일':'',actual&&actual!==e&&!(e==='jpeg'&&actual==='jpg')&&!(actual==='zip'&&['pptx','docx','xlsx','epub','hwpx'].includes(e))&&!(actual==='pdf'&&e==='ai')?'확장자 확인':''].filter(Boolean);if(kind(f)==='image')try{await imageCanvas(f)}catch{stat.push('이미지 읽기 실패')}
 rows.push([f.webkitRelativePath||f.name,f.size,e,actual,stat.join(' · ')||'—']);if(o.fileOp==='audit')continue
 }
 if(o.fileOp==='sort')dir=kind(f)+'/'+dir;if(o.fileOp==='size')dir=(f.size<1048576?'1MiB미만':f.size<10485760?'1-10MiB':'10MiB이상')+'/'+dir;
 if(o.fileOp==='pixels'&&kind(f)==='image'){let c=await imageCanvas(f);dir=c.width+'x'+c.height+'/'+dir}
 if(o.removeSpace)base=base.replace(/\s+/g,'');if(o.cleanName)base=base.replace(/[^\p{L}\p{N}_. -]/gu,'');if(o.replaceName)base=base.replaceAll(o.replaceName,o.withName);
 out.push({file:f,base:f.name.includes('.')?base:f.name,ext:f.name.includes('.')?(o.upperExt?e.toUpperCase():e):'',dir})
 }
 if(o.fileOp==='audit')out.push({base:'파일검사',ext:'csv',file:asBlob('\ufeff'+Papa.unparse(rows,{escapeFormulae:true})),info:fs.length+'개 검사'});return out
}

