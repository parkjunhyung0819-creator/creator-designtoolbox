'use strict';
const APP={id:'acrylic',name:'아크릴새우',sub:'아크릴 굿즈 제작 도우미',accent:'#ff9479'};
init(`<div class="desk"><div class="stack sticky"><div class="board">
<div class="bar"><div class="row">${icon('Layers')}<b>도안 미리보기</b><span id="demo" class="tag">예제</span></div>${seg('view',{all:'전체',art:'그림',white:'백색판',cut:'칼선'},'all')}</div>
<div class="stage" id="stage"></div><div class="bar"><div class="flex mut"><span style="color:#ef3883">●</span> 칼선 <span style="color:#39b5c5">●</span> 백색판 <span class="divider"></span><b id="dim"></b></div>${zoomBar()}</div></div>
<div class="card stack tight"><div class="between"><h3>${icon('ScanLine')} 제작 전 검사</h3><span id="ppi" class="pill"></span></div><div id="checks"></div></div></div>
<div class="card stack" id="settings"><div class="between"><h2>도안 설정</h2>${btn('reset','초기화','RotateCcw','mini flat')}</div>
${btn('load','PNG 불러오기','Upload','solid wide')}<div class="file"><img id="thumb"><div class="grow"><b class="ell" id="name"></b><small id="source"></small></div></div>
<div class="between"><h3>그림 크기</h3>${check('lock','비율 고정',true)}</div><div class="duo">${field('w','가로',55,'mm',5,400)}${field('h','세로',40,'mm',5,400)}</div>
${btn('finishSize','완성 크기에 맞추기','Scaling','mini wide')}<div class="duo">${field('off','칼선 여유',2,'mm',0,20)}${field('choke','백색판 축소',.15,'mm',-3,5)}</div>
<hr><div class="between"><h3>키링 구멍</h3>${check('hole','추가',true)}</div><div class="stack tight" id="hset"><div class="duo">${field('diam','구멍 지름',3,'mm',1,20)}${field('rim','고리 테두리',2,'mm',.3,10)}</div>
<div class="between">${check('tab','고리 자동 연결',true)}${btn('auto','위쪽 중앙','Locate','mini')}</div>
<div class="note">도안 위를 클릭하거나 구멍을 끌어 옮겨요.</div>
<details><summary class="mut">중심 좌표 직접 지정</summary><div class="duo">${field('cx','X',0,'mm',-100,500)}${field('cy','Y',0,'mm',-100,500)}</div><small>그림 좌상단이 원점이에요. 위쪽은 음수예요.</small></details></div>
<hr><details><summary>세부 설정과 검사 기준</summary><div class="stack"><div class="duo">${field('min','최소 간격',1.5,'mm',.1,20)}${field('threshold','알파 기준',100,'/255',1,255,1)}${field('smooth','경로 단순화',.04,'mm',0,.5)}${field('stroke','칼선 굵기',.1,'mm',.01,1)}</div><small>백색판 축소에 음수를 넣으면 바깥으로 확장해요. 색상 그림과 투명 영역의 경계는 알파 기준으로 구분해요.</small></div></details>
${btn('export','제작 파일 내보내기','Download','wide primary')}</div></div>`,
`<p>투명 PNG를 끌어 놓거나 붙여 넣으세요. 투명 여백을 자른 그림의 가로 또는 세로를 mm로 입력합니다. 완성 크기는 칼선과 고리까지 포함해 아래에 표시돼요.</p><p>백색판은 불투명도 기준으로 만든 단색판입니다. 미리보기에서는 청록색으로 구분합니다. 고리를 드래그하고 최소 간격과 분리된 조각을 확인하세요.</p><p>업체의 칼선 여유, 구멍 크기, 백색판 축소량, 별색명과 반전 요구를 확인하세요. 검사는 2차원 근삿값으로 소재 강도를 보증하지 않습니다.</p><p>AI는 내보낸 ZIP을 풀고 Illustrator의 파일 → 스크립트 → 기타 스크립트에서 JSX를 실행해 생성합니다.</p>`);
let art,g,view='all',autoHole=true,drag=false;
async function loadArt(file,demo=false){if(!file)return;await busy('load',async()=>{let im=await imageOf(file);art=readArt(toCanvas(im),demo?'새우 샘플.png':file.name,num('threshold'));$('demo').hidden=!demo;autoHole=true;set('h',fmt(num('w')/art.ratio));showFile();update()})}
function showFile(){$('thumb').src=art.url;txt('name',art.name);txt('source',art.art.width+' × '+art.art.height+' px · 여백 제거')}
function compute(){
 let w=num('w'),h=num('h'),o=num('off'),s=num('smooth'),a=polys(art,w,h,false,s),cut=offset(a,o),white=offset(polys(art,w,h,true,Math.min(s,.035)),-num('choke'),true),r=num('diam')/2,R=r+num('rim'),min=num('min'),hole=ck('hole'),issues=[],x=num('cx'),y=num('cy'),hd=[],gap='';
 if(hole){
 if(autoHole){x=w/2;let q=nearest(a,x,-h*2);let top=Infinity;for(let loop of a)for(let i=0;i<loop.length;i++){let u=loop[i],v=loop[(i+1)%loop.length];if((u.X<=x*1000)!==(v.X<=x*1000))top=Math.min(top,(u.Y+(v.Y-u.Y)*(x*1000-u.X)/(v.X-u.X))/1000)}if(!isFinite(top)){x=q.x;top=q.y}y=fmt(top-r-Math.max(min,.5)-.2);let n=nearest(a,x,y);for(let k=0;k<25&&n.d<r+min+.02;k++){y-=r+min+.03-n.d;n=nearest(a,x,y)}set('cx',fmt(x));set('cy',fmt(y))}
 let q=nearest(cut,x,y);
 if(ck('tab')&&!inShape(cut,x,y)){
 let co=new CL.ClipperOffset(2,10),bridge=[];co.AddPath([pt(x,y),pt(q.x,q.y)],CL.JoinType.jtRound,CL.EndType.etOpenRound);co.Execute(bridge,Math.round(R*1000));cut=union([...cut,...bridge,circle(x,y,R)]).filter(p=>area(p)>0)
 }else if(ck('tab'))cut=union([...cut,circle(x,y,R)]).filter(p=>area(p)>0);
 let wall=nearest(cut,x,y).d-r,air=nearest(a,x,y).d-r;
 if(!inShape(cut,x,y)||wall<0)issues.push('구멍이 칼선 바깥으로 나가요.');else if(wall<min-.02)issues.push('구멍 바깥 여유가 최소 간격보다 좁아요.');
 if(inShape(a,x,y)||air<0)issues.push('구멍이 인쇄 그림과 겹쳐요.');else if(air<min-.02)issues.push('구멍과 그림이 너무 가까워요.');
 gap=' · 고리 벽 '+fmt(wall)+' mm';hd=[circle(x,y,r,120)]
 }
 if(o<min)issues.push('칼선 여유가 최소 간격보다 작아요.');if(-num('choke')>o)issues.push('백색판이 칼선을 벗어나요.');if(!white.length)issues.push('백색판이 사라졌어요. 축소량을 줄여 주세요.');
 if(cut.length>1)issues.push('칼선이 '+cut.length+'개로 나뉘어요. 여유를 늘리거나 도안을 연결하세요.');
 if(art.m.solid)issues.push('모서리가 불투명해요. 배경이 포함됐는지 확인하세요.');
 let ppi=Math.round(25.4*Math.min(art.art.width/w,art.art.height/h));if(ppi<300)issues.push('원본이 300 ppi 미만이에요.');
 return {w,h,cut,white,hd,x,y,r,sw:num('stroke'),b:bounds(cut),issues,ppi,gap}
}
function update(){if(!art)return;try{
 if(num('threshold')!==art.threshold){art=readArt(art.src,art.name,num('threshold'));art.threshold=num('threshold');showFile()}
 g=compute();let {b,w,h,cut,white,hd,x,y,r,sw,issues,ppi,gap}=g,margin=Math.max(b.w,b.h)*.09,cutD=pathD([...cut,...hd]),whiteD=pathD(white),vw=b.w+2*margin,vh=b.h+2*margin;
 $('hset').hidden=!ck('hole');$('export').disabled=false;
 html('stage',svgDoc(vw,vh,(view==='all'?`<path d="${cutD}" fill="#ffffff99" fill-rule="evenodd" style="filter:drop-shadow(0 .35px .5px #33485130)"/>`:'')+(['all','white'].includes(view)?lineSvg(whiteD,'none',0,'#66d3dd'):'')+(['art','all'].includes(view)?svgImg(art,w,h):'')+(['all','cut'].includes(view)?lineSvg(cutD,'#ff2979',Math.max(sw,vw*.0024)):'')+(hd.length&&view==='all'?`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff9a" stroke="#f02976" stroke-width="${vw*.0024}"/>`:''),b.l-margin,b.t-margin));
 $('stage').firstChild.style.cssText='touch-action:none;cursor:'+(hd.length?'crosshair':'default');fitBoard();
 txt('dim',`완성 ${fmt(b.w)} × ${fmt(b.h)} mm`);txt('ppi',ppi+' ppi'+gap);html('checks',issues.length?'<div class="warn">'+issues.join('<br>')+'</div>':'<div class="good">✓ 설정한 여유와 구멍 간격을 충족해요. 칼선이 하나로 이어져 있어요.</div>')
 }catch(e){g=null;$('export').disabled=true;html('checks','<div class="warn">'+esc(e.message)+'</div>')}}
