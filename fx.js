(()=>{
  const nuevo=(html)=>{const d=document.createElement('div');d.innerHTML=html;return d.firstElementChild};
  const hoja=nuevo(`<div id="tx" hidden><div class="arriba"><button type="button" id="tok" aria-label="Listo">✓</button></div>
  <div class="tabs"><button type="button" data-t="0" class="on">⌨ Teclado</button><button type="button" data-t="1">A Estilo</button><button type="button" data-t="2">T Fuente</button></div>
  <div class="hojat"></div><div class="hojat" hidden><div class="tira"></div><div class="rejilla">
  <button type="button" data-k="b">Negrita</button><button type="button" data-k="sh">Sombra</button><button type="button" data-k="borde">Contorno</button>
  <button type="button" data-a="left">⇤ Izquierda</button><button type="button" data-a="center">↔ Centrar</button><button type="button" data-a="right">⇥ Derecha</button></div>
  <label class="fila">Opacidad<input id="topa" type="range" min="10" max="100" value="100"></label></div><div class="hojat" hidden></div></div>`);
  document.body.append(hoja);
  const [teclado,estilo,fuentes]=hoja.querySelectorAll('.hojat');
  hoja.querySelector('.arriba').prepend($('txt'));
  const grupos=[...document.querySelectorAll('footer .grupo')];
  fuentes.append(grupos[0]);
  estilo.append(grupos[1],grupos[2]);
  teclado.append(document.querySelector('.acciones'));
  hoja.querySelectorAll('[data-t]').forEach(o=>o.onclick=()=>{
    hoja.querySelectorAll('[data-t]').forEach(q=>q.classList.toggle('on',q===o));
    [teclado,estilo,fuentes].forEach((h,i)=>h.hidden=i!=+o.dataset.t);
    if(o.dataset.t==='0')$('txt').focus();else $('txt').blur();
  });
  const cambiar=(k,v)=>{if(!sel)return;snapshot();sel[k]=v;draw()};
  for(const v of ['#ffffff','#000000','#ff4d5a','#ff7b00','#ffd23f','#2ec27e','#00b4d8','#3457d5','#8e44ec','#ff5ca8']){
    const o=nuevo('<button type="button"></button>');o.style.background=v;o.setAttribute('aria-label',v);
    o.onclick=()=>{$('color').value=$('ctexto').value=v;cambiar('c',v)};
    hoja.querySelector('.tira').append(o);
  }
  hoja.querySelectorAll('[data-k]').forEach(o=>o.onclick=()=>{
    if(!sel)return;
    if(o.dataset.k==='borde'){$('borde').checked=!sel.o;cambiar('o',borde());sync()}
    else cambiar(o.dataset.k,o.dataset.k==='b'?sel.b===false:!sel.sh);
  });
  hoja.querySelectorAll('[data-a]').forEach(o=>o.onclick=()=>cambiar('al',o.dataset.a));
  $('topa').oninput=()=>edit('op',$('topa').value/100);
  const quitar=nuevo('<button type="button" class="asa" aria-label="Borrar texto" hidden>✕</button>');
  const estirar=nuevo('<button type="button" class="asa" aria-label="Cambiar tamaño" hidden>⤡</button>');
  document.body.append(quitar,estirar);
  function marcas(){
    const ver=sel&&c.width&&location.hash==='#manual';
    quitar.hidden=estirar.hidden=!ver;
    if(!sel){hoja.hidden=true;return}
    if(!ver)return;
    const r=c.getBoundingClientRect(),k=r.width/c.width,x0=r.left+sel.x*k,y0=r.top+sel.y*k,w=(sel.w||0)*k/2,h=(sel.h||0)*k/2,a=sel.r||0;
    const poner=(el,dx,dy)=>{el.style.left=x0+dx*Math.cos(a)-dy*Math.sin(a)-17+'px';el.style.top=y0+dx*Math.sin(a)+dy*Math.cos(a)-17+'px'};
    poner(quitar,w+14,-h-14);poner(estirar,w+14,h+14);
    hoja.querySelectorAll('[data-k]').forEach(o=>o.classList.toggle('on',o.dataset.k==='b'?sel.b!==false:o.dataset.k==='sh'?!!sel.sh:!!sel.o));
    hoja.querySelectorAll('[data-a]').forEach(o=>o.classList.toggle('on',(sel.al||'center')===o.dataset.a));
    $('topa').value=(sel.op??1)*100;
  }
  const dibujar=draw;
  draw=function(v){dibujar(v);marcas()};
  document.querySelector('main').addEventListener('scroll',marcas);
  addEventListener('resize',marcas);addEventListener('hashchange',()=>{hoja.hidden=true;marcas()});
  quitar.onclick=()=>$('tdel').onclick();
  let ini=null;
  estirar.onpointerdown=e=>{
    estirar.setPointerCapture(e.pointerId);snapshot();
    const r=c.getBoundingClientRect(),k=r.width/c.width,cx=r.left+sel.x*k,cy=r.top+sel.y*k;
    ini={cx,cy,d:Math.hypot(e.clientX-cx,e.clientY-cy)||1,s:sel.s};
  };
  estirar.onpointermove=e=>{if(ini&&sel){escalar(Math.max(8,ini.s*Math.hypot(e.clientX-ini.cx,e.clientY-ini.cy)/ini.d));sync();draw()}};
  estirar.onpointerup=estirar.onpointercancel=()=>ini=null;
  window.abrirTexto=()=>{if(!sel)return;hoja.hidden=false;hoja.querySelector('[data-t="0"]').click();draw();$('txt').select()};
  window.nuevoTexto=()=>{
    if(!c.width)return alert('Primero añade una página.');
    const r=c.getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect(),k=c.width/r.width;
    const x0=(Math.max(r.left,m.left)+Math.min(r.right,m.right))/2,y0=Math.max(r.top,m.top)+Math.min(r.height,m.height)*.3;
    snapshot();
    const t={v:'Texto',x:(x0-r.left)*k,y:(y0-r.top)*k,r:0,s:24*U(),ow:5*U(),c:$('color').value,f:$('fuente').value,o:borde()};
    texts.push(t);seleccionar(t);abrirTexto();
  };
  $('tok').onclick=()=>{$('txt').blur();hoja.hidden=true;seleccionar(null)};
  const sec=$('auto'),paso=(n,t,d,...els)=>{const p=nuevo(`<div class="paso"><b>${n}. ${t}</b><small>${d}</small></div>`);p.append(...els);return p};
  const idiomas=nuevo('<div class="idiomas"></div>'),sel_=$('cidioma');
  for(const op of sel_.options){
    const o=nuevo(`<button type="button">${op.text}</button>`);
    o.onclick=()=>{sel_.value=op.value;[...idiomas.children].forEach(q=>q.classList.toggle('on',q===o))};
    idiomas.append(o);
  }
  idiomas.firstElementChild.classList.add('on');sel_.hidden=true;
  const antes=$('abarra');
  sec.insertBefore(paso(1,'Idioma del manga','El idioma que está escrito en tus páginas.',idiomas),antes);
  sec.insertBefore(paso(2,'Preparar traductor','Descarga los modelos una sola vez. Usa Wi-Fi.',$('apreparar')),antes);
  sec.insertBefore(paso(3,'Subir páginas','Elige una o varias imágenes del capítulo.',$('afile').parentElement),antes);
  sec.insertBefore(paso(4,'Traducir','Al terminar podrás descargar o revisar.',$('atraducir')),antes);
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');if(!a)return;
    e.preventDefault();document.body.classList.add('saliendo');
    setTimeout(()=>{location.hash=a.getAttribute('href');document.body.classList.remove('saliendo')},180);
  });
})();
