function densityPNG(u,ppi){
 let a=new Uint8Array(21),v=new DataView(a.buffer);v.setUint32(0,9);a.set([112,72,89,115],4);v.setUint32(8,Math.round(ppi/0.0254));v.setUint32(12,Math.round(ppi/0.0254));a[16]=1;let crc=-1;for(let b of a.slice(4,17)){crc^=b;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)}v.setUint32(17,~crc);let parts=[u.slice(0,33),a],p=33;while(p+12<=u.length){let n=new DataView(u.buffer,u.byteOffset+p,4).getUint32(0)+12;if(String.fromCharCode(...u.slice(p+4,p+8))!=='pHYs')parts.push(u.subarray(p,p+n));p+=n}return new Blob(parts,{type:'image/png'})}

