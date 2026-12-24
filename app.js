const $=id=>document.getElementById(id);
const c=$('c'),x=c.getContext('2d');
const base=document.createElement('canvas'),b=base.getContext('2d',{willReadFrequently:true});
let mode='move',zoom=1,texts=[],hist=[],sel=null,down=false,last,name='pagina';

function draw(showSel=true){
  x.drawImage(base,0,0);
  for(const t of texts){
    x.font=`bold ${t.s}px "Comic Neue","Comic Sans MS",sans-serif`;
    x.textAlign='center';x.textBaseline='middle';x.fillStyle=t.c;
    const lines=t.v.split('/'),h=t.s*1.15;
    lines.forEach((l,i)=>x.fillText(l.trim(),t.x,t.y+(i-(lines.length-1)/2)*h));
    t.w=Math.max(...lines.map(l=>x.measureText(l.trim()).width));t.h=lines.length*h;
    if(showSel&&t===sel){x.strokeStyle='#e5383b';x.lineWidth=2;x.strokeRect(t.x-t.w/2,t.y-t.h/2,t.w,t.h)}
  }
}
function fit(){c.style.width=(document.querySelector('main').clientWidth-16)*zoom+'px'}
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
  if(hit){snapshot();sel=texts[texts.indexOf(hit)];$('txt').value=sel.v;$('color').value=sel.c}
  else if($('txt').value.trim()){
    snapshot();
    sel={v:$('txt').value,x:p.x,y:p.y,s:+$('size').value*p.k,c:$('color').value};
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
$('zin').onclick=()=>{zoom=Math.min(5,zoom*1.3);fit()};
$('zout').onclick=()=>{zoom=Math.max(.5,zoom/1.3);fit()};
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
