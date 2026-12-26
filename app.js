const $=id=>document.getElementById(id);
const ui=t=>window.MangaUI?window.MangaUI(t):t;
const c=$('c'),x=c.getContext('2d');
const base=document.createElement('canvas'),b=base.getContext('2d',{willReadFrequently:true});
let mode='move',zoom=1,texts=[],hist=[],sel=null,down=false,last,name='pagina';
let revisionPagina=0;

function draw(showSel=true){
  x.drawImage(base,0,0);
  for(const t of texts){
    x.font=`${t.b===false?400:700} ${t.s}px "${t.f}",sans-serif`;
    x.save();x.translate(t.x,t.y);x.rotate(t.r||0);
    x.textAlign='center';x.textBaseline='middle';x.fillStyle=t.c;
    const lines=t.v.split(/\n|\//),h=t.s*1.15;
    lines.forEach((l,i)=>{
      const y=(i-(lines.length-1)/2)*h,w=Math.max(...lines.map(q=>x.measureText(q.trim()).width)),half=x.measureText(l.trim()).width/2;
      const px=t.al==='left'?half-w/2:t.al==='right'?w/2-half:0;
      x.globalAlpha=t.op??1;x.shadowColor=t.sh?'#000a':'transparent';x.shadowBlur=x.shadowOffsetY=t.sh?t.s*.12:0;
      if(t.o){x.strokeStyle=t.o;x.lineWidth=t.ow;x.lineJoin='round';x.strokeText(l.trim(),px,y)}
      x.fillText(l.trim(),px,y);x.globalAlpha=1;x.shadowColor='transparent';
    });
    t.w=Math.max(...lines.map(l=>x.measureText(l.trim()).width));t.h=lines.length*h;
    if(showSel&&t===sel){x.strokeStyle='#e5383b';x.lineWidth=2;x.strokeRect(-t.w/2,-t.h/2,t.w,t.h)}
    x.restore();
  }
}
function fit(){
  const m=document.querySelector('main');m.classList.add('conimg');
  const k=Math.min((m.clientWidth-16)/c.width,(m.clientHeight-140)/c.height);
  c.style.width=c.width*k*zoom+'px';
  c.style.imageRendering=k*zoom>2?'pixelated':'auto';
}
let rehacer=[];
const estado=()=>{const k=document.createElement('canvas');k.width=base.width;k.height=base.height;k.getContext('2d').drawImage(base,0,0);return{k,texts:texts.map(t=>({...t}))}};
function volver(de,a){const s=de.pop();if(!s)return;a.push(estado());b.drawImage(s.k,0,0);texts=s.texts;sel=null;draw()}
function snapshot(){
  rehacer=[];
  const k=document.createElement('canvas');k.width=base.width;k.height=base.height;
  k.getContext('2d').drawImage(base,0,0);
  hist.push({k,texts:texts.map(t=>({...t}))});
  while(hist.length>Math.max(2,Math.min(8,Math.floor(48e6/(base.width*base.height)))))hist.shift();
}
$('file').onchange=e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  if(!['image/png','image/jpeg','image/webp'].includes(f.type))return alert(ui('Usa una imagen JPG, PNG o WEBP.'));
  if(f.size>30*1024*1024)return alert(ui('La imagen pesa más de 30 MB.'));
  const revision=++revisionPagina,img=new Image();
  let url,liberada=false;
  try{url=URL.createObjectURL(f)}catch{return alert(ui('No se pudo abrir la imagen. Prueba con JPG, PNG o WEBP.'))}
  const liberar=()=>{if(!liberada){liberada=true;URL.revokeObjectURL(url)}};
  img.onload=()=>{
    liberar();
    if(revision!==revisionPagina)return;
    if(img.width*img.height>40e6)return alert(ui('La imagen es demasiado grande. Divídela en partes.'));
    base.width=c.width=img.width;base.height=c.height=img.height;
    b.drawImage(img,0,0);texts=[];hist=[];rehacer=[];sel=null;zoom=1;
    name=f.name.replace(/\.\w+$/,'');$('vacio').hidden=true;$('savepdf').hidden=false;
    fit();draw();
  };
  img.onerror=img.onabort=()=>{liberar();if(revision===revisionPagina)alert(ui('No se pudo abrir la imagen. Prueba con JPG, PNG o WEBP.'))};
  try{img.src=url}catch{liberar();if(revision===revisionPagina)alert(ui('No se pudo abrir la imagen. Prueba con JPG, PNG o WEBP.'))}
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
$('zin').onclick=()=>{zoom=Math.min(40,zoom*1.4);fit()};
$('zout').onclick=()=>{zoom=Math.max(.5,zoom/1.4);fit()};
$('undo').onclick=()=>volver(hist,rehacer);
$('redo').onclick=()=>volver(rehacer,hist);
$('save').onclick=()=>{
  if(!c.width)return alert(ui('Primero abre una página.'));
  draw(false);
  c.toBlob(bl=>{
    if(!bl){draw();return alert(ui('No se pudo generar la imagen.'))};
    let liberar,timer;
    try{
      const url=URL.createObjectURL(bl);
      let revocada=false;
      liberar=()=>{if(!revocada){revocada=true;URL.revokeObjectURL(url)}};
      timer=setTimeout(liberar,1000);
      const a=document.createElement('a');
      a.href=url;a.download=name+'-traducida.png';a.click();
    }catch{
      if(timer)clearTimeout(timer);
      if(liberar)liberar();
      draw();return alert(ui('No se pudo descargar la imagen.'));
    }
    draw();
  },'image/png');
};
$('savepdf').onclick=async()=>{
  if(!c.width)return alert(ui('Primero abre una página.'));
  draw(false);
  try{
    await MangaPDF.download(c,name+'-traducida.pdf');
    alert(ui('PDF descargado. La página actual se guardó localmente.'));
  }catch(error){
    alert(ui('No se pudo generar el PDF: ')+(error.message||error));
  }finally{draw()}
};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');

addEventListener('resize',()=>{if(c.width)fit()});
let toque=null,arrastre=null,caja=null,colorAuto=true;
function relleno(p){
  if(!colorAuto)return $('color').value;
  const d=b.getImageData(p.x|0,p.y|0,1,1).data;
  return `rgb(${d[0]},${d[1]},${d[2]})`;
}
function auto(v){colorAuto=v;$('cauto').classList.toggle('on',v);$('cauto').setAttribute('aria-pressed',v)}
$('cauto').onclick=()=>auto(!colorAuto);
$('color').addEventListener('input',()=>{if(mode==='erase'||mode==='area')auto(false)});
function textoEn(p){
  return [...texts].reverse().find(t=>{
    const dx=p.x-t.x,dy=p.y-t.y,a=-(t.r||0),m=12*p.k;
    const u=dx*Math.cos(a)-dy*Math.sin(a),v=dx*Math.sin(a)+dy*Math.cos(a);
    return Math.abs(u)<t.w/2+m&&Math.abs(v)<t.h/2+m;
  });
}
function seleccionar(t){
  sel=t;
  if(t){
    $('txt').value=t.v;$('color').value=t.c;$('fuente').value=t.f;
    $('borde').checked=!!t.o;if(t.o)$('cborde').value=t.o;
  }else $('txt').value='';
  sync();draw();
}
c.onpointerdown=e=>{
  const p=pos(e);last=p;toque=arrastre=null;
  c.setPointerCapture(e.pointerId);
  if(mode==='erase'){
    snapshot();down=true;
    b.strokeStyle=relleno(p);stroke(p);return;
  }
  if(mode==='area'||mode==='trad'){down=true;caja={x:p.x,y:p.y,w:0,h:0,c:relleno(p)};return}
  const hit=textoEn(p),inicio={x:e.clientX,y:e.clientY};
  if(hit){seleccionar(hit);down=true;arrastre={...inicio,movido:false}}
  else toque=inicio;
};
c.onpointermove=e=>{
  if(!down)return;const p=pos(e);
  if(mode==='erase')return stroke(p);
  if(caja){
    caja.w=p.x-caja.x;caja.h=p.y-caja.y;draw();
    x.save();x.strokeStyle='#ff4d5a';x.lineWidth=2*p.k;x.setLineDash([8*p.k,6*p.k]);
    x.strokeRect(caja.x,caja.y,caja.w,caja.h);x.restore();return;
  }
  if(!arrastre||!sel)return;
  if(!arrastre.movido){
    if(Math.hypot(e.clientX-arrastre.x,e.clientY-arrastre.y)<6)return;
    snapshot();arrastre.movido=true;
  }
  sel.x+=p.x-last.x;sel.y+=p.y-last.y;last=p;draw();
};
c.onpointerup=e=>{
  if(caja&&mode==='trad'){const zona=caja;caja=null;down=false;draw();if(window.traducirZona)traducirZona(zona);return}
  if(caja){
    if(Math.abs(caja.w)>2&&Math.abs(caja.h)>2){snapshot();b.fillStyle=caja.c;b.fillRect(caja.x,caja.y,caja.w,caja.h)}
    caja=null;down=false;draw();return;
  }
  if(toque&&Math.hypot(e.clientX-toque.x,e.clientY-toque.y)<10){
    if(sel)seleccionar(null);
    else if(mode==='text'&&$('txt').value.trim()){
      const p=pos(e);snapshot();
      sel={v:$('txt').value,x:p.x,y:p.y,r:0,s:+$('tsize').value*U(),ow:+$('tgrosor').value*U(),c:$('color').value,f:$('fuente').value,o:borde()};
      texts.push(sel);draw();
    }
  }
  down=false;toque=arrastre=null;
};
c.onpointercancel=()=>{caja=null;draw();down=false;toque=arrastre=null};
function edit(k,v){if(sel){sel[k]=v;draw()}}
$('txt').oninput=e=>edit('v',e.target.value);
$('color').oninput=e=>edit('c',e.target.value);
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
  const r=mode==='erase'?+$('size').value*AUMENTO:14;
  l.strokeStyle='#ff4d5a';l.lineWidth=3;
  l.beginPath();l.arc(130,130,r,0,7);l.stroke();
  l.fillStyle='#ff4d5a';l.fillRect(127,127,6,6);
  lupa.hidden=false;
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
const area=document.querySelector('main'),dedos=new Map();
let gesto=false,antes=null,previo;
const centro=()=>{const[a,z]=[...dedos.values()];return{a:Math.atan2(z.y-a.y,z.x-a.x),x:(a.x+z.x)/2,y:(a.y+z.y)/2,d:Math.hypot(a.x-z.x,a.y-z.y)||1}};
area.addEventListener('pointerdown',e=>{
  if(!c.width)return;
  dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(dedos.size===1){previo=hist[hist.length-1];return}
  e.stopPropagation();
  if(!gesto){
    if(sel)snapshot();
    else if(hist[hist.length-1]!==previo){$('undo').click();rehacer.pop()}
  }
  toque=arrastre=null;if(caja){caja=null;draw()}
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
    if(sel){
      const k=c.width/r.width;
      escalar(Math.max(4,sel.s*n.d/antes.d));sync();
      sel.r=(sel.r||0)+n.a-antes.a;
      sel.x+=(n.x-antes.x)*k;sel.y+=(n.y-antes.y)*k;
      antes=n;draw();return;
    }
    const fx=(antes.x-r.left)/r.width,fy=(antes.y-r.top)/r.height;
    zoom=Math.max(.5,Math.min(40,zoom*n.d/antes.d));fit();
    const q=c.getBoundingClientRect();
    area.scrollLeft+=q.left+fx*q.width-n.x;
    area.scrollTop+=q.top+fy*q.height-n.y;
    antes=n;
  }else if(gesto)e.stopPropagation();
  else if(mode==='move'&&!arrastre){area.scrollLeft-=dx;area.scrollTop-=dy}
},true);
const levantar=e=>{dedos.delete(e.pointerId);if(!dedos.size)gesto=false};
addEventListener('pointerup',levantar,true);
addEventListener('pointercancel',levantar,true);
document.querySelector('footer').addEventListener('transitionend',()=>{if(c.width)fit()});
const panel=document.querySelector('footer');
const abrir=v=>panel.classList.toggle('abierta',v);
$('abrir').onclick=()=>abrir(true);
$('tirador').onclick=$('velo').onclick=()=>abrir(false);
document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>abrir(false)));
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
function borde(){return $('borde').checked?$('cborde').value:null}
const cargar=()=>document.fonts.load(`bold 30px "${$('fuente').value}"`).finally(()=>{if(c.width)draw()});
$('fuente').onchange=()=>{edit('f',$('fuente').value);cargar()};
$('borde').onchange=$('cborde').oninput=()=>edit('o',borde());
cargar();

