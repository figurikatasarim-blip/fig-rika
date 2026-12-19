import {parseModel,sampleModel} from './parser.js';
const $=q=>document.querySelector(q);
const tones=['#9261ff','#fafafa','#49495c','#ff873b','#408bf5','#24bb89','#a876fe'];
function renderer(canvas){
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true});
 let draw,set;
 if(gl){
  const shader=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('WebGL başlatılamadı.');return s};
  const prog=gl.createProgram();
  gl.attachShader(prog,shader(gl.VERTEX_SHADER,`#version 300 es
  in vec3 pos;uniform vec2 angle;uniform vec2 scale;out vec3 v;
  void main(){vec2 a=cos(angle),b=sin(angle);float x=pos.x*a.x-pos.y*b.x,y=pos.x*b.x+pos.y*a.x;
   v=vec3(x,y*b.y+pos.z*a.y,y*a.y-pos.z*b.y);
   gl_Position=vec4(v.xy*scale,v.z*.45,1.0);}`));
  gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;in vec3 v;uniform vec3 col;out vec4 frag;
  void main(){vec3 n=normalize(cross(dFdx(v),dFdy(v)));
   float side=max(dot(n,normalize(vec3(-.7,1.,.55))),0.);
   float spec=pow(max(dot(n,normalize(vec3(-.5,.65,1.))),0.),18.);
   float edge=pow(1.-abs(n.z),3.);
   frag=vec4(col*(.62+.55*side-.12*v.z)+vec3(.19*spec+.10*edge),1.);}`));
  gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error('Önizleme başlatılamadı.');
  gl.useProgram(prog);
  const attr=gl.getAttribLocation(prog,'pos'),loc=k=>gl.getUniformLocation(prog,k);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.enableVertexAttribArray(attr);gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);
  gl.enable(gl.DEPTH_TEST);let amount;
  set=pts=>{gl.bufferData(gl.ARRAY_BUFFER,pts,gl.STATIC_DRAW);amount=pts.length/3};
  draw=(w,h,zoom,x,y,col)=>{
   gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform2f(loc('angle'),x,y);gl.uniform2f(loc('scale'),2*zoom/w,2*zoom/h);gl.uniform3fv(loc('col'),col.map(n=>n/255));
   gl.drawArrays(gl.TRIANGLES,0,amount)
  }
 }else{
  const ctx=canvas.getContext('2d');let points;
  set=p=>points=p;
  draw=(w,h,zoom,rx,ry,col)=>{
   const c=Math.cos(rx),s=Math.sin(rx),a=Math.cos(ry),b=Math.sin(ry),p=points,faces=[];
   const point=i=>{let x=p[i]*c-p[i+1]*s,y=p[i]*s+p[i+1]*c,z=p[i+2];return [w/2+zoom*x,h/2-zoom*(y*b+z*a),zoom*(y*a-z*b)]};
   for(let i=0;i<p.length;i+=9*Math.ceil(p.length/9/55000)){
    const A=point(i),B=point(i+3),C=point(i+6);faces.push([A,B,C,A[2]+B[2]+C[2]])
   }
   faces.sort((u,v)=>v[3]-u[3]);ctx.clearRect(0,0,w,h);
   for(const [A,B,C] of faces){
    const [i,j,k]=B.map((v,t)=>v-A[t]),[l,m,n]=C.map((v,t)=>v-A[t]),x=j*n-k*m,y=k*l-i*n,z=i*m-j*l;
    const shade=.62+.55*Math.max(0,(-.5*x-.72*y+.5*z)*Math.sign(z)/(Math.hypot(x,y,z)||1));
    ctx.fillStyle=ctx.strokeStyle='rgb('+col.map(v=>Math.min(255,v*shade)).join(',')+')';
    ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();ctx.fill();ctx.stroke()
   }
  }
 }
 let rx=.48,ry=.36,z=1,last,raf=0,ready=false;
 const redraw=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
  if(!ready)return;const d=Math.min(2,devicePixelRatio||1),w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d);
  if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const color=tones[$('[name=color]').selectedIndex];draw(w,h,Math.min(w,h)*.73*z,rx,ry,color.match(/[a-f0-9]{2}/gi).map(p=>parseInt(p,16)))
 })};
 const zoom=k=>{z=Math.max(.28,Math.min(5,z*k));redraw()};
 const reset=()=>{rx=.48;ry=.36;z=1;redraw()};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e};
 canvas.onpointermove=e=>{if(!last||last.pointerId!==e.pointerId)return;rx-=(e.clientX-last.clientX)*.012;ry+=(e.clientY-last.clientY)*.012;last=e;redraw()};
 canvas.onpointerup=canvas.onpointercancel=()=>last=null;
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?.91:1.1)},{passive:false});
 new ResizeObserver(redraw).observe(canvas);
 $('[name=color]').onchange=redraw;
 document.querySelectorAll('[data-view]').forEach((b,i)=>b.onclick=()=>[()=>zoom(1.17),()=>zoom(.85),reset,()=>document.fullscreenElement?document.exitFullscreen():$('#render').requestFullscreen?.()][i]());
 return points=>{set(points);ready=true;reset()}
}
export function setup(toast){
 const drop=$('#drop'),input=$('#file'),info=$('#modelInfo'),view=$('#render'),box=$('.dropInfo'),scale=$('[name=scale]');
 let show,model,state={file:null,dimensions:''},generation=0;
 const pick=()=>input.click();
 $('.pick').onclick=pick;
 function dimensions(){
  if(!model)return;
  state.dimensions=model.size.map(n=>(n*Number(scale.value)/100).toLocaleString('tr-TR',{maximumFractionDigits:2})).join(' × ')+' mm';
  $('#measure').textContent=state.dimensions
 }
 scale.addEventListener('input',dimensions);
 async function load(file){
  const g=++generation;state.file=null;model=null;box.hidden=false;view.hidden=true;info.textContent='Model hazırlanıyor…';
  try{
   if(file&&file.size>41943040)throw Error('Dosya 40 MB sınırını aşıyor.');
   const parsed=file?await parseModel(await file.arrayBuffer(),file.name.split('.').pop().toLowerCase()):sampleModel();
   if(g!==generation)return;
   box.hidden=true;view.hidden=false;
   show??=renderer($('#model'));show(parsed.points);model=parsed;state.file=file;
   info.innerHTML='<div class="row"><strong></strong><button class="textBtn" id="repick">Dosya Seç</button></div><span id="measure"></span> · '+(parsed.points.length/9).toLocaleString('tr-TR')+' üçgen<p class="muted">Döndürmek için sürükle. Yakınlaştırmak için + düğmesini kullan.</p>';
   $('#modelInfo strong').textContent=file?.name||'Örnek model · Burgu vazo';$('#repick').onclick=pick;dimensions()
  }catch(e){box.hidden=false;view.hidden=true;const msg=e.message?.match(/^[A-ZÇĞŞÖİÜ].*(dosya|model|dışa|Üçgen|MB|önizleme|başlatılamadı)/i)?e.message:'Model okunamadı. STL veya OBJ olarak tekrar dene.';info.textContent=msg;toast(msg)}
 }
 input.onchange=()=>{if(input.files[0])load(input.files[0]);input.value=''};
 $('.sample').onclick=()=>load(null);
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('highlight')};
 drop.ondragleave=()=>drop.classList.remove('highlight');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('highlight');if(e.dataTransfer.files[0])load(e.dataTransfer.files[0])};
 return state
}