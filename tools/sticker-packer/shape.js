'use strict';
// Polygon coordinates are integer micrometres, positive y pointing down.
const CL=ClipperLib,C=CL.Clipper,pt=(x,y)=>({X:Math.round(x*1000),Y:Math.round(y*1000)}),area=p=>C.Area(p)/1e6,mm=n=>fmt(n/1000,3);
function trace(c,threshold=100){
 let w=c.width,h=c.height,d=ctx(c).getImageData(0,0,w,h).data,x0=w,y0=h,x1=0,y1=0,edges=new Map(),stride=w+1;
 function add(a,b){let p=edges.get(a);if(p===undefined)edges.set(a,b);else edges.set(a,[p,b]);if(edges.size>280000)throw Error('외곽이 너무 복잡해요. 작은 점이나 배경을 지운 후 다시 넣어 주세요.')}
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let i=(w*y+x)*4+3;if(d[i]<threshold)continue;
 x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1);
 let a=y*stride+x,b=a+1,e=a+stride,f=e+1;
 if(!y||d[i-4*w]<threshold)add(a,b);if(x===w-1||d[i+4]<threshold)add(b,f);if(y===h-1||d[i+4*w]<threshold)add(f,e);if(!x||d[i-4]<threshold)add(e,a)
 }
 if(!edges.size)throw Error('선택한 불투명도에 해당하는 그림이 없어요.');
 let loops=[];for(let start of edges.keys()){while(edges.has(start)){let p=[],a=start,last=0;
 do{let b=edges.get(a);if(b===undefined)break;if(Array.isArray(b)){edges.set(a,b[0]);b=b[1]}else edges.delete(a);
 if(b-a!==last)p.push({X:(a%stride-x0)*10,Y:(Math.floor(a/stride)-y0)*10});last=b-a;a=b}while(a!==start);
 if(p.length>=3&&Math.abs(C.Area(p))>=100){p=C.CleanPolygon(p,5);if(p.length>=3)loops.push(p)}
 }}
 if(loops.length>8000)throw Error('작은 조각이 너무 많아요. 투명 영역의 노이즈를 지워 주세요.');
 return {x:x0,y:y0,w:x1-x0,h:y1-y0,loops,solid:x0===0&&y0===0&&x1===w&&y1===h&&d[3]>=threshold&&d[d.length-1]>=threshold}
}
function readArt(c,name,t=100){
 let s=Math.min(1,2048/Math.max(c.width,c.height)),tmp=s===1?c:toCanvas(c,c.width*s,c.height*s),m=trace(tmp,t),sx=c.width/tmp.width,sy=c.height/tmp.height,art=canvas(m.w*sx,m.h*sy);
 ctx(art).drawImage(c,m.x*sx,m.y*sy,m.w*sx,m.h*sy,0,0,art.width,art.height);
 return {src:c,name,art,url:art.toDataURL(),m,ratio:art.width/art.height}
}
function polys(art,w,h,inside=false,clean=.045){
 let m=art.m,p=m.loops.map(loop=>loop.map(a=>pt(a.X*w/(10*m.w),a.Y*h/(10*m.h))));
 let q=C.CleanPolygons(p,clean*1000).filter(a=>a.length>=3);
 q=union(q);if(!inside)q=q.filter(p=>area(p)>0.0001);
 if(!q.length)throw Error('외곽선이 사라졌어요. 크기를 키우거나 단순화 값을 낮추세요.');return q
}
function union(p){let c=new CL.Clipper(),o=[];c.StrictlySimple=true;c.AddPaths(p,CL.PolyType.ptSubject,true);c.Execute(CL.ClipType.ctUnion,o,CL.PolyFillType.pftNonZero,CL.PolyFillType.pftNonZero);return o}
function offset(p,d,holes=false){let o=[];if(Math.abs(d)<.0005)o=p;else{let co=new CL.ClipperOffset(2,12);co.AddPaths(p,CL.JoinType.jtRound,CL.EndType.etClosedPolygon);co.Execute(o,Math.round(1000*d))}return holes?o:o.filter(a=>area(a)>.0001)}
function circle(x,y,r,n=80){return Array.from({length:n},(_,i)=>pt(x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)))}
function nearest(paths,x,y){let d=Infinity,X,Y;for(let p of paths)for(let i=0;i<p.length;i++){let a=p[i],b=p[(i+1)%p.length],dx=(b.X-a.X)/1000,dy=(b.Y-a.Y)/1000,ax=a.X/1000,ay=a.Y/1000,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),u=ax+t*dx,v=ay+t*dy,r=Math.hypot(x-u,y-v);if(r<d){d=r;X=u;Y=v}}return {d,x:X,y:Y}}
function inShape(p,x,y){return p.some(a=>C.PointInPolygon(pt(x,y),a)!==0)}
function bounds(p){let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;for(let loop of p)for(let a of loop){l=Math.min(l,a.X);r=Math.max(r,a.X);t=Math.min(t,a.Y);b=Math.max(b,a.Y)}return {l:mm(l),t:mm(t),w:mm(r-l),h:mm(b-t)}}
const pathD=p=>p.map(a=>'M'+a.map(q=>mm(q.X)+' '+mm(q.Y)).join('L')+'Z').join(''),
shift=(p,x,y)=>p.map(loop=>loop.map(q=>({X:q.X+Math.round(x*1000),Y:q.Y+Math.round(y*1000)}))),
svgImg=(a,w,h,x=0,y=0)=>`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" href="${a.url}" xlink:href="${a.url}"/>`.replace(' href="'+a.url+'"',''),
svgDoc=(w,h,content,x=0,y=0)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}mm" height="${h}mm" viewBox="${x} ${y} ${w} ${h}" data-ratio="${w/h}">${content}</svg>`,
lineSvg=(d,color='#ff227d',sw=.1,fill='none')=>`<path d="${d}" fill="${fill}" fill-rule="evenodd" stroke="${color}" stroke-width="${sw}" stroke-linejoin="round"/>`,
vec=(page,d,x,y,color,sw=0,fill)=>{if(d)page.drawSvgPath(d,{x:x*P,y:page.getHeight()-y*P,scale:P,borderColor:color,borderWidth:sw,color:fill})},
cutColor=PDFLib.cmyk(0,1,0,0);

