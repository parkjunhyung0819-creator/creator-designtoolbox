'use strict';
const APP={id:'poster',name:'a0라 하봤자 a4의 16배... 아앗!!!! 엄청 크다아앗!!!',icon:'GalleryVerticalEnd',sub:'대형 포스터 분할 인쇄기',accent:'#ffcf43'};
init(`<style>h1{font-size:clamp(14px,1.85vw,25px)}@media(max-width:760px){nav{padding-block:12px;gap:6px}nav button{padding:6px!important;min-width:30px!important}.brand h1{max-width:250px}}</style>
<div class="desk"><div class="stack sticky"><div class="board"><div class="bar"><div class="row"><h3>조립 미리보기</h3><span id="demo" class="tag">예제</span></div>${seg('view',{full:'완성본',grid:'분할선',tile:'낱장'},'grid')}</div><div class="stage" id="stage"></div><div class="bar"><div class="row">${btn('prev','','ChevronLeft','mini','이전 장')}<span id="cur"></span>${btn('next','','ChevronRight','mini','다음 장')}</div><span class="mut" id="legend"></span>${zoomBar()}</div></div>
<div class="card stack"><div class="trio"><div><div class="mut">인쇄 용지</div><h2 id="count"></h2></div><div><div class="mut">가로 × 세로</div><h2 id="grid"></h2></div><div><div class="mut">완성 크기 (mm)</div><h2 id="dim"></h2></div></div><div id="hint" class="note"></div></div></div>
<div class="card stack" id="settings"><h2>원본 파일</h2>${btn('add','이미지 · PDF 불러오기','Upload','wide solid')}<div class="file"><div class="grow"><b id="filename" class="ell">BIG TYPE.png</b><small id="src"></small></div><div id="pg" style="width:28%" hidden>${field('p','페이지',1,'p',1,1,1)}</div></div>
<h3>완성 포스터</h3>${sizeForm('t',['A0','A1','A2','A3','A4','B2','B3','B4'],'A0','목표 크기')}${sel('fitMode','원본 배치',{contain:'비율 유지 · 전체 보이기',cover:'비율 유지 · 꽉 채우기',stretch:'비율 변경 · 늘이기'})}
<hr><h3>인쇄 용지</h3>${sizeForm('s',['A3','A4','A5','B4','B5','B4 JIS','Letter'],'A4','용지 크기')}<div class="duo">${field('margin','프린터 여백',6,'mm',0,100)}${field('over','겹침 · 풀칠 폭',8,'mm',0,100)}</div>
${sel('layout','분할 방식',{exact:'완성 크기 유지',fixed:'가로·세로 장수에 맞춰 축소',single:'대형 용지 한 장으로 확대'})}<div class="duo" id="fixed" hidden>${field('cols','가로 장수',4,'장',1,40,1)}${field('rows','세로 장수',4,'장',1,40,1)}</div>
<div id="labels" class="stack tight">${check('marks','재단선 · 조립 번호 (여백 각 5 mm 추가)',true)}${check('glue','풀칠 영역에 사선 인쇄',true)}${check('map','첫 장에 조립 지도 추가')}</div>
<div class="tip" id="sum"></div>${btn('export','인쇄용 PDF 저장','Printer','primary wide')}${btn('large','분할 없는 완성본 PDF','FileDown','wide')}</div></div>`,
`<p>원본이 A4여도 목표를 A0로 고르면 자동 확대합니다. 대형 프린터로 출력할 때는 분할 없는 완성본을 저장하세요.</p><p>왼쪽 위부터 한 줄씩 조립합니다. 각 장의 바깥 여백을 재단선에 맞춰 잘라 내세요. 먼저 놓은 장의 오른쪽과 아래 사선에 풀을 바르고 다음 장을 겹쳐 사선이 가려지도록 붙이세요. 마지막 줄과 열은 남는 흰 부분도 재단합니다.</p><p>PDF 인쇄에서 실제 크기 또는 100%를 고르세요. 용지 맞춤과 양면 인쇄는 꺼 주세요. 무테 인쇄의 자동 확대도 확인하세요.</p>`);
let original,file,pdf,sourceNo=1,data,view='grid',idx=0,waitPage=0;
function demo(){
 let c=canvas(1190,1682),t=ctx(c);t.fillStyle='#ff572b';t.fillRect(0,0,c.width,c.height);t.fillStyle='#191826';t.font='bold 38px sans-serif';t.fillText('FIG. 01      /      PRINT SERIES',54,82);t.fillText('841 × 1189',900,82);
 t.save();t.translate(595,836);for(let i=0;i<26;i++){t.rotate(Math.PI/13);t.beginPath();t.ellipse(0,284,75,265,0,0,2*Math.PI);t.fillStyle='#fff6db';t.fill()}t.fillStyle='#171724';t.beginPath();t.arc(0,0,206,0,2*Math.PI);t.fill();t.fillStyle='#ffcf43';t.font='bold 197px sans-serif';t.textAlign='center';t.textBaseline='middle';t.fillText('A0',0,10);t.restore();
 function word(s,y){t.font='900 260px sans-serif';t.save();t.translate(36,y);t.scale(1118/t.measureText(s).width,1);t.fillText(s,0,0);t.restore()}
 word('MAKE IT',313);word('BIGGER!',1588);return c
}
async function openFile(f){if(!f)return;await busy('add',async()=>{let d=ext(f.name)==='pdf'?await pdfOpen(f):null,c=d?await raster(d,1):toCanvas(await imageOf(f));file=f;pdf=d;sourceNo=1;idx=0;original=c;set('p',1);$('pg').hidden=!pdf;$('p').max=d?.numPages||1;$('demo').hidden=true;txt('filename',f.name);update()})}
async function raster(d,n){let p=await d.getPage(n),v=p.getViewport({scale:1});return pdfRaster(d,n,Math.min(3,3000/Math.max(v.width,v.height)))}
function calc(single=false){
 let [w,h]=sizeOf('t'),[sw,sh]=sizeOf('s'),m=num('margin')+(ck('marks')?5:0),o=num('over'),mode=single?'single':val('layout'),scale=1;
 if(mode==='single'){sw=w;sh=h;m=o=0}
 let aw=sw-2*m,ah=sh-2*m,sx=aw-o,sy=ah-o;
 if(o>=Math.min(w,h))throw Error('겹침 폭이 포스터 크기보다 커요.');if(Math.min(sx,sy)<1)throw Error('여백 또는 겹침 폭을 줄여 주세요.');
 if(mode==='fixed'){scale=Math.min(1,(sx*Math.floor(num('cols'))+o)/w,(sy*Math.floor(num('rows'))+o)/h);w*=scale;h*=scale}
 let cols=Math.max(1,Math.ceil((w-o)/sx-1e-8)),rows=Math.max(1,Math.ceil((h-o)/sy-1e-8)),n=cols*rows;if(n>400)throw Error('400장 이내로 나눠 주세요.');
 // Balance slivers along both axes, preserving the requested overlap.
 sx=(w-o)/cols;sy=(h-o)/rows;
 let iw=original.width,ih=original.height,r=val('fitMode')==='cover'?Math.max(w/iw,h/ih):Math.min(w/iw,h/ih),dw=val('fitMode')==='stretch'?w:iw*r,dh=val('fitMode')==='stretch'?h:ih*r;
 return {w,h,sw,sh,m,o,aw,ah,sx,sy,cols,rows,n,scale,dw,dh,dx:(w-dw)/2,dy:(h-dh)/2,mode}
}
function tile(g,i){let {cols,rows,sx,sy,o}=g,col=i%cols,row=Math.floor(i/cols);return {x:col*sx,y:row*sy,w:sx+o,h:sy+o,right:col<cols-1,bottom:row<rows-1,col,row}}
function update(){
 try{let g=data=calc();idx=clamp(idx,0,g.n-1);let {w,h,n,cols,rows,mode,m,o,dw,scale,sx,sy}=g,one=mode==='single';
 $('fixed').hidden=mode!=='fixed';$('labels').hidden=one;for(let s of ['sPaper','sOr','sW','sH','margin','over'])$(s).disabled=one||s==='sOr'&&val('sPaper')==='직접 입력';
 txt('src',pdf?`PDF · 총 ${pdf.numPages}p`:`${original.width} × ${original.height} px · 약 ${Math.round(original.width*25.4/dw)} ppi`);
 txt('count',n+'장');txt('grid',cols+' × '+rows);txt('dim',fmt(w,1)+' × '+fmt(h,1));txt('sum',`${n}장 · ${fmt(scale*100,2)}% 크기 · ${fmt(w,1)} × ${fmt(h,1)} mm${!one&&ck('map')?' + 지도 1장':''}`);
 txt('hint',one?'대형 용지 한 장에 맞춰요.':`각 장을 ${fmt(sx+o,2)} × ${fmt(sy+o,2)} mm로 재단해요. ${o?'오른쪽과 아래 '+o+' mm를 다음 장으로 덮으세요.':'겹치지 않게 맞대어 붙이세요.'} ${m<4?'여백이 작아 번호나 재단선이 생략될 수 있어요.':''} ${scale<1?'장수 제한에 맞춰 축소했어요.':''}`);
 $('export').disabled=false;draw()
 }catch(e){data=null;$('export').disabled=true;txt('stage',e.message);txt('sum',e.message)}
}
function draw(){
 if(!data)return;let {w,h,sw,sh,n,m,o,dw,dh,dx,dy,cols,rows}=data,isTile=view==='tile',a=isTile?sw:w,b=isTile?sh:h,s=1350/Math.max(a,b),c=canvas(a*s,b*s),t=ctx(c);t.scale(s,s);t.fillStyle='#fff';t.fillRect(0,0,a,b);let r=tile(data,idx);
 t.save();if(isTile){t.beginPath();t.rect(m,m,r.w,r.h);t.clip();t.translate(m-r.x,m-r.y)}
 t.drawImage(original,dx,dy,dw,dh);t.restore();
 function label(k,x,y,sz){t.fillStyle='#131827';t.beginPath();t.roundRect(x,y,sz*1.55,sz,sz*.16);t.fill();t.font='bold '+sz*.62+'px sans-serif';t.fillStyle='#fff';t.textAlign='center';t.textBaseline='middle';t.fillText(k,x+.775*sz,y+.52*sz)}
 if(view==='grid'||isTile){for(let i=0;i<n;i++){if(isTile&&i!==idx)continue;let q=tile(data,i),x=isTile?m:q.x,y=isTile?m:q.y;
 t.fillStyle='#13ded58c';if(q.right)t.fillRect(x+q.w-o,y,o,q.h);if(q.bottom)t.fillRect(x,y+q.h-o,q.w,o);
 t.strokeStyle='#142047';t.lineWidth=2/s;t.setLineDash([8/s,5/s]);t.strokeRect(x,y,q.w,q.h);t.setLineDash([]);let f=Math.min(51/s,q.w/4,q.h/4);label(i+1,x+f*.23,y+f*.23,f)}}
 c.dataset.ratio=a/b;c.style.boxShadow='0 3px 20px #19192920';$('stage').replaceChildren(c);fitBoard();txt('cur',isTile?`${idx+1} / ${n}장`:n+'장');txt('legend',view==='full'?'완성 크기 기준':'청록 · 겹침 영역');$('prev').disabled=idx===0&&isTile;$('next').disabled=idx===n-1&&isTile;
 if(view==='grid')c.onclick=e=>{let r=c.getBoundingClientRect();idx=clamp(Math.floor((e.clientY-r.top)/r.height*h/data.sy),0,rows-1)*cols+clamp(Math.floor((e.clientX-r.left)/r.width*w/data.sx),0,cols-1);showTile()}
}
function showTile(){document.querySelector('#view [data-v="tile"]').click()}
async function exportPDF(single){
 let g=calc(single),{sw,sh,w,h,dw,dh,dx,dy,n,m,o,mode,cols,rows}=g,doc=await PDFLib.PDFDocument.create(),obj,vector=false;
 if(pdf){try{let src=await PDFLib.PDFDocument.load(await file.arrayBuffer()),page=src.getPage(sourceNo-1),box=page.getCropBox();if(page.getRotation().angle%360===0){obj=await doc.embedPage(page,{left:box.x,right:box.x+box.width,bottom:box.y,top:box.y+box.height});vector=true}}catch{}}
 if(!obj)obj=await doc.embedPng(await png(original));
 let font=await doc.embedFont(PDFLib.StandardFonts.HelveticaBold),ink=PDFLib.rgb(.1,.1,.1),cyan=PDFLib.rgb(0,.54,.56),guide=mode!=='single';
 if(guide&&ck('map')){
 let p=doc.addPage([sw*P,sh*P]),z=.78*Math.min(sw/w,sh/h),x=(sw-w*z)/2,y=(sh-h*z)/2;
 p.drawText(`${cols} x ${rows}    /    ${fmt(w,1)} x ${fmt(h,1)} mm    /    ${o} mm overlap`,{x:sw*.07*P,y:sh*.94*P,size:Math.min(12,sw*.094),font});
 for(let i=0;i<n;i++){let a=tile(g,i),X=x+a.col*w/cols*z,Y=y+a.row*h/rows*z,b=w*z/cols,c=h*z/rows;
 p.drawRectangle({x:X*P,y:Y*P,width:b*P,height:c*P,borderWidth:.7,borderColor:ink});p.drawText(String(i+1),{x:(X+.25*b)*P,y:(Y+.45*c)*P,font,size:Math.min(24,b*.62,c*.62)})}}
 for(let i=0;i<n;i++){
 let p=doc.addPage([sw*P,sh*P]),a=tile(g,i),l=m,t=m,r=m+a.w,b=m+a.h,
 line=(x,y,u,v,col=ink,lw=.35)=>p.drawLine({start:{x:x*P,y:(sh-y)*P},end:{x:u*P,y:(sh-v)*P},thickness:lw,color:col}),
 clip=(x,y,W,H)=>p.pushOperators(PDFLib.pushGraphicsState(),PDFLib.rectangle(x*P,(sh-y-H)*P,W*P,H*P),PDFLib.clip(),PDFLib.endPath()),end=()=>p.pushOperators(PDFLib.popGraphicsState());
 clip(l,t,a.w,a.h);let opt={x:(m+dx-a.x)*P,y:(sh-m-dy+a.y-dh)*P,width:dw*P,height:dh*P};if(vector)p.drawPage(obj,opt);else p.drawImage(obj,opt);end();
 if(guide&&ck('glue')&&o>.01){let stripe=(x,y,W,H)=>{clip(x,y,W,H);p.drawRectangle({x:x*P,y:(sh-y-H)*P,width:W*P,height:H*P,color:PDFLib.rgb(1,1,1),opacity:.52});for(let k=-H;k<W;k+=4)line(x+k,y,x+k+H,y+H,cyan,.42);end()};
 if(a.right)stripe(r-o,t,o,a.h);if(a.bottom)stripe(l,b,a.w-(a.right?o:0),o)}
 if(guide&&ck('marks')&&m>=1){
 let z=Math.min(4,m-.2);for(let [x,u] of [[l,-1],[r,1]])for(let [y,v] of [[t,-1],[b,1]]){line(x+.2*u,y,x+u*z,y);line(x,y+.2*v,x,y+v*z)}
 if(m>=4){let fs=8;p.drawText(`${i+1}/${n}    R${a.row+1} C${a.col+1}   |   ${fmt(a.w,2)} x ${fmt(a.h,2)} mm`,{font,size:Math.min(fs,sw*.048),x:(m+1)*P,y:(sh-m+1.3)*P});p.drawText('100%    /    '+o+' mm overlap',{font,size:Math.min(fs,sw*.05),x:(m+1)*P,y:(sh-b-3.8)*P})}}
 }
 save(await doc.save(),safe(stem(file?.name||'poster'))+'_'+(guide?n+'장':'완성')+'.pdf');if(pdf&&!vector)toast('회전 또는 호환 문제로 이번 PDF는 이미지로 변환해 출력했어요.')
}
enableZoom();onseg('view',v=>{view=v;draw()});on('prev',()=>{if(view==='tile')idx=Math.max(0,idx-1);showTile()});on('next',()=>{if(view==='tile'&&data)idx=Math.min(data.n-1,idx+1);showTile()});on('add',async()=>openFile((await pick('image/png,image/jpeg,image/webp,application/pdf'))[0]));dropzone('stage',fs=>openFile(fs[0]));
on('settings',debounce(async e=>{if(e.target.id==='p'&&pdf){let req=++waitPage,no=Math.floor(num('p'));await busy('add',async()=>{let c=await raster(pdf,no);if(req===waitPage){original=c;sourceNo=no}})}update()}),'input');
on('export',()=>busy('export',()=>exportPDF(false)));on('large',()=>busy('large',()=>exportPDF(true)));original=demo();update();