function vista(){
  const v=location.hash.slice(1);
  document.body.dataset.vista=['manual','auto'].includes(v)?v:'inicio';
  panel.classList.remove('abierta');lupa.hidden=punt.hidden=true;
  if(v==='manual'&&c.width)fit();
}
addEventListener('hashchange',vista);
vista();
document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>{
  const m=o.dataset.m;
  $('talla').hidden=m!=='erase'&&m!=='area';
  $('size').hidden=$('nsize').hidden=m!=='erase';
  if(o.dataset.m==='text'&&window.nuevoTexto)nuevoTexto();
}));
$('size').addEventListener('input',()=>$('nsize').value=$('size').value);

function U(){return c.width/360}
function escalar(s){sel.ow*=s/sel.s;sel.s=s}
function sync(){
  if(sel){$('tsize').value=Math.round(sel.s/U());$('tgrosor').value=Math.round(sel.ow/U())}
  $('ntsize').value=$('tsize').value;$('ntgrosor').value=$('tgrosor').value;
  $('ctexto').value=$('color').value;
  const f=$('fuente').value;
  $('fnombre').textContent=f;$('fnombre').style.fontFamily=`"${f}"`;
  [...$('flist').children].forEach(o=>o.setAttribute('aria-pressed',o.textContent===f));
  $('tgrosor').disabled=!$('borde').checked;
  $('filagrosor').classList.toggle('apagado',!$('borde').checked);
}
function lista(v){$('flist').hidden=!v;$('fbtn').setAttribute('aria-expanded',v)}
for(const op of $('fuente').options){
  const o=document.createElement('button');o.type='button';o.textContent=op.value;o.style.fontFamily=`"${op.value}"`;
  o.onclick=()=>{$('fuente').value=op.value;$('fuente').onchange();lista(false);sync()};
  $('flist').append(o);
}
$('fbtn').onclick=()=>lista($('flist').hidden);
$('tsize').oninput=()=>{if(sel){escalar($('tsize').value*U());draw()}sync()};
$('tgrosor').oninput=()=>{edit('ow',$('tgrosor').value*U());sync()};
$('ctexto').oninput=()=>{$('color').value=$('ctexto').value;edit('c',$('ctexto').value)};
$('color').addEventListener('input',sync);
$('borde').addEventListener('change',sync);
sync();

