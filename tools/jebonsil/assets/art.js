'use strict';
const paths={
 pen:'M4 16 16 4Q18 2 20 4T20 8L8 20 3 21Z M14 6 18 10',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 4.5 2.6Q12 12.4 12 14 M12 17h.01',
 folder:'M2 18V6Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18ZM2 10H22',
 print:'M6 8V3H18V8M6 17H3V9Q3 8 5 8H19Q21 8 21 10V17H18M6 14H18V21H6ZM17.5 11H18',
 ok:'M4 12 9 17 20 6',down:'M6 9 12 15 18 9',prev:'M15 6 9 12 15 18',next:'M9 6 15 12 9 18',
 arrow:'M4 12H20M14 6 20 12 14 18',close:'M5 5 19 19M19 5 5 19',reset:'M3 4V10H9M3 10A9 9 0 1 1 4 17',
 save:'M12 3V15 M7 10 12 15 17 10 M3 15V20H21V15',load:'M12 16V3M7 8 12 3 17 8M3 15V20H21V15',
 swap:'M4 8H20L16 4M20 16H4L8 20',book:'M3 5Q7 3 12 6Q17 3 21 5V20Q17 18 12 21Q7 18 3 20ZM12 6V21',
 box:'M12 2 22 7.5V17L12 22 2 17V7.5ZM2 7.5 12 13 22 7.5M12 13V22M7 5 17 10',
 grid:'M3 5H21V19H3ZM12 5V19M6 9H8M16 15H18',cover:'M3 5H21V19H3ZM10 5V19M14 5V19',
 layers:'M12 3 22 8 12 13 2 8ZM2 12 12 17 22 12M2 16 12 21 22 16',
 hole:'M6 3H18Q20 3 20 5V19Q20 21 18 21H6ZM4 8H9M4 12H9M4 16H9',
 zoom:'M4 9V4H9M15 4H20V9M4 15V20H9M20 15V20H15',plus:'M4 12H20M12 4V20',minus:'M4 12H20',
 config:'M3 7H6M10 7H21M3 17H14M18 17H21M6 5H10V9H6ZM14 15H18V19H14Z',
 file:'M5 3H14L20 9V21H5ZM14 3V9H20M9 13H16M9 17H14',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 11V16M12 7h.01',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M7.5 12 11 15.5 17 9',
 list:'M3 5H5M9 5H21M3 12H5M9 12H21M3 19H5M9 19H21',
 ruler:'M3 6H21V18H3ZM7 6V11M12 6V9M17 6V11',cost:'M3 5H21V19H3ZM3 10H21M7 15H11',
 trash:'M3 6H21M9 6V3H15V6M5 6 6 21H18L19 6M10 10V17M14 10V17'
};
function icon(name,size=17){
 return '<svg class="icon" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
}
function glyph(k){
 const mark={saddle:'M6 12V15M6 24V27M12 9 21 6',thread:'M6 11 6 28M4 12 8 11 M4 19 8 18M4 26 8 25M12 9 21 6',sewn:'M9 8V29M5 12L9 14 5 18 9 20 5 24 9 26M13 9 21 6',glue:'M9 8V29M13 10 21 7M13 13 18 11',hard:'M10 7V28M13 10 21 7M13 13 18 11M5 30V10Q5 8 7 8L26 1V24',side:'M9 10V28M4 14 9 12M4 18 9 16M4 22 9 20M4 26 9 24'}[k];
 return '<svg width="36" height="36" viewBox="0 0 34 36" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"><path d="M4 30V11Q4 9 6 9L25 2V24L6 30Q3 31 5 33Q6 34 9 33L28 26V6L25 5M9 31 25 26" fill="white"/><path d="'+mark+'"/></svg>';
}
const tones=['#fa492b','#2556d9','#16785b','#25262a','#9371c4','#e6a223'];
function svg(w,h,body,label,cl='diagram'){
 return '<svg class="'+cl+'" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="'+label+'" viewBox="0 0 '+w+' '+h+'" font-family="Pretendard, sans-serif" fill="#262725">'+body+'</svg>';
}
const ln=(x,y,u,v,c='#83857f',dash='',sw=1)=>'<path d="M'+x+' '+y+'L'+u+' '+v+'" fill="none" stroke="'+c+'" stroke-width="'+sw+'" '+(dash?'stroke-dasharray="'+dash+'"':'')+'/>';
const txt=(x,y,t,size=14,anchor='middle',color='#393b38',more='')=>'<text x="'+x+'" y="'+y+'" font-size="'+size+'" font-weight="550" text-anchor="'+anchor+'" fill="'+color+'" '+more+'>'+t+'</text>';
const box=(x,y,w,h,fill,stroke='none',extras='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" '+extras+'/>';
function dimension(x,y,u,v,off,label,fs=14){
 const a=Math.atan2(v-y,u-x)*180/Math.PI,l=Math.hypot(u-x,v-y),o=Math.sign(off);
 return '<g transform="translate('+x+' '+y+') rotate('+a+')">'+ln(0,o*6,0,off+6*o,'#989b96')+ln(l,o*6,l,off+6*o,'#989b96')+
 ln(0,off,l,off,'#686b67')+'<path fill="#646762" d="M0 '+off+'l6 -2v4Z M'+l+' '+off+'l-6 -2v4Z"/>'+txt(l/2,off+(o<0?-8:fs+4),label,fs,'middle','#474a46','stroke="#fafaf8" stroke-width="3" paint-order="stroke"')+'</g>';
}
function bookArt(s,d){
 const color=tones[s.tone],rh=(d.h+(d.m.h?2*s.square:0))/(d.w+(d.m.h?s.square:0));
 let a=Math.min(315/(1+.43*rh),244/(.32+.66*rh)),b=.32*a,c=.43*a*rh,f=.66*a*rh,z=Math.min(46,Math.max(8,d.thick*1.18+5));
 const x=360-(a+c)/2,y=205-(f-b+z)/2;
 const coords=(i,j)=>[x+a*i+c*j,y-b*i+f*j],point=(i,j,h=0)=>{let p=coords(i,j);return p[0]+' '+(p[1]+h);};
 const surface=(dz,inset)=>'M'+point(0,0,dz)+'L'+point(1-inset,0,dz)+'L'+point(1-inset,1-inset,dz)+'L'+point(0,1-inset,dz)+'Z';
 let out='<defs><filter id="shade" x="-40%" y="-40%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter><linearGradient id="edge"><stop stop-color="#321207" stop-opacity=".3"/><stop offset=".038" stop-color="white" stop-opacity=".22"/><stop offset=".11" stop-color="#370700" stop-opacity="0"/></linearGradient></defs>';
 out+='<path d="'+surface(z+13,0)+'" fill="#241207" opacity=".2" filter="url(#shade)"/>';
 out+='<path d="'+surface(z,0)+'" fill="'+color+'" stroke="'+color+'" stroke-width="'+(d.m.h?5:2)+'"/>';
 for(let i=Math.ceil(z)-1;i>=1;i--)out+='<path d="'+surface(i,d.m.h?.016:.002)+'" fill="'+(i%3===0?'#c9c5bc':i%2?'#e5e2db':'#f9f8f1')+'"/>';
 let band='M'+point(0,0)+'q-6 3 -4 '+z+'L'+point(0,1,z)+'q-5 -2 0 -'+z+'Z';
 out+='<path d="'+band+'" fill="'+color+'"/><path d="'+band+'" fill="#371b09" opacity=".27"/>';
 let H=200*rh;
 out+='<g transform="matrix('+[a/200,-b/200,c/H,f/H,x,y].join(' ')+')">'+box(0,0,200,H,color);
 const font=Math.min(83,H*.32);
 out+=txt(15,Math.min(H*.3,76),'Folio',font,'start','white','font-family="Georgia, Times New Roman, serif" letter-spacing="-4"');
 let rad=Math.min(68,H*.258);
 out+='<g transform="translate(103 '+(H*.59)+') scale('+rad/75+')" fill="none" stroke="#fff" stroke-width="1.45">';
 for(let i=0;i<36;i++)out+='<ellipse cx="35" cy="0" rx="39" ry="15" transform="rotate('+10*i+')"/>';
 out+='</g>'+ln(16,H*.893,185,H*.893,'white','',.9)+txt(16,H*.951,'BOOKBINDING',Math.min(9,H*.04),'start','white','letter-spacing="1"')+txt(185,H*.951,'Nº 01',Math.min(10,H*.04),'end','white');
 if(d.m.h||d.m.wrap)out+=ln(9,0,9,H,'rgba(45,7,0,.24)','',2);
 out+=box(0,0,200,H,'url(#edge)');
 if(d.m.punch&&(d.m.single||d.m.side)){
  const pos=d.points.map(v=>v/d.h*H),u=d.m.side?Math.min(195,s.offset/d.w*200):1;
  if(s.method==='saddle')for(let v of pos)out+=ln(u,v-7,u,v+7,'#423c37','',3)+ln(u,v-7,u,v+7,'#fcfcf9','',1.7);
  else {if(!d.m.wire)out+=ln(u,pos[0],u,pos[pos.length-1],'#ffecd5','',1.8);
  for(let v of pos)out+='<circle cx="'+u+'" cy="'+v+'" r="2.4" fill="#451c13"/>'+ln(-2,v+3,u,v,'#ffecd5','',1.7);}
 }
 out+='</g>';
 if(s.rtl)out='<g transform="translate(720 0) scale(-1 1)">'+out.replace(/<text ([^>]*)>([^<]*)<\/text>/g,(match,attr,t)=>'<g transform="translate(200 0) scale(-1 1)">'+match+'</g>')+'</g>';
 let parts=dimension(...coords(0,0),...coords(1,0),-23,fmt(d.w+(d.m.h?s.square:0))+' mm',14)+dimension(...coords(1,0),...coords(1,1),-25,fmt(d.h+(d.m.h?2*s.square:0))+' mm',14);
 const [qx,qy]=coords(0,.66),yy=qy+z*.6;
 parts+='<circle cx="'+(qx-3)+'" cy="'+yy+'" r="3" fill="#313330"/>'+ln(qx-3,yy,qx-33,yy+30,'#70716e')+ln(qx-33,yy+30,qx-123,yy+30,'#70716e')+txt(qx-78,yy+20,fmt(d.thick)+' mm',15);
 if(s.rtl)parts=parts.replace(/<text ([^>]*)>([^<]*)<\/text>/g,(a,attr)=>'<g transform="translate('+(2*Number(attr.match(/x="([^"]+)/)[1]))+' 0) scale(-1 1)">'+a+'</g>'),parts='<g transform="translate(720 0) scale(-1 1)">'+parts+'</g>';
 return svg(720,396,out+parts,'완성 책 입체도');
}
function coverArt(s,d){
 const scale=Math.min(542/(d.cutW+2*d.cb),250/(d.cutH+2*d.cb)),cw=d.cutW*scale,ch=d.cutH*scale,x=360-cw/2,y=202-ch/2;
 const T=d.turn*scale,G=d.gap*scale,F=d.flap*scale,A=(d.turn+d.flap)*scale,B=d.bw*scale,D=d.bh*scale,S=d.spine*scale;
 let out=box(x,y,cw,ch,'#fff0eb','#ef643e')+dimension(x,y,x+cw,y,-25,fmt(d.cutW)+' mm')+dimension(x+cw,y,x+cw,y+ch,-25,fmt(d.cutH)+' mm');
 if(d.cb){let l=d.cb*scale;out+=box(x-l,y-l,cw+2*l,ch+2*l,'none','#f26038','stroke-dasharray="4 4"');}
 const lab=d.m.side?['앞·뒤 각 1장']:s.rtl?['앞표지','뒤표지']:['뒤표지','앞표지'];
 for(let i=0;i<lab.length;i++){
  let X=x+A+i*(B+G*2+S);
  out+=box(X,y+T,B,D,'#fff','#555b56')+txt(X+B/2,y+ch/2-3,lab[i],Math.min(18,B/6))+txt(X+B/2,y+ch/2+20,dim(d.bw,d.bh),Math.min(14,B/8),'middle','#717772');
 }
 if(!d.m.side)out+=S?box(360-S/2,y+T,S,D,'#ff764f','#ce481f'):ln(360,y,360,y+ch,'#e9431f','5 3',1.6);
 if(F>38)for(let u of [x+F/2,x+cw-F/2])out+=txt(u,y+ch/2,'날개',13);
 out+=txt(360,y+ch+35,d.m.h?'홈 '+fmt(d.gap)+'  /  등판 '+fmt(d.spine)+'  /  홈 '+fmt(d.gap)+' mm':d.m.side?'같은 크기로 2장':d.m.single?'중앙 접지선':'책등 '+fmt(d.spine)+' mm',15);
 return svg(720,396,out,'표지 전개도');
}
function holeArt(s,d){
 let scale=Math.min(466/d.h,135/d.w),W=d.h*scale,H=d.w*scale,x=360-W/2,y=200;
 let out=box(x,y,W,H,'white','#b2b4af')+dimension(x,y+H,x+W,y+H,23,fmt(s.h)+' mm');
 if(!d.m.side)out+=box(x,y-H,W,H,'white','#b2b4af');
 let Y=d.m.side?y+s.offset*scale:y;
 out+=ln(x,Y,x+W,Y,'#fa492b','5 4',1.7);
 for(let [i,p] of d.points.entries()){
  let u=x+p*scale;
  out+='<circle cx="'+u+'" cy="'+Y+'" r="4" fill="#f44922"/>';
  if(d.points.length<=9||!i||i===d.points.length-1)out+=txt(u,Y-16,fmt(p),Math.min(13,d.points.length>1?d.step*scale*.4:13));
 }
 out+=txt(x-16,Y+5,'위',14,'end')+txt(x+W+16,Y+5,'아래',14,'start');
 return svg(720,396,out,'제본 위치');
}
function creepArt(s,d){
 let n=Math.max(...d.groups)+(d.coverRow?1:0),N=Math.max(1,Math.min(n,10)),a=220;
 let out='';
 for(let i=0;i<N;i++){
  let Y=202-10*(N-i),h=20*(N-i),r=h/2,end=483+(n>1?i/(N-1)*88:0);
  out+='<path d="M'+end+' '+Y+'H'+a+'a'+r+' '+r+' 0 0 0 0 '+h+'H'+end+'" fill="none" stroke="'+(i===0?tones[s.tone]:i===N-1?'#fa492b':'#8d938e')+'" stroke-width="'+(i===0?5:2.3)+'"/>';
 }
 out+=ln(483,72,483,331,'#454742','5 5')+txt(483,354,'재단선',14)+txt(144,65,'책등',15)+txt(564,65,'배면',15);
 if(n>1)out+=dimension(483,187,571,187,-61,fmt(d.max)+' mm');
 return svg(720,396,out,'밀림을 과장한 단면도');
}