let matrix;function moveHole(e){if(!drag)return;let q=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix);autoHole=false;set('cx',fmt(q.x));set('cy',fmt(q.y));update()}
on('stage',e=>{if(!ck('hole')||!g||!e.target.closest('svg'))return;matrix=$('stage').firstChild.getScreenCTM().inverse();drag=true;$('stage').setPointerCapture(e.pointerId);moveHole(e)},'pointerdown');on('stage',moveHole,'pointermove');for(let k of ['pointerup','pointercancel','lostpointercapture'])on('stage',()=>drag=false,k);
enableZoom();onseg('view',v=>{view=v;update()});on('load',async()=>loadArt((await pick('image/png,image/webp'))[0]));dropzone('stage',fs=>loadArt(fs[0]));on('auto',()=>{autoHole=true;update()});
on('settings',e=>{let id=e.target.id;if(!art)return;if(ck('lock')&&['w','lock'].includes(id))set('h',fmt(num('w')/art.ratio));if(ck('lock')&&id==='h')set('w',fmt(num('h')*art.ratio));if(['cx','cy'].includes(id))autoHole=false;update()},'input');
on('reset',()=>{all('input',$('settings')).forEach(t=>{t.value=t.defaultValue;t.checked=t.defaultChecked});autoHole=true;if(art)set('h',fmt(55/art.ratio));update()});
on('export',()=>{if(!g)return;modal('제작 파일 내보내기',`<div class="stack">${g.issues.length?'<div class="warn">'+g.issues.join('<br>')+'</div>':''}${check('pdf','PDF · 합본과 판별 벡터 파일',true)}${check('svg','SVG · 원화 포함 편집용 경로',true)}${check('psd','PSD · 원화, 백색, 칼선 레이어',true)}${check('ai','AI 생성용 Illustrator 스크립트 + 원화')}${check('png','레이어별 PNG · 투명 배경',true)}${sel('plateColor','백색판 표현',{black:'검정 마스크 · K 100%',white:'흰색 · 투명 배경 PNG 권장'})}${sel('dpi','PSD · PNG 해상도',{'150':'150 ppi','300':'300 ppi','600':'600 ppi'},300)}<div class="note">흰색판은 흰 바탕 PDF에서 보이지 않아요. AI 생성은 Illustrator에서 ZIP 속 JSX를 실행하세요. PDF·SVG의 마젠타 선은 업체에 맞춰 별색을 지정하세요. 캔버스에 1 mm 여백이 추가돼요.</div>${btn('make','선택 파일 ZIP 저장','Download','primary')}</div>`);on('make',()=>busy('make',make))});
loadArt(SAMPLE,true);

