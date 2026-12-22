'use strict';
const modules={},use=lib=>modules[lib]??=addScript('lib/'+lib+'.js'),asBlob=(data,type='application/octet-stream')=>data instanceof Blob?data:new Blob([data],{type}),b64bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),types={image:'jpg jpeg jfif png webp avif bmp tiff tif gif ico heif heic svg psd tga',pdf:'pdf ai',media:'mp4 webm mkv avi mov m4v mpeg wmv mpg flv apng mp3 wav flac aac m4a ogg opus aiff aif wma exr hdr',doc:'txt md markdown csv tsv xlsx xls json html htm xml srt ass vtt smi hwpx docx pptx epub',font:'otf ttf woff woff2',files:'zip'};
function kind(f){for(let [k,v] of Object.entries(types))if(v.split(' ').includes(ext(f.name)))return k;return 'files'}
const pdfLike=f=>kind(f)==='pdf',seqName=(f,i=0)=>stem(f.name).match(/(\d+)(?!.*\d)/)?.[1]??String(i+1);
async function imageCanvas(f){
 let e=ext(f.name);
 if(e==='psd'){let ps=agPsd.readPsd(await f.arrayBuffer(),{skipLayerImageData:true,skipThumbnail:true});if(!ps.canvas)throw Error('PSD 합성 미리보기가 없어요. 호환성 최대화로 저장하세요.');return ps.canvas}
 if(['tif','tiff'].includes(e)){let u=await f.arrayBuffer(),a=UTIF.decode(u)[0];UTIF.decodeImage(u,a);let c=canvas(a.width,a.height);ctx(c).putImageData(new ImageData(new Uint8ClampedArray(UTIF.toRGBA8(a)),a.width,a.height),0,0);return c}
 if(['heic','heif'].includes(e)){await use('heic');let lib=await libheif(),dec=new lib.HeifDecoder(),im=dec.decode(await buf(f))[0];if(!im)throw Error('HEIC 디코딩 실패');let c=canvas(im.get_width(),im.get_height()),t=ctx(c);await new Promise((r,j)=>im.display(t.createImageData(c.width,c.height),d=>{if(d){t.putImageData(d,0,0);r()}else j(Error('HEIC 읽기 실패'))}));im.free?.();return c}
 if(e==='tga'){let a=await buf(f),v=new DataView(a.buffer),w=v.getUint16(12,true),h=v.getUint16(14,true),d=a[16]/8;if(a[1]||a[2]!==2||![3,4].includes(d)||a.length<18+a[0]+w*h*d)throw Error('비압축 24·32비트 TGA만 읽을 수 있어요.');let c=canvas(w,h),t=ctx(c),im=t.createImageData(w,h);for(let i=0,j=18+a[0];i<w*h;i++,j+=d){let y=Math.floor(i/w),x=i%w,k=((a[17]&32?y:h-1-y)*w+(a[17]&16?w-1-x:x))*4;im.data.set([a[j+2],a[j+1],a[j],d===4?a[j+3]:255],k)}t.putImageData(im,0,0);return c}
 if(pdfLike(f)){let d=await pdfOpen(f);try{return await pdfRaster(d,1,1.35)}finally{d.destroy()}}
 return toCanvas(await imageOf(f))
}
function trimCanvas(c,mode){
 let w=c.width,h=c.height,d=ctx(c).getImageData(0,0,w,h).data,l=w,t=h,r=0,b=0;
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){if(d[k+3]<6||mode==='white'&&Math.min(d[k],d[k+1],d[k+2])>246)continue;l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1)}
 if(l>=r||t>=b)return c;let a=canvas(r-l,b-t);ctx(a).drawImage(c,-l,-t);return a
}
function resizeCanvas(c,o){
 let scale={px:1,mm:o.ppi/25.4,cm:o.ppi/2.54,inch:o.ppi}[o.unit],W=o.w*scale,H=o.h*scale,w=c.width,h=c.height,iw=w,ih=h,mode=o.resize,r=1;
 if(mode==='none')return c;
 if(['cover','contain','stretch'].includes(mode)){r=Math[mode==='cover'?'max':'min'](W/w,H/h);if(mode==='stretch'){iw=W;ih=H}}
 else{r=mode==='long'?W/Math.max(w,h):mode==='short'?W/Math.min(w,h):mode==='width'?W/w:mode==='height'?H/h:mode==='pot'?1:o.percent/100;W=w*r;H=h*r;if(mode==='pot'){iw=W=2**Math.round(Math.log2(w));ih=H=2**Math.round(Math.log2(h))}}
 if(!['stretch','pot'].includes(mode)){iw=w*r;ih=h*r}
 if(o.prevent){iw=Math.min(w,iw);ih=Math.min(h,ih);if(!['cover','contain'].includes(mode)){W=iw;H=ih}}
 let a=canvas(W,H),t=ctx(a);t.imageSmoothingEnabled=o.interp!=='nearest';t.imageSmoothingQuality=o.interp==='fast'?'low':'high';t.drawImage(c,(W-iw)/2,(H-ih)/2,iw,ih);return a
}
function effect(c,o){
 let {width:w,height:h}=c,a=canvas(w,h),t=ctx(a),im=ctx(c).getImageData(0,0,w,h),d=im.data,mat=o.key.slice(1).match(/../g).map(q=>parseInt(q,16)),bright=o.light*2.55,contrast=o.contrast/100,sat=o.sat/100,gamma=1/o.gamma;
 for(let i=0;i<d.length;i+=4){let y=d[i]*.2126+d[i+1]*.7152+d[i+2]*.0722;
 if(o.keyOn&&Math.max(...mat.map((n,k)=>Math.abs(d[i+k]-n)))<=o.tol)d[i+3]=0;
 let ch='rgba'.indexOf(o.filter),v=d[i+ch];for(let k=0;k<3;k++){
 let f=ch>=0?v:o.filter==='gray'?y:o.filter==='binary'?(y>=o.threshold?255:0):o.filter==='inverse'?255-d[i+k]:y+(d[i+k]-y)*sat;
 d[i+k]=255*Math.pow(clamp(((f-128)*contrast+128+bright)/255,0,1),gamma)}
 if(ch===3)d[i+3]=255
 }t.putImageData(im,0,0);return a
}
function transform(src,o){
 let c=src;
 for(let op of o.steps){if(!op.on)continue;let w=c.width,h=c.height;
 switch(op.id){
 case 'trim':c=trimCanvas(c,o.trim);break;
 case 'turn':{let a=o.angle%180?canvas(h,w):canvas(w,h),t=ctx(a);t.translate(a.width/2,a.height/2);t.rotate(o.angle*Math.PI/180);t.scale(o.flipX?-1:1,o.flipY?-1:1);t.drawImage(c,-w/2,-h/2);c=a;break}
 case 'resize':c=resizeCanvas(c,o);break;
 case 'color':c=effect(c,o);break;
 case 'frame':{let n=o.padding,a=canvas(w+2*n,h+2*n),t=ctx(a);if(o.fill){t.fillStyle=o.bg;t.fillRect(0,0,a.width,a.height)}t.beginPath();t.roundRect(n,n,w,h,o.radius);t.clip();t.drawImage(c,n,n);c=a;break}
 case 'mark':{let a=toCanvas(c),t=ctx(a);t.fillStyle=o.ink;t.globalAlpha=o.opacity/100;t.font='bold '+o.fontSize+'px "Noto Sans KR Variable",sans-serif';t.textAlign='right';t.fillText(o.water,w-w*.04,h-h*.05,w*.92);c=a;break}
 }}
 if(['jpg','bmp','pdf'].includes(o.format)){let a=canvas(c.width,c.height),t=ctx(a);t.fillStyle=o.bg;t.fillRect(0,0,a.width,a.height);t.drawImage(c,0,0);c=a}return c
}
function bitmap(c,e,dpi){
 let {width:w,height:h}=c,n=e==='bmp'?54:18,m=e==='bmp'?Math.ceil(3*w/4)*4:4*w,a=new Uint8Array(n+m*h),v=new DataView(a.buffer),s=(i,x)=>v.setUint16(i,x,true),l=(i,x)=>v.setUint32(i,x,true),d=ctx(c).getImageData(0,0,w,h).data;
 if(n===54){s(0,19778);l(2,a.length);l(10,54);l(14,40);l(18,w);l(22,h);s(26,1);s(28,24);l(34,m*h);l(38,dpi/.0254);l(42,dpi/.0254)}
 else{a[2]=2;s(12,w);s(14,h);a[16]=32;a[17]=8}
 for(let y=0;y<h;y++){let j=n+m*(h-1-y);for(let i=4*y*w;i<4*w*(y+1);i+=4){a[j++]=d[i+2];a[j++]=d[i+1];a[j++]=d[i];if(n===18)a[j++]=d[i+3]}}
 return asBlob(a,'image/'+e)
}
function jpgDpi(a,n){if(String.fromCharCode(...a.slice(6,10))==='JFIF'){let v=new DataView(a.buffer);a[13]=1;v.setUint16(14,n);v.setUint16(16,n)}else{return new Blob([new Uint8Array([255,216,255,224,0,16,74,70,73,70,0,1,1,1,n>>8,n&255,n>>8,n&255,0,0]),a.slice(2)],{type:"image/jpeg"});}return asBlob(a,'image/jpeg')}
async function encode(c,o,q){
 let e=o.format,{width:w,height:h}=c;
 if(e==='jpg')return jpgDpi(await buf(await blob(c,'image/jpeg',q)),o.ppi);
 if(e==='webp')return blob(c,'image/webp',q);
 if(e==='png')return densityPNG(await png(c),o.ppi);
 if(e==='bmp'||e==='tga')return bitmap(c,e,o.ppi);
 if(e==='tiff')return asBlob(UTIF.encodeImage(ctx(c).getImageData(0,0,w,h).data.buffer,w,h,{t282:[o.ppi],t283:[o.ppi],t296:[2],t338:[2]}),'image/tiff');
 if(e==='avif'){await use('avif');let enc=await avifEncoder,d=ctx(c).getImageData(0,0,w,h);return asBlob(enc.encode(new Uint8Array(d.data.buffer),w,h,{quality:Math.round(100*q),qualityAlpha:-1,denoiseLevel:0,tileColsLog2:0,tileRowsLog2:0,speed:8,subsample:1,chromaDeltaQ:false,sharpness:0,tune:0,enableSharpYUV:false,bitDepth:8,lossless:false}),'image/avif')}
 if(e==='ico'){let r=Math.min(1,256/Math.max(w,h)),p=toCanvas(c,w*r,h*r),a=await png(p),header=new Uint8Array(22),v=new DataView(header.buffer);header.set([0,0,1,0,1,0,p.width%256,p.height%256,0,0,1,0,32,0]);v.setUint32(14,a.length,true);v.setUint32(18,22,true);return new Blob([header,a],{type:'image/x-icon'})}
 if(e==='gif'){await use('gif');let d=ctx(c).getImageData(0,0,w,h).data,g=GIFEnc.GIFEncoder(),palette=GIFEnc.quantize(d,256,{format:'rgba4444',oneBitAlpha:true}),a=GIFEnc.applyPalette(d,palette,'rgba4444'),idx=palette.findIndex(c=>!c[3]);g.writeFrame(a,w,h,{palette,transparent:idx>=0,transparentIndex:Math.max(0,idx)});g.finish();return asBlob(g.bytes(),'image/gif')}
 if(e==='pdf'){let doc=await PDFLib.PDFDocument.create(),p=doc.addPage([w*72/o.ppi,h*72/o.ppi]),im=await doc.embedJpg(await buf(await blob(c,'image/jpeg',q)));p.drawImage(im,{width:p.getWidth(),height:p.getHeight()});return asBlob(await doc.save(),'application/pdf')}
 if(e==='svg'||e==='dxf'){let mask=toCanvas(c),t=ctx(mask),im=t.getImageData(0,0,w,h),d=im.data;if(o.traceMode==='dark'){for(let i=0;i<d.length;i+=4)if((d[i]*.3+d[i+1]*.59+d[i+2]*.11)>o.threshold)d[i+3]=0;t.putImageData(im,0,0)}
 let a=readArt(mask,'trace',o.alpha),W=w*25.4/o.ppi,H=h*25.4/o.ppi,m=a.m,sc=Math.max(1,w/2048,h/2048)*25.4/o.ppi,p=shift(offset(polys(a,a.art.width*25.4/o.ppi,a.art.height*25.4/o.ppi,true,o.simple),o.off,true),m.x*sc,m.y*sc);
 if(e==='dxf')return asBlob('0\nSECTION\n2\nHEADER\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n'+p.map(loop=>'0\nLWPOLYLINE\n8\nCUT\n90\n'+loop.length+'\n70\n1\n'+loop.map(q=>'10\n'+mm(q.X)+'\n20\n'+fmt(H-mm(q.Y),3)+'\n').join('')).join('')+'0\nENDSEC\n0\nEOF\n');
 let b=bounds(p),x=Math.min(0,b.l),y=Math.min(0,b.t);return asBlob(svgDoc(Math.max(W,b.l+b.w)-x,Math.max(H,b.t+b.h)-y,lineSvg(pathD(p),'none',0,o.ink),x,y),'image/svg+xml')}
 throw Error('지원하지 않는 출력 형식이에요.')
}
async function compress(src,o){
 let c=transform(src,o),target=o.limit>0?Math.round(o.limit*({KB:1000,MB:1e6,KiB:1024,MiB:1048576}[o.limitUnit]||1000)):Infinity,q=o.quality/100,lossy=['webp','jpg','avif','pdf'].includes(o.format),out;
 for(let j=0;j<18;j++){
 if(stopFlag)throw Error('중단됨');out=await encode(c,o,q);
 if(out.size<=target)break;
 if(lossy){let lo=Math.min(q,o.priority==='quality'?.72:.12),hi=q;out=await encode(c,o,lo);
 if(out.size<=target){for(let k=0;k<7;k++){let mid=(lo+hi)*.5,res=await encode(c,o,mid);if(res.size<=target){lo=mid;out=res}else hi=mid}q=lo;break}}
 q=lossy?Math.min(q,o.priority==='quality'?.72:.12):q;if(!o.reduce||c.width*c.height===1||j===17)break;q=o.quality/100;let r=Math.min(.9,.94*Math.sqrt(target/out.size));c=toCanvas(c,Math.max(1,Math.floor(c.width*r)),Math.max(1,Math.floor(c.height*r)))
 }
 return {file:out,c,info:`${c.width} × ${c.height} px${lossy?' · Q'+fmt(q*100,0):''}${out.size>target?' · 목표 초과':target<Infinity?' · 목표 충족':''}`,over:out.size>target}
}
async function psdLayers(f){
 let ps=agPsd.readPsd(await f.arrayBuffer(),{skipThumbnail:true,skipCompositeImageData:true}),z=new JSZip(),n=0;
 async function walk(ls,path=''){for(let l of ls||[]){let name=path+String(++n).padStart(3,'0')+'_'+safe(l.name||'layer');if(l.canvas){let c=canvas(ps.width,ps.height);ctx(c).drawImage(l.canvas,l.left||0,l.top||0);z.file(name+'.png',await png(c))}if(l.children)await walk(l.children,name+'/')}}await walk(ps.children);if(!Object.keys(z.files).length)throw Error('추출 가능한 픽셀 레이어가 없어요.');return zipBlob(z)
}

