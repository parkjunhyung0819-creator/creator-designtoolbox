'use strict';
const APP={id:'sticker',name:'스티커요',sub:'스티커 자동 배치기',icon:'Sticker',accent:'#bee969'};
init(`<div class="desk"><div class="stack sticky"><div class="board"><div class="bar"><div class="row">${icon('LayoutGrid')}<h3>배치 미리보기</h3><span id="demo" class="tag">예제</span></div>${seg('mode',{proof:'전체',print:'인쇄',cut:'칼선'},'proof')}</div><div id="stage" class="stage"></div><div class="bar"><div class="row">${btn('prev','','ChevronLeft','mini','이전 장')}<b id="page"></b>${btn('next','','ChevronRight','mini','다음 장')}</div><span id="total" class="mut"></span>${zoomBar()}</div></div><div id="notice"></div></div>
<div class="stack"><div class="card stack"><div class="between"><h2>스티커 목록</h2>${btn('clear','비우기','Trash2','mini flat')}</div>${btn('add','PNG 여러 장 추가','ImagePlus','wide solid')}<div class="stack tight scroll" id="files"></div><div class="note">폭은 외곽선을 뺀 그림 기준이에요. 여러 PNG를 한 번에 끌어 놓을 수 있어요.</div></div>
<div class="card stack" id="options"><h3>용지와 배치</h3>${sizeForm('p',['A3','A4','A5','A6','B4','B5','B4 JIS','B5 JIS','Letter'],'A4','용지')}<div class="duo">${field('margin','용지 여백',8,'mm',0,100)}${field('gap','스티커 사이',3,'mm',0,100)}${field('offset','칼선 오프셋',2,'mm',0,30)}${sel('kind','모양',{outline:'그림 외곽',rect:'사각형',ellipse:'타원'})}</div>
${check('rotate','90° 회전 허용',true)}${check('cut','키스컷 경로 생성',true)}${check('trim','시트 재단 표시',true)}
<details><summary>외곽선과 판 설정</summary><div class="stack"><div class="duo">${field('stroke','칼선 굵기',.1,'mm',.01,1)}${field('threshold','알파 기준',90,'/255',1,255,1)}${field('border','인쇄 테두리',0,'mm',0,20)}<label class="field">테두리 색<input type="color" id="color" value="#bde4ff"></label></div>${check('boxes','개별 사각 재단선 추가')}<small>인쇄 테두리는 칼선 오프셋 이내에서만 적용돼요. 사각 재단선은 별도 파랑 경로로 만들어요.</small></div></details>
<hr>${sel('format','내보내기',{pack:'인쇄 · 칼선 · 확인 PDF + SVG 묶음',print:'인쇄 PDF',cut:'칼선 PDF',proof:'전체 확인 PDF',svg:'편집용 SVG 묶음'})}${btn('export','배치 파일 저장','Download','wide primary')}</div></div></div>`,
`<p>투명 PNG를 불러와 도안마다 폭과 수량을 정하세요. 첫 파일을 추가하면 예제가 사라집니다. 인쇄물에는 투명한 여백을 제외한 그림을 사용합니다.</p><p>정렬 기준과 90° 회전을 조합해 여러 배치를 비교합니다. 외곽 사각형끼리 겹치지 않게 배치하며 남는 수량은 다음 장으로 넘어가요.</p><p>분홍은 키스컷, 파랑은 개별 재단선, 모서리의 검정 표시는 시트 재단용입니다. 인쇄 PDF에는 컬러 칼선이 없습니다. 실제 인쇄 시 배율 100%로 출력하세요. 칼날 깊이와 별색은 장비나 업체 기준에 맞추세요.</p>`);
let items=[],pages=[],pg=0,mode='proof',example=true,W,H;
function demoArt(i){
 let c=canvas(650,650),t=ctx(c);t.translate(325,325);t.lineCap='round';t.lineJoin='round';t.strokeStyle='#191924';t.lineWidth=18;
 function disk(x,y,r,col,line=false){t.fillStyle=col;t.beginPath();t.arc(x,y,r,0,Math.PI*2);t.fill();if(line)t.stroke()}
 if(!i){for(let j=0;j<8;j++){t.rotate(Math.PI/4);disk(0,-174,100,'#fc9fdf',true)}for(let j=0;j<8;j++){t.rotate(Math.PI/4);disk(0,-174,89,'#fc9fdf')}disk(0,0,150,'#ffdc54',true)}
 else if(i===1){t.fillStyle='#7f92ff';let p=new Path2D('M-276 -237 Q-260 -306 -116 -154 Q-5 -185 122 -150 Q278 -296 276 -226 L266 20 C272 262 -270 263 -270 20 Z');t.fill(p);t.stroke(p)}
 else{let p=new Path2D();for(let j=0;j<20;j++){let a=j*Math.PI/10,r=j%2?210:305;p.lineTo(Math.cos(a)*r,Math.sin(a)*r*.74)}p.closePath();t.fillStyle='#c4f257';t.fill(p);t.stroke(p)}
 t.fillStyle='#191924';for(let x of [-52,52]){t.beginPath();t.ellipse(x,-35,14,31,0,0,2*Math.PI);t.fill()}t.beginPath();t.arc(0,0,75,.35,Math.PI-.35);t.stroke();
 return {...readArt(c,['봄꽃','고양이','반짝이'][i]+'.png',90),w:[42,46,52][i],qty:[6,6,6][i],th:90}
}
function list(){html('files',items.map((a,i)=>`<div class="row"><img class="thumb" src="${a.url}" title="${esc(a.name)}"><div class="grow">${field('w'+i,'그림 폭',a.w,'mm',2,1000)}</div><div style="width:27%">${field('q'+i,'수량',a.qty,'개',1,1000,1)}</div>${btn('del'+i,'','X','mini flat',a.name+' 삭제')}</div>`).join('')||'<small>도안을 추가해 주세요.</small>');items.forEach((a,i)=>on('del'+i,()=>{items.splice(i,1);list();arrange()}));$('demo').hidden=!example}
async function add(files){if(!files.length)return;await busy('add',async()=>{let fail=[];for(let f of files){try{let t=num('threshold'),a=readArt(toCanvas(await imageOf(f)),f.name,t);if(example){items=[];example=false}items.push({...a,w:40,qty:1,th:t})}catch(e){fail.push(f.name+' · '+e.message)}}list();arrange();if(fail.length)toast(fail.join(' / '))})}
// Maximal free rectangles. Compare short-side fit, area fit and placement height.
function pack(jobs,a,b,g,sort,rule){
 let sheets=[];jobs=[...jobs].sort((u,v)=>sort(v)-sort(u));
 for(let j of jobs){
 let best=null;
 for(let i=0;i<=sheets.length;i++){
 let sheet=sheets[i];if(!sheet){sheet={free:[{x:0,y:0,w:a+g,h:b+g}],placed:[]};sheets.push(sheet)}
 for(let f of sheet.free)for(let rot of (ck('rotate')?[false,true]:[false])){
 let w=(rot?j.b:j.a)+g,h=(rot?j.a:j.b)+g;if(f.w+1e-6<w||f.h+1e-6<h)continue;let dx=f.w-w,dy=f.h-h,s=[Math.min(dx,dy)+.0001*Math.max(dx,dy),f.w*f.h-w*h,f.y+h+.001*f.x][rule];
 if(!best||s<best.s)best={x:f.x,y:f.y,w,h,s,rot,j}
 }
 if(!best){if(!sheet.placed.length)throw Error(j.item.name+'이(가) 용지에 들어가지 않아요. 그림 폭이나 여백을 줄이세요.');continue}
 let {x,y,w,h}=best,newfree=[];sheet.placed.push(best);
 for(let f of sheet.free){
 if(f.x>=x+w-.00001||f.x+f.w<=x+.00001||f.y>=y+h-.00001||f.y+f.h<=y+.00001){newfree.push(f);continue}
 if(f.x<x)newfree.push({...f,w:x-f.x});if(f.y<y)newfree.push({...f,h:y-f.y});
 if(f.x+f.w>x+w)newfree.push({...f,x:x+w,w:f.x+f.w-x-w});
 if(f.y+f.h>y+h)newfree.push({...f,y:y+h,h:f.y+f.h-y-h})}
 sheet.free=newfree.filter((f,k)=>f.w>.001&&f.h>.001&&!newfree.some((r,l)=>k!==l&&f.x>=r.x&&f.y>=r.y&&f.x+f.w<=r.x+r.w&&f.y+f.h<=r.y+r.h&&(l<k||r.w*r.h>f.w*f.h)));break
 }}
 return sheets.map(s=>s.placed)
}
function arrange(){
 try{[W,H]=sizeOf('p');let m=num('margin'),o=num('offset'),gap=num('gap'),A=W-2*m,B=H-2*m,arr=[],warnings=[];
 if(!items.length)throw Error('먼저 이미지를 넣어 주세요.');if(A<=0||B<=0)throw Error('여백이 너무 커요.');
 for(let [i,item] of items.entries()){
 let th=num('threshold');if(item.th!==th)Object.assign(item,readArt(item.src,item.name,th),{th});let w=item.w=num('w'+i),h=w/item.ratio,n=item.qty=Math.floor(num('q'+i)),a=w+2*o,b=h+2*o;
 let shape=polys(item,w,h),contour=val('kind')==='outline'?offset(shape,o):val('kind')==='rect'?[[pt(-o,-o),pt(w+o,-o),pt(w+o,h+o),pt(-o,h+o)]]:[circle(0,0,1,128).map(q=>pt(w/2+q.X*a/2000,h/2+q.Y*b/2000))];
 if(contour.length>1)warnings.push(item.name+' 칼선 '+contour.length+'조각');if(item.art.width*25.4/w<299)warnings.push(item.name+' 300 ppi 미만');
 let border=num('border')?offset(shape,Math.min(num('border'),o)):[],j={i,item,w,h,a,b,contour,border};arr.push(...Array(n).fill(j))
 }
 if(arr.length>1000)throw Error('한 번에 1,000개까지 배치해요.');if(val('kind')==='ellipse')warnings.push('타원 밖 그림이 잘릴 수 있어요.');if(num('border')>o)warnings.push('테두리를 오프셋까지 줄였어요.');
 let best=Infinity;for(let sort of [j=>j.a*j.b,j=>Math.max(j.a,j.b),j=>j.b])for(let rule=0;rule<3;rule++){let s=pack(arr,A,B,gap,sort,rule),last=s.at(-1),score=s.length*1e7+Math.max(...last.map(r=>r.y+r.h))*100+last.length;if(score<best){best=score;pages=s}}
 pg=clamp(pg,0,pages.length-1);$('export').disabled=false;txt('total',`총 ${arr.length}개 · ${W} × ${H} mm`);html('notice',warnings.length?'<div class="warn">'+esc(warnings.join(' · '))+'</div>':'<div class="good">✓ '+pages.length+'장에 배치했어요. 분홍은 키스컷, 검정 모서리는 재단 표시예요.</div>');draw()
 }catch(e){pages=[];$('export').disabled=true;txt('stage',e.message);txt('notice','');txt('total','');txt('page','—')}
}
function geometry(sheet){
 let m=num('margin'),o=num('offset'),kiss=[],rect=[],fill=[],ims=[],marks='';
 for(let {x,y,j,rot} of sheet){let {a,b,w,h,contour,border}=j;x+=m;y+=m;
 let move=p=>p.map(loop=>loop.map(q=>rot?pt(x+b-o-q.Y/1000,y+o+q.X/1000):pt(x+o+q.X/1000,y+o+q.Y/1000)));
 if(ck('cut'))kiss.push(...move(contour));if(ck('boxes'))rect.push(...move([[pt(-o,-o),pt(w+o,-o),pt(w+o,h+o),pt(-o,h+o)]]));fill.push(...move(border));ims.push({x:x+o,y:y+o,rot,j})}
 if(ck('trim')&&m>=1)for(let [x,dx] of [[m,-1],[W-m,1]])for(let [y,dy] of [[m,-1],[H-m,1]]){let l=Math.min(5,m-.3);marks+=`M${x+dx*.5} ${y}L${x+dx*l} ${y}M${x} ${y+dy*.5}L${x} ${y+dy*l}`}
 return {ims,kiss:pathD(kiss),rect:pathD(rect),fill:pathD(fill),marks}
}
function vector(sheet,v,preview=false){let {ims,kiss,rect,fill,marks}=geometry(sheet),sw=Math.max(num('stroke'),preview?W/830:0),data='',defs=new Map();
 if(v!=='cut'){for(let {j} of ims)if(!defs.has(j.i))defs.set(j.i,`<g id="s${j.i}">${svgImg(j.item,j.w,j.h)}</g>`);data=`<defs>${[...defs.values()].join('')}</defs><g id="Print">${lineSvg(fill,'none',0,val('color'))}${ims.map(({x,y,j,rot})=>`<use xlink:href="#s${j.i}" transform="translate(${x+(rot?j.h:0)} ${y}) rotate(${rot?90:0})"/>`).join('')}</g>`}
 if(v!=='print')data+='<g id="KissCut">'+lineSvg(kiss,'#ff2480',sw)+'</g><g id="Trim">'+lineSvg(rect,'#1266fa',sw)+'</g>';
 return svgDoc(W,H,data+lineSvg(marks,'#161616',.15))
}
function draw(){if(!pages.length)return;html('stage',vector(pages[pg],mode,true));$('stage').firstChild.style.cssText='background:#fff;box-shadow:0 4px 18px #191f2620';fitBoard();txt('page',(pg+1)+' / '+pages.length+'장');$('prev').disabled=!pg;$('next').disabled=pg===pages.length-1}
async function pdfSheets(v){
 let doc=await PDFLib.PDFDocument.create(),cache={},sw=num('stroke'),color=val('color').slice(1).match(/../g).map(s=>parseInt(s,16)/255);
 for(let s of pages){let p=doc.addPage([W*P,H*P]),{ims,fill,kiss,rect,marks}=geometry(s);
 if(v!=='cut'){vec(p,fill,0,0,undefined,0,PDFLib.rgb(...color));for(let {x,y,j,rot} of ims){let im=cache[j.i]??=await doc.embedPng(await png(j.item.art));p.drawImage(im,{x:x*P,y:(H-y-(rot?0:j.h))*P,width:j.w*P,height:j.h*P,rotate:PDFLib.degrees(rot?-90:0)})}}
 if(v!=='print'){vec(p,kiss,0,0,cutColor,sw);vec(p,rect,0,0,PDFLib.rgb(.08,.4,1),sw)}vec(p,marks,0,0,PDFLib.rgb(0,0,0),.15)
 }return doc.save()
}
on('export',()=>busy('export',async()=>{arrange();if(!pages.length)return;let f=val('format');if(['pack','svg'].includes(f)){let z=new JSZip();if(f==='pack')for(let k of ['print','cut','proof'])z.file(k+'.pdf',await pdfSheets(k));pages.forEach((s,i)=>z.file('sheet-'+(i+1)+'.svg',vector(s,'proof')));save(await zipBlob(z),'스티커요.zip')}else save(await pdfSheets(f),'스티커요_'+f+'.pdf')}));
on('add',async()=>add(await pick('image/png,image/webp',true)));dropzone('stage',add);on('clear',()=>{items=[];example=false;list();arrange()});on('prev',()=>{if(pg>0){pg--;draw()}});on('next',()=>{if(pg+1<pages.length){pg++;draw()}});onseg('mode',v=>{mode=v;draw()});enableZoom();for(let id of ['options','files'])on(id,debounce(arrange),'input');items=[0,1,2].map(demoArt);list();arrange();

