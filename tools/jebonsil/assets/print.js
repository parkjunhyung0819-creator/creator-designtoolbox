'use strict';
const P=window.PDFLib,M=72/25.4,mm=n=>n*M,waitFrame=()=>new Promise(r=>setTimeout(r,20));
function busy(t){$('message').textContent=t;if(!$('busy').open)$('busy').showModal();}
function removePDF(){if(docInfo?.preview)docInfo.preview.destroy().catch(()=>{});docInfo=null;sheet=0;s.sourceMode='auto';s.sourceBleed=0;}
function getMeta(p){
 const r=(p.getRotation().angle%360+360)%360;
 if(![0,90,180,270].includes(r))throw Error('90도 단위 회전만 지원해요.');
 let unit=p.node.get(P.PDFName.of('UserUnit'))?.asNumber?.()||1;
 const crop=p.getCropBox(),media=p.getMediaBox(),raw=p.getTrimBox();
 const intersect=(a,b)=>{let x=Math.max(a.x,b.x),y=Math.max(a.y,b.y);return {x,y,width:Math.min(a.x+a.width,b.x+b.width)-x,height:Math.min(a.y+a.height,b.y+b.height)-y};};
 const C=intersect(crop,media),T=intersect(C,raw);
 const {x,y,width:W,height:H}=C;
 if(!(T.width>0&&T.height>0&&W>0&&H>0))throw Error('잘못된 재단 영역이 있어요.');
 const matrices={0:[1,0,0,1,-x,-y],90:[0,-1,1,0,-y,W+x],180:[-1,0,0,-1,W+x,H+y],270:[0,1,-1,0,H+y,-x]};
 const mat=matrices[r],u=unit/M,rot=r===90||r===270;
 const wide=(rot?H:W)*u,high=(rot?W:H)*u;
 let A=T.x-x,B=W-T.width-A,D=T.y-y,F=H-T.height-D;
 const [L,R,U,V]=({0:[A,B,F,D],90:[D,F,A,B],180:[B,A,D,F],270:[F,D,B,A]})[r].map(z=>Math.max(0,z*u));
 let trim=!!p.node.get(P.PDFName.of('TrimBox'));
 let bl=intersect(C,p.getBleedBox());
 let bleed=Math.max(0,Math.min(T.x-bl.x,T.y-bl.y,bl.x+bl.width-T.x-T.width,bl.y+bl.height-T.y-T.height)*u);
 let box={left:x,bottom:y,right:x+W,top:y+H};
 return {wide,high,L,R,U,V,box,mat,unit,trim,bleed,anno:!!p.node.Annots()?.size(),empty:!p.node.Contents()};
}
function source(meta,manual=s.sourceMode==='manual',b=s.sourceBleed){
 const a=meta,L=manual?b:a.L,R=manual?b:a.R,U=manual?b:a.U,V=manual?b:a.V;
 return {...a,L,R,U,V,width:a.wide-L-R,height:a.high-U-V};
}
function snap(x){return Math.abs(Math.round(x)-x)<.055?Math.round(x):round(x,3);}
function adopt(){
 const q=source(docInfo.meta[0]);let w=snap(q.width),h=snap(q.height);
 if(!validNum('w',w)||!validNum('h',h))throw Error('판형 범위가 20~2,000 mm를 벗어나요. 원고 도련을 확인하세요.');
 s.w=w;s.h=h;s.size=Object.keys(sizes).find(k=>sizes[k][0]===w&&sizes[k][1]===h)||'custom';s.pages=docInfo.pages;
}
async function loadPDF(file){
 if(!file.name.toLowerCase().endsWith('.pdf')&&file.type!=='application/pdf')return toast('PDF 파일을 선택하세요.');
 busy('PDF 판형과 쪽수 확인 중');await waitFrame();
 try{
  const data=await file.arrayBuffer(),pdf=await P.PDFDocument.load(data,{updateMetadata:false});
  let pages=pdf.getPageCount();
  if(!validNum('pages',pages))throw Error('1~4,000쪽 원고를 사용하세요.');
  let meta=pdf.getPages().map(getMeta),q=source(meta[0],false);
  if(!validNum('w',snap(q.width))||!validNum('h',snap(q.height)))throw Error('20~2,000 mm 판형만 지원해요.');
  let info={prevAuto:docInfo&&snap(docInfo.meta[0].bleed)===s.bleed&&s.bleed>0,prevName:docInfo?.name,name:file.name,pdf,pages,meta,width:snap(q.width),height:snap(q.height),trim:q.trim};
  if(window.pdfjsLib){
   try{info.preview=await pdfjsLib.getDocument({data:new Uint8Array(data.slice(0)),isEvalSupported:false,BinaryDataFactory:LocalDataFactory,useWorkerFetch:false,useSystemFonts:true,useWasm:false,disableFontFace:false,verbosity:0}).promise;}catch(e){console.warn(e);}
  }
  let same=pages===s.pages&&Math.abs(q.width-s.w)<.055&&Math.abs(q.height-s.h)<.055;
  let manual=s.sourceMode==='manual'&&Math.abs(q.wide-2*s.sourceBleed-s.w)<.08&&Math.abs(q.high-2*s.sourceBleed-s.h)<.08;
  let lastBleed=s.sourceBleed;
  removePDF();docInfo=info;if(manual){s.sourceMode='manual';s.sourceBleed=lastBleed;}
  adopt();
  if(!manual){const b=snap(q.bleed);
    if(b>=.1&&b<=15&&(!same||s.bleed===0))s.bleed=b;
    else if(docInfo.prevAuto&&b<.1)s.bleed=0;
  }
  if(!s.title.trim()||s.title===initial.title||s.title===info.prevName?.slice(0,-4).slice(0,60))s.title=file.name.slice(0,-4).slice(0,60);
  sheet=0;tab='impose';face='both';zoomed=false;document.body.classList.remove('settings');update();
  $('panel').scrollIntoView({block:'start',behavior:'smooth'});
  toast('원고 '+pages+'쪽을 배치했어요. 제본 방식과 표지 구성을 확인하세요.');
 }catch(e){
  console.warn(e);
  modal('원고를 열 수 없어요','<p>'+(/encrypt|password/i.test(e.message)?'암호나 편집 잠금이 없는 PDF를 선택하세요.':/[가-힣]/.test(e.message)?esc(e.message):'일반 PDF로 다시 저장해서 시도하세요. 손상된 파일과 일부 특수 구조는 지원하지 않아요.')+'</p>');
 }finally{$('busy').close();}
}
function suggestTrim(){
 if(!docInfo||s.sourceMode!=='auto'||docInfo.trim||docInfo.meta.some(m=>Math.abs(m.wide-docInfo.width)>.1||Math.abs(m.high-docInfo.height)>.1))return null;
 for(let b of [3,2,5,4])for(let [label,[w,h]] of Object.entries(sizes)){
   if(Math.abs(w+2*b-docInfo.width)<.1&&Math.abs(h+2*b-docInfo.height)<.1)return {label,b};
 }
 return null;
}
function pdfNotes(d){
 let errors=[],warn=[];
 if(docInfo){
  const meta=docInfo.meta.map(q=>source(q));
  if(meta.some(q=>q.width<1||q.height<1))errors.push('원고의 실제 크기보다 도련이 커요. PDF 재단 기준을 확인하세요.');
  if(meta.some(q=>Math.abs(q.width-s.w)>.07||Math.abs(q.height-s.h)>.07))warn.push('원고와 판형의 크기가 달라요. 각 페이지를 비율 유지한 채 판형 안에 맞춰요. 사방 도련을 입력했다면 원고 판형 다시 읽기를 누르세요.');
  if(s.bleed>0&&meta.some(q=>(s.sourceMode==='auto'?q.bleed:Math.min(q.L,q.U,q.V,q.R))+.06<s.bleed))warn.push('PDF의 일부 면에는 설정한 도련만큼 그림이 없어요. 부족한 영역은 흰색으로 남아요.');
  if(d.max>.01){
   let shortage=0;
   for(let r of d.rows)for(let pair of [r.front,r.back])pair.forEach((n,i)=>{if(n>0&&meta[n-1]){
     const q=meta[n-1];const z=Math.min(d.w/q.width,d.h/q.height);
     shortage=Math.max(shortage,r.shift-(i?q.R:q.L)*z);
   }});
   if(shortage>.01)warn.push('보정 후 바깥쪽이 최대 '+fmt(shortage)+' mm 비어 보일 수 있어요. 재단까지 그림이 닿는 원고라면 원본 도련을 늘리세요.');
  }
  if(meta.some(q=>q.anno))warn.push('주석·링크·양식은 출력에서 제외돼요. 인쇄할 메모는 원고에 먼저 병합하세요.');
  if(!docInfo.preview)warn.push('내용 미리보기를 열 수 없어 쪽번호로 표시해요. 저장한 PDF에서 그림과 글꼴을 확인하세요.');
  if(d.m.fold&&s.w>s.h)warn.push('가로형 원고예요. 펼침면이 아닌 한 쪽 단위 파일인지 확인하세요.');
 }
 if(s.padAt==='manual'&&s.padN>d.inner)warn.push('빈쪽 위치가 내지 쪽수를 넘어 맨 뒤로 조정했어요.');
 return {errors,warn};
}
function geometry(d,r,side,actual){
 const back=side==='back',rot=back&&d.rot,dx=back?(rot?-1:1)*s.shiftX:0,dy=back?(rot?-1:1)*s.shiftY:0;
 const k=d.scale,X=(d.pw-d.artW*k)/2+dx,Y=(d.ph-d.h*k)/2+dy,w=d.w*k,h=d.h*k,b=s.bleed*k;
 const slots=r[side].map((no,i)=>{
  let x=X+i*(w+d.gutter*k),left=d.m.fold&&i?0:b,right=d.m.fold&&!i?0:b;
  let q=actual&&no?source(docInfo.meta[no-1]):null;
  let factor=q?Math.min(w/q.width,h/q.height):k;
  let shift=(i?-1:1)*r.shift*k;
  return {no,i,x,y:Y,w,h,clip:[x-left,Y-b,w+left+right,h+2*b],q,factor,ox:x+shift+(q?(w-q.width*factor)/2-q.L*factor:0),oy:Y+(q?(h-q.height*factor)/2-q.U*factor:0)};
 });
 let lines=[],right=X+d.artW*k,bottom=Y+h;
 if(s.marks){
  let at=new Set([X,right]);if(!d.m.fold&&d.m.duo){at.add(X+w);at.add(right-w);}
  for(let x of at)lines.push([x,Y-b-1,x,Y-b-4.5],[x,bottom+b+1,x,bottom+b+4.5]);
  for(let y of [Y,bottom])lines.push([X-b-4.5,y,X-b-1,y],[right+b+1,y,right+b+4.5,y]);
  if(d.m.fold)for(let j=0;j<3;j++)for(let [y,t] of [[Y-b,-1],[bottom+b,1]])lines.push([X+w,y+t*(1+j*1.35),X+w,y+t*(1.7+j*1.35)]);
 }
 const label=(r.cover?'COVER':'S'+r.sig+'-'+(r.k+1))+'  /  '+(back?'B':'F')+'  /  '+r[side].map(n=>n||'-').join(' : ')+'  /  '+round(r.shift,3)+' mm';
 return {slots,lines,rot,label,lx:X,ly:Y-b-5.7,X,Y,w,h};
}
async function preview(d,token){
 const current=docInfo;
 const r=d.all[sheet];if(!r||d.m.extract&&s.pages<5)return;
 const nodes=[...document.querySelectorAll('[data-face]')];
 for(let node of nodes){
  let side=node.dataset.face,geom=geometry(d,r,side,!!current),f=Math.min(1550/d.pw,1280/d.ph);
  node.width=Math.round(d.pw*f);node.height=Math.round(d.ph*f);
  let ctx=node.getContext('2d');ctx.scale(f,f);ctx.fillStyle='white';ctx.fillRect(0,0,d.pw,d.ph);
  if(geom.rot){ctx.translate(d.pw,d.ph);ctx.rotate(Math.PI);}
  if(!d.scale||pdfNotes(d).errors.length)continue;
  for(let a of geom.slots){
   if(renderToken!==token)return;
   ctx.save();ctx.beginPath();ctx.rect(...a.clip);ctx.clip();
   let ok=false;
   if(a.no&&current?.preview&&!a.q.empty){
    try{
     const page=await current.preview.getPage(a.no);
     if(renderToken!==token)return;
     const v=page.getViewport({scale:Math.min(a.factor*f/M,1700/(Math.max(a.q.wide,a.q.high)*M))});
     const buf=document.createElement('canvas');buf.width=Math.ceil(v.width);buf.height=Math.ceil(v.height);
     await page.render({canvasContext:buf.getContext('2d'),viewport:v,annotationMode:0}).promise;
     if(renderToken!==token)return;
     ctx.drawImage(buf,0,0,v.width,v.height,a.ox,a.oy,a.q.wide*a.factor,a.q.high*a.factor);ok=true;
    }catch(e){console.warn(e);}
   }
   if(!ok&&(!current||!a.no||!current.preview||!a.q?.empty)){
    let z=Math.min(a.w,a.h);ctx.fillStyle=a.no?'#f8f7f2':'#f0f0ed';ctx.fillRect(a.x,a.y,a.w,a.h);
    ctx.fillStyle=a.no?'#292b28':'#868985';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='600 '+(z*(a.no ? .36 : .13))+'px Pretendard, sans-serif';ctx.fillText(pn(a.no),a.ox+a.w/2,a.y+a.h/2);
    if(a.no){ctx.font='500 '+z*.077+'px Pretendard, sans-serif';ctx.fillStyle='#ec4a2a';ctx.fillText('↑',a.x+a.w/2,a.y+a.h*.13);}
   }
   ctx.restore();
   ctx.save();ctx.strokeStyle='#61666485';ctx.lineWidth=2/f;ctx.setLineDash([7/f,6/f]);ctx.strokeRect(a.x,a.y,a.w,a.h);ctx.restore();
  }
  ctx.strokeStyle='#181918';ctx.lineWidth=.27;for(let [x,y,u,v] of geom.lines){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();}
  if(s.info){ctx.fillStyle='#262626';ctx.font='2.6px Arial';ctx.fillText(geom.label,geom.lx,geom.ly);}
 }
}
function linePDF(pg,height,x,y,u,v,thick=.12,color=P.grayscale(0),dash){
 pg.drawLine({start:{x:mm(x),y:mm(height-y)},end:{x:mm(u),y:mm(height-v)},thickness:mm(thick),color,...(dash?{dashArray:dash.map(mm)}:{})});
}
function textPDF(pg,H,font,t,x,y,size=3,center=false){
 pg.drawText(t,{x:mm(x)-(center?font.widthOfTextAtSize(t,mm(size))/2:0),y:mm(H-y),font,size:mm(size),color:P.grayscale(.12)});
}
async function imposed(d,action){
 let rows=d.all.slice(),actual=!!docInfo&&action!=='test';
 if(action==='proof')rows=rows.slice(0,1);
 if(action==='body')rows=d.rows;
 if(action==='outer')rows=[d.coverRow];
 if(action==='sig')rows=d.rows.filter(r=>r.sig===d.all[sheet].sig);
 if(action==='rev')rows.reverse();
 let sides=action==='fronts'?['front']:['backs','rev'].includes(action)?['back']:['front','back'];
 const out=await P.PDFDocument.create(),font=await out.embedFont(P.StandardFonts.HelveticaBold),embeds=new Map();
 if(actual){
  const ids=[...new Set(rows.flatMap(r=>sides.flatMap(side=>r[side])).filter(n=>n&&!docInfo.meta[n-1].empty))];
  const pages=ids.map(n=>docInfo.pdf.getPage(n-1));
  const em=await out.embedPages(pages,ids.map(n=>docInfo.meta[n-1].box),ids.map(n=>docInfo.meta[n-1].mat));
  ids.forEach((id,i)=>embeds.set(id,em[i]));
 }
 let i=0;
 for(let r of rows)for(let side of sides){
  if((i++%12)===0){busy('인쇄면 만드는 중 · '+i+' / '+(rows.length*sides.length));await waitFrame();}
  const pg=out.addPage([mm(d.pw),mm(d.ph)]),geom=geometry(d,r,side,actual);
  if(geom.rot)pg.pushOperators(P.pushGraphicsState(),P.concatTransformationMatrix(-1,0,0,-1,mm(d.pw),mm(d.ph)));
  for(let a of geom.slots){
    const [cx,cy,cw,ch]=a.clip;
    pg.pushOperators(P.pushGraphicsState(),P.rectangle(mm(cx),mm(d.ph-cy-ch),mm(cw),mm(ch)),P.clip(),P.endPath());
    if(actual){
     if(embeds.has(a.no)){
      let e=embeds.get(a.no),z=a.factor*a.q.unit;
      pg.drawPage(e,{x:mm(a.ox),y:mm(d.ph-a.oy-a.q.high*a.factor),xScale:z,yScale:z});
     }
    }else{
     let mid=a.ox+a.w/2,z=Math.min(a.w,a.h),cy=a.oy+a.h/2;
     textPDF(pg,d.ph,font,a.no?String(a.no):'BLANK',mid,cy+z*.06,Math.min(z*.23,40),true);
     textPDF(pg,d.ph,font,'TOP',mid,a.oy+a.h*.13,z*.04,true);
     textPDF(pg,d.ph,font,(r.cover?'COVER':'S'+r.sig+'-'+(r.k+1))+' / '+(side==='front'?'FRONT':'BACK'),mid,a.oy+a.h*.83,z*.043,true);
     textPDF(pg,d.ph,font,'IN '+round(r.shift,3)+' mm',mid,a.oy+a.h*.89,z*.036,true);
     for(let [x,y,u,v] of [[a.x,a.y,a.x+a.w,a.y],[a.x,a.y,a.x,a.y+a.h],[a.x+a.w,a.y,a.x+a.w,a.y+a.h],[a.x,a.y+a.h,a.x+a.w,a.y+a.h]])linePDF(pg,d.ph,x,y,u,v,.16,P.grayscale(.55),[2,2]);
    }
    pg.pushOperators(P.popGraphicsState());
  }
  for(let l of geom.lines)linePDF(pg,d.ph,...l);
  if(s.info)textPDF(pg,d.ph,font,geom.label,geom.lx,geom.ly,Math.min(2.5,geom.w*.052));
  if(geom.rot)pg.pushOperators(P.popGraphicsState());
 }
 busy('PDF 파일 저장 중');await waitFrame();
 return out.save({objectsPerTick:50});
}
function templateLines(d){
 const x=d.cb,y=d.cb,T=d.turn,F=d.flap,B=d.bw,H=d.bh,S=d.spine,G=d.gap,W=d.cutW,K=d.cutH;
 const L=[],rect=(a,b,w,h,kind)=>L.push([a,b,a+w,b,kind],[a+w,b,a+w,b+h,kind],[a+w,b+h,a,b+h,kind],[a,b+h,a,b,kind]);
 rect(x,y,W,K,0);
 if(d.m.h){
  rect(x+T,y+T,B,H,1);rect(x+T+B+G,y+T,S,H,1);rect(x+T+B+2*G+S,y+T,B,H,1);
 }else if(!d.m.side){
  for(let u of new Set([F+B,F+B+S,...(F?[F,W-F]:[])]))L.push([x+u,y,x+u,y+K,2]);
 }else{
  let at=x+(s.rtl?W-s.offset:s.offset);
  L.push([at,y,at,y+K,2]);
 }
 return {L,W:W+2*x,H:K+2*y};
}
async function coverTiles(d){
 const {W,H,L}=templateLines(d),out=await P.PDFDocument.create(),font=await out.embedFont(P.StandardFonts.Helvetica),pad=14,overlap=12;
 function plan(w,h){
   let nx=Math.ceil(W/(w-20-overlap)),ny=Math.ceil(H/(h-pad*2-overlap));
   return {w,h,nx,ny,count:nx*ny};
 }
 let options=[plan(210,297),plan(297,210)].sort((a,b)=>a.count-b.count);
 let {w,h,nx,ny}=options[0],sx=W/nx,sy=H/ny,px=(w-sx)/2,py=(h-sy)/2;
 if(nx*ny>150)throw Error('표지 도면이 너무 큽니다. 전체 크기 도면을 사용하세요.');
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
   const pg=out.addPage([mm(w),mm(h)]),ox=px-sx*i,oy=py-sy*j;
   const cross=(x,y)=>{linePDF(pg,h,x-2.5,y,x+2.5,y,.16,P.rgb(.08,.38,.85));linePDF(pg,h,x,y-2.5,x,y+2.5,.16,P.rgb(.08,.38,.85));};
   pg.pushOperators(P.pushGraphicsState(),P.rectangle(mm(px-overlap/2),mm(py-overlap/2),mm(sx+overlap),mm(sy+overlap)),P.clip(),P.endPath());
   for(let [x,y,u,v,k] of L)linePDF(pg,h,x+ox,y+oy,u+ox,v+oy,.15,[P.grayscale(.12),P.rgb(.13,.45,.42),P.rgb(.96,.25,.10)][k],k===2?[2,1]:null);
   pg.pushOperators(P.popGraphicsState());
   for(let xx of [px,px+sx])for(let yy of [py,py+sy])cross(xx,yy);
   textPDF(pg,h,font,'ROW '+(j+1)+'/'+ny+'    COL '+(i+1)+'/'+nx+'     /     A4    100%    /    '+round(W,2)+' x '+round(H,2)+' mm',14,10,3);
   linePDF(pg,h,15,h-10,65,h-10);for(let a of [15,65])linePDF(pg,h,a,h-12,a,h-8);
   textPDF(pg,h,font,'50 mm',68,h-9,2.8);
   textPDF(pg,h,font,'MATCH BLUE +    /    12 mm OVERLAP',w-82,h-9,2.8);
 }
 return out.save();
}