let anotado=false;
$('txt').onfocus=()=>anotado=false;
$('txt').addEventListener('beforeinput',()=>{if(sel&&!anotado){snapshot();anotado=true}});
$('tdel').onclick=()=>{
  if(!sel)return;
  snapshot();texts=texts.filter(t=>t!==sel);seleccionar(null);
};
$('tdup').onclick=()=>{
  if(!sel)return;
  snapshot();
  const copia={...sel,x:sel.x+20*U(),y:sel.y+20*U()};
  texts.push(copia);seleccionar(copia);
};
let ultimo=null,cuando=0;
c.addEventListener('pointerup',()=>{
  const ahora=Date.now();
  if(mode!=='erase'&&sel&&sel===ultimo&&ahora-cuando<350)abrirTexto();
  ultimo=sel;cuando=ahora;
});

function ayuda(){
  const a=$('ayuda');a.hidden=mode!=='erase'&&mode!=='area';
  a.textContent=$('cauto').classList.contains('on')
    ?'Auto activado: copia el color del punto donde empiezas. Ej.: empieza en lo blanco del globo y pintará blanco.'
    :'Auto apagado: pinta con el color del círculo. Toca Auto para que lo copie de la página.';
}
let ocultar;
$('size').addEventListener('input',()=>{
  const p=$('pincel'),d=+$('size').value;
  p.hidden=false;p.style.width=p.style.height=d+'px';
  clearTimeout(ocultar);ocultar=setTimeout(()=>p.hidden=true,900);
});
for(const id of ['cauto','color'])$(id).addEventListener(id==='color'?'input':'click',ayuda);
document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',ayuda));

