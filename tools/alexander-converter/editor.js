'use strict';
function editor(){
 let o=job();const F=(k,l,u='',min=0,max=99999,step='any')=>field(k,l,o[k],u,min,max,step),S=(k,l,opts)=>sel(k,l,opts,o[k]),T=(k,l)=>str(k,l,o[k]),C=(k,l)=>check(k,l,o[k]),K=(k,l)=>`<label class="field">${l}<input type="color" id="${k}" value="${o[k]}"></label>`,du=(...parts)=>'<div class="duo">'+parts.join('')+'</div>',det=(title,v,open=false)=>`<details ${open?'open':''}><summary>${title}</summary><div class="stack tight">${v}</div></details>`,note=t=>'<small>'+t+'</small>';
 let s=S('mode','작업 종류',modes),hint='',stepMap={};
 html('branches',jobs.map((j,i)=>btn('branch'+i,(i+1)+' · '+esc(j.mode==='image'?j.format.toUpperCase():modes[j.mode]),'','mini '+(ji===i?'active':''))).join(''));jobs.forEach((j,i)=>on('branch'+i,()=>{ji=i;editor();preview()}));
 if(jobs.length>1)s+=du(T('name','저장 폴더 이름'),btn('delJob','이 출력 삭제','Trash2','mini'));
 if(o.mode==='image'){
 let e=o.format;s+=S('format','출력 형식',{jpg:'JPG · 사진',png:'PNG · 투명도 보존',webp:'WebP',avif:'AVIF',tiff:'TIFF · 8비트 RGBA',gif:'GIF · 단일 프레임',bmp:'BMP',tga:'TGA',ico:'ICO · 최대 256px',pdf:'PDF · 이미지별 한 장',svg:'SVG · 단색 트레이싱',dxf:'DXF · 외곽 경로',psdzip:'PSD → 레이어별 PNG 묶음',contact:'콘택트시트 PNG',split:'격자 분할 PNG 묶음',ocr:'OCR → 한국어 · 영어 TXT'});
 if(!['psdzip','ocr','split','contact'].includes(e)){
 if(['jpg','webp','avif','pdf'].includes(e))s+=du(F('quality','최대 품질','%',1,100,1),F('ppi','인쇄 해상도','ppi',1,4800,1));else s+=F('ppi','실물 크기 환산','ppi',1,4800,1);
 if(['svg','dxf'].includes(e))s+=S('traceMode','마스크',{alpha:'투명도 기준',dark:'어두운 부분만'})+du(F('alpha','최소 알파','',1,255),F('threshold','밝기 경계','',0,255),F('simple','단순화','mm',0,2),F('off','오프셋','mm',-20,20))+K('ink','실루엣 색');
 else s+=du(F('limit','파일당 목표 · 0은 해제','',0,1e8),S('limitUnit','단위',['KB','MB','KiB','MiB']))+`<div class="flex">${[0,100,500,1000,5000].map((n,i)=>btn('kb'+n,['해제','100K','500K','1M','5M'][i],'','mini '+(o.limit===n&&o.limitUnit==='KB'?'active':''))).join('')}</div>`+det('압축 방식',S('priority','우선순위',{pixels:'해상도 유지 우선',quality:'화질 유지 우선'})+C('reduce','필요하면 해상도도 줄이기')+note('화질 우선은 최대 품질 또는 72% 중 작은 값까지 품질을 낮춘 뒤 픽셀 수를 줄입니다. PNG 등 무손실 포맷은 픽셀만 줄여요.'));
 if(e==='jpg')s+=note('투명한 영역은 배경색으로 채워져요. 기본은 흰색이에요.');
 stepMap={trim:S('trim','제거할 영역',{alpha:'투명한 여백',white:'흰색과 투명 여백'}),turn:S('angle','시계 방향',{0:'0°',90:'90°',180:'180°',270:'270°'})+du(C('flipX','좌우 반전'),C('flipY','상하 반전')),
 resize:S('resize','크기 기준',{none:'원본 크기',long:'긴 변 기준',short:'짧은 변 기준',width:'가로 고정',height:'세로 고정',percent:'비율',contain:'지정 크기에 맞춤 · 여백',cover:'지정 크기에 맞춤 · 자르기',stretch:'가로세로 직접 입력',pot:'가장 가까운 2의 거듭제곱'})+
 (['none','pot'].includes(o.resize)?'':o.resize==='percent'?F('percent','확대 비율','%',1,10000):du(...[...(!['height'].includes(o.resize)?[F('w',['long','short'].includes(o.resize)?'기준 길이':'가로','',.01)]:[]),...(['height','cover','stretch','contain'].includes(o.resize)?[F('h','세로','',.01)]:[]),S('unit','단위',['px','mm','cm','inch'])]))+S('interp','리샘플링',{high:'고화질',fast:'빠르게',nearest:'Nearest · 픽셀아트'})+C('prevent','작은 이미지 확대 방지'),
 color:S('filter','색상 효과',{none:'원본',gray:'흑백',binary:'이진화',inverse:'반전',r:'R 채널',g:'G 채널',b:'B 채널',a:'알파 채널'})+du(F('light','밝기','',-100,100),F('contrast','대비','%',0,400),F('sat','채도','%',0,400),F('gamma','감마','',.1,6),...(['svg','dxf'].includes(e)?[]:[F('threshold','이진화 기준','',0,255)]))+C('keyOn','지정 색상 투명화')+du(K('key','대상 색상'),F('tol','허용 오차','',0,255)),
 frame:du(F('padding','바깥 여백','px',0,4000,1),F('radius','모서리 둥글기','px'))+du(C('fill','단색 배경'),K('bg','배경색')),
 mark:T('water','워터마크 문구')+du(F('fontSize','글자 크기','px',1,2000),F('opacity','불투명도','%',0,100),...(['svg','dxf'].includes(e)?[]:[K('ink','색상')]))};
 s+='<hr><div class="between"><h3>연속 작업</h3><small>위에서 아래 순서</small></div><div class="steps" id="steps">'+o.steps.map(({id,on},i)=>`<details class="step" draggable="true" data-idx="${i}" ${on?'open':''}><summary>${icon('GripVertical')}<input id="en_${id}" type="checkbox" ${on?'checked':''} aria-label="${labels[id]} 적용"><span class="grow">${labels[id]}</span>${btn('up'+i,'','ChevronUp','mini flat','위로')}${btn('down'+i,'','ChevronDown','mini flat','아래로')}</summary><div class="stack tight">${stepMap[id]}</div></details>`).join('')+'</div>';
 }else if(e==='contact')s+=du(F('cols','열 수','',1,20,1),F('cell','한 칸 크기','px',64,3000,1));else if(e==='split')s+=du(F('cols','가로 분할','',1,20,1),F('rows','세로 분할','',1,20,1));
 hint='크기 조절과 색상 보정 순서를 끌어 바꿀 수 있어요. 인코딩과 용량 조정은 마지막에 실행돼요. 원본 EXIF는 복사하지 않아요. PPI만 바꿔도 픽셀 수는 그대로예요.'
 }else if(o.mode==='pdf'){
 let op=o.pdfOp;s+=S('pdfOp','PDF 작업',{merge:'PDF 병합 · 목록 순서',images:'이미지 여러 장 → PDF',order:'페이지 선택 · 정렬 · 회전',split:'낱장 분할',groups:'지정 매수로 분할',cover:'첫 장과 내지 분리',compress:'목표 용량으로 압축',png:'페이지별 PNG',jpg:'페이지별 JPG',tiff:'페이지별 TIFF',extract:'포함 이미지 추출 · PNG',text:'본문 텍스트 추출',ocr:'한글 · 영어 OCR',gray:'흑백 PDF',reverse:'역순',odd:'홀수 쪽',even:'짝수 쪽',spread:'펼침면 → 낱장',join:'낱장 → 펼침면',paper:'판형 통일',nup:'한 장에 여러 쪽'});
 if(op!=='images')s+=T('pages','페이지 · 빈칸은 전체')+note('예시 1-3,5,4,4 · 0은 빈 A4 쪽')+btn('sortpages','화면에서 페이지 편집','LayoutGrid','mini');else s+=F('ppi','실물 크기 기준','ppi',10,2400);
 if(['compress','png','jpg','tiff','ocr','gray'].includes(op))s+=F('dpi','해상도','ppi',36,1200);
 if(['compress','jpg','gray'].includes(op))s+=F('quality','JPEG 품질','%',1,100);
 if(['compress','gray'].includes(op))s+=F('pdfMB','목표 용량 · 0은 제한 없음','MB',0,1e5)+'<div class="warn">모든 쪽이 이미지로 바뀌어 문자 선택, 벡터, 링크가 사라져요.</div>';
 if(op==='groups')s+=F('group','묶음당 페이지','쪽',1,5000,1);
 if(op==='nup')s+=S('nup','한 장당 쪽수',['2','4','6','9']);
 if(['paper','nup'].includes(op))s+=S('sheet','판형',Object.keys(paper))+C('land','가로 용지');
 if(['nup','paper','join'].includes(op))s+=F('margin','가장자리 여백','mm',0,500);
 if(!['compress','png','jpg','tiff','ocr','gray','text','extract','spread','join','nup','paper','images'].includes(op))s+=S('rotate','회전',{0:'없음',90:'90°',180:'180°',270:'270°'});
 if(!['compress','png','jpg','tiff','ocr','gray','text','extract','split','groups','cover'].includes(op))s+=det('페이지 번호 · 워터마크 · 정보',C('numbers','하단 가운데 번호 추가')+F('first','시작 번호','',0,1e6,1)+T('pdfMark','워터마크 문구')+T('title','문서 제목')+T('author','작성자'));
 hint='여러 PDF를 병합하면 왼쪽 목록 순서를 따릅니다. 펼침면은 정중앙에서 나눠요. PDF 호환 정보가 포함된 AI도 읽을 수 있습니다.'
 }else if(o.mode==='media'){
 s+=S('mediaOp','작업',{convert:'포맷 변환 · 자르기 · 음원 추출',concat:'이어 붙이기 · 동일 스트림 조건',sequence:'이미지 시퀀스 → 영상',scan:'시퀀스 누락 · 손상 검사',thumb:'한 프레임 캡처',frames:'간격별 PNG 추출',wave:'파형 이미지',subtitle:'내장 자막 추출 · SRT'});
 let a=o.mediaOp,v=['mp4','webm','mov','mkv','gif','avi'].includes(o.codec);
 if(['convert','sequence','concat'].includes(a))s+=S('codec','출력 포맷',a==='sequence'?['mp4','webm','mov','mkv','gif','avi']:['mp4','webm','mov','mkv','gif','avi','wav','mp3','flac','m4a','aac','ogg','opus','aiff']);
 if(a==='scan')s+=F('fps','재생 FPS','',.1,240);
 if(['convert','frames','thumb','wave','subtitle'].includes(a))s+=du(F('begin','시작','초'),F('duration','길이 · 0은 끝까지','초'));
 if(a==='frames')s+=F('interval','프레임 간격','초',.001,6000);
 if(v&&['convert','sequence','concat'].includes(a))s+=(['mov','mp4','mkv'].includes(o.codec)?S('videoCodec','영상 코덱',{libx264:'H.264',libx265:'H.265',...(o.codec==='mov'?{prores_ks:'ProRes'}:{})}):'')+du(F('vw','가로 · 0은 자동','px',0,8192,1),F('vh','세로 · 0은 자동','px',0,8192,1),F('fps','FPS','',.1,240),F('vb','영상 전송률','kb/s',60,200000))+C('letter','비율 유지 · 레터박스')+(a==='sequence'?'':C('forceFPS','지정 FPS로 변경')+C('mute','오디오 제거'))+S('vrot','회전',{'':'없음',90:'90°',180:'180°',270:'270°'})+(a==='convert'?F('vtarget','길이 입력 시 목표 용량 · 근사','MiB'):'');
 if(['convert','concat'].includes(a))s+=S('speed','속도',['0.5','0.75','1','1.25','1.5','2'])+C('reverse','역재생 · 짧은 구간 권장')+det('오디오 상세',du(S('sr','샘플레이트',['keep','22050','44100','48000','96000']),F('ab','음원 전송률','kb/s',24,512),S('channels','채널',{keep:'원본',1:'모노',2:'스테레오'}),S('depth','WAV 비트',['16','24','32']))+C('normalize','음량 정규화')+F('lufs','목표 LUFS','',-60,-5)+C('silence','시작 무음 제거')+du(F('fade','페이드 인','초'),F('fadeOut','페이드 아웃','초'))+note('페이드 아웃은 길이를 입력할 때 적용돼요.'),!v);
 hint='브라우저 내 FFmpeg를 사용해요. 한 번에 420 MiB 이하로, 긴 영상은 구간을 나눠 주세요. 시퀀스는 끝 번호순으로 정렬하고 누락 번호는 건너뛰어요. 영상에서 음원만 추출하려면 WAV나 MP3를 선택하세요.'
 }else if(o.mode==='doc'){
 s+=S('docOp','문서 작업',{clean:'TXT · 본문 추출 · 텍스트 정리',md:'Markdown 텍스트',html:'Markdown → HTML',pdf:'본문 텍스트 → A4 PDF',xlsx:'CSV → XLSX',csv:'JSON → CSV',json:'CSV · XML → JSON',table:'CSV · TSV → 마크다운 표',srt:'자막 → SRT',vtt:'자막 → VTT',dialogue:'자막 대사 추출'});
 if(['srt','vtt'].includes(o.docOp))s+=F('sync','싱크 이동','초',-1e5)+du(F('fpsFrom','원본 FPS','',.1),F('fpsTo','목표 FPS','',.1));
 s+=S('inputEnc','입력 텍스트 인코딩',{'utf-8':'UTF-8','euc-kr':'EUC-KR · CP949','utf-16le':'UTF-16LE','shift_jis':'Shift JIS'})+S('outEnc','텍스트 출력',{'utf-8':'UTF-8',cp949:'CP949'});
 if(['clean','md','pdf'].includes(o.docOp))s+=S('norm','유니코드 정규화',{NFC:'NFC · 한글 결합',NFD:'NFD · 한글 분리',NFKC:'NFKC · 전각 정리'})+S('lower','영문',{none:'원본',lower:'소문자',upper:'대문자'})+C('spaces','공백과 줄바꿈 정리')+C('uniq','중복 행 제거')+C('number','목록 번호 추가')+du(T('find','찾기'),T('replace','바꾸기'))+C('regex','정규표현식');
 hint='DOCX, PPTX, HWPX, EPUB은 본문을 추출하고 XLSX는 첫 시트를 CSV로 저장합니다. PDF는 추출한 본문을 새로 조판해요. 원본 배치는 유지되지 않습니다.'
 }else if(o.mode==='font'){s+=S('fontOp','폰트 작업',{info:'글리프 · 내부 이름 · 가변 축 검사',woff2:'TTF · OTF → WOFF2',restore:'WOFF2 → TTF · OTF 복원',css:'@font-face CSS 생성'})+T('sentence','확인할 문장');hint='폰트의 변환, 수정, 웹 임베딩 및 배포가 허용되는지 폰트 라이선스를 먼저 확인하세요.'
 }else{
 s+=S('fileOp','파일 작업',{rename:'일괄 이름 변경 · ZIP',sort:'종류별 폴더 분류',size:'용량별 폴더 분류',pixels:'해상도별 폴더 분류',audit:'중복 · 빈 파일 · 형식 검사 CSV',dedup:'완전히 같은 파일 하나만 보관',unzip:'ZIP 풀기'})+S('order','정렬',{list:'현재 순서',name:'이름',date:'수정일'})+du(T('replaceName','찾기'),T('withName','바꾸기'))+C('removeSpace','공백 제거')+C('cleanName','특수문자 정리')+C('upperExt','확장자 대문자')+C('tree','불러온 폴더 구조 유지');hint='모든 결과는 새 파일로 저장합니다. 같은 이름에는 순번을 붙입니다. 폴더 선택으로 불러온 경로만 유지할 수 있어요.'
 }
 s+=det('출력 파일명',T('pattern','템플릿 · 확장자 생략 가능')+note('{원본} {학번} {이름} {과제명} {번호:03} {날짜} {확장자}')+du(T('prefix','접두사'),T('suffix','접미사'),T('sid','학번'),T('person','이름'),T('task','과제명'),F('from','시작 번호','',0,1e8,1))+'<small id="exampleName"></small>',o.mode==='files'||o.pattern!=='{원본}');
 html('editor',s);html('inlineTip','<h3>'+icon('Info')+' 작업 안내</h3><p class="note">'+hint+'</p>');if($('delJob'))on('delJob',()=>{jobs.splice(ji,1);ji=0;editor();preview()});
 if($('sortpages'))on('sortpages',()=>busy('sortpages',pageSorter));
 if($('steps')){let move=(i,j)=>{if(j<0||j>=6)return;o.steps.splice(j,0,o.steps.splice(i,1)[0]);editor();preview()};reorder('steps',move);o.steps.forEach((a,i)=>{for(let k of ['up','down'])on(k+i,e=>{e.preventDefault();move(i,i+(k==='up'?-1:1))})})}
 for(let k of [0,100,500,1000,5000])if($('kb'+k))on('kb'+k,()=>{o.limit=k;o.limitUnit="KB";editor();preview()});
 updateName();runLabel()
}
function updateName(){if($('exampleName')&&files.length)txt('exampleName',filename(job(),stem(files[selected].f.name),job().mode==='image'?job().format:ext(files[selected].f.name),0))}
on('editor',e=>{
 let t=e.target,k=t.id,o=job();if(k.startsWith('en_')){let a=o.steps.find(x=>x.id===k.slice(3));a.on=t.checked;t.closest('details').open=a.on}
 else if(k==='mode'){jobs[ji]=forMode(t.value);editor()}
 else if(Object.hasOwn(o,k)){
 o[k]=t.type==='checkbox'?t.checked:t.type==='number'?(t.step==='1'?Math.round(num(k)):num(k)):typeof defaults()[k]==='number'?+t.value:t.value;
 if(t.closest('.step')){let i=+t.closest('.step').dataset.idx;o.steps[i].on=true;$('en_'+o.steps[i].id).checked=true}
 if(k==='mediaOp'&&t.value==='sequence')o.codec='mp4';if(k==='codec'&&t.value!=='mov'&&o.videoCodec==='prores_ks')o.videoCodec='libx264';
 if(['resize','format','pdfOp','mediaOp','codec','docOp'].includes(k))editor()
 }
 updateName();laterPreview()
},'input');

