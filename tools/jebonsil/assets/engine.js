'use strict';
const methods = {
 saddle:['중철','한 번에 포개서 접고 등 중앙을 스테이플러로 고정해요.'],
 thread:['실제본','한 대로 포개 접고 중앙을 실로 엮어요. 3공·5공 등을 설정할 수 있어요.'],
 sewn:['사철','여러 대로 나눠 접고 대끼리 실로 엮어요. 각 대에서 밀림을 새로 계산해요.'],
 glue:['무선','낱장을 순서대로 모아 책등에 접착하고 표지를 감싸요.'],
 hard:['하드커버','책 블록에 면지를 붙이고 하드보드와 싸개로 만든 각등 표지를 씌워요.'],
 side:['평철·선장','낱장을 모아 제본 가장자리에 구멍을 내서 고정해요.']
};
const sizes={'A6':[105,148],'A5':[148,210],'A4':[210,297],'B6 (JIS)':[128,182],'B5 (JIS)':[182,257],'B5 (ISO)':[176,250],'신국판':[152,225],'국판':[148,210],'46판':[128,188],'정사각 150':[150,150],'정사각 210':[210,210],'레터':[215.9,279.4]};
const stocks={copy:['복사용지',1.25],wood:['모조지',1.15],ivory:['미색 모조지',1.2],snow:['스노우지',.9],art:['아트지',.82],book:['서적용 벌크지',1.6],kraft:['크라프트지',1.32],rough:['비코팅 미술지',1.35],custom:['직접 지정',1]};
const papers={A6:[105,148],A5:[148,210],'B5 (JIS)':[182,257],A4:[210,297],'레터':[215.9,279.4],'B4 (JIS)':[257,364],A3:[297,420],SRA3:[320,450],'국4절':[318,468],'46 4절':[394,545],A2:[420,594],A1:[594,841]};
const initial={title:'나의 소책자',method:'saddle',hardCore:'sewn',sideType:'japan',size:'A5',w:148,h:210,pages:28,copies:1,extra:5,rtl:false,
stock:'wood',gsm:100,cal:'auto',bulk:1.15,t:.115,stack:11.5,stackN:100,cover:'self',cstock:'snow',cgsm:250,ct:.225,ccal:'auto',
sig:4,dist:'even',padAt:'end',padN:1,flat:'two',swell:10,glue:.3,override:0,board:2,boardG:1300,spineB:1,square:3,gap:5,turn:15,wrap:.3,wrapG:180,endT:.14,endG:120,spare:0,flap:0,cbleed:3,
holes:5,stapleAuto:true,staples:2,edge:15,offset:12,wirePitch:8.47,wireDia:4,threadExtra:25,
creep:'auto',maxC:.6,coeff:100,paper:'auto',pw:320,ph:450,bleed:0,margin:0,marks:false,info:false,flip:'auto',shiftX:0,shiftY:0,scale:'actual',sourceBleed:0,sourceMode:'auto',grain:'unknown',tone:0,bodyCost:0,coverCost:0,otherCost:0,note:''};
const limits={w:[20,2000],h:[20,2000],pages:[1,4000,1],copies:[1,100000,1],extra:[0,100],gsm:[10,1200],bulk:[.1,10],t:[.001,10],stack:[.01,2000],stackN:[1,10000,1],cgsm:[10,3000],ct:[.001,10],sig:[1,50,1],padN:[0,4000,1],swell:[0,100],glue:[0,20],override:[0,800],board:[.1,12],boardG:[1,16000],spineB:[.1,10],square:[0,25],gap:[1,40],turn:[0,100],wrap:[.01,8],wrapG:[1,4000],endT:[.01,2],endG:[1,1000],spare:[0,40],flap:[0,500],cbleed:[0,30],holes:[2,100,1],staples:[1,10,1],edge:[0,900],offset:[1,250],wirePitch:[1,100],wireDia:[.5,20],threadExtra:[0,300],maxC:[0,50],coeff:[0,300],pw:[20,5000],ph:[20,5000],bleed:[0,50],margin:[0,200],shiftX:[-50,50],shiftY:[-50,50],sourceBleed:[0,100],bodyCost:[0,1000000],coverCost:[0,1000000],otherCost:[0,10000000],tone:[0,5,1]};
function validNum(k,x){let [min,max,int]=limits[k]||[-1e6,1e6];return Number.isFinite(x)&&x>=min&&x<=max&&(!int||Number.isInteger(x));}
const round=(n,d=2)=>Math.round((n+Number.EPSILON)*10**d)/10**d;
const fmt=(n,d=2)=>round(n,d).toLocaleString('ko-KR',{maximumFractionDigits:d});
const dim=(x,y)=>fmt(x)+' × '+fmt(y);
function types(s){
 const h=s.method==='hard', single=['saddle','thread'].includes(s.method), multi=s.method==='sewn'||h&&s.hardCore==='sewn',fold=single||multi,side=s.method==='side',wire=side&&s.sideType==='wire';
 const cover=single?s.cover:'extra',ext=cover!=='self',extract=cover==='extract',wrap=!single&&!side&&!h;
 return {h,single,multi,fold,side,wire,cover,ext,extract,wrap,duo:fold||s.flat==='two',punch:fold||side};
}
function layout(s){
 const m=types(s), {w,h}=s;
 const t=s.cal==='stack'?s.stack/s.stackN:s.cal==='direct'?s.t:s.gsm*(s.cal==='bulk'||s.stock==='custom'?s.bulk:stocks[s.stock][1])/1000;
 const ct=!m.ext?t:s.ccal==='direct'||s.cstock==='custom'?s.ct:s.cgsm*stocks[s.cstock][1]/1000;
 const inner=Math.max(0,s.pages-(m.extract?4:0)),unit=m.fold?4:2;
 let count=Math.ceil(inner/unit),sigN=m.multi?Math.ceil(count/s.sig):1;
 if(m.multi&&s.dist==='full')count=sigN*s.sig;
 const total=count*unit,blanks=total-inner,leaves=total/2,at=s.padAt==='end'?inner:Math.min(inner,s.padN);
 const p=i=>i<1||i>total||i>at&&i<=at+blanks?0:i+(m.extract?2:0)-(i>at?blanks:0);
 let groups=[],rows=[],coverRow=null,idx=0;
 const orient=pair=>s.rtl&&m.fold?pair.reverse():pair;
 function row(sig,k,n,front,back,raw,cover=false){
   return {sig,k,n,front:orient(front),back:orient(back),raw,cover,shift:0};
 }
 if(m.fold){
   if(m.single&&m.ext)coverRow=row(0,0,1,m.extract?[s.pages,1]:[0,0],m.extract?[2,s.pages-1]:[0,0],0,true);
   for(let i=0;i<sigN;i++){
     let n=!m.multi?count:s.dist==='even'?Math.floor(count/sigN)+(i<count%sigN?1:0):Math.min(s.sig,count-idx/4);
     groups.push(n);
     for(let k=0;k<n;k++){
       let a=idx+1+k*2,b=idx+n*4-k*2;
       rows.push(row(i+1,k,n,[p(b),p(a)],[p(a+1),p(b-1)],k*t+(coverRow?ct:0)));
     }
     idx+=n*4;
   }
 }else{
   const n=Math.ceil(count/(m.duo?2:1));groups=[n];
   for(let j=0;j<n;j++){
     let a=j*2+1,b=(j+n)*2+1;
     rows.push(row(1,j,n,m.duo?[p(a),p(b)]:[p(a)],m.duo?[p(b+1),p(a+1)]:[p(a+1)],0));
   }
 }
 const base=Math.max(0,...rows.map(r=>r.raw)),factor=s.creep==='none'?0:s.creep==='measured'?(base?s.maxC/base:0):s.coeff/100;
 for(const r of rows)r.shift=r.raw*factor;
 const max=base*factor, all=m.extract&&coverRow?[coverRow,...rows]:rows;
 const innerT=leaves*t,end=m.h?4*s.endT:0,swell=m.multi?innerT*s.swell/100:0,adh=m.h||m.wrap?s.glue:0;
 const predicted=innerT+end+swell+adh,block=(m.h||m.wrap)&&s.override>0?s.override:predicted;
 const spine=m.h?block+s.board*2+s.spare:m.wrap?block:0;
 const thick=m.h?block+2*(s.board+s.wrap):block+(m.ext?ct*2:0);
 const bw=m.h?w+s.square-s.gap:w,bh=m.h?h+2*s.square:h;
 const flap=m.wrap?s.flap:0,turn=m.h?s.turn+s.board:0,gap=m.h?s.gap:0;
 const cw=bw*2+2*(turn+gap+flap)+spine,ch=bh+turn*2;
 const cutW=m.side?w:cw,cutH=ch,cb=m.h?0:s.cbleed;
 const coverG=m.ext?s.cgsm:s.gsm;
 const bodyWt=leaves*w*h*s.gsm/1e6;
 const coverWt=m.h?(2*bw*bh*s.boardG+spine*bh*s.boardG*s.spineB/s.board+cw*ch*s.wrapG+4*w*h*s.endG)/1e6:m.ext?(m.side?2*w*h:cw*ch)*coverG/1e6:0;
 const weight=bodyWt+coverWt;
 const nc=m.wire?Math.max(0,1+Math.floor((h-2*s.edge)/s.wirePitch)):s.method==='saddle'?s.staples:s.holes;
 const edge=s.method==='saddle'&&s.stapleAuto?h/(nc*2):s.edge;
 const step=m.wire?s.wirePitch:nc>1?(h-2*edge)/(nc-1):0;
 const first=nc===1?h/2:m.wire?(h-step*(nc-1))/2:edge;
 const points=Array.from({length:nc},(_,i)=>first+step*i);
 const thread=s.method==='thread'?3*h:m.multi?(h*sigN+thick*2+120)*(1+s.threadExtra/100):m.side&&!m.wire?Math.max(5*h,(2*h+nc*(2*s.offset+thick*2)+120)*(1+s.threadExtra/100)):0;
 const bleed=s.bleed,gutter=m.duo&&!m.fold?2*bleed:0;
 const artW=(m.duo?2:1)*w+gutter,artH=h,reqX=s.margin+(s.marks?5:0),reqY=s.margin+Math.max(s.marks?5:0,s.info?9:0);
 const wantW=artW+2*(bleed+reqX+Math.abs(s.shiftX)),wantH=h+2*(bleed+reqY+Math.abs(s.shiftY));
 const fit=(x,y)=>Math.min((x-2*(reqX+Math.abs(s.shiftX)))/(artW+2*bleed),(y-2*(reqY+Math.abs(s.shiftY)))/(h+2*bleed));
 function orientSheet([x,y]){return fit(x,y)>=fit(y,x)?[x,y]:[y,x];}
 let pn=s.paper,pw,ph;
 if(pn==='auto'){
   pn=Object.keys(papers).sort((a,b)=>papers[a][0]*papers[a][1]-papers[b][0]*papers[b][1]).find(k=>fit(...orientSheet(papers[k]))>=1-1e-7)||'exact';
 }
 if(pn==='custom'){pw=s.pw;ph=s.ph;}
 else if(pn==='exact'){pw=wantW;ph=wantH;}
 else [pw,ph]=orientSheet(papers[pn]);
 const ratio=fit(pw,ph),scale=s.scale==='fit'?Math.min(1,Math.max(0,ratio)):1,small=ratio<1-1e-7;
 const flip=pw>ph?'short':'long',rot=s.flip!=='auto'&&s.flip!==flip;
 const qty=x=>Math.ceil(x*s.copies*(100+s.extra)/100-1e-7);
 const sheets=qty(rows.length),covers=m.ext?qty(m.side?2:1):0,cost=sheets*s.bodyCost+covers*s.coverCost+s.otherCost*s.copies;
 let errors=[],warn=[];
 if(m.extract&&s.pages<5)errors.push('표지를 분리하려면 원고가 5쪽 이상이어야 해요.');
 if(bw<=0)errors.push('홈 간격이 너무 커서 표지 보드 폭을 계산할 수 없어요.');
 if(small&&(s.scale!=='fit'||ratio<=0))errors.push('인쇄 영역이 용지보다 커요. 자동 용지를 선택하거나 도련·여백을 조절하세요.');
 if(max>=w*.45)errors.push('한쪽 보정량이 판형의 45% 이상이에요. 용지 두께와 밀림 설정을 확인하세요.');
 if(m.punch&&(nc===0||nc>1&&step<=0||m.side&&(s.offset>=w||m.wire&&(s.wireDia>=s.wirePitch||s.wireDia/2>Math.min(first,s.offset,w-s.offset)))))errors.push('제본 위치가 판형을 벗어나거나 겹쳐요. 끝 여백과 구멍 수·간격을 조정하세요.');
 if(m.single&&s.cover==='self'&&blanks&&s.padAt==='end')warn.push('마지막 쪽이 뒤표지라면 표지 분리를 선택하세요. 통권 모드에서는 빈쪽이 뒤표지 다음에 붙어요.');
 if(m.multi&&sigN===1)warn.push('한 대 분량이에요. 여러 대로 나누려면 대당 장수를 줄이세요.');
 if(blanks)warn.push((at===inner?'내지 끝':at===0?'내지 맨 앞':'내지 '+at+'쪽 뒤')+'에 빈쪽 '+blanks+'쪽을 추가했어요.');
 if(!m.fold&&m.duo&&leaves%2)warn.push('낱장 2면 배치의 마지막 빈 칸은 재단 후 버리세요.');
 if(small&&ratio>0&&s.scale==='fit')warn.push('출력 배율 '+fmt(scale*100)+'% · 실제 판형은 '+dim(w*scale,h*scale)+' mm입니다. 표지·무게·타공 계산은 입력 판형 기준이에요.');
 if(m.fold&&base===0&&s.creep==='measured'&&s.maxC>0)warn.push('한 장씩만 접어 포개지는 부분이 없어요. 밀림은 0으로 계산해요.');
 if(m.single&&count>15)warn.push('포개는 종이가 많아요. 더미를 먼저 접어 보고 여러 대 사철도 검토하세요.');
 if(m.fold&&s.grain!=='unknown'&&pw!==ph&&(s.grain==='long')!==(ph>pw))warn.push('종이결이 접는 선과 직각이에요. 세로 접는 선에 평행한 결로 바꿔 보세요.');
 if(m.h&&s.gap<=s.board+s.wrap)warn.push('홈이 보드와 싸개 두께의 합보다 좁거나 같아요. 열림을 시험하세요.');
 if(m.h&&s.turn<8)warn.push('싸개가 보드 안쪽에 조금만 걸려요. 접착할 여유를 확인하세요.');
 if((m.h||m.wrap)&&block<3)warn.push('책등이 3 mm 미만이에요. 등 글자는 빼고 실물 두께를 확인하세요.');
 if(m.fold&&max>4)warn.push('밀림 보정값이 커요. 접지 더미와 안쪽 여백을 꼭 확인하세요.');
 if(s.method==='thread'&&nc%2===0)warn.push('중앙에서 시작하는 팸플릿 스티치라면 홀수 개의 구멍을 사용하세요.');
 return {m,w,h,t,ct,inner,total,blanks,at,leaves,groups,rows,coverRow,all,base,max,innerT,end,swell,adh,predicted,block,spine,thick,bw,bh,flap,turn,gap,cw,ch,cutW,cutH,cb,bodyWt,coverWt,weight,nc,step,points,thread,gutter,artW,artH,wantW,wantH,pn,pw,ph,ratio,scale,flip,rot,qty,sheets,covers,cost,warn,errors};
}
if(typeof module!=='undefined')module.exports={initial,layout,methods,types,stocks};