const bienvenida=v=>$('bienvenida').hidden=!v;
const pasosGuia=[
  {escena:'importar',titulo:'¡Tu primera página, sin miedo!',descripcion:'Una guía rápida para importar, editar y guardar tu manga. Tú tienes el control.'},
  {escena:'importar',titulo:'1. Abre tu página',descripcion:'Toca Añadir o la carpeta y elige una imagen JPG, PNG o WEBP. La página se queda en este dispositivo.'},
  {escena:'herramientas',titulo:'2. Edita a mano',descripcion:'Mover coloca textos; Borrar pinta sobre el original; Área rellena una zona; Texto añade una caja nueva.'},
  {escena:'estilo',titulo:'3. Dale estilo',descripcion:'Selecciona una caja para cambiar fuente, tamaño, color, contorno, opacidad, posición o giro. Deshacer y Rehacer te ayudan a corregir.'},
  {escena:'exportar',titulo:'4. Guarda tu página',descripcion:'Descarga el resultado como PNG o como PDF de una sola página. En traducción automática puedes guardar el capítulo completo en ZIP.'},
  {escena:'automatico',titulo:'5. Traduce con revisión',descripcion:'Elige japonés, coreano o inglés. Detectar y revisar muestra candidatos con texto; acepta, rechaza o ajusta antes de traducir.'}
];
let pasoGuia=0;
const puntosGuia=pasosGuia.map((_,i)=>{
  const boton=document.createElement('button');
  boton.type='button';boton.className='guia-punto';boton.dataset.paso=i;
  boton.setAttribute('aria-label',`Paso ${i+1}`);
  boton.onclick=()=>{pasoGuia=i;actualizarGuia()};
  return boton;
});
$('guia-puntos').replaceChildren(...puntosGuia);
function actualizarGuia(){
  const paso=pasosGuia[pasoGuia];
  $('guia-posicion').textContent=`${ui('Paso')} ${pasoGuia+1} ${ui('de')} ${pasosGuia.length}`;
  $('guia-titulo').textContent=ui(paso.titulo);
  $('guia-descripcion').textContent=ui(paso.descripcion);
  $('guia-escena').className=`guia-escena ${paso.escena}`;
  puntosGuia.forEach((boton,i)=>{
    boton.classList.toggle('activo',i===pasoGuia);
    if(i===pasoGuia)boton.setAttribute('aria-current','step');
    else boton.removeAttribute('aria-current');
  });
  $('guia-anterior').hidden=pasoGuia===0;
  $('guia-siguiente').hidden=pasoGuia===pasosGuia.length-1;
  $('bempezar').hidden=pasoGuia!==pasosGuia.length-1;
}
function cerrarGuia(){
  bienvenida(false);
  try{localStorage.setItem('visto','1')}catch(e){}
}
function abrirGuia(){
  pasoGuia=0;actualizarGuia();bienvenida(true);
}
$('guia-anterior').onclick=()=>{if(pasoGuia>0){pasoGuia--;actualizarGuia()}};
$('guia-siguiente').onclick=()=>{if(pasoGuia<pasosGuia.length-1){pasoGuia++;actualizarGuia()}};
$('guia-saltar').onclick=cerrarGuia;
$('bempezar').onclick=cerrarGuia;
$('guia-idioma').onclick=()=>window.alternarIdioma?.();
window.abrirGuia=abrirGuia;
actualizarGuia();
try{bienvenida(!localStorage.getItem('visto'))}catch(e){bienvenida(true)}
$('mabrir').onclick=()=>$('menu').hidden=false;
$('mcerrar').onclick=()=>$('menu').hidden=true;
$('menu').onclick=e=>{if(e.target===$('menu'))$('menu').hidden=true};
$('mver').onclick=()=>{$('menu').hidden=true;abrirGuia()};
