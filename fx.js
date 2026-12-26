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
    const t={v:window.MangaUI?window.MangaUI('Texto'):'Texto',x:(x0-r.left)*k,y:(y0-r.top)*k,r:0,s:24*U(),ow:5*U(),c:$('color').value,f:$('fuente').value,o:borde()};
    texts.push(t);seleccionar(t);abrirTexto();
  };
  $('tok').onclick=()=>{$('txt').blur();hoja.hidden=true;seleccionar(null)};
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');if(!a)return;
    e.preventDefault();document.body.classList.add('saliendo');
    setTimeout(()=>{location.hash=a.getAttribute('href');document.body.classList.remove('saliendo')},180);
  });
})();

(()=>{
  const crear=(tag,clase,texto)=>{const e=document.createElement(tag);if(clase)e.className=clase;if(texto)e.textContent=texto;return e};
  function letras(el){
    const t=el.textContent;el.textContent='';el.classList.add('letras');el.setAttribute('aria-label',t);
    [...t].forEach((l,n)=>{const i=crear('i','',l);i.style.setProperty('--n',n);el.append(i)});
  }
  const nav=document.querySelector('#menu nav'),autor=nav.querySelector('p');
  const foto=crear('img','avatar');foto.src='avatar.jpg';foto.alt='Foto de C4pcamacho';autor.before(foto);
  const ficha=crear('div','ficha','Editor manual · Traductor en el teléfono · Código abierto GPL-3.0');
  autor.after(ficha);
  for(const [t,u] of [['Seguridad','security']]){
    const a=crear('a','',t);a.href='https://github.com/C4pcamacho/manga-traductor/'+u;a.target='_blank';a.rel='noopener';$('mcerrar').before(a);
  }
  const rep=crear('button','','🐞 Reportar un problema');rep.type='button';$('mver').after(rep);
  const caja=crear('div');caja.id='reporte';caja.hidden=true;
  caja.innerHTML=`<form><h3>¿Qué pasó? 🛠️</h3><p>Cuéntalo con tus palabras. No escribas datos personales.</p>
  <select id="rtipo"><option>😵 Algo no funciona</option><option>🔤 La traducción salió mal</option><option>👀 Se ve raro</option><option>💡 Tengo una idea</option></select>
  <textarea id="rtexto" rows="4" placeholder="Ejemplo: toqué Guardar y no pasó nada" required></textarea>
  <button type="button" id="rshare">📤 Enviar desde mi teléfono</button>
  <button type="button" id="rgit">🐙 Publicar en GitHub (pide cuenta)</button>
  <button type="button" id="rno">Cancelar</button><p id="rinfo" role="status"></p></form>`;
  document.body.append(caja);
  const informe=()=>{
    if(!$('rtexto').value.trim()){$('rinfo').textContent=window.MangaUI?window.MangaUI('Escribe primero qué pasó.'):'Escribe primero qué pasó.';return null}
    return{title:'Manga Traductor: '+$('rtipo').value,text:$('rtipo').value+'\n\n'+$('rtexto').value.trim()+'\n\nTeléfono y navegador: '+navigator.userAgent};
  };
  rep.onclick=()=>{$('menu').hidden=true;$('rinfo').textContent='';caja.hidden=false};
  $('rno').onclick=()=>caja.hidden=true;
  $('rshare').onclick=async()=>{
    const r=informe();if(!r)return;
    try{
      if(navigator.share){await navigator.share(r);$('rinfo').textContent=window.MangaUI?window.MangaUI('¡Gracias! 💛'):'¡Gracias! 💛'}
      else{await navigator.clipboard.writeText(r.title+'\n'+r.text);$('rinfo').textContent=window.MangaUI?window.MangaUI('Copiado. Pégalo en un mensaje.'):'Copiado. Pégalo en un mensaje.'}
    }catch(e){if(e.name!=='AbortError')$('rinfo').textContent=window.MangaUI?window.MangaUI('No se pudo enviar.'):'No se pudo enviar.'}
  };
  $('rgit').onclick=()=>{
    const r=informe();if(!r)return;
    window.open('https://github.com/C4pcamacho/manga-traductor/issues/new?title='+encodeURIComponent(r.title)+'&body='+encodeURIComponent(r.text),'_blank','noopener');
  };
  const lang=crear('button','','🌐 English');lang.type='button';$('mver').after(lang);
  document.querySelector('#inicio').append(crear('p','firma','Creado por C4pcamacho'));

  const dudas=[];
  const duda=(caja,donde)=>{const q=crear('button','duda','?');q.type='button';q.setAttribute('aria-label','Ayuda');donde.append(q);dudas.push([q,caja])};
  const dq=$('dock');duda($('ayuda'),dq);dq.prepend(dq.lastElementChild);
  const q0=dudas[dudas.length-1][0];
  document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>q0.hidden=!['erase','area'].includes(o.dataset.m)));
  q0.hidden=true;
  document.addEventListener('pointerdown',e=>{
    for(const[q,caja]of dudas){
      if(e.target===q)caja.classList.toggle('ver');
      else if(!caja.contains(e.target))caja.classList.remove('ver');
    }
  });

  const girar=crear('button','asa','↻');girar.type='button';girar.setAttribute('aria-label','Girar texto');girar.hidden=true;document.body.append(girar);
  const dibujar=draw;
  draw=function(v){
    dibujar(v);
    girar.hidden=!(sel&&location.hash==='#manual');
    if(girar.hidden)return;
    const r=c.getBoundingClientRect(),k=r.width/c.width,a=sel.r||0,dx=-((sel.w||0)*k/2+14),dy=-((sel.h||0)*k/2+14);
    girar.style.left=r.left+sel.x*k+dx*Math.cos(a)-dy*Math.sin(a)-17+'px';
    girar.style.top=r.top+sel.y*k+dx*Math.sin(a)+dy*Math.cos(a)-17+'px';
  };
  document.querySelector('main').addEventListener('scroll',()=>{if(sel)draw()});
  addEventListener('hashchange',()=>girar.hidden=true);
  let giro=null;
  const angulo=e=>{const r=c.getBoundingClientRect(),k=r.width/c.width;return Math.atan2(e.clientY-r.top-sel.y*k,e.clientX-r.left-sel.x*k)};
  girar.onpointerdown=e=>{girar.setPointerCapture(e.pointerId);snapshot();giro=angulo(e)-(sel.r||0)};
  girar.onpointermove=e=>{if(giro!==null&&sel){sel.r=angulo(e)-giro;draw()}};
  girar.onpointerup=girar.onpointercancel=()=>giro=null;

  const medida=(w,h)=>{base.width=c.width=w;base.height=c.height=h};
  volver=(de,a)=>{const s=de.pop();if(!s)return;a.push(estado());medida(s.k.width,s.k.height);b.drawImage(s.k,0,0);texts=s.texts;sel=null;fit();draw()};
  const rot=crear('button','','⟳');rot.type='button';rot.setAttribute('aria-label','Girar página');$('zoomcaja').append(rot);
  rot.onclick=()=>{
    if(!c.width)return;
    snapshot();
    const k=hist[hist.length-1].k,H=k.height;
    medida(H,k.width);
    b.save();b.translate(H,0);b.rotate(Math.PI/2);b.drawImage(k,0,0);b.restore();
    texts=texts.map(t=>({...t,x:H-t.y,y:t.x,r:(t.r||0)+Math.PI/2}));sel=null;fit();draw();
  };

  const EN={
    '¿Qué quieres hacer hoy?':'What would you like to do today?','Editar manualmente':'Manual editing',
    'Borra y escribe la traducción tú mismo':'Erase the original and write your translation',
    'Traducción automática':'Automatic translation','Detecta, revisa y traduce regiones en el dispositivo':'Detect, review, and translate regions on your device',
    'Autor de la app':'App creator',    '¿Qué incluye?':'About this app','Guía de inicio':'Getting started guide','Proyecto en GitHub':'GitHub project',
    '🐞 Reportar un problema':'🐞 Report a problem','¿Qué pasó? 🛠️':'What happened? 🛠️',
    'Cuéntalo con tus palabras. No escribas datos personales.':'Describe the issue. Do not include personal information.',
    '😵 Algo no funciona':'😵 Something is not working','🔤 La traducción salió mal':'🔤 Translation is incorrect',
    '👀 Se ve raro':'👀 Something looks wrong','💡 Tengo una idea':'💡 I have an idea',
    '📤 Enviar desde mi teléfono':'📤 Share from my phone','🐙 Publicar en GitHub (pide cuenta)':'🐙 Post to GitHub (account required)',
    'Cancelar':'Cancel','Seguridad':'Security','Cerrar':'Close',
    'Editor manual · Traductor en el teléfono · Código abierto GPL-3.0':'Manual editor · On-device translator · Open source GPL-3.0',
    'Creado por C4pcamacho':'Created by C4pcamacho','¡Bienvenido!':'Welcome!','Empezar':'Get started',
    'Paso':'Step','de':'of','🌐 English':'🌐 Español','Siguiente':'Next','Anterior':'Back',
    'Saltar guía':'Skip guide','Empezar a editar':'Start editing',
    'GUÍA ANIMADA':'ANIMATED GUIDE',
    '¡Tu primera página, sin miedo!':'Your first page, no worries!',
    'Una guía rápida para importar, editar y guardar tu manga. Tú tienes el control.':'A quick guide to importing, editing, and saving your manga. You are in control.',
    '1. Abre tu página':'1. Open a page',
    'Toca Añadir o la carpeta y elige una imagen JPG, PNG o WEBP. La página se queda en este dispositivo.':'Tap Add or the folder and choose a JPG, PNG, or WEBP image. Your page stays on this device.',
    '2. Edita a mano':'2. Edit manually',
    'Mover coloca textos; Borrar pinta sobre el original; Área rellena una zona; Texto añade una caja nueva.':'Move positions text; Erase paints over the original; Area fills a region; Text adds a new text box.',
    '3. Dale estilo':'3. Style your text',
    'Selecciona una caja para cambiar fuente, tamaño, color, contorno, opacidad, posición o giro. Deshacer y Rehacer te ayudan a corregir.':'Select a text box to change its font, size, color, outline, opacity, position, or rotation. Undo and Redo help you correct mistakes.',
    '4. Guarda tu página':'4. Save your page',
    'Descarga el resultado como PNG o como PDF de una sola página. En traducción automática puedes guardar el capítulo completo en ZIP.':'Download your result as PNG or a single-page PDF. Automatic translation can save a whole chapter as a ZIP.',
    '5. Traduce con revisión':'5. Translate with review',
    'Elige japonés, coreano o inglés. Detectar y revisar muestra candidatos con texto; acepta, rechaza o ajusta antes de traducir.':'Choose Japanese, Korean, or English. Detect and review shows text candidates; accept, reject, or adjust them before translating.',
    'Exportar página a PDF':'Export page as PDF',
    'Exporta la página actual como PDF':'Export the current page as PDF',
    'PDF descargado. La página actual se guardó localmente.':'PDF downloaded. The current page was saved locally.',
    'No se pudo generar el PDF:':'Could not create the PDF:',
    '✍️ Editor manual':'✍️ Manual editor','Borra, rellena áreas y escribe tu traducción.':'Erase, fill areas, and add your translation.',
    '🎨 Estilos':'🎨 Styling','Fuentes, colores, contorno y gestos con los dedos.':'Fonts, colors, outlines, and touch gestures.',
    '⚡ Traducir globo':'⚡ Translate speech bubbles',
    'Traducción en el dispositivo. Los modelos se cargan automáticamente al traducir.':'On-device translation. Models load automatically when you translate.',
    '📱 CronosJC':'📱 CronosJC','Traduce capítulos en tu teléfono. En desarrollo.':'Translate chapters on your phone. In development.',
    'Guardar':'Save','Añadir':'Add','Mover':'Move',
    'Borrar':'Erase','Área':'Area','Texto':'Text','Traducir':'Translate','Ajustes':'Settings',
    'Idioma del manga':'Manga language','El idioma que está escrito en tus páginas.':'The language written on your pages.',
    'Japonés':'Japanese','Coreano':'Korean','Inglés':'English','Páginas del capítulo':'Chapter pages',
    'PNG, JPEG o WEBP · hasta 30 MB por página':'PNG, JPEG, or WEBP · up to 30 MB per page',
    'Elegir páginas':'Choose pages','Se ordenan por nombre y no salen del dispositivo':'Sorted by filename; images stay on your device',
    'Detectar y revisar':'Detect and review','Progreso del capítulo':'Chapter progress',
    'Idioma de origen':'Source language','La traducción final se compone en español':'Final text is composed in Spanish',
    'Elige el idioma y tus páginas para comenzar.':'Choose a language and pages to begin.',
    'La primera traducción puede tardar; después los recursos se reutilizan en este dispositivo.':'The first translation may take a while; resources are cached on this device for later use.',
    'Elige el idioma y las páginas. Revisa cada región detectada antes de traducirla.':'Choose a language and pages. Review each detected region before translating.',
    'MOTOR LOCAL · REVISIÓN ANTES DE LIMPIAR':'ON-DEVICE ENGINE · REVIEW BEFORE CLEANUP',
    'REVISIÓN GUIADA':'GUIDED REVIEW','Página del capítulo':'Chapter page',
    'El OCR solo muestra zonas donde reconoce texto. Revisa antes de traducir.':'OCR only shows areas where text is recognized. Review them before translating.',
    'Aceptar':'Accept','Rechazar':'Reject','Traducir regiones aceptadas':'Translate accepted regions',
    'Continuar sin traducir esta página':'Continue without translating this page',
    'Descargar última página PNG':'Download latest page as PNG','Descargar capítulo ZIP':'Download chapter ZIP',
    'Revisar última página':'Review latest page','✎ Revisar última página':'✎ Review latest page','‹ Volver al inicio':'‹ Back to home',
    'Escribe la traducción…':'Write the translation…','Herramientas':'Tools','Cerrar herramientas':'Close tools',
    'Deshacer':'Undo','Rehacer':'Redo','Duplicar':'Duplicate','⧉ Duplicar':'⧉ Duplicate',
    'Borrar texto':'Delete text','🗑 Borrar texto':'🗑 Delete text',
    'Activar contorno':'Enable outline','Contorno':'Outline','Texto':'Text','Fuente':'Font',
    'Tamaño':'Size','Grosor':'Width','Opacidad':'Opacity','Negrita':'Bold','Sombra':'Shadow',
    '⌨ Teclado':'⌨ Keyboard','A Estilo':'A Style','T Fuente':'T Font',
    '← Izquierda':'← Left','⇤ Izquierda':'⇤ Left','↔ Centrar':'↔ Center','⇥ Derecha':'⇥ Right',
    'Cambiar tamaño':'Resize text','Girar texto':'Rotate text','Girar página':'Rotate page',
    'Listo':'Done','Auto':'Auto','Ayuda':'Help','Color':'Color','Color del texto':'Text color','Claridad':'Brightness','Tono':'Hue',
    '¡COLOR!':'COLOR',
    'Fondo':'Background','Elegir imagen':'Choose image','🖼 Elegir imagen':'🖼 Choose image','Oscurecer':'Dim background',
    'Quitar imagen':'Remove image','Animaciones':'Animations','Fondo en movimiento':'Animated background',
    'Actualización':'Updates','Buscar actualización':'Check for updates','🔄 Buscar actualización':'🔄 Check for updates',
    '⬇ Descargar':'⬇ Download',
    'Opciones':'Options','Versión instalada: ':'Installed version: ',
    '⚙️ Opciones':'⚙️ Options','Abrir menú':'Open menu','Abrir página':'Open page',
    'El navegador no pudo decodificar ':'The browser could not decode ',
    'Espera, sigo con el anterior…':'Please wait; the previous operation is still running…',
    'Estás en la versión web: se actualiza sola.':'You are using the web version; it updates automatically.',
    'Buscando…':'Checking…','todavía no hay versiones publicadas':'no releases have been published yet',
    'GitHub no respondió, prueba más tarde':'GitHub did not respond; try again later',
    'Hay una versión nueva: ':'A new version is available: ','Última app para Android: ':'Latest Android app: ',
    'Ya tienes la última versión (':'You already have the latest version (',
    'No se pudo comprobar:':'Could not check for updates:','No se pudo usar esa imagen.':'Could not use that image.',
    'Escribe primero qué pasó.':'Describe the issue first.','¡Gracias! 💛':'Thank you! 💛',
    'Copiado. Pégalo en un mensaje.':'Copied. Paste it into a message.','No se pudo enviar.':'Could not share the report.',
    'Ejemplo: toqué Guardar y no pasó nada':'Example: I tapped Save but nothing happened',
    'Marca un recuadro sobre el texto de un globo.':'Select a box around the text in a bubble.',
    'Revisar traducción':'Review translation',
    'La imagen no cambiará hasta que pulses Aplicar. Nada se sube al servidor.':'The image will not change until you tap Apply. Nothing is uploaded.',
    'Texto reconocido':'Recognized text','Traducción':'Translation',
    'Aplicar a la imagen':'Apply to image',
    'Descarga una copia local; no se sube al servidor':'Downloads a local copy; nothing is uploaded to the server',
    'No se aplicaron cambios.':'No changes were applied.',
    'Preparando el traductor…':'Preparing translator…',
    'Traduciendo texto…':'Translating text…',
    'Traducción lista.':'Translation ready.',
    'Regiones de texto reconocidas; toca una caja para seleccionarla, arrastra para moverla':'Recognized text regions; tap a box to select it, drag to move it',
    'Marca un recuadro más grande sobre el texto.':'Select a larger region around the text.',
    'Primero añade una página.':'Add a page first.','Primero abre una página.':'Open a page first.',
    'Usa una imagen JPG, PNG o WEBP.':'Use a JPG, PNG, or WEBP image.',
    'La imagen pesa más de 30 MB.':'The image is larger than 30 MB.',
    'No se pudo generar la imagen.':'Could not generate the image.',
    'No se pudo descargar la imagen.':'Could not download the image.',
    'Marca un recuadro más grande':'Select a larger region',
    'La traducción está vacía; no se modificó la página.':'The translation is empty; the page was not changed.',
    'La traducción no cabe dentro de esta región. Amplía la caja o corrige el texto antes de aplicarla.':'The translation does not fit this region. Enlarge the box or edit the text before applying it.',
    'Traducir capítulo':'Translate chapter','Configuración de traducción':'Translation settings',
    'Cancelando…':'Canceling…','Operación cancelada. Puedes volver a intentarlo.':'Operation canceled. You can try again.',
    'Operación cancelada. Las páginas ya exportadas se conservaron.':'Operation canceled. Pages already processed are still available.',
    'Deteniendo después de la operación en curso…':'Stopping after the current operation…',
    'Página cambiada':'The page changed','Elige primero una imagen válida.':'Choose a valid image first.',
    'No hay páginas compatibles. Elige PNG, JPEG o WEBP de hasta 30 MB.':'No supported pages. Choose PNG, JPEG, or WEBP files up to 30 MB.',
    'Descargando traductor…':'Loading translation model…','Leyendo el texto…':'Recognizing text…',
    'Verificando regiones con OCR…':'Verifying regions with OCR…',
    'No se pudo verificar el texto con OCR:':'Could not verify text with OCR:',
    'Traduciendo…':'Translating…','La traducción falló':'Translation failed',
    'La región queda fuera de la página.':'The region is outside the page.',
    'No se pudo abrir ':'Could not open ','Usa JPG, PNG o WEBP.':'Use JPG, PNG, or WEBP.',
    'No se pudo descargar el ZIP:':'Could not download the ZIP:',
    'No se pudo descargar el PNG:':'Could not download the PNG:',
    'Preparando el ZIP con todas las páginas…':'Preparing a ZIP with all pages…',
    'ZIP descargado con ':'Downloaded ZIP with ',' página(s).':' page(s).',
    'PNG de la última página descargado.':'Latest page PNG downloaded.',
    'No se pudo procesar la página:':'Could not process the page:',
    'OCR no proporcionó cajas seguras para limpiar el texto. Usa el borrador manual y vuelve a traducir.':'OCR did not provide safe text boxes. Use the manual eraser, then try again.',
    'no se pudo crear una máscara segura; limpia esta región manualmente':'Could not create a safe mask; erase this region manually.',
    'no se pudo limpiar esta región; usa el borrador manual':'Could not clean this region; use the manual eraser.',
    'la región queda fuera de la página':'The region is outside the page.',
    'la página supera el límite seguro de 40 megapíxeles':'the page exceeds the safe 40-megapixel limit',
    'la página cambió durante la carga':'the page changed during loading',
    'operación cancelada o página cambiada':'operation canceled or the page changed',
    'marca un recuadro más grande':'Select a larger region',
    'no pude leer texto, ajusta el recuadro':'Could not read text; adjust the region.',
    'No pude leer texto, ajusta el recuadro':'Could not read text; adjust the region.',
    'OCR no devolvió texto':'OCR returned no text.','el traductor no devolvió texto':'The translator returned no text.',
    'sin conexión':'no connection','operación cancelada':'operation canceled','cambiaste de página':'the page changed'
  };
  let ingles=false;
  try{ingles=localStorage.getItem('idioma')==='en'}catch(e){}
  const traducirUI=texto=>{
    if(!ingles||typeof texto!=='string')return texto;
    if(EN[texto])return EN[texto];
    let m;
    if((m=texto.match(/^Paso (\d+) de (\d+)$/)))return`Step ${m[1]} of ${m[2]}`;
    if((m=texto.match(/^Paso (\d+)$/)))return`Step ${m[1]}`;
    if((m=texto.match(/^Página (\d+) de (\d+)$/)))return`Page ${m[1]} of ${m[2]}`;
    if((m=texto.match(/^Página (\d+)\/(\d+) · detectando regiones…$/)))return`Page ${m[1]}/${m[2]} · detecting regions…`;
    if((m=texto.match(/^Página (\d+)\/(\d+) · verificando regiones con OCR…$/)))return`Page ${m[1]}/${m[2]} · verifying regions with OCR…`;
    if((m=texto.match(/^Página (\d+)\/(\d+) · leyendo región (\d+)\/(\d+)…$/)))return`Page ${m[1]}/${m[2]} · checking region ${m[3]}/${m[4]}…`;
    if((m=texto.match(/^Descargando traductor…(?: (\d+)%|)(.*)$/)))return`Downloading translator…${m[1]?' '+m[1]+'%':''}${m[2]}`;
    if((m=texto.match(/^Página (\d+)\/(\d+): revisa las (\d+) regiones con texto legible\.(.*)$/))){
      const aviso=m[4].replace(/ Aviso: OCR no pudo comprobar (\d+) zonas/,' Warning: OCR could not verify $1 areas').replace(/; falló (\d+) detector\(es\)/,'; $1 detector(s) failed');
      return`Page ${m[1]}/${m[2]}: review ${m[3]} regions with recognized text.${aviso}`;
    }
    if((m=texto.match(/^(\d+) regiones · (\d+) aceptadas · (\d+) rechazadas\.(.*)$/)))return`${m[1]} regions · ${m[2]} accepted · ${m[3]} rejected.${m[4]?' Drag a box to move it; use its round handle to resize it.':''}`;
    if((m=texto.match(/^Página (\d+)\/(\d+) · región (\d+)\/(\d+) · traducidas (\d+)$/)))return`Page ${m[1]}/${m[2]} · region ${m[3]}/${m[4]} · translated ${m[5]}`;
    if((m=texto.match(/^Página (\d+)\/(\d+): (\d+)\/(\d+) regiones traducidas\.$/)))return`Page ${m[1]}/${m[2]}: translated ${m[3]}/${m[4]} region(s).`;
    if((m=texto.match(/^Capítulo completado: (\d+) de (\d+) páginas listas para exportar\.$/)))return`Chapter complete: ${m[1]} of ${m[2]} pages are ready to export.`;
    if((m=texto.match(/^Proceso finalizado: (\d+) de (\d+) páginas están listas\.$/)))return`Process finished: ${m[1]} of ${m[2]} pages are ready.`;
    if((m=texto.match(/^Página (\d+)\/(\d+): no se detectó texto legible; se conserva sin cambios\.(.*)$/)))return`Page ${m[1]}/${m[2]}: no readable text was found; the page is kept unchanged.${m[3]}`;
    if((m=texto.match(/^Descargando traductor… (\d+)%$/)))return`Loading translation model… ${m[1]}%`;
    if(texto.startsWith('Falló la detección: '))return`Detection failed: ${traducirUI(texto.slice('Falló la detección: '.length))}`;
    if(texto.startsWith('No se pudo procesar la página: '))return`Could not process the page: ${traducirUI(texto.slice(31))}`;
    if(texto.startsWith('No se pudo: '))return`Translation failed: ${traducirUI(texto.slice(12))}`;
    if(texto.startsWith('El navegador no pudo decodificar '))return`The browser could not decode ${texto.slice('El navegador no pudo decodificar '.length)}. Check that the file is not damaged and is really JPG, PNG, or WEBP.`;
    if(texto.startsWith('No se pudo abrir '))return`Could not open ${texto.slice('No se pudo abrir '.length)}`;
    if(texto.startsWith('Preparando OCR y modelos de traducción…'))return'Translator resources are loading automatically…';
    if(texto.startsWith('No se pudo descargar el ZIP: '))return`Could not download the ZIP: ${traducirUI(texto.slice('No se pudo descargar el ZIP: '.length))}`;
    if(texto.startsWith('No se pudo descargar el PNG: '))return`Could not download the PNG: ${traducirUI(texto.slice('No se pudo descargar el PNG: '.length))}`;
    if(texto.startsWith('ZIP descargado con '))return`Downloaded ZIP with ${texto.slice(19)}`;
    if(texto.startsWith('No se pudo preparar: '))return`Could not load translation resources: ${traducirUI(texto.slice('No se pudo preparar: '.length))}`;
    if(texto.startsWith('No se pudo comprobar: '))return`Could not check for updates: ${traducirUI(texto.slice('No se pudo comprobar: '.length))}`;
    if(texto.startsWith('Leí: '))return`Read: ${texto.slice(5)}`;
    if((m=texto.match(/^(\d+) página\(s\) listas\. Se conservará cada página en la exportación\.$/)))return`${m[1]} page(s) ready. Each page will be included in the export.`;
    if(texto.startsWith('La traducción falló'))return texto.replace('La traducción falló','Translation failed');
    return texto;
  };
  window.MangaUI=traducirUI;
  window.aplicarIdioma=(root=document.body)=>{
    if(!ingles||!root)return;
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;
    while((n=walker.nextNode())){
      if(n.parentElement?.closest('script,style,textarea'))continue;
      const t=n.data.trim(),en=traducirUI(t);
      if(t&&en!==t)n.data=n.data.replace(t,en);
    }
    for(const el of root.querySelectorAll?.('[aria-label],[placeholder],[title]')||[]){
      for(const attr of ['aria-label','placeholder','title']){
        const value=el.getAttribute(attr);
        if(value){const en=traducirUI(value);if(en!==value)el.setAttribute(attr,en)}
      }
    }
  };
  window.alternarIdioma=()=>{try{localStorage.setItem('idioma',ingles?'es':'en')}catch(e){}location.reload()};
  lang.onclick=window.alternarIdioma;
  if(ingles){
    lang.textContent='🌐 Español';document.documentElement.lang='en';
    window.aplicarIdioma(document.body);
  }
  letras(document.querySelector('#auto h2'));
  letras(document.querySelector('#auto>a[href="#inicio"]'));
})();
