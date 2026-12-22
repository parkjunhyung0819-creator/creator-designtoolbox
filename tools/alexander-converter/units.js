'use strict';
async function showUnits(){
 html('units',`<div class="between"><h2>작업 단위 계산기</h2>${btn('unitBack','돌아가기','ArrowLeft')}</div>
 <div class="unitGrid"><div class="card stack"><h3>${icon('Ruler')} 길이 · 타이포그래피</h3><div class="duo">${field('lengthVal','수치',210)}${sel('lengthUnit','단위',['mm','cm','m','inch','ft','px','pt','pc','Q','급','em','rem','%'])}${field('unitPPI','해상도',300,'ppi',1)}${field('emBase','본문 기준',16,'px',.01)}</div><div class="stat" id="lenOut"></div></div>
 <div class="card stack"><h3>${icon('Printer')} 용지 · 인쇄 해상도</h3><div class="duo">${sel('unitPaper','용지',[...Object.keys(paper),'직접 입력'],'A4')}${field('printPPI','해상도',300,'ppi',1)}${field('uw','가로',210,'mm',.01)}${field('uh','세로',297,'mm',.01)}${field('pw','가로',2480,'px',1)}${field('ph','세로',3508,'px',1)}</div><div id="paperOut" class="stat"></div></div>
 <div class="card stack"><h3>${icon('Palette')} 색상</h3><div class="row"><input id="uc" type="color" value="#b9a3ff"><div class="grow">${str('code','HEX · RGB · HSL · CSS 색상','#b9a3ff')}</div></div><div class="stat" id="colorOut"></div><small>CMYK는 ICC 프로파일을 적용하지 않은 근삿값입니다.</small></div>
 <div class="card stack"><h3>${icon('Film')} 영상 · 음악</h3><div class="duo">${field('uFrame','프레임 수',3000,'',0)}${field('uFPS','FPS',24,'',.1)}${field('uSecs','재생 시간',125,'초',0)}${field('uBpm','BPM',120,'',.1)}</div><div id="videoOut" class="stat"></div><small>타임코드는 반올림한 정수 FPS의 논드롭 기준입니다.</small></div>
 <div class="card stack"><h3>비율 · 축척</h3><div class="duo">${field('ra','기준 가로',1920,'',1,1e7,1)}${field('rb','기준 세로',1080,'',1,1e7,1)}${field('ratioW','변경할 가로',1280,'',.001)}${field('scaleU','축척 분모',100,'',.001)}</div><div class="stat" id="ratioOut"></div></div>
 <div class="card stack"><h3>파일 크기 · 각도</h3><div class="duo">${field('uBytes','용량',20,'',0)}${sel('uSize','단위',['B','KB','MB','GB','KiB','MiB','GiB'],'MiB')}</div><div id="bytesOut" class="stat"></div>${field('degree','각도',90,'도')}<div class="stat" id="degOut"></div></div></div>`);
 on('unitBack',()=>navigate('all'));await use('colors');
 const pairs=(obj,n=4)=>Object.entries(obj).map(([k,v])=>'<div class="between"><small>'+k+'</small><b>'+esc(typeof v==='number'?fmt(v,n):v)+'</b></div>').join('');
 function updateU(e){
 let id=e?.target?.id,len={mm:1,cm:10,m:1000,inch:25.4,ft:304.8,px:25.4/num('unitPPI'),pt:25.4/72,pc:25.4/6,Q:.25,'급':.25};len.em=len.rem=len.px*num('emBase');len['%']=len.em/100;
 html('lenOut',pairs(Object.fromEntries(Object.entries(len).map(([k,v])=>[k,num('lengthVal')*len[val('lengthUnit')]/v]))));
 let k=num('printPPI')/25.4;
 if(id==='unitPaper'&&paper[val(id)]){let [w,h]=paper[val(id)];set('uw',w);set('uh',h)}if(['uw','uh','pw','ph'].includes(id))set('unitPaper','직접 입력');
 if(['pw','ph'].includes(id)){set('uw',fmt(num('pw')/k,4));set('uh',fmt(num('ph')/k,4))}else{set('pw',Math.round(num('uw')*k));set('ph',Math.round(num('uh')*k))}
 html('paperOut',pairs({'실물 크기':val('uw')+' × '+val('uh')+' mm','이미지 크기':val('pw')+' × '+val('ph')+' px','비압축 RGBA':bytes(num('pw')*num('ph')*4)}));
 if(id==='uc')set('code',val('uc'));
 let col=culori.parse(val('code'));if(col){let c=culori.clampRgb(col),rgb=culori.rgb(c),a=culori.hsl(c),hsv=culori.hsv(c),lab=culori.lab(c),ok=culori.oklch(c),black=1-Math.max(rgb.r,rgb.g,rgb.b);set('uc',culori.formatHex(c));let ar=(...arr)=>arr.map(n=>fmt(n||0,3)).join(' · ');
 html('colorOut',pairs({HEX:culori.formatHex(c),RGB:culori.formatRgb(c),HSL:ar(a.h,a.s*100,a.l*100),HSV:ar(hsv.h,hsv.s*100,hsv.v*100),Lab:ar(lab.l,lab.a,lab.b),OKLCH:ar(ok.l,ok.c,ok.h),'CMYK %':ar(...[rgb.r,rgb.g,rgb.b].map(n=>black===1?0:100*(1-n-black)/(1-black)),100*black)}))}else txt('colorOut','색상 값을 확인해 주세요.');
 let fps=num('uFPS'),rate=Math.max(1,Math.round(fps));if(id==='uSecs')set('uFrame',fmt(num('uSecs')*fps,4));else set('uSecs',fmt(num('uFrame')/fps,5));let f=Math.round(num('uFrame')),sec=Math.floor(f/rate);
 html('videoOut',pairs({'타임코드':[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60,f%rate].map(n=>String(n).padStart(2,'0')).join(':'),'박자 수':num('uSecs')*num('uBpm')/60,'한 박자당 프레임':60*fps/num('uBpm')}));
 let gcd=(a,b)=>b?gcd(b,a%b):a,x=Math.round(num('ra')),y=Math.round(num('rb')),g=gcd(x,y);
 html('ratioOut',pairs({'화면비':(x/g)+' : '+(y/g),'세로':num('ratioW')*y/x,'도면 가로':num('ratioW')/num('scaleU')}));
 let sizes={B:1,KB:1e3,MB:1e6,GB:1e9,KiB:1024,MiB:1024**2,GiB:1024**3};html('bytesOut',pairs(Object.fromEntries(Object.entries(sizes).map(([k,v])=>[k,num('uBytes')*sizes[val('uSize')]/v])),7));html('degOut',pairs({'라디안':num('degree')*Math.PI/180,'회전':num('degree')/360}))
 }
 $('units').oninput=updateU;updateU()
}