async function make(){
 if(!['pdf','svg','psd','ai','png'].some(ck))throw Error('하나 이상 선택하세요.');
 let blackPlate=val('plateColor')==='black',plate=blackPlate?'black':'white';let {b,cut,white,hd,sw,w,h}=g,W=b.w+2,H=b.h+2,x=1-b.l,y=1-b.t,k=+val('dpi')/25.4,z=new JSZip(),cd=pathD(shift([...cut,...hd],x,y)),wd=pathD(shift(white,x,y)),a=art;
 if(ck('svg')){let l=[['White',lineSvg(wd,'none',0,plate)],['Artwork',svgImg(a,w,h,x,y)],['CutContour',lineSvg(cd,'#ff0080',sw)]];z.file('layers.svg',svgDoc(W,H,l.map(([n,s])=>`<g id="${n}">${s}</g>`).join('')));for(let [n,s] of l)z.file(n+'.svg',svgDoc(W,H,s))}
 if(ck('pdf'))for(let n of ['Proof','Artwork','White','CutContour']){
 let doc=await PDFLib.PDFDocument.create(),p=doc.addPage([W*P,H*P]);if(n==='White')vec(p,wd,0,0,undefined,0,PDFLib.cmyk(0,0,0,blackPlate?1:0));if(['Artwork','Proof'].includes(n))p.drawImage(await doc.embedPng(await png(a.art)),{x:x*P,y:(H-y-h)*P,width:w*P,height:h*P});if(['CutContour','Proof'].includes(n))vec(p,cd,0,0,cutColor,sw);z.file(n+'.pdf',await doc.save())}
 if(ck('png')||ck('psd')){
 if(W*H*k*k>16000000)throw Error('레이어 용량이 커요. 해상도나 크기를 줄여 주세요.');
 let c=canvas(W*k,H*k),layers=[];
 for(let name of ['White','Artwork','CutContour']){let l=canvas(W*k,H*k),t=ctx(l);t.scale(k,k);if(name==='Artwork')t.drawImage(a.art,x,y,w,h);if(name==='White'){t.fillStyle=plate;t.fill(new Path2D(wd),'evenodd')}if(name==='CutContour'){t.lineWidth=sw;t.strokeStyle='#ff0080';t.stroke(new Path2D(cd))}
 if(ck('png'))z.file(name+'.png',densityPNG(await png(l),+val('dpi')));layers.push({name,canvas:l,hidden:name==='White'});if(name!=='White')ctx(c).drawImage(l,0,0)}
 if(ck('psd'))z.file('layers.psd',agPsd.writePsd({width:c.width,height:c.height,canvas:c,children:layers,imageResources:{resolutionInfo:{horizontalResolution:k*25.4,verticalResolution:k*25.4,horizontalResolutionUnit:'PPI',verticalResolutionUnit:'PPI',widthUnit:'Centimeters',heightUnit:'Centimeters'}}}))
 }
 if(ck('ai')){
 let coords=p=>JSON.stringify(shift(p,x,y).map(l=>l.map(a=>[fmt(a.X*P/1000,4),fmt((H-a.Y/1000)*P,4)])));
 z.file('AI/artwork.png',await png(a.art));z.file('AI/create.jsx',`#target illustrator
(function(){
var dir=File($.fileName).parent, out=File.saveDialog("Save as .ai","*.ai"); if(!out)return;
if(!/\\.ai$/i.test(out.name))out=new File(out.fsName+".ai");
if(out.exists&&!confirm("Replace the existing file?"))return;
var d=app.documents.add(DocumentColorSpace.RGB,${W*P},${H*P});
var black=new RGBColor(),pink=new RGBColor();black.red=black.green=black.blue=${blackPlate?0:255};pink.red=255;pink.green=0;pink.blue=128;
function paths(l,arr,fill){var c=fill?l.compoundPathItems.add():l;
for(var i=0;i<arr.length;i++){var p=c.pathItems.add();p.setEntirePath(arr[i]);p.closed=true;p.filled=fill;p.stroked=!fill;if(fill){p.evenodd=true;p.fillColor=black;}else{p.strokeColor=pink;p.strokeWidth=${sw*P};}}}
var l=d.layers[0];l.name="White";paths(l,${coords(white)},true);
l=d.layers.add();l.name="Artwork";var im=l.placedItems.add();im.file=new File(dir.fsName+"/artwork.png");im.width=${w*P};im.height=${h*P};im.position=[${x*P},${(H-y)*P}];im.embed();
l=d.layers.add();l.name="CutContour";paths(l,${coords([...cut,...hd])},false);
var opts=new IllustratorSaveOptions();opts.pdfCompatible=true;d.saveAs(out,opts);
})();`)}
 z.file('제작정보.txt',`완성 외곽 ${b.w} × ${b.h} mm\n캔버스 ${W} × ${H} mm\n그림 ${w} × ${h} mm\n백색판은 ${blackPlate?"검정 마스크":"흰색"}, 원화는 RGB, 칼선은 일반 선입니다. 별색·좌우 반전·선 굵기는 주문처 기준에 맞추세요.\nAI 폴더가 있으면 압축 해제 후 Illustrator 파일 > 스크립트 > 기타 스크립트로 create.jsx 실행\n${g.issues.join('\n')}`);
 save(await zipBlob(z),safe(stem(a.name))+'_아크릴.zip');$('modal').close()
}