async function template(d,svgOut){
 const {L,W,H}=templateLines(d),tones=['#272727','#217770','#f3421d'];
 if(svgOut){
  return '<?xml version="1.0" encoding="UTF-8"?><svg xmlns="http://www.w3.org/2000/svg" width="'+W+'mm" height="'+H+'mm" viewBox="0 0 '+W+' '+H+'"><title>표지 실측 도면 · 검정 재단 / 초록 보드 / 주황 접지</title>'+L.map(([x,y,u,v,i])=>ln(x,y,u,v,tones[i],i===2?'2 1':'',.15)).join('')+'</svg>';
 }
 const out=await P.PDFDocument.create(),p=out.addPage([mm(W),mm(H)]);
 if(d.cb){p.setTrimBox(mm(d.cb),mm(d.cb),mm(d.cutW),mm(d.cutH));p.setBleedBox(0,0,mm(W),mm(H));}
 for(let [x,y,u,v,i] of L)linePDF(p,H,x,y,u,v,.15,[P.grayscale(.12),P.rgb(.13,.45,.42),P.rgb(.96,.25,.10)][i],i===2?[2,1]:null);
 return out.save();
}
async function holePDF(d){
 const out=await P.PDFDocument.create(),font=await out.embedFont(P.StandardFonts.Helvetica),W=Math.max(210,d.m.side?s.offset+105:0),H=Math.max(297,s.h+44),y=(H-s.h)/2;
 const x=d.m.side?(s.rtl?W-30-s.offset:30+s.offset):W/2,edge=d.m.side?(s.rtl?W-30:30):null;
 const pg=out.addPage([mm(W),mm(H)]);
 const title=s.method==='saddle'?'STAPLES':d.m.side?(s.rtl?'RIGHT EDGE':'LEFT EDGE'):'FOLD';
 textPDF(pg,H,font,title+'    /    '+d.nc+'    /    '+fmt(s.h)+' mm    /    100%',W/2,11,3.5,true);
 linePDF(pg,H,x,y,x,y+s.h,.17,P.grayscale(.3),[2,1.5]);
 if(edge)linePDF(pg,H,edge,y,edge,y+s.h);
 for(let p of [0,s.h]){
  linePDF(pg,H,15,y+p,W-15,y+p,.15);
  textPDF(pg,H,font,p?'BOTTOM':'TOP',W/2,y+p+(p?5:-2),3,true);
 }
 for(let p of d.points){
  let Y=y+p;
  pg.drawCircle({x:mm(x),y:mm(H-Y),size:mm(d.m.wire?s.wireDia/2:.8),borderColor:P.grayscale(0),borderWidth:.45});
  linePDF(pg,H,x-3,Y,x+3,Y);linePDF(pg,H,x,Y-2,x,Y+2);
  if(d.step>4||d.nc===1)textPDF(pg,H,font,fmt(p),x+(s.rtl&&d.m.side?-20:6),Y+1,2.8);
 }
 linePDF(pg,H,25,H-10,75,H-10);
 for(let x of [25,75])linePDF(pg,H,x,H-12,x,H-8);
 textPDF(pg,H,font,'50 mm CHECK',79,H-9,3);
 return out.save();
}
async function output(a){
 const d=layout(s);let guide=a.startsWith('cover')||a==='holesPDF';
 const errs=[...d.errors,...(a==='test'?[]:pdfNotes(d).errors)];
 if(!guide&&errs.length){modal('출력 전에 확인하세요','<p>'+errs.map(esc).join('</p><p>')+'</p>'+btn('done','돌아가기'));return;}
 if(guide&&(d.bw<=0||a==='holesPDF'&&d.errors.some(t=>t.includes('제본 위치')))){toast('판형과 제본 위치를 확인하세요.');return;}
 if($('modal').open)$('modal').close();
 busy('파일 준비 중');await waitFrame();
 try{
  let result=a==='holesPDF'?await holePDF(d):a==='coverTiles'?await coverTiles(d):a.startsWith('cover')?await template(d,a==='coverSVG'):await imposed(d,a);
  const labels={coverTiles:'표지도면_A4분할',holesPDF:'제본위치자',coverPDF:'표지도면',coverSVG:'표지도면',test:'쪽번호교정',proof:'첫장테스트',body:'내지',outer:'표지',fronts:'앞면',backs:'뒷면',rev:'뒷면역순',sig:(d.all[sheet]?.sig||1)+'대',export:'하리꼬미'};
  let svgOut=a==='coverSVG';
  download((!guide&&!docInfo&&a!=='test'?'교정용_':'')+labels[a]+(svgOut?'.svg':'.pdf'),result,svgOut?'image/svg+xml;charset=utf-8':'application/pdf');
  toast('저장할 파일을 만들었어요. 출력 전 배율과 크기를 확인하세요.');
 }catch(e){console.warn(e);modal('파일을 만들지 못했어요','<p>PDF를 잠금 없는 일반 PDF로 다시 내보내거나, 한 대씩 나눠 저장해 보세요.</p><p>'+esc(e.message).slice(0,250)+'</p>');}finally{$('busy').close();}
}
function workOrder(){
 let d=layout(s),m=d.m,notes=pdfNotes(d);
 $('printPage').innerHTML='<h1>'+esc(s.title)+' <small>제작 작업지</small></h1><p>'+methods[s.method][0]+' · '+(s.rtl?'우철':'좌철')+' · '+dim(s.w,s.h)+' mm · '+s.pages+'쪽 · '+fmt(s.copies)+'부</p>'+
 '<p>'+esc(docInfo?.name||'쪽번호 교정 기준')+'　/　'+stocks[s.stock][0]+' '+s.gsm+' g/㎡ · '+fmt(d.t,4)+' mm　/　'+(m.h?'하드커버':m.ext?stocks[s.cstock][0]+' '+s.cgsm+' g/㎡':'통권 동일 용지')+'</p>'+
 '<p>예상 두께 '+fmt(d.thick)+' mm · 무게 '+fmt(d.weight,1)+' g · '+(m.fold?'최대 한쪽 보정 '+fmt(d.max,3)+' mm':'낱장')+'</p>'+
 '<p>'+labelPaper(d)+' '+dim(d.pw,d.ph)+' mm · 도련 '+s.bleed+' mm · 배율 '+fmt(100*d.scale)+'% · '+flipName(s.flip==='auto'?d.flip:s.flip)+' 넘김 · 뒷면 → '+s.shiftX+' / ↓ '+s.shiftY+' mm</p>'+
 '<div class="printcols">'+['materials','cover','holes'].map(k=>by('[data-id='+k+']')?'<div><h3>'+by('[data-id='+k+'] summary').textContent+'</h3>'+by('[data-id='+k+'] > div').innerHTML+'</div>':'').join('')+'</div>'+
 '<p>'+[...d.errors,...notes.errors,...d.warn,...notes.warn].map(esc).join('<br>')+'</p><h3>하리꼬미 · 앞뒤를 바로 세워 본 순서</h3>'+table(sheetHead,sheetRows(d));
 window.print();
}
update();
