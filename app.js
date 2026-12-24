const $=id=>document.getElementById(id);
const c=$('c'),x=c.getContext('2d');
const base=document.createElement('canvas'),b=base.getContext('2d',{willReadFrequently:true});
let mode='move',zoom=1,texts=[],hist=[],sel=null,down=false,last,name='pagina';

function draw(showSel=true){
  x.drawImage(base,0,0);
  for(const t of texts){
    x.font=`bold ${t.s}px "${t.f}",sans-serif`;
    x.textAlign='center';x.textBaseline='middle';x.fillStyle=t.c;
    const lines=t.v.split('/'),h=t.s*1.15;
    lines.forEach((l,i)=>{
      const y=t.y+(i-(lines.length-1)/2)*h;
      if(t.o){x.strokeStyle=t.o;x.lineWidth=t.s*.22;x.lineJoin='round';x.strokeText(l.trim(),t.x,y)}
      x.fillText(l.trim(),t.x,y);
    });
    t.w=Math.max(...lines.map(l=>x.measureText(l.trim()).width));t.h=lines.length*h;
    if(showSel&&t===sel){x.strokeStyle='#e5383b';x.lineWidth=2;x.strokeRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h)}
  }
}
function fit(){
  const m=document.querySelector('main');m.classList.add('conimg');
  // con zoom 1 la página entra completa en la pantalla
  const k=Math.min((m.clientWidth-16)/c.width,(m.clientHeight-16)/c.height);
  c.style.width=c.width*k*zoom+'px';
  c.style.imageRendering=k*zoom>2?'pixelated':'auto';
}
function snapshot(){
  const k=document.createElement('canvas');k.width=base.width;k.height=base.height;
  k.getContext('2d').drawImage(base,0,0);
  hist.push({k,texts:texts.map(t=>({...t}))});
  if(hist.length>8)hist.shift();
}
$('file').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  // solo imágenes comunes y de tamaño razonable
  if(!['image/png','image/jpeg','image/webp'].includes(f.type))return alert('Usa una imagen JPG, PNG o WEBP.');
  if(f.size>30*1024*1024)return alert('La imagen pesa más de 30 MB.');
  const img=new Image();
  img.onload=()=>{
    if(img.width*img.height>40e6){URL.revokeObjectURL(img.src);return alert('La imagen es demasiado grande. Divídela en partes.')}
    base.width=c.width=img.width;base.height=c.height=img.height;
    b.drawImage(img,0,0);texts=[];hist=[];sel=null;zoom=1;
    name=f.name.replace(/\.\w+$/,'');$('vacio').hidden=true;
    fit();draw();URL.revokeObjectURL(img.src);
  };
  img.onerror=()=>alert('No se pudo abrir la imagen. Prueba con JPG o PNG.');
  img.src=URL.createObjectURL(f);
};
document.querySelectorAll('[data-m]').forEach(btn=>btn.onclick=()=>{
  mode=btn.dataset.m;sel=null;
  document.querySelectorAll('[data-m]').forEach(o=>o.classList.toggle('on',o===btn));
  c.style.touchAction=mode==='move'?'auto':'none';
  if(c.width)draw();
});
const pos=e=>{const r=c.getBoundingClientRect(),k=c.width/r.width;return{x:(e.clientX-r.left)*k,y:(e.clientY-r.top)*k,k}};
function stroke(p){
  b.lineWidth=+$('size').value*p.k;b.lineCap='round';
  b.beginPath();b.moveTo(last.x,last.y);b.lineTo(p.x+.1,p.y);b.stroke();last=p;draw();
}
c.onpointerdown=e=>{
  if(mode==='move')return;
  const p=pos(e);down=true;last=p;c.setPointerCapture(e.pointerId);
  if(mode==='erase'){
    snapshot();
    // toma el color del punto donde empieza el trazo
    const d=b.getImageData(p.x|0,p.y|0,1,1).data;
    b.strokeStyle=`rgb(${d[0]},${d[1]},${d[2]})`;stroke(p);return;
  }
  const hit=[...texts].reverse().find(t=>Math.abs(p.x-t.x)<t.w/2&&Math.abs(p.y-t.y)<t.h/2);
  if(hit){snapshot();sel=texts[texts.indexOf(hit)];$('txt').value=sel.v;$('color').value=sel.c;$('fuente').value=sel.f;$('borde').checked=!!sel.o;if(sel.o)$('cborde').value=sel.o}
  else if($('txt').value.trim()){
    snapshot();
    sel={v:$('txt').value,x:p.x,y:p.y,s:+$('size').value*p.k,c:$('color').value,f:$('fuente').value,o:borde()};
    texts.push(sel);
  }else{down=false;$('txt').focus();return}
  draw();
};
c.onpointermove=e=>{
  if(!down)return;const p=pos(e);
  if(mode==='erase')stroke(p);
  else if(sel){sel.x+=p.x-last.x;sel.y+=p.y-last.y;last=p;draw()}
};
c.onpointerup=c.onpointercancel=()=>down=false;
function edit(k,v){if(sel){sel[k]=v;draw()}}
$('txt').oninput=e=>edit('v',e.target.value);
$('color').oninput=e=>edit('c',e.target.value);
$('size').oninput=e=>{if(sel&&mode==='text')edit('s',e.target.value*c.width/c.getBoundingClientRect().width)};
$('zin').onclick=()=>{zoom=Math.min(40,zoom*1.4);fit()};
$('zout').onclick=()=>{zoom=Math.max(.5,zoom/1.4);fit()};
$('undo').onclick=()=>{
  const h=hist.pop();if(!h)return;
  b.drawImage(h.k,0,0);texts=h.texts;sel=null;draw();
};
$('save').onclick=()=>{
  if(!c.width)return alert('Primero abre una página.');
  draw(false);
  c.toBlob(bl=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(bl);
    a.download=name+'-traducida.png';a.click();draw();
  });
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

