function filename(o,base,e,i){
 let d=new Date(),date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join(''),map={원본:base,학번:o.sid,이름:o.person,과제명:o.task,확장자:e,날짜:date},pat=o.pattern.replace(/\.?\{확장자\}$/,'').replace(/\{번호(?::(\d+))?\}/g,(_,n)=>String(i+o.from).padStart(Math.min(12,Number(n)||1),'0')).replace(/\{(원본|학번|이름|과제명|확장자|날짜)\}/g,(_,k)=>map[k]);
 return safe(o.prefix+(pat||base)+o.suffix)+(e?'.'+safe(e):'')
}
function reorder(id,callback){let drag=-1;for(let t of all('[data-idx]',$(id))){t.ondragstart=e=>{if(e.target.matches('input,select,textarea')){e.preventDefault();return}drag=+t.dataset.idx;e.dataTransfer.setData('text/plain',drag);t.style.opacity=.45};t.ondragend=()=>t.style.opacity=1;t.ondragover=e=>e.preventDefault();t.ondrop=e=>{if(drag<0)return;e.preventDefault();callback(drag,+t.dataset.idx);drag=-1}}}
async function addFiles(fs){
 if(!fs.length||running)return;
 let empty=!files.length;
 for(let f of fs)files.push({f,on:true,url:URL.createObjectURL(f)});
 if(empty){selected=0;if(!presetChosen)jobs=[forMode(Object.hasOwn(modes,cat)?cat:kind(fs[0]))];ji=0}cat='all';navigate('all')
}
function workspace(){renderFiles();editor();preview()}
function runLabel(){let n=enabled().length;$('run').disabled=!n||running;html('run',icon('Play')+n+'개 파일 변환'+(jobs.length>1?' · '+jobs.length+'가지 출력':''));txt('fileCount','파일 '+files.length);txt('fileSize',n+'개 선택 · '+bytes(listSum(enabled())));$('allFiles').checked=!!n&&n===files.length;$('allFiles').indeterminate=n>0&&n<files.length}
function renderFiles(){
 html('fileList',files.map(({f,on,url},i)=>`<div id="item${i}" class="file ${i===selected?'on':''}" draggable="true" data-idx="${i}"><input aria-label="선택 ${i+1}" id="check${i}" type="checkbox" ${on?'checked':''}>${['png','jpg','jpeg','gif','webp','avif','bmp'].includes(ext(f.name))&&i<100?'<img class="thumb" draggable="false" loading="lazy" src="'+url+'">':'<div class="thumb">'+icon(icons[kind(f)])+'</div>'}<div class="grow"><b class="ell" title="${esc(f.name)}">${esc(f.name)}</b><small>${bytes(f.size)}</small></div></div>`).join(''));
 files.forEach((a,i)=>{on('item'+i,e=>{if(e.target.tagName==='INPUT')return;$('item'+selected)?.classList.remove('on');selected=i;$('item'+i).classList.add('on');scale=1;preview();updateName()});on('check'+i,()=>{a.on=ck('check'+i);runLabel()},'change')});
 reorder('fileList',(i,j)=>{let f=files[selected];files.splice(j,0,files.splice(i,1)[0]);selected=files.indexOf(f);renderFiles()});runLabel()
}
async function pageSorter(){
 let f=files[selected].f;if(!pdfLike(f))throw Error('PDF 한 개를 선택해 주세요.');
 let d=await pdfOpen(f),o=job(),ids=parsePages(o.pages,d.numPages),th={};if(ids.length>160){d.destroy();throw Error('160쪽씩 범위를 지정해 편집해 주세요.')}
 modal('페이지 편집',`<small>카드를 끌어 순서를 바꾸고 +로 복제하세요. 변경한 순서는 페이지 입력란에도 표시돼요.</small><div class="pagenodes scroll" id="nodes"></div><div class="duo">${btn('blank','빈 쪽 추가','Plus')}${btn('applypages','순서 적용','Check','solid')}</div>`);
 function paint(){if(!$('nodes'))return;html('nodes',ids.map((n,i)=>`<div data-idx="${i}" draggable="true"><img draggable="false" ${th[n]?'src="'+th[n]+'"':''} alt="${n||'빈 쪽'}"><div class="between"><small>${n||'빈'}</small>${btn('dup'+i,'','Plus','mini flat','복제')}${btn('del'+i,'','X','mini flat','삭제')}</div></div>`).join(''));reorder('nodes',(i,j)=>{ids.splice(j,0,ids.splice(i,1)[0]);paint()});ids.forEach((n,i)=>{on('dup'+i,()=>{ids.splice(i,0,n);paint()});on('del'+i,()=>{ids.splice(i,1);paint()})})}
 on('blank',()=>{ids.push(0);paint()});on('applypages',()=>{if(!ids.length)return toast('최소 한 쪽이 필요해요.');o.pages=ids.join(',');set('pages',o.pages);$('modal').close()});paint();
 for(let n of new Set(ids)){if(!$('modal').open||!$('nodes'))break;if(!n)continue;let p=await d.getPage(n);th[n]=(await pdfRaster(d,n,130/p.getViewport({scale:1}).height)).toDataURL();all('#nodes img').forEach((im,i)=>{if(ids[i]===n)im.src=th[n]})}d.destroy()
}
const laterPreview=debounce(preview,350);
async function preview(){
 let key=++seq;if(!files.length||running)return;
 let {f,url}=files[selected],o=structuredClone(job()),k=kind(f),prev=$('preview');$('slide').hidden=true;txt('info',f.name+' · '+bytes(f.size));txt('preview','미리보기를 만드는 중…');
 try{
 if(k==='image'||k==='pdf'){
 let c=previewCache?.f===f?previewCache.c:await imageCanvas(f);if(key!==seq)return;previewCache={f,c};
 while(urls.length>3)URL.revokeObjectURL(urls.shift());
 let src=c.toDataURL(),target=src,info='',w=c.width,h=c.height;
 if(o.mode==='image'&&!['psdzip','ocr','contact','split'].includes(o.format)){
 let res=await compress(c,o);if(key!==seq)return;let b=res.file;w=res.c.width;h=res.c.height;
 if(['jpg','png','webp','avif','gif','bmp','ico','svg'].includes(o.format)){target=URL.createObjectURL(b);urls.push(target)}else if(o.format==='pdf'){let d=await pdfOpen(b);target=(await pdfRaster(d,1,Math.min(2,o.ppi/72))).toDataURL();d.destroy()}else target=res.c.toDataURL();
 info=`${res.info} · ${bytes(b.size)} · ${fmt((1-b.size/f.size)*100,1)}% 절감`;
 }if(key!==seq)return;
 html('preview',`<div class="pair" id="pair" data-ratio="${w/h}"><img src="${src}" alt="원본"><img class="after" src="${target}" alt="결과"><i></i></div>`);
 $('slide').hidden=!info;txt('info',(k==='pdf'?'첫 쪽 미리보기':c.width+' × '+c.height+' px')+' · '+bytes(f.size)+(info?' → '+info:''));fitPair()
 }else if(k==='media'){html('preview',`<div class="stack" style="width:92%"><video style="max-height:320px;width:100%" src="${url}" controls></video><small>미리보기는 브라우저에서 재생할 수 있는 코덱만 지원해요.</small></div>`)}
 else if(k==='font'){let font=new FontFace('localPreview'+key,'url('+url+')');await font.load();document.fonts.add(font);if(key===seq)html('preview',`<div style="padding:24px;font:38px/1.5 localPreview${key},sans-serif">${esc(o.sentence)}</div>`)}
 else if(k==='doc'&&!['hwpx','docx','pptx','epub','xls','xlsx'].includes(ext(f.name))){let t=new TextDecoder(o.inputEnc).decode(await f.slice(0,20000).arrayBuffer());if(key===seq)html('preview','<pre style="padding:16px;max-height:95%;width:100%;overflow:auto">'+esc(t)+'</pre>')}
 else html('preview','<div class="stack" style="text-align:center;padding:14px">'+icon('File')+'<b>'+esc(f.name)+'</b><span class="mut">'+bytes(f.size)+'</span></div>')
 }catch(e){if(key===seq)txt('preview','미리보기 · '+e.message)}
}
function fitPair(){let a=$('preview'),p=$('pair');if(!p)return;let r=+p.dataset.ratio,w=Math.min(a.clientWidth-28,(a.clientHeight-28)*r)*scale;p.style.width=w+'px';p.style.height=w/r+'px';txt('normal',scale===1?'맞춤':Math.round(scale*100)+'%');p.querySelector('.after').style.clipPath=`inset(0 0 0 ${compare}%)`;p.querySelector('i').style.left=compare+'%';p.querySelector('i').hidden=$('slide').hidden}
on('slider',()=>{compare=100-num('slider');fitPair()},'input');on('less',()=>{scale=Math.max(.2,scale/1.45);fitPair()});on('more',()=>{scale=Math.min(10,scale*1.45);fitPair()});on('normal',()=>{scale=1;fitPair()});new ResizeObserver(fitPair).observe($('preview'));
async function checkpoint(){if(stopFlag)throw Error('중단됨');while(paused&&!stopFlag)await sleep(100);if(stopFlag)throw Error('중단됨');await sleep(0)}
async function imageJobs(fs,o){
 let f=fs[0],base=stem(f.name),e=o.format;if(e==='psdzip')return [{base,ext:'zip',file:await psdLayers(f)}];
 if(e==='contact'){let c=canvas(o.cols*o.cell,Math.ceil(fs.length/o.cols)*o.cell),t=ctx(c);t.fillStyle='#fff';t.fillRect(0,0,c.width,c.height);for(let [i,image] of fs.entries()){await checkpoint();let a=await imageCanvas(image),r=.86*o.cell/Math.max(a.width,a.height),x=(i%o.cols+.5)*o.cell,y=(Math.floor(i/o.cols)+.46)*o.cell;t.drawImage(a,x-a.width*r/2,y-a.height*r/2,a.width*r,a.height*r);t.fillStyle='#111';t.font=(o.cell*.045)+'px sans-serif';t.textAlign='center';t.fillText(image.name,x,y+.49*o.cell,o.cell*.92)}return [{base:'콘택트시트',ext:'png',file:await blob(c)}]}
 let c=previewCache?.f===f?previewCache.c:await imageCanvas(f);
 if(e==='ocr')return [{base,ext:'txt',file:asBlob(await recognize(c))}];
 if(e==='split'){let z=new JSZip();for(let y=0;y<o.rows;y++)for(let x=0;x<o.cols;x++){let l=Math.round(x*c.width/o.cols),r=Math.round((x+1)*c.width/o.cols),t=Math.round(y*c.height/o.rows),b=Math.round((y+1)*c.height/o.rows),a=canvas(r-l,b-t);ctx(a).drawImage(c,-l,-t);z.file((y+1)+'-'+(x+1)+'.png',await png(a))}return [{base,ext:'zip',file:await zipBlob(z)}]}
 let {file,info,over}=await compress(c,o);return [{file,info,over,base,ext:e}]
}
function groups(){
 let a=enabled();if(!a.length)return [];let tasks=[];
 for(let [j,o] of structuredClone(jobs).entries()){
 let combined=o.mode==='files'||o.mode==='pdf'&&['merge','images'].includes(o.pdfOp)||o.mode==='media'&&['sequence','concat','scan'].includes(o.mediaOp)||o.mode==='image'&&o.format==='contact';
 for(let [i,fs] of (combined?[a]:a.map(f=>[f])).entries())tasks.push({o,fs,i,j})
 }return tasks
}
function outputUI(){
 let last=output.slice(-120),more=output.length-last.length;
 html('outList',failures.map(({fs,msg})=>'<div class="warn">'+esc(fs[0].name)+' · '+esc(msg)+'</div>').join('')+(more?'<small>앞선 '+more+'개도 ZIP에 포함됩니다.</small>':'')+last.map(({file,path,info,over},i)=>`<div class="file"><div class="grow"><b class="ell" title="${esc(path)}">${esc(path)}</b><small class="${over?'bad':''}">${bytes(file.size)} ${esc(info)}</small></div>${btn('get'+i,'','Download','mini','개별 저장')}</div>`).join(''));
 last.forEach((f,i)=>on('get'+i,()=>save(f.file,f.path.split('/').pop())));$('download').disabled=!output.length||running;$('retry').hidden=!failures.length||running;
}
async function run(tasks=groups(),retry=false){
 if(!tasks.length||running)return;seq++;running=true;stopFlag=paused=false;let old=output;output=retry?old:[];failures=[];startTime=performance.now();$('result').hidden=false;
 for(let id of ['editor','branches','newJob','revert','fileList','allFiles','sort','remove','clear','store'])$(id).inert=true;
 $('pause').hidden=$('stop').hidden=false;txt('pause','일시정지');txt('summary','한 번에 한 작업씩 처리합니다. 일시정지는 다음 작업 경계에서 적용돼요.');runLabel();outputUI();set('prog',0);recent=structuredClone(jobs);storeLocal('recent',recent);
 let used=new Set(output.map(a=>a.path.normalize('NFC').toLowerCase())),success=0;
 try{for(let [index,t] of tasks.entries()){
 if(stopFlag)break;
 let {fs,o,i,j}=t;txt('progress',(index+1)+' / '+tasks.length+' · '+fs[0].name);
 try{await checkpoint();let a=await ({image:()=>imageJobs(fs,o),pdf:()=>pdfJob(fs,o),media:()=>mediaJob(fs,o),doc:()=>documentJob(fs[0],o),font:()=>fontJob(fs[0],o),files:()=>fileJobs(fs,o)})[o.mode]();
 if(stopFlag)break;
 a.forEach((item,k)=>{let dir=(jobs.length>1?String(j+1).padStart(2,'0')+'_'+safe(o.name)+'/':'')+(item.dir||''),name=filename(o,item.base,item.ext,i+k),path=dir+name,n=2;while(used.has(path.toLowerCase()))path=dir+(item.ext?stem(name):name)+'_'+n+++(item.ext?'.'+item.ext:'');used.add(path.toLowerCase());output.push({...item,path})});success++
 }catch(e){if(!stopFlag){console.warn(e.message);failures.push({...t,msg:e.message||String(e)})}}
 set('prog',(index+1)/tasks.length);if(index<5||index%10===0)outputUI()
 }}finally{
 running=false;let stopped=stopFlag;stopFlag=false;for(let id of ['editor','branches','newJob','revert','fileList','allFiles','sort','remove','clear','store'])$(id).inert=false;
 let size=listSum(output.map(o=>o.file)),oldSize=listSum(enabled());txt('progress',`${stopped?'중단':'완료'} · 성공 ${success} / 실패 ${failures.length}`);txt('summary',`결과 ${output.length}개 · ${bytes(size)} · ${fmt((performance.now()-startTime)/1000,1)}초${oldSize&&size?' · 원본 대비 '+fmt(Math.abs(1-size/oldSize)*100,1)+'% '+(size<=oldSize?'감소':'증가'):''}`);$('pause').hidden=$('stop').hidden=true;outputUI();runLabel();if(innerWidth<760)$('result').scrollIntoView({behavior:'smooth'})
 }}
