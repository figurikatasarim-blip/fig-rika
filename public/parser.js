const fail=()=>{throw Error('Model okunamadı. Tek parça STL veya OBJ olarak yeniden dışa aktarabilirsin.')};
const maxFaces=900000;
const cap=()=>{throw Error('Model önizleme için çok karmaşık. Üçgen sayısını 900 binin altına düşür.')};
const finite=x=>{if(!Number.isFinite(x)||Math.abs(x)>1e8)fail();return x};
function stl(b){
 const view=new DataView(b),n=b.byteLength>=84?view.getUint32(80,true):0;
 if(n&&n*50+84<=b.byteLength){
  if(n>maxFaces)cap();let arr=new Float32Array(n*9);
  for(let i=0;i<n;i++)for(let j=0;j<9;j++)arr[i*9+j]=finite(view.getFloat32(96+50*i+j*4,true));
  return arr
 }
 const str=new TextDecoder().decode(b);let v=[];
 for(const m of str.matchAll(/\bvertex\s+(\S+)\s+(\S+)\s+(\S+)/gi)){
  v.push(finite(+m[1]),finite(+m[2]),finite(+m[3]));if(v.length>9*maxFaces)cap()
 }
 return new Float32Array(v)
}
function obj(b){
 const str=new TextDecoder().decode(b),v=[],f=[];
 const append=t=>{let n=+t.split('/')[0];if(n<0)n=v.length/3+n+1;
 if(!Number.isInteger(n)||n<1||n*3>v.length)fail();const i=3*n-3;f.push(v[i],v[i+1],v[i+2]);if(f.length>9*maxFaces)cap()};
 for(const m of str.matchAll(/^[ \t]*([vf])[ \t]+([^\r\n#]+)/gm)){
  const a=m[2].trim().split(/\s+/);if(a.length<3)fail();
  if(m[1]==='v'){v.push(finite(+a[0]),finite(+a[1]),finite(+a[2]));if(v.length>9*maxFaces)cap()}
  else for(let j=2;j<a.length;j++){append(a[0]);append(a[j-1]);append(a[j])}
 }
 return new Float32Array(f)
}
async function unpackModel(buffer){
 const v=new DataView(buffer),u16=i=>v.getUint16(i,true),u32=i=>v.getUint32(i,true);
 let end=buffer.byteLength-22;
 while(end>=0&&end>buffer.byteLength-65600&&u32(end)!==0x06054b50)end--;
 if(end<0||u32(end)!==0x06054b50||u16(end+10)>4000)fail();
 const files=[];
 let i=u32(end+16);
 for(let k=0;k<u16(end+10);k++){
  if(u32(i)!==0x02014b50)fail();
  const name=new TextDecoder().decode(new Uint8Array(buffer,i+46,u16(i+28)));
  if(/\.model$/i.test(name))files.push({name,offset:u32(i+42),len:u32(i+20),size:u32(i+24),method:u16(i+10)});
  i+=46+u16(i+28)+u16(i+30)+u16(i+32)
 }
 const file=files.find(f=>/3d\/3dmodel\.model$/i.test(f.name))||files[0];
 if(!file)fail();
 if(file.size>16*1024*1024)cap();
 const j=file.offset,start=j+30+u16(j+26)+u16(j+28);
 if(u32(j)!==0x04034b50||![0,8].includes(file.method))fail();
 let stream=new Blob([buffer.slice(start,start+file.len)]).stream();
 if(file.method===8)stream=stream.pipeThrough(new DecompressionStream('deflate-raw'));
 const reader=stream.getReader(),parts=[];let size=0;
 for(;;){
  const {done,value}=await reader.read();if(done)break;size+=value.length;
  if(size>16*1024*1024||size>file.size){await reader.cancel();cap()}
  parts.push(value)
 }
 if(size!==file.size)fail();
 return new Blob(parts).text()
}
async function threeMF(buffer){
 const xml=await unpackModel(buffer);if(/<!DOCTYPE|<!ENTITY/i.test(xml))fail();
 const doc=new DOMParser().parseFromString(xml,'application/xml');
 const nodes=(root,tag)=>Array.from(root.getElementsByTagNameNS('*',tag));
 const get=(el,key)=>{if(!el.hasAttribute(key))fail();return el.getAttribute(key)};
 if(doc.documentElement.localName!=='model')fail();
 const mult=({micron:.001,millimeter:1,centimeter:10,meter:1000,inch:25.4,foot:304.8})[doc.documentElement.getAttribute('unit')||'millimeter'];
 const all=new Map(nodes(doc,'object').map(o=>[get(o,'id'),o])),out=[];
 let budget=20000;
 const expand=(el,chain=[])=>{
  if(chain.length>20||--budget<0)cap();
  const o=all.get(get(el,'objectid'));if(!o||el.hasAttribute('p:path'))fail();
  const a=el.getAttribute('transform');
  let next=chain;if(a){const m=a.trim().split(/\s+/).map(Number);if(m.length!==12)fail();next=[m,...chain]}
  for(const part of nodes(o,'component'))expand(part,next);
  const verts=nodes(o,'vertex').map(pt=>{
   let [x,y,z]=['x','y','z'].map(k=>finite(+get(pt,k)));
   for(const m of next)[x,y,z]=[0,1,2].map(k=>x*m[k]+y*m[k+3]+z*m[k+6]+m[k+9]);
   return [finite(x*mult),finite(y*mult),finite(z*mult)]
  });
  for(const t of nodes(o,'triangle')){
   for(const k of ['v1','v2','v3']){const pt=verts[+get(t,k)];if(!pt)fail();out.push(...pt)}
   if(out.length>9*maxFaces)cap()
  }
 };
 for(const item of nodes(doc,'item'))expand(item);
 return new Float32Array(out)
}
export async function parseModel(buffer,ext){
 if(buffer.byteLength>41943040||!buffer.byteLength)fail();
 const points=ext==='stl'?stl(buffer):ext==='obj'?obj(buffer):ext==='3mf'?await threeMF(buffer):fail();
 return normalizeModel(points)
}
export function normalizeModel(points){
 if(!points.length||points.length%9)fail();
 const min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<points.length;i++){const k=i%3;min[k]=Math.min(min[k],points[i]);max[k]=Math.max(max[k],points[i])}
 const size=max.map((v,i)=>v-min[i]),extent=Math.max(...size);
 if(!(extent>0))fail();
 for(let i=0;i<points.length;i++){const k=i%3;points[i]=(points[i]-(min[k]+max[k])/2)/extent}
 return {points,size}
}
export function sampleModel(){
 const pts=[],n=120,h=56;
 const p=(j,k)=>{const z=j/h,t=k/n*Math.PI*2,r=(24+8*Math.cos(z*Math.PI*1.45)+11*z**5)*(1+.078*Math.cos(12*(t-z*1.6)));return [r*Math.cos(t),r*Math.sin(t),z*100]};
 for(let j=0;j<h;j++)for(let k=0;k<n;k++){
  const a=p(j,k),b=p(j,k+1),c=p(j+1,k+1),d=p(j+1,k);pts.push(...a,...b,...c,...c,...d,...a)
 }
 for(let k=0;k<n;k++)pts.push(0,0,0,...p(0,k+1),...p(0,k));
 return normalizeModel(new Float32Array(pts))
}