// Match the bounding box of the final cut, including the connector.
on('finishSize',()=>{
 if(!g)return toast('도안을 먼저 확인하세요.');
 modal('완성 크기에 맞추기',`<p class="note">칼선과 고리까지 포함한 크기를 입력하세요. 칼선 여유와 구멍 지름은 유지합니다. 그림 비율을 고정하면 지정한 상자 안에 들어가는 최대 크기로 맞춰요.</p><div class="duo">${field('fw','완성 가로',fmt(g.b.w),'mm',5,400)}${field('fh','완성 세로',fmt(g.b.h),'mm',5,400)}</div>${check('flock','그림 비율 고정',ck('lock'))}${btn('adjust','크기 적용','Check','primary')}`);
 on('adjust',()=>busy('adjust',async()=>{
 let W=num('fw'),H=num('fh'),old=['w','h','cx','cy'].map(val),lock=ck('flock'),k=art.ratio;
 try{
 let w=num('w'),h=num('h');
 for(let i=0;i<9;i++){
 let m=compute(),dw=W-m.b.w,dh=H-m.b.h;
 if(i>0&&(lock?Math.abs(Math.min(dw,dh))<.015:Math.max(Math.abs(dw),Math.abs(dh))<.015))break;
 let a=w+dw,b=h+dh;if(lock){a=Math.min(a,b*k);b=a/k}
 if(Math.min(a,b)<5||Math.max(a,b)>400)throw Error('고리와 여유를 포함하기 어려운 크기예요. 치수를 늘려 주세요.');
 if(!autoHole){set('cx',fmt(num('cx')*a/w));set('cy',fmt(num('cy')*b/h))}
 set('w',w=fmt(a,3));set('h',h=fmt(b,3))
 }
 let b=compute().b;if(b.w>W+.05||b.h>H+.05||!lock&&(Math.abs(b.w-W)>.05||Math.abs(b.h-H)>.05))throw Error('지정한 크기에 맞지 않아요. 구멍을 위쪽 중앙에 놓고 다시 시도하세요.');
 $('lock').checked=lock;update();$('modal').close()
 }catch(e){['w','h','cx','cy'].forEach((n,i)=>set(n,old[i]));update();throw e}
 }))
});