on('run',()=>run());on('stop',()=>{stopFlag=true;paused=false;currentWorker?.cancel?.()});on('pause',()=>{paused=!paused;txt('pause',paused?'계속':'일시정지')});on('retry',()=>run([...failures],true));on('download',()=>busy('download',async()=>{let z=new JSZip();output.forEach(f=>z.file(f.path,f.file));save(await zipBlob(z),'알렉산더컨버터_변환.zip')}));
on('store',savePreset);on('newJob',()=>{if(jobs.length>=16)return toast('한 번에 최대 16개 출력까지 지원해요.');jobs.push(structuredClone(job()));ji=jobs.length-1;jobs[ji].name='출력 '+jobs.length;editor();preview();$('branches').scrollLeft=10000});
on('revert',()=>{jobs[ji]=forMode(job().mode);editor();preview()});
on('allFiles',()=>{files.forEach(v=>v.on=ck('allFiles'));renderFiles()},'change');on('sort',()=>{let a=files[selected];files.sort((a,b)=>a.f.name.localeCompare(b.f.name,undefined,{numeric:true}));selected=files.indexOf(a);renderFiles()});
function clearFiles(all){if(running)return;files=files.filter(f=>{if(all||f.on){URL.revokeObjectURL(f.url);return false}return true});selected=0;seq++;previewCache=null;urls.forEach(u=>URL.revokeObjectURL(u));urls=[];if(!files.length){jobs=[defaults()];ji=0;presetChosen=false;output=[];failures=[];$('result').hidden=true;html('outList','');html('preview','');html('fileList','');navigate('all')}else workspace()}
on('remove',()=>clearFiles(false));on('clear',()=>clearFiles(true));on('add',async()=>addFiles(await pick('',true)));on('folder',async()=>addFiles(await pick('',true,true)));
dropzone('home',addFiles);

navigate('all');
function slideAt(e){let p=$('pair');if(!p||$('slide').hidden)return;let b=p.getBoundingClientRect();compare=clamp((e.clientX-b.x)*100/b.width,0,100);set('slider',100-compare);fitPair()}
on('preview',e=>{if(!$('pair')||$('slide').hidden)return;e.preventDefault();$('preview').setPointerCapture(e.pointerId);slideAt(e)},'pointerdown');
on('preview',e=>{if($('preview').hasPointerCapture(e.pointerId))slideAt(e)},'pointermove');
