'use strict';
const $=id=>document.getElementById(id), by=q=>document.querySelector(q);
const esc=t=>String(t).replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const labelPaper=d=>({custom:'사용자 용지',exact:'맞춤 용지'}[d.pn]||d.pn),flipName=x=>x==='short'?'짧은 변':'긴 변';
let s={...initial},docInfo=null,tab='book',sheet=0,face='both',zoomed=false,showPage=true,closed=new Set(['case','holes','sew','print','money']),expanded=new Set(),timer,saveTimer,renderToken=0;
const key='jebonsil.offline.1';
const categories={method:Object.keys(methods),cover:['self','extract','extra'],stock:Object.keys(stocks),cstock:Object.keys(stocks),cal:['auto','stack','direct','bulk'],ccal:['auto','direct'],size:[...Object.keys(sizes),'custom'],paper:[...Object.keys(papers),'custom','auto','exact'],padAt:['end','manual'],creep:['measured','auto','none'],scale:['actual','fit'],flip:['auto','long','short'],sourceMode:['auto','manual'],grain:['unknown','short','long'],dist:['full','even','last'],flat:['two','one'],hardCore:['sewn','glue'],sideType:['japan','wire']};
function restore(x){
 if(!x||x.app!=='jebonsil1'||!x.values)throw Error('제본실에서 저장한 JSON 파일을 선택하세요.');
 let r={...initial};for(let k of Object.keys(r)){
   let v=x.values[k];if(v===undefined)continue;
   if(typeof v!==typeof r[k]||typeof v==='number'&&!validNum(k,v)||categories[k]&&!categories[k].includes(v))throw Error('설정 파일에 잘못된 값이 있어요.');
   r[k]=typeof v==='string'?v.slice(0,k==='title'?60:1500):v;
 }return r;
}
try{let last=localStorage.getItem(key);if(last)s=restore(JSON.parse(last));}catch{}
function snapshot(){return JSON.stringify({app:'jebonsil1',values:s},null,2);}
function save(){
 try{localStorage.setItem(key,snapshot());$('saved').innerHTML=icon('check',15)+'자동 저장됨';}catch{$('saved').textContent='파일 저장 권장';}
}
function toast(t){$('snack').textContent=t;$('snack').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('snack').hidden=true,3900);}
function filename(name){return (s.title.trim().replace(/[\\/:*?"<>|]/g,'_')||'제본실')+'_'+name;}
function download(name,data,type){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=filename(name);document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),90000);
}
function btn(act,name,ic='',cl='',extra=''){return '<button type="button" class="btn '+cl+'" data-act="'+act+'" '+extra+'>'+(ic?icon(ic):'')+name+'</button>';}
function grid(...arr){return '<div class="inputs">'+arr.filter(Boolean).join('')+'</div>';}
function num(k,name,unit='mm',extra=''){
 const [a,b,i]=limits[k];
 return '<label class="field"><span>'+name+'</span><span class="num"><input aria-label="'+name+'" data-key="'+k+'" type="number" min="'+a+'" max="'+b+'" step="'+(i?1:'any')+'" inputmode="'+(i?'numeric':'decimal')+'" value="'+s[k]+'" '+extra+'><small>'+unit+'</small></span></label>';
}
function sel(k,name,choices){
 return '<label class="field">'+(name?'<span>'+name+'</span>':'')+'<span class="select"><select aria-label="'+(name||k)+'" data-key="'+k+'">'+Object.entries(choices).map(([v,t])=>'<option value="'+v+'" '+(s[k]===v?'selected':'')+'>'+t+'</option>').join('')+'</select>'+icon('down',15)+'</span></label>';
}
const check=(k,t)=>'<label class="check"><input type="checkbox" data-key="'+k+'" '+(s[k]?'checked':'')+'>'+t+'</label>';
function sections(id,title,html,tag=''){
 return '<details data-part="'+id+'" '+(closed.has(id)?'':'open')+'><summary>'+title+(tag?'<span class="tag">'+tag+'</span>':'')+icon('down')+'</summary><div class="sect">'+html+'</div></details>';
}
const hint=t=>'<p class="hint">'+t+'</p>';
const stocklist=Object.fromEntries(Object.entries(stocks).map(([v,[t]])=>[v,t]));
const chooseSizes=z=>Object.fromEntries(Object.entries(z).map(([k,v])=>[k,k+'　'+dim(...v)+' mm']));
function fields(){
 const d=layout(s),m=d.m;
 const methodBox='<div class="methods">'+Object.keys(methods).map(k=>'<button data-act="method" data-value="'+k+'" aria-pressed="'+(k===s.method)+'">'+glyph(k)+methods[k][0]+(s.method===k?'<i>'+icon('ok',11)+'</i>':'')+'</button>').join('')+'</div>';
 const mode=m.h?sel('hardCore','내지 결합',{sewn:'사철 · 여러 대 엮기',glue:'접착 · 낱장 모으기'}):m.side?sel('sideType','고정 방식',{japan:'옆면 바느질 · 선장',wire:'링·와이어 타공'}):'';
 $('fields').innerHTML='<div class="card options">'+sections('method','제본 방식',methodBox+mode+hint(methods[s.method][1]))+
 sections('size','판형과 수량',
 sel('size','완성 판형',{...chooseSizes(sizes),custom:'직접 입력'})+
 '<div class="pair">'+num('w','가로')+btn('swap','','swap','ghost','aria-label="가로 세로 바꾸기"')+num('h','세로')+'</div>'+
 grid(num('pages','원고 쪽수','쪽',docInfo?'readonly title="PDF 파일을 비우면 수정할 수 있어요."':''),num('copies','제작 부수','부'))+
 (m.single?sel('cover','표지 구성',{self:'원고 그대로 · 표지와 내지 동일',extract:'앞 2쪽 + 뒤 2쪽을 표지로 분리',extra:'내지만 입력 · 별도 표지 제작'}):hint('표지와 면지를 뺀 내지 원고만 입력하세요.'))+
 (m.multi?grid(num('sig','대당 최대 장수','장'),sel('dist','대 나누기',{even:'고르게 분배',last:'마지막 대만 짧게',full:'모두 채우기'})):'')+
 (m.fold?'':sel('flat','낱장 배치',{two:'2면 · 재단 후 왼쪽 더미부터',one:'1면 · 한 장씩 순서대로'}))+
 check('rtl','오른쪽 제본 · 우철'))+
 sections('stock','내지 용지',grid(sel('stock','종이 종류',stocklist),num('gsm','평량','g/㎡'))+
 sel('cal','두께 계산',{auto:'종이 종류와 평량으로 추정',direct:'한 장 두께 직접 입력',stack:'여러 장을 쌓아서 실측',bulk:'제조사 벌크값 사용'})+
 (s.cal==='direct'?num('t','한 장 두께'):s.cal==='stack'?grid(num('stackN','측정 장수','장'),num('stack','쌓은 두께')):s.cal==='bulk'||s.stock==='custom'?num('bulk','벌크','㎤/g'):'')+
 '<div id="calResult"></div>'+hint('종이 종류별 벌크는 예시값이에요. 같은 평량도 두께가 다르니 가능하면 50~100장을 쌓아 재세요.'))+
 sections('case',m.h?'하드커버와 면지':'표지와 책등',
 (m.h?grid(num('board','보드 두께'),num('spineB','등판 두께'),num('square','보드 돌출'),num('gap','홈 간격'),num('turn','안쪽 접어넣기'),num('spare','등판 폭 추가'),num('wrap','싸개 두께'),num('endT','면지 두께'),num('boardG','보드 평량','g/㎡'),num('endG','면지 평량','g/㎡'),num('wrapG','싸개 평량','g/㎡'))+hint('앞뒤 면지 각 1장씩을 반으로 접는 각등 기준이에요. 싸개 재단에 보드 두께가 추가돼요.'):
 (m.ext?grid(sel('cstock','표지 종류',stocklist),num('cgsm','표지 평량','g/㎡'))+sel('ccal','표지 두께',{auto:'종류와 평량으로 추정',direct:'직접 입력'})+(s.ccal==='direct'||s.cstock==='custom'?num('ct','한 장 두께'):'')+'<div id="ctResult"></div>':hint('표지가 내지와 같은 종이예요. 판형과 수량에서 별도 표지를 선택할 수 있어요.'))+
 grid(num('cbleed','표지 도면 도련'),m.wrap?num('flap','날개 한쪽'):''))+
 (m.wrap||m.h?grid(num('glue','접착·보강 추가'),m.multi?num('swell','사철 팽창률','%'):'')+num('override','실측 책 블록 두께 · 0이면 자동')+hint('실·풀·면지까지 포함한 블록 실측값이 추정값보다 우선해요.'):''))+
 (m.punch?sections('holes',s.method==='saddle'?'스테이플 위치':'타공과 바느질',grid(m.wire?num('wirePitch','타공 간격'):s.method==='saddle'?num('staples','스테이플','개'):num('holes','구멍 수','개'),s.method==='saddle'&&s.stapleAuto?'':num('edge',m.wire?'최소 끝 여백':'위아래 끝 여백'),m.side?num('offset','등에서 거리'):'',m.wire?num('wireDia','구멍 지름'):m.multi||m.side?num('threadExtra','실 여유율','%'):'')+(s.method==='saddle'?check('stapleAuto','등을 등분해 각 구간 중앙에 배치'):'')+btn('holes','위치 도면 보기','hole','wide')):'')+
 sections('money','여분과 비용',grid(num('extra','종이 여분','%'),num('bodyCost','내지 인쇄지 1장','원'),m.ext?num('coverCost',m.h?'케이스 1세트':'표지 1장','원'):'',num('otherCost','기타 비용 / 부','원'))+hint('여분은 총 필요 장수에 적용하고 정수로 올림해요. 표지·내지 단가에 인쇄비를 포함해도 돼요.'))+'</div>';
 document.querySelectorAll('[data-part]').forEach(el=>el.ontoggle=()=>{if(el.isConnected)el.open?closed.delete(el.dataset.part):closed.add(el.dataset.part);});
}
function pdfConfig(d){
 const m=d.m;
 return '<div class="config card">'+
 '<button class="configBtn" data-act="toggleConfig" aria-expanded="'+(!closed.has('print'))+'">'+icon('config',18)+'인쇄 설정<span>'+labelPaper(d)+' · '+flipName(s.flip==='auto'?d.flip:s.flip)+' 넘김 · '+fmt(d.scale*100)+'%</span>'+icon('down')+'</button>'+
 '<div class="configBody" '+(closed.has('print')?'hidden':'')+'><div class="configGrid"><section><h4>용지와 배율</h4>'+
 sel('paper','인쇄 용지',{auto:'자동 · 들어가는 최소 규격',...chooseSizes(papers),exact:'필요 크기로 맞춤',custom:'직접 입력 · 방향 고정'})+
 (s.paper==='custom'?grid(num('pw','용지 가로'),num('ph','용지 세로')):'')+
 grid(num('bleed','출력 도련'),num('margin','최소 여백'))+
 sel('scale','크기가 맞지 않을 때',{actual:'100% 유지 · 출력 중단',fit:'용지에 맞춰 축소'})+sel('grain','인쇄지 종이결',{unknown:'지정 안 함',long:'긴 변과 평행',short:'짧은 변과 평행'})+
 '</section><section><h4>양면과 재단</h4>'+sel('flip','프린터 넘김 방향',{auto:'자동 추천 · '+flipName(d.flip),short:'짧은 변으로 넘김',long:'긴 변으로 넘김'})+grid(num('shiftX','뒷면 →'),num('shiftY','뒷면 ↓'))+
 hint('뒷면 인쇄 페이지 기준이에요. 반대 방향은 음수로 입력하세요.')+
 check('marks','재단선'+(m.fold?'·접지 표시':'')+' 추가')+check('info','여백에 대·장·면 번호 인쇄')+
 '</section><section><h4>밀림과 빈쪽</h4>'+
 (m.fold?sel('creep','밀림 보정',{auto:'자동 · 책등 쪽으로 이동',measured:'접지 더미 실측',none:'보정 끄기'})+(s.creep==='auto'?num('coeff','추정 보정률','%'):s.creep==='measured'?num('maxC','가장 두꺼운 대의 한쪽 최대 밀림'):'')+hint('측정은 가장 안쪽 한 면이 겉장보다 튀어나온 길이를 기준으로 해요.'):hint('낱장에는 밀림을 적용하지 않아요.'))+
 sel('padAt','빈쪽 넣을 위치',{end:'내지 맨 뒤',manual:'직접 지정'})+(s.padAt==='manual'?num('padN','앞에서 몇 쪽 뒤 · 0이면 맨 앞','쪽'):'')+
 (docInfo?sel('sourceMode','PDF 재단 기준',{auto:'자동 · TrimBox 우선',manual:'사방 도련 직접 빼기'})+(s.sourceMode==='manual'?num('sourceBleed','원고의 한쪽 도련'):'')+btn('adopt','원고 판형 다시 읽기','ruler','wide'):'')+
 '</section></div><div class="summaryline" id="paperResult"></div></div></div>';
}
function rowlabel(r){return r.cover?'표지':(types(s).multi?r.sig+'대 · ':'')+(r.k+1)+'장';}
const pn=n=>n||'빈쪽';
function showSpread(d){
 const r=d.all[sheet];if(!r)return '<div class="empty">표지 구성을 확인하세요.</div>';
 let both=face==='both',sides=both?['front','back']:[face];
 let views=sides.map(f=>'<div class="side"><span>'+(f==='front'?'앞면':'뒷면')+' &nbsp; '+r[f].map(pn).join('　|　')+'</span><canvas data-face="'+f+'" aria-label="'+f+'"></canvas></div>').join('');
 return '<div class="spread"><div class="pager">'+btn('prev','','prev','mini','aria-label="이전 장" '+(sheet?'':'disabled'))+
 '<select id="sheet" aria-label="인쇄 장 선택">'+d.all.map((a,i)=>'<option value="'+i+'" '+(i===sheet?'selected':'')+'>'+rowlabel(a)+' / '+d.all.length+'장</option>').join('')+'</select>'+btn('next','','next','mini','aria-label="다음 장" '+(sheet===d.all.length-1?'disabled':''))+
 '<div class="toggle">'+['both','front','back'].map((t,i)=>btn('face',['양면','앞면','뒷면'][i],'',face===t?'chosen':'','data-value="'+t+'"')).join('')+'</div></div>'+
 '<div class="sheets '+(both?'both':'')+'">'+views+'</div><span class="spreadFoot">'+labelPaper(d)+' &nbsp; '+dim(d.pw,d.ph)+' mm　·　'+(d.m.fold?'한쪽 보정 '+fmt(r.shift,3)+' mm':'낱장 모아찍기')+(d.rot?'　·　뒷면 180°':'')+'</span></div>';
}
function renderTop(d){
 const m=d.m;
 const tabs=[['book','box','완성본'],['impose','grid','하리꼬미'],['cover','cover','표지 전개도']];
 if(m.fold)tabs.push(['creep','layers','밀림 보정']);if(m.punch)tabs.push(['holes','hole','제본 위치']);
 if(!tabs.some(a=>a[0]===tab))tab='book';
 $('tabs').innerHTML=tabs.map(([id,ic,title])=>'<button class="tab '+(tab===id?'on':'')+'" data-act="tab" data-value="'+id+'" aria-pressed="'+(tab===id)+'">'+icon(ic,18)+title+'</button>').join('');
 sheet=Math.min(Math.max(sheet,0),Math.max(0,d.all.length-1));
 const sub={book:methods[s.method][0]+' · '+(s.size==='custom'?dim(d.w,d.h):s.size)+' · '+s.pages+'쪽',cover:m.h?'싸개 펼침 · 바깥면 기준':m.side?'낱장 표지':'표지 바깥면',creep:'밀림 단면 · 확대 예시',holes:'위에서부터 · mm'};
 const art={book:bookArt,cover:coverArt,holes:holeArt,creep:creepArt};
 $('visual').className=zoomed?'zoomed':'';
 $('visual').innerHTML=(tab==='impose'?showSpread(d):'<div class="sub">'+sub[tab]+'</div>'+art[tab](s,d))+
 btn('zoom','',zoomed?'close':'zoom','zoom','aria-label="'+(zoomed?'확대 닫기':'확대 보기')+'"')+
 (tab==='book'?'<div class="tones" aria-label="미리보기 색상">'+tones.map((color,i)=>'<button data-act="color" data-value="'+i+'" style="background:'+color+'" aria-label="'+['주홍','파랑','초록','검정','보라','노랑'][i]+'" aria-pressed="'+(i===s.tone)+'">'+(s.tone===i?icon('ok',14):'')+'</button>').join('')+'</div><span class="unit">단위 mm</span>':'');
 if(by('[data-act=sig]')&&d.all[sheet])by('[data-act=sig]').textContent=d.all[sheet].sig+'대만 PDF';
 let token=++renderToken;
 if(tab==='impose')requestAnimationFrame(()=>{if(token===renderToken)preview(d,token);});
 let data=[['완성 두께',fmt(d.thick),'mm'],m.fold?['최대 밀림',fmt(d.base),'mm']:m.wrap||m.h?['책등 너비',fmt(d.spine),'mm']:['타공 간격',fmt(d.step),'mm'],['내지 용지',d.rows.length,'장 / 부'],['한 권 무게',fmt(d.weight,1),'g']];
 if(tab==='impose')data=[['출력 용지',labelPaper(d),''],['출력 장수',d.all.length,'장'],['추가 빈쪽',d.blanks,'쪽'],[m.fold?'최대 보정':'배율',m.fold?fmt(d.max,3):fmt(d.scale*100),m.fold?'mm':'%']];
 if(tab==='cover')data=[[m.h?'보드 가로':'재단 가로',fmt(m.h?d.bw:d.cutW),'mm'],[m.h?'보드 세로':'재단 세로',fmt(m.h?d.bh:d.cutH),'mm'],[m.single||m.side?'표지 두께':'책등 너비',fmt(m.single||m.side?d.ct:d.spine,3),'mm'],[m.h?'홈 간격':'도련',fmt(m.h?s.gap:d.cb),'mm']];
 if(tab==='holes')data=[['한 줄 위치',d.nc,'개'],['간격',fmt(d.step),'mm'],['첫 위치',fmt(d.points[0]||0),'mm'],d.thread?['준비할 실',fmt(d.thread/10,1),'cm']:['판형 세로',fmt(s.h),'mm']];
 if(tab==='creep')data=[['내지 한 장',fmt(d.t,4),'mm'],['가장 큰 대',Math.max(...d.groups),'장'],['예상 밀림',fmt(d.base,3),'mm'],['한쪽 보정',fmt(d.max,3),'mm']];
 $('metrics').innerHTML=data.map(([label,val,unit])=>'<div><span>'+label+'</span><strong>'+val+'</strong> <small>'+unit+'</small></div>').join('');
}
function table(head,rows){
 return '<div class="scroll"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
const list=arr=>'<dl>'+arr.filter(Boolean).map(([name,val])=>'<div><dt>'+name+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>';
const sheetRows=d=>d.all.map(r=>[rowlabel(r),r.front.map(pn).join('  |  '),r.back.map(pn).join('  |  '),fmt(r.raw,3),fmt(r.shift,3)]);
const sheetHead=['대 · 장','앞면','뒷면','밀림 mm','보정 mm'];
function cutList(d){
 let m=d.m;
 return m.h?[['앞·뒤 보드',dim(d.bw,d.bh),s.board+' mm',2],['등판',dim(d.spine,d.bh),s.spineB+' mm',1],['싸개',dim(d.cw,d.ch),s.wrap+' mm',1],['면지',dim(s.w*2,s.h),s.endG+' g/㎡',2]]:
 [[m.side?'앞·뒤 표지':m.single?'펼친 겉장':'날개 포함 표지',dim(d.cutW,d.cutH),fmt(d.ct,3)+' mm',m.side?2:1],['도련 포함 파일',dim(d.cutW+2*d.cb,d.cutH+2*d.cb),'사방 '+d.cb+' mm','—']];
}
function tables(d){
 const m=d.m;
 let tag=m.single&&d.coverRow?'표지 별도 · ':'';
 const countText=m.fold?tag+d.groups.length+'대 · '+(d.groups.length>14?Math.min(...d.groups)+'~'+Math.max(...d.groups)+'장씩':d.groups.join(' + ')+'장'):'낱장 '+d.leaves+'매';
 let results={
  cover:['표지 재단 목록',table(['구분','가로 × 세로 mm','사양','수량 / 부'],cutList(d))+
  hint(m.h?'보드 사이 홈 각 '+s.gap+' mm · 바깥쪽 싸개 여유 각 '+fmt(d.turn)+' mm · 풀칠 전 실제 블록을 끼워 열림을 확인하세요.':m.single&&!m.ext?'가장 바깥 장을 펼친 치수예요. 이미 원고에 포함되어 추가 구매가 필요 없어요.':m.side?'앞표지와 뒤표지를 각각 재단하세요.':'표지 재단 크기와 도련 포함 파일 크기를 구분하세요.')+
  '<div class="actions">'+btn('coverPDF','표지 도면 PDF','save')+btn('coverTiles','A4 분할 PDF','grid')+btn('coverSVG','실측 SVG','save')+'</div>'+hint('검정은 재단선, 초록은 보드, 주황 점선은 접지·제본선이에요. A4 분할 도면은 100%로 인쇄하고 파란 십자끼리 겹치세요.')],
  impose:['하리꼬미 순서',hint(countText+' · '+(s.rtl?'우철':'좌철')+' · 앞뒷면은 각각 바로 세워 본 순서예요.')+
  (!m.fold&&m.duo?hint('양면 출력 후 가운데를 재단하고 앞면이 위를 향하게 해 왼쪽 더미를 오른쪽 더미 위에 올리세요.'):'')+
  '<div class="bounded">'+table(sheetHead,sheetRows(d))+'</div><div class="actions">'+btn('csv','순서표 CSV','save')+btn('test','쪽번호 교정 PDF','file')+'</div>'],
  materials:['재료와 예상 비용',list([['본문 구성',countText],['제작 부수',fmt(s.copies)+'부 · 여분 '+s.extra+'%'],['구매할 내지',labelPaper(d)+' / '+fmt(d.sheets)+'장'],m.ext?[m.h?'케이스':'별도 표지',fmt(d.covers)+(m.h?'세트':'장')]:null,
   ['종이 한 장',fmt(d.t,4)+' mm · '+s.gsm+' g/㎡'],['내지 두께',fmt(d.innerT,3)+' mm / '+d.leaves+'매'],
   (m.wrap||m.h)?['블록 두께'+(s.override?' (실측)':' (추정)'),fmt(d.block,3)+' mm']:null,
   m.wrap||m.h?['책등 폭',fmt(d.spine,3)+' mm']:null,
   ['무게 합계',fmt(d.weight*s.copies/1000,3)+' kg'],d.thread?['실 전체',fmt(d.thread*s.copies/1000)+' m']:null,['예상 비용',d.cost?fmt(d.cost,0)+'원 · 부당 '+fmt(d.cost/s.copies,0)+'원':'단가 미입력']])+
   hint('무게는 완성 크기의 종이·보드·싸개 기준이며 접착제, 잉크, 철심 등은 제외해요. 비용은 입력한 단가만 합산해요.')],
  creep:['장별 밀림 보정',list([['예상 최대 밀림',fmt(d.base,3)+' mm'],['한 면의 최대 이동량',fmt(d.max,3)+' mm'],['보정 방향',d.max?'왼쪽은 →  /  오른쪽은 ←':'이동 없음'],['좌우 합산 이동 폭',fmt(d.max*2,3)+' mm']])+hint('각 대의 겉장을 고정하고 안쪽으로 갈수록 원고를 책등 쪽으로 옮겨요. 안쪽 그림이 잘릴 수 있으니 펼침 그림은 시험 인쇄하세요.')+btn('config','보정값 조절','config')],
  holes:['제본 위치',list([['위에서부터 (mm)',d.points.map(x=>fmt(x)).join(' · ')||'—'],m.side?['제본선', (s.rtl?'오른쪽':'왼쪽')+'에서 '+s.offset+' mm']:['제본선','가운데 접지선'],d.thread?['한 권에 준비할 실',fmt(d.thread/10,1)+' cm']:null])+hint('위치는 구멍 또는 스테이플 중심 기준이에요. 출력 크기를 100%로 두고 눈금을 확인하세요.')+btn('holesPDF','실물 크기 위치자 PDF','save')]
 };
 if(!m.punch)delete results.holes;if(!m.fold)delete results.creep;
 return [...new Set([tab,...Object.keys(results)])].filter(k=>results[k]).map(k=>{
  let [title,content]=results[k];
  return '<details class="card detail" data-id="'+k+'" '+(expanded.has(k)||tab===k||k==='materials'&&tab==='book'?'open':'')+'><summary>'+title+icon('down')+'</summary><div>'+content+'</div></details>';
 }).join('');
}
function update(rebuild=true){
 let d=layout(s);
 if(rebuild){fields();$('config').innerHTML=pdfConfig(d);}
 $('title').value=s.title;$('title').style.width=Math.min(22,Math.max(6,Array.from(s.title).reduce((v,c)=>v+(c.charCodeAt(0)>255?1:.54),0)+.8))+'em';
 $('mobile').innerHTML=icon('config')+'제작 설정 <span>'+methods[s.method][0]+' · '+dim(s.w,s.h)+' mm · '+s.pages+'쪽</span>'+icon('next');
 $('calResult').innerHTML='한 장 두께 <b>'+fmt(d.t,4)+' mm</b>';
 if($('ctResult'))$('ctResult').innerHTML='표지 한 장 <b>'+fmt(d.ct,4)+' mm</b>';
 $('paperResult').textContent='최소 '+dim(d.wantW,d.wantH)+' mm　/　선택 '+labelPaper(d)+' '+dim(d.pw,d.ph)+' mm　/　'+fmt(d.scale*100)+'%';
 by('.configBtn span').textContent=labelPaper(d)+' · '+flipName(s.flip==='auto'?d.flip:s.flip)+' 넘김 · '+fmt(d.scale*100)+'%';
 renderTop(d);
 const doc=docInfo;
 let fileicon='<div class="fileIcon"><svg viewBox="0 0 36 40" width="34" height="38"><path d="M7 2H22L31 11V35Q31 38 28 38H7Q4 38 4 35V5Q4 2 7 2Z" stroke="currentColor" fill="white" stroke-width="1.7"/><path d="M22 2V11H31" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="1" y="17" width="27" height="14" rx="3" fill="currentColor"/><text x="14.5" y="27.4" text-anchor="middle" fill="white" font-size="10" font-weight="800">PDF</text></svg></div>';
 $('upload').innerHTML='<div class="drop">'+fileicon+'<div class="droptxt"><h3>'+(doc?esc(doc.name):'PDF 자동 하리꼬미')+'</h3><p>'+(doc?doc.pages+'쪽 · '+dim(doc.width,doc.height)+' mm · '+(doc.trim?'TrimBox':'CropBox'):'페이지 순서대로 만든 단면 PDF를 여기에 끌어 놓으세요.')+'</p></div><div class="actions">'+
 (doc?btn('load','교체','','ghost')+btn('remove','','close','mini','aria-label="원고 비우기"')+btn('export','인쇄 PDF 저장','save','accent'):btn('load','PDF 불러오기','load','accent'))+'</div></div>'+
 (doc||tab==='impose'?'<div class="under">'+btn('proof','첫 장 양면 테스트','print','small')+ (doc&&d.m.extract?btn('body','내지만 PDF','','small')+btn('outer','표지만 PDF','','small'):'')+
 (doc&&d.m.multi&&d.groups.length>1?btn('sig',d.all[sheet].sig+'대만 PDF','','small'):'')+btn('test','쪽번호 교정 PDF','','small')+btn('manual','수동 양면 출력','','small')+'</div>':'');
 const notes=pdfNotes(d),suggest=suggestTrim();
 if(suggest)$('upload').insertAdjacentHTML('beforeend','<div class="under trimTip"><span>사방 '+suggest.b+' mm 도련을 빼면 '+suggest.label+' 판형이에요.</span>'+btn('suggest','이 판형 적용','ruler','small')+'</div>');
 let issues=[...d.errors,...notes.errors],warn=[...d.warn,...notes.warn];
 $('advice').innerHTML=(issues.length?'<div class="ad warn error">'+icon('info')+'<div>'+issues.map(x=>'<p>'+x+'</p>').join('')+'</div></div>':'')+
 (warn.length?'<div class="ad warn">'+icon('info')+'<div>'+warn.map(x=>'<p>'+x+'</p>').join('')+'</div></div>':'')+
 (doc?'<div class="ad">'+icon('print')+'<p>양면 인쇄 · '+flipName(s.flip==='auto'?d.flip:s.flip)+' 넘김 · 실제 크기 100% · 한 면에 1페이지. 프린터의 소책자 기능을 끄세요. '+(d.m.extract?'첫 2면은 표지입니다.':'')+'</p></div>':'');
 $('details').innerHTML=tables(d);
 document.querySelectorAll('[data-id]').forEach(el=>el.ontoggle=()=>{if(el.isConnected)el.open?expanded.add(el.dataset.id):expanded.delete(el.dataset.id);});
 save();
}
function modal(title,html){
 $('modal').innerHTML='<div class="dlgTitle"><h2>'+title+'</h2>'+btn('done','','close','mini','aria-label="닫기"')+'</div><div class="dlgBody">'+html+'</div>';
 if(!$('modal').open)$('modal').showModal();
}
function help(){
 modal('제본실 사용법',`<h3>1. 원고 넣기</h3><p>독서 순서로 한 페이지씩 만든 PDF를 넣으세요. 펼침면·인쇄용으로 이미 배열한 파일은 지원하지 않아요. 원고를 바꾸면 첫 쪽 재단 크기와 전체 쪽수를 다시 읽어요.</p>
 <h3>2. 제본 방식과 표지</h3><p>한 묶음을 철심으로 고정하면 중철, 실로 꿰매면 실제본을 고르세요. 여러 묶음을 엮을 때는 사철을 선택하세요. 한 대는 접은 종이 한 묶음이에요. 중철·실제본은 표지를 원고에 포함하거나 앞 2쪽과 뒤 2쪽을 따로 뽑을 수 있어요. 나머지 방식은 표지와 면지를 뺀 내지 PDF를 사용하세요.</p>
 <h3>3. 종이와 밀림</h3><p>종류별 벌크는 시작용 추정값이에요. 두께(mm)는 평량 × 벌크 ÷ 1,000으로 계산해요. 종이 밀림은 각 대에서 바깥에 포갠 장의 두께를 더한 한쪽 추정값이에요. 따로 포갠 겉장이 있으면 표지 두께도 한 번 더해요. 접는 힘·종이결에 따라 달라져요. 더미를 접고 한쪽 최대 돌출을 재서 인쇄 설정에 넣으면 대별 두께 비율로 분배해요.</p>
 <p>안쪽 페이지일수록 내용을 등으로 옮겨요. 양쪽을 합친 이동 폭은 한쪽 값의 두 배예요. 다른 프로그램에서 이미 보정했으면 여기서는 보정을 끄세요. 원고에 없는 도련 이미지는 생성하지 않아요.</p>
 <h3>4. 출력하기</h3><p>앞뒷면을 확인한 후 첫 장 양면 테스트를 권해요. 인쇄 설정의 넘김 방향과 프린터의 양면 옵션을 맞추세요. 실제 크기 100%, 한 면당 1페이지, 소책자 해제 상태로 출력하세요. 접는 방식은 대마다 첫 장이 바깥이에요. 낱장 2면은 재단 후 앞면 왼쪽 묶음을 위로 올리세요. 제본 위치 탭의 위치자는 별도로 출력하세요.</p>
 <h3>5. 두께와 재료</h3><p>내지 두께는 빈쪽 포함 쪽수 ÷ 2 × 종이 두께예요. 사철은 내지 팽창률, 각등은 면지 4겹과 접착 여유를 더해요. 실측 블록 두께를 입력하면 우선 적용해요. 보드 폭은 판형 폭 + 돌출 − 홈, 등판 폭은 블록 + 보드 2겹 + 추가 폭이에요. 재료·구조에 따라 반드시 더미로 조절하세요. 상세 산식은 동봉한 설명서에서 볼 수 있어요.</p>
 <h3>파일과 보안</h3><p>원고와 계산은 모두 기기 안에서 처리해요. 자동 저장과 프로젝트 파일에는 설정만 남아요. 원고는 다시 열어야 해요. 인쇄 주석이나 양식은 미리 병합하고 잠금이 없는 파일을 사용하세요. 오버프린트·특수 색상·별색·투명도 등 인쇄 결과는 별도 교정이 필요해요.</p>`);
}
function goTab(k){tab=k;update(false);}
function goConfig(){
 closed.delete('print');$('config').innerHTML=pdfConfig(layout(s));update(false);$('config').scrollIntoView({block:'center',behavior:'smooth'});
}
function applyField(el,commit){
 let k=el.dataset.key;if(!k)return;
 if(el.type==='number'){
  let n=el.valueAsNumber;if(!validNum(k,n)){
    el.setAttribute('aria-invalid','true');
    if(commit){el.value=s[k];el.removeAttribute('aria-invalid');toast('입력 범위는 '+limits[k][0]+'~'+limits[k][1]+(limits[k][2]?' 사이의 정수예요.':'이에요.'));}
    return;
  }
  el.removeAttribute('aria-invalid');s[k]=n;
  if(k==='w'||k==='h'){s.size='custom';by('[data-key=size]').value='custom';}
  if(k==='pages')sheet=0;
  if(k==='sourceBleed'&&commit&&docInfo){try{adopt();by('[data-key=w]').value=s.w;by('[data-key=h]').value=s.h;by('[data-key=size]').value=s.size;update(false);}catch(e){toast(e.message);}return;}
  if(!commit)update(false);
 }else{
  s[k]=el.type==='checkbox'?el.checked:el.value;
  if(k==='size'&&sizes[s.size])[s.w,s.h]=sizes[s.size];
  if(k==='stock'&&s.stock==='custom'&&s.cal==='auto')s.cal='bulk';
  if(k==='stock'&&s.stock!=='custom'&&s.cal==='bulk')s.cal='auto';
  if(k==='cover'||k==='flat'||k==='hardCore')sheet=0;
  if(k==='sourceMode'&&docInfo&&s.sourceMode==='manual'&&!s.sourceBleed&&docInfo.width>26&&docInfo.height>26)s.sourceBleed=3;
  if(k==='sourceMode'&&docInfo){try{adopt();}catch(e){toast(e.message);}}
  update();
 }
}
document.addEventListener('input',e=>{
 const el=e.target;
 if(el.id==='title'){s.title=el.value;el.style.width=Math.min(22,Math.max(6,s.title.length+1))+'em';save();return;}
 if(el.type==='number')applyField(el,false);
});
document.addEventListener('focusout',e=>{const el=e.target;if(el.type==='number'&&el.hasAttribute('aria-invalid')&&el.isConnected)applyField(el,true);});
document.addEventListener('change',e=>{
 const el=e.target;
 if(el.id==='sheet'){sheet=+el.value;renderTop(layout(s));return;}
 if(el.dataset.key)applyField(el,true);
});
$('title').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
$('title').onblur=()=>{if(!s.title.trim())s.title=initial.title;$('title').value=s.title;save();};
document.addEventListener('keydown',e=>{
 if($('modal').open||$('busy').open)return;
 if(e.key==='Escape'){document.body.classList.remove('settings');if(zoomed){zoomed=false;renderTop(layout(s));}}
 if(tab==='impose'&&!['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName)&&['ArrowLeft','ArrowRight'].includes(e.key)){sheet+=e.key==='ArrowLeft'?-1:1;renderTop(layout(s));}
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 const a=b.dataset.act,v=b.dataset.value;
 if(a==='method'){s.method=v;sheet=0;update();}
 else if(a==='tab')goTab(v);
 else if(a==='swap'){[s.w,s.h]=[s.h,s.w];s.size='custom';update();}
 else if(a==='rename'){$('title').focus();$('title').select();}
 else if(a==='settings')document.body.classList.toggle('settings');
 else if(a==='toggleConfig'){closed.has('print')?closed.delete('print'):closed.add('print');$('config').innerHTML=pdfConfig(layout(s));update(false);}
 else if(a==='config')goConfig();
 else if(a==='zoom'){zoomed=!zoomed;renderTop(layout(s));}
 else if(a==='color'){s.tone=+v;renderTop(layout(s));save();}
 else if(a==='holes'){document.body.classList.remove('settings');goTab('holes');$('panel').scrollIntoView({behavior:'smooth'});}
 else if(a==='face'){face=v;renderTop(layout(s));}
 else if(a==='prev'||a==='next'){sheet+=a==='prev'?-1:1;renderTop(layout(s));}
 else if(a==='done')$('modal').close();
 else if(a==='help')help();
 else if(a==='project')modal('프로젝트','<p>설정을 JSON 파일로 보관하면 다른 컴퓨터에서도 이어서 작업할 수 있어요. 원본 PDF는 포함되지 않아요.</p><div class="stack">'+btn('save','현재 설정 저장','save','ink')+btn('open','설정 파일 열기','folder')+btn('new','새 프로젝트','plus')+'</div>');
 else if(a==='new')modal('새 프로젝트','<p>현재 설정과 불러온 원고를 비우고 A5 28쪽 예시로 돌아가요. 원본 파일은 그대로 남아요.</p><div class="actions">'+btn('done','취소')+btn('reset','새로 시작','reset','accent')+'</div>');
 else if(a==='reset'){s={...initial};removePDF();tab='book';sheet=0;expanded.clear();$('modal').close();update();}
 else if(a==='save'){download('설정.json',snapshot(),'application/json');$('modal').close();}
 else if(a==='open')$('jsonInput').click();
 else if(a==='load')$('pdfInput').click();
 else if(a==='remove'){removePDF();update();toast('원고를 비웠어요. 판형과 쪽수는 유지해요.');}
 else if(a==='suggest'){const q=suggestTrim();if(q){s.sourceMode='manual';s.sourceBleed=q.b;s.bleed=q.b;adopt();update();toast(q.label+' 재단 크기를 적용했어요.');}}
 else if(a==='adopt'){try{adopt();update();toast('원고 재단 크기를 적용했어요.');}catch(e){toast(e.message);}}
 else if(a==='print')workOrder();
 else if(a==='csv'){let d=layout(s);download('하리꼬미.csv','\ufeff'+[sheetHead,...sheetRows(d)].map(r=>r.map(x=>'"'+x+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');}
 else if(a==='manual')modal('수동 양면 출력','<p>앞면을 먼저 인쇄하고 출력물의 방향과 순서를 확인한 후 뒷면을 선택하세요. 기종별 급지 방향이 다르므로 두 장만 먼저 시험하세요.</p><div class="stack">'+btn('fronts','앞면만 순서대로','save')+btn('backs','뒷면만 순서대로','save')+btn('rev','뒷면만 역순으로','save')+'</div>');
 else if(a)await output(a);
});
$('jsonInput').onchange=async e=>{
 let f=e.target.files[0];e.target.value='';if(!f)return;
 try{let r=restore(JSON.parse(await f.text()));removePDF();s=r;sheet=0;tab='book';$('modal').close();update();toast('설정을 불러왔어요. PDF는 다시 선택하세요.');}catch{toast('제본실에서 저장한 올바른 설정 파일을 선택하세요.');$('modal').close();}
};
$('pdfInput').onchange=e=>{let f=e.target.files[0];e.target.value='';if(f)loadPDF(f);};
let drag=0;
window.addEventListener('dragenter',e=>{if(e.dataTransfer.types.includes('Files')&&!$('busy').open){drag++;$('dropMask').hidden=false;}});
window.addEventListener('dragover',e=>e.preventDefault());
window.addEventListener('dragleave',()=>{if(--drag<=0){drag=0;$('dropMask').hidden=true;}});
window.addEventListener('drop',e=>{e.preventDefault();drag=0;$('dropMask').hidden=true;let f=e.dataTransfer.files[0];if(f&&!$('busy').open){$('modal').close();loadPDF(f);}});
$('busy').oncancel=e=>e.preventDefault();
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon,el.dataset.act==='rename'?15:17)));
