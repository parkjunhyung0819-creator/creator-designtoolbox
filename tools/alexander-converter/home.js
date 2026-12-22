'use strict';
const APP={id:'alexander',name:'알렉산더 컨버터',sub:'작업자를 위한 종합 컨버터',icon:'ArrowRightLeft',accent:'#b9a3ff'};
const modes={image:'이미지',pdf:'PDF',media:'영상 · 음원',doc:'문서 · 자막',font:'폰트',files:'파일 정리'},categories={all:'전체',...modes,units:'단위 변환',mine:'내 프리셋'},icons={image:'Image',pdf:'FileText',media:'Film',doc:'Type',font:'Type',files:'Files',mine:'Star',units:'Ruler'};
const labels={trim:'자동 여백 제거',turn:'회전 · 반전',resize:'크기 조절',color:'색상 · 채널',frame:'캔버스 · 배경색',mark:'워터마크'};
function defaults(){return {mode:'image',name:'이미지 변환',format:'jpg',quality:88,limit:0,limitUnit:"KB",priority:'pixels',reduce:true,ppi:300,steps:Object.keys(labels).map(id=>({id,on:id==='resize'})),resize:'none',unit:'px',w:2000,h:1350,percent:100,prevent:false,interp:'high',trim:'alpha',angle:0,flipX:false,flipY:false,filter:'none',sat:100,contrast:100,light:0,gamma:1,threshold:128,keyOn:false,key:'#ffffff',tol:15,bg:'#ffffff',fill:false,radius:0,padding:0,ink:'#191924',water:'',fontSize:42,opacity:70,traceMode:'alpha',alpha:110,simple:.05,off:0,cols:4,cell:500,rows:2,pattern:'{원본}',sid:'',person:'',task:'',prefix:'',suffix:'',from:1,replaceName:'',withName:'',tree:false,cleanName:false,removeSpace:false,upperExt:false,fileOp:'rename',order:'list',pdfOp:'merge',pages:'',dpi:150,group:5,rotate:0,numbers:false,first:1,pdfMark:'',title:'',author:'',sheet:'A4',nup:'4',margin:5,land:false,pdfMB:20,mediaOp:'convert',codec:'mp4',videoCodec:'libx264',vw:0,vh:0,fps:24,forceFPS:false,vb:4500,ab:192,letter:true,speed:'1',vrot:'',begin:0,duration:0,reverse:false,mute:false,vtarget:0,interval:1,sr:'48000',depth:'16',channels:'keep',normalize:false,lufs:-16,silence:false,fade:0,fadeOut:0,docOp:'clean',inputEnc:'utf-8',outEnc:'utf-8',norm:'NFC',lower:'none',spaces:false,uniq:false,number:false,regex:false,find:'',replace:'',fpsFrom:24,fpsTo:24,sync:0,fontOp:'info',sentence:'다람쥐 헌 쳇바퀴에 타고파. ABC abc 123!'}}
const templates=[
['과제 제출용','긴 변 2000px · JPG 5MB','image',{resize:'long',limit:5000,prevent:true}],
['포트폴리오 압축','20MB 목표 · PDF','pdf',{pdfOp:'compress'}],
['인스타 세로형','1080 × 1350 · JPG','image',{resize:'cover',w:1080},'Crop'],
['파일명 일괄 변경','학번 · 이름 · 과제명 · 순번','files',{pattern:'{학번}_{이름}_{과제명}_{번호:03}'},'Pencil'],
['블렌더 렌더 합치기','PNG · EXR 시퀀스 → MP4','media',{mediaOp:'sequence'}],
['이미지 한데 묶기','이미지 여러 장 → PDF','pdf',{pdfOp:'images'},'Images'],
['웹사이트 이미지','WebP · 품질 80','image',{format:'webp',quality:80},'Sparkles'],
['인쇄용 이미지','TIFF · 300 ppi','image',{format:'tiff'},'Printer'],
['제출 · SNS · 웹 · 인쇄','원본 하나로 결과물 4개','image',{},'Layers'],
['PDF 병합','목록 순서로 이어 붙이기','pdf',{pdfOp:'merge'},'Combine'],
['펼침면 나누기','왼쪽과 오른쪽 낱장으로','pdf',{pdfOp:'spread'},'BookOpen'],
['인스타 3:4','1080 × 1440 · JPG','image',{resize:'cover',w:1080,h:1440}],
['정사각형','1080 × 1080 · JPG','image',{resize:'cover',w:1080,h:1080}],
['릴스 · 쇼츠','1080 × 1920 · MP4','media',{vw:1080,vh:1920}],
['발표용 영상','FHD · H.264 · AAC','media',{vw:1920,vh:1080}],
['편집용 음원','48 kHz · WAV','media',{codec:'wav'},'AudioLines'],
['아이폰 사진 호환','HEIC → JPG','image',{}],
['투명 이미지','PNG · 알파 유지','image',{format:'png'}],
['게임 텍스처','2의 거듭제곱 · PNG','image',{resize:'pot',format:'png',interp:'nearest'}],
['웹폰트 만들기','TTF · OTF → WOFF2','font',{fontOp:'woff2'}],
['자막 싱크 조절','SRT · VTT · ASS · SMI','doc',{docOp:'srt'}],
['한글 인코딩','CP949 → UTF-8','doc',{inputEnc:'euc-kr'}],
['폰트 검사','한글 지원 · 누락 글리프','font',{}],
['중복 파일 검사','형식 · 빈 파일 · 중복 CSV','files',{fileOp:'audit'}],
['렌더 시퀀스 검사','누락 · 중복 번호 · 손상','media',{mediaOp:'scan'}],
['파일을 종류별로','자동 폴더 분류 · ZIP','files',{fileOp:'sort'}],
['OCR 문자 인식','스캔 PDF → 한국어·영어 TXT','pdf',{pdfOp:'ocr',dpi:200}],
['카카오톡 공유','긴 변 1600px · 500KB','image',{resize:'long',w:1600,limit:500,prevent:true}],
['증명사진','35 × 45 mm · 300 ppi','image',{resize:'cover',unit:'mm',w:35,h:45}],
['실루엣 트레이싱','투명 PNG → SVG 경로','image',{format:'svg'}],
['스프레드시트','XLSX → CSV','doc',{}],
['텍스트 추출','DOCX · PPTX · HWPX · EPUB','doc',{}],
['일괄 압축','파일당 목표 용량 지정','image',{limit:1000}],
['PNG 시퀀스 추출','영상 → PNG 묶음','media',{mediaOp:'frames',interval:1/24}],
['PDF 재배열','순서 · 복제 · 삭제 · 빈 쪽','pdf',{pdfOp:'order'}]];
let files=[],selected=0,jobs=[defaults()],ji=0,cat='all',presetChosen=false,library=readLocal('presets',[]),favorites=readLocal('favorites',[]),recent=readLocal('recent',null),output=[],failures=[],stopFlag=false,paused=false,running=false,seq=0,previewCache=null,compare=50,scale=1,urls=[],startTime=0;
const job=()=>jobs[ji],enabled=()=>files.filter(f=>f.on).map(v=>v.f),listSum=a=>a.reduce((v,f)=>v+f.size,0);
function defPreset(i){let [name,,mode,cfg]=templates[i];if(i===8)return [0,2,6,7].map(i=>defPreset(i)[0]);return [{...defaults(),mode,name,...cfg}]}
init(`<link rel="stylesheet" href="meta.css"><div class="menu" id="menu"></div><div id="home" class="landing"></div><div id="units" class="sheet stack" hidden></div>
<div id="work" class="work" hidden>
<div class="left card stack"><div class="between"><h3 id="fileCount">파일</h3>${btn('add','추가','Plus','mini')}</div><div class="between">${check('allFiles','전체 선택',true)}${btn('sort','이름순','ArrowDown','mini flat')}</div><div class="stack tight fileList" id="fileList"></div><div class="between wrap"><small id="fileSize"></small>${btn('remove','선택 삭제','Trash2','mini flat')}</div><hr><div class="flex">${btn('folder','폴더 추가','FolderOpen','mini')}${btn('clear','처음으로','RotateCcw','mini')}</div></div>
<div class="stack sticky"><div class="board"><div class="bar"><h3>미리보기</h3><div class="row">${btn('less','','Minus','mini flat','축소')}${btn('normal','맞춤','','mini')}${btn('more','','Plus','mini flat','확대')}</div></div><div class="stage preview" id="preview"></div><div class="bar" id="slide"><span class="mut">원본</span><input aria-label="전후 비교" class="grow" type="range" id="slider" value="50" min="0" max="100"><span class="mut">결과</span></div><div id="info" class="bar mut"></div></div>
<div class="card stack" id="result" hidden><div class="between wrap"><h3 id="progress"></h3><div class="row">${btn('pause','일시정지','Pause','mini')}${btn('stop','취소','X','mini')}</div></div><progress id="prog" max="1"></progress><div id="summary" class="mut"></div><div id="outList" class="scroll stack tight"></div><div class="flex">${btn('download','모두 ZIP 저장','FileArchive','solid grow')}${btn('retry','실패만 재시도','RotateCcw','mini')}</div></div>
<div class="card stack tight" id="inlineTip"></div></div>
<div class="stack tight"><div class="card stack"><div class="between"><h2>출력 설정</h2>${btn('newJob','출력 추가','Plus','mini')}</div><div class="tabs" id="branches"></div><div id="editor" class="stack"></div><div class="duo">${btn('store','프리셋 저장','Star','mini')}${btn('revert','초기화','RotateCcw','mini')}</div></div><div class="bottomRun">${btn('run','변환 시작','Play','primary wide')}</div></div></div>`,
`<p>파일이나 폴더를 넣으면 첫 파일에 맞는 작업이 열립니다. 체크한 파일만 처리해요. 파일 목록과 이미지 단계는 끌어서 정렬하세요.</p><p>출력 추가로 현재 설정을 복제하고 다른 포맷을 고르면 여러 결과를 한꺼번에 만듭니다. 위에서부터 단계를 적용한 후 인코딩, 용량 조정과 이름 변경을 합니다.</p><p>내 프리셋에서 JSON으로 설정을 공유하세요. 원본 파일은 포함되지 않습니다. 결과는 탭을 닫기 전에 내려받아 주세요. RAW·ICC·벡터·오피스 원본 변환과 대용량 영상은 선택형 데스크톱 확장을 확인하세요. 설치 방법과 지원 범위는 동봉한 설명서에 있어요.</p>`);
function navigate(k){
 if(running)return;cat=k;html('menu',Object.entries(categories).map(([id,t])=>btn('nav_'+id,t,id==='mine'||id==='units'?icons[id]:'',cat===id?'active':'')).join(''));Object.keys(categories).forEach(id=>on('nav_'+id,()=>navigate(id)));$('nav_'+k).scrollIntoView({block:'nearest',inline:'nearest'});
 let u=k==='units',home=!files.length||k==='mine';$('home').hidden=!home||u;$('work').hidden=home||u;$('units').hidden=!u;
 if(u)return showUnits();if(k==='mine')return presetPage();if(home)return showHome();if(k!=='all'&&job().mode!==k)jobs[ji]=forMode(k);workspace()
}
function showHome(){
 let list=templates.map((a,i)=>i).filter(i=>cat==='all'||templates[i][2]===cat).sort((a,b)=>Number(favorites.includes(b))-Number(favorites.includes(a)));
 html('home',`<div id="hero" class="hero"><div class="stamps">${['PNG','MP4','PDF'].map((n,i)=>'<div>'+icon(['Image','Film','FileText'][i])+n+'</div>').join('')}</div><h2>${cat==='all'?'파일을 끌어다 놓으세요':categories[cat]+' 파일을 추가하세요'}</h2><p>여러 파일을 한 번에 추가하거나 클립보드 이미지를 붙여 넣으세요.</p><div class="flex">${btn('choose','파일 선택','Plus','solid')}${btn('pickfolder','폴더 열기','FolderOpen')}</div><small>파일은 이 기기에서만 처리하며 원본을 보존해요.</small></div>
 ${presetChosen?'<div style="margin-top:12px" class="between tip"><b>'+esc(jobs.map(x=>x.name).join(' + '))+' 선택됨</b>'+btn('unset','해제','X','mini')+'</div>':''}
 <div class="between homeTitle"><h2>${cat==='all'?'자주 쓰는 작업':categories[cat]+' 프리셋'}</h2>${recent?btn('last','최근 설정','RotateCcw','mini'):btn('import','프리셋 가져오기','FileUp','mini')}</div><div class="tiles">${list.map(i=>{let [a,b,m,,ico]=templates[i];return `<div class="tile" id="preset${i}" role="button" tabindex="0"><div class="mark" style="--accent:${({image:'#b99cff',files:'#f0c357',media:'#59d1ad',pdf:'#ff8968',font:'#84a5fe',doc:'#ea93ca'})[m]}">${icon(ico||icons[m])}</div>${btn('fav'+i,'','Star','mini flat '+(favorites.includes(i)?'starred':''),'즐겨찾기')}<h3>${a}</h3><small>${b}</small></div>`}).join('')}</div>`);
 $('home').insertAdjacentHTML('beforeend','<div class="card stack tight" style="margin-top:20px"><h3>'+icon('Monitor')+' 데스크톱 확장</h3><p class="note">RAW 현상, ICC 색상 변환, SVG·DXF 교환, PDF 인쇄 검사, 폰트 서브셋과 대용량 영상은 같은 폴더의 desktop.py에서 지원해요. Python과 작업별 추가 도구가 필요해요. 설치 방법은 데스크톱_확장.txt를 확인하세요.</p></div>');
 on('hero',async e=>{if(!e.target.closest('#pickfolder'))await addFiles(await pick('',true))});on('pickfolder',async()=>addFiles(await pick('',true,true)));if($('unset'))on('unset',()=>{presetChosen=false;jobs=[defaults()];ji=0;showHome()});if($('last'))on('last',()=>selectJobs(recent));else on('import',importPreset);
 list.forEach(i=>{on('fav'+i,e=>{e.stopPropagation();favorites=favorites.includes(i)?favorites.filter(x=>x!==i):[...favorites,i];storeLocal('favorites',favorites);showHome()});let apply=()=>{selectJobs(defPreset(i));$('hero')?.scrollIntoView({block:'center',behavior:'smooth'});toast('설정을 선택했어요. 파일을 추가하세요.')};on('preset'+i,apply);on('preset'+i,e=>{if(e.key==='Enter')apply()},'keydown')})
}
function selectJobs(a){jobs=structuredClone(a);ji=0;presetChosen=true;navigate('all')}
function forMode(mode){let o=defaults();o.mode=mode;o.name=modes[mode];let f=files[selected]?.f;if(f){let e=ext(f.name);if(mode==='pdf'&&kind(f)==='image')o.pdfOp='images';if(mode==='media'&&['wav','aiff','aac','mp3','m4a','flac','ogg','opus'].includes(e))o.codec='wav';if(mode==='media'&&kind(f)==='image')o.mediaOp='sequence';if(mode==='doc'&&['srt','ass','vtt','smi'].includes(e))o.docOp='srt';if(mode==='doc'&&e==='csv')o.docOp='xlsx';if(mode==='doc'&&e==='json')o.docOp='csv';if(mode==='doc'&&e==='md')o.docOp='html';if(mode==='files'&&e==='zip')o.fileOp='unzip';if(mode==='image'&&['svg','psd','png','tif','tiff','tga'].includes(e))o.format='png'}return o}
function validate(a){
 if(!Array.isArray(a)||!a.length||a.length>16)throw Error('프리셋 내용을 확인하세요.');
 return a.map(data=>{let o=defaults();for(let k in o){if(!Object.hasOwn(data,k))continue;let x=data[k];if(k==='steps'){if(!Array.isArray(x)||x.length!==6||new Set(x.map(s=>s.id)).size!==6||x.some(s=>!Object.hasOwn(labels,s.id)))throw Error('작업 단계 오류');o.steps=x.map(s=>({id:s.id,on:!!s.on}));continue}
 if(typeof x!==typeof o[k]||typeof x==='string'&&x.length>1200||typeof x==='number'&&!Number.isFinite(x))throw Error('설정 형식을 확인해 주세요.');o[k]=x}
 if(!Object.hasOwn(modes,o.mode)||!['jpg','png','avif','webp','gif','ico','tiff','tga','bmp','svg','pdf','dxf','psdzip','contact','split','ocr'].includes(o.format)||o.cols<1||o.rows<1||o.group<1||o.group%1||o.cols*o.rows>500||o.interval<=0||o.fps<=0||o.ppi<=0||o.dpi<=0||!['bg','key','ink'].every(k=>/^#[0-9a-f]{6}$/i.test(o[k]))||!/^[a-z0-9]+$/.test(o.codec)||!['libx264','libx265','libvpx-vp9','prores_ks'].includes(o.videoCodec))throw Error('범위를 벗어난 프리셋이에요.');return o})
}
async function importPreset(){let f=(await pick('.json'))[0];if(!f)return;await busy(null,async()=>{let data=JSON.parse(await f.text()),a=validate(data.jobs);library.unshift({name:String(data.name||stem(f.name)).slice(0,100),jobs:a});storeLocal('presets',library);navigate('mine')})}
function savePreset(){modal('작업 과정 저장',`${str('presetName','프리셋 이름',jobs.map(j=>j.name).join(' + '))}<small>모든 출력 설정과 작업 순서를 저장해요. 파일명 설정의 이름과 학번도 포함됩니다.</small>${btn('presave','내 프리셋에 저장','Save','primary')}${btn('share','공유용 JSON 저장','Download')}`);let obj=()=>({version:1,name:val('presetName')||'프리셋',jobs:structuredClone(jobs)});on('presave',()=>{library.unshift(obj());let ok=storeLocal('presets',library);$('modal').close();toast(ok?'프리셋을 저장했어요.':'브라우저 저장소를 쓸 수 없어요. JSON으로 보관하세요.')});on('share',()=>save(JSON.stringify(obj(),null,2),safe(obj().name)+'.json','application/json'))}
function presetPage(){html('home',`<div class="card stack"><div class="between wrap"><h2>내 프리셋</h2><div class="flex">${btn('back','작업으로 돌아가기','ArrowLeft','mini')}${btn('import','JSON 가져오기','FileUp','solid')}</div></div><p class="note">저장한 작업 과정은 이 브라우저에서 다시 사용할 수 있어요. 공유 전 이름과 학번을 확인하세요.</p>${library.map((p,i)=>`<div class="file wrap"><div class="grow"><b>${esc(p.name)}</b><br><small>${p.jobs.length}개 출력</small></div>${btn('use'+i,'적용','Check','mini')}${btn('dl'+i,'JSON','Download','mini')}${btn('rm'+i,'','Trash2','mini','삭제')}</div>`).join('')||'<div class="tip">출력 설정에서 프리셋 저장을 눌러 만들어 보세요.</div>'}</div>`);on('back',()=>navigate('all'));on('import',importPreset);library.forEach((v,i)=>{on('use'+i,()=>selectJobs(v.jobs));on('dl'+i,()=>save(JSON.stringify(v,null,2),safe(v.name)+'.json','application/json'));on('rm'+i,()=>{library.splice(i,1);storeLocal('presets',library);presetPage()})})}