// ---- Lupa y puntero ----
const lupa=$('lupa'),punt=$('puntero'),lc=lupa.querySelector('canvas'),l=lc.getContext('2d');
const AUMENTO=2.5;
function puntero(e){
  if(mode==='move'||!c.width){punt.hidden=true;return}
  const d=mode==='erase'?+$('size').value:18;
  punt.hidden=false;
  Object.assign(punt.style,{left:e.clientX+'px',top:e.clientY+'px',width:d+'px',height:d+'px'});
}
function verLupa(e){
  if(!down||mode==='move'){lupa.hidden=true;return}
  const p=pos(e),lado=130*p.k/AUMENTO;
  l.fillStyle='#333';l.fillRect(0,0,260,260);
  l.drawImage(c,p.x-lado/2,p.y-lado/2,lado,lado,0,0,260,260);
  // círculo del pincel y punto exacto
  const r=mode==='erase'?+$('size').value*AUMENTO:14;
  l.strokeStyle='#ff4d5a';l.lineWidth=3;
  l.beginPath();l.arc(130,130,r,0,7);l.stroke();
  l.fillStyle='#ff4d5a';l.fillRect(127,127,6,6);
  lupa.hidden=false;
  // arriba del dedo; si no cabe, a un lado
  let x=e.clientX-65,y=e.clientY-190;
  if(y<8){y=Math.max(8,e.clientY-65);x=e.clientX<innerWidth/2?e.clientX+60:e.clientX-190}
  lupa.style.left=Math.max(8,Math.min(innerWidth-138,x))+'px';
  lupa.style.top=y+'px';
}
const seguir=e=>{puntero(e);verLupa(e)};
c.addEventListener('pointerdown',seguir);
c.addEventListener('pointermove',seguir);
const soltar=e=>{lupa.hidden=true;if(e.pointerType==='touch')punt.hidden=true};
c.addEventListener('pointerup',soltar);
c.addEventListener('pointercancel',soltar);
c.addEventListener('pointerleave',()=>{if(!down){punt.hidden=true;lupa.hidden=true}});

addEventListener('resize',()=>{if(c.width)fit()});

// ---- Gestos: un dedo mueve (modo Mover), dos dedos hacen zoom ----
const area=document.querySelector('main'),dedos=new Map();
let gesto=false,antes=null,previo;
const centro=()=>{const[a,z]=[...dedos.values()];return{x:(a.x+z.x)/2,y:(a.y+z.y)/2,d:Math.hypot(a.x-z.x,a.y-z.y)||1}};
area.addEventListener('pointerdown',e=>{
  if(!c.width)return;
  dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(dedos.size===1){previo=hist[hist.length-1];return}
  e.stopPropagation();
  // el primer dedo pudo haber pintado: se deshace
  if(!gesto&&hist[hist.length-1]!==previo)$('undo').click();
  gesto=true;down=false;lupa.hidden=punt.hidden=true;
  antes=centro();
},true);
area.addEventListener('pointermove',e=>{
  const p=dedos.get(e.pointerId);if(!p)return;
  const dx=e.clientX-p.x,dy=e.clientY-p.y;
  p.x=e.clientX;p.y=e.clientY;
  if(dedos.size>1){
    e.stopPropagation();
    const n=centro(),r=c.getBoundingClientRect();
    const fx=(antes.x-r.left)/r.width,fy=(antes.y-r.top)/r.height;
    zoom=Math.max(.5,Math.min(40,zoom*n.d/antes.d));fit();
    const q=c.getBoundingClientRect();
    area.scrollLeft+=q.left+fx*q.width-n.x;
    area.scrollTop+=q.top+fy*q.height-n.y;
    antes=n;
  }else if(gesto)e.stopPropagation();
  else if(mode==='move'){area.scrollLeft-=dx;area.scrollTop-=dy}
},true);
const levantar=e=>{dedos.delete(e.pointerId);if(!dedos.size)gesto=false};
addEventListener('pointerup',levantar,true);
addEventListener('pointercancel',levantar,true);
document.querySelector('footer').addEventListener('transitionend',()=>{if(c.width)fit()});

// ---- Panel lateral ----
const panel=document.querySelector('footer');
const abrir=v=>panel.classList.toggle('abierta',v);
$('abrir').onclick=()=>abrir(true);
$('tirador').onclick=$('velo').onclick=()=>abrir(false);
// al elegir una herramienta manual, el panel se esconde
document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>abrir(false)));
// deslizar: a la derecha desde el borde izquierdo abre, a la izquierda cierra
let ini=null;
addEventListener('touchstart',e=>{
  const t=e.touches[0];
  ini=e.touches.length===1&&e.target.type!=='range'?{x:t.clientX,y:t.clientY}:null;
},{passive:true});
addEventListener('touchend',e=>{
  if(!ini)return;
  const t=e.changedTouches[0],dx=t.clientX-ini.x,dy=Math.abs(t.clientY-ini.y);
  if(Math.abs(dx)>70&&dy<50){
    if(dx<0)abrir(false);
    else if(ini.x<60)abrir(true);
  }
  ini=null;
},{passive:true});

// ---- Fuentes y contorno ----
function borde(){return $('borde').checked?$('cborde').value:null}
const cargar=()=>document.fonts.load(`bold 30px "${$('fuente').value}"`).finally(()=>{if(c.width)draw()});
$('fuente').onchange=()=>{edit('f',$('fuente').value);cargar()};
$('borde').onchange=$('cborde').oninput=()=>edit('o',borde());
cargar();
