(()=>{
  let paginas=[],hechas=[],ocupado=false,cancelado=false,revisionSesion=0;
  let regiones=[],seleccionada=-1,paginaRevision=-1,revisionPaginaCarga=0;
  const ui=t=>window.MangaUI?window.MangaUI(t):t;
  const estado=t=>{$('ainfo').textContent=ui(t)};
  const barra=p=>{
    const valor=Math.max(0,Math.min(100,p));
    $('abarra').hidden=false;$('arelleno').style.width=valor+'%';
    $('apct').textContent=Math.floor(valor)+'%';
    $('abarra').setAttribute('aria-valuenow',String(Math.floor(valor)));
  };
  const botones=()=>{
    $('atraducir').disabled=ocupado||!paginas.length;
    $('afile').disabled=ocupado;
    $('atraducir').classList.toggle('encendido',!$('atraducir').disabled);
  };
  const comprobarSesion=sesion=>{if(cancelado||sesion!==revisionSesion)throw new Error('operación cancelada')};
  const progresoOperacion=(texto,p)=>{
    estado(texto);
    if(Number.isFinite(p))barra(p);
  };

  $('afile').onchange=e=>{
    const elegidos=[...e.target.files];
    paginas=elegidos.filter(f=>['image/png','image/jpeg','image/webp'].includes(f.type)&&f.size<=30e6)
      .sort((x,y)=>x.name.localeCompare(y.name,undefined,{numeric:true}));
    e.target.value='';
    revisionSesion++;cancelado=false;hechas=[];regiones=[];paginaRevision=-1;
    $('abajar').hidden=true;$('apng').hidden=true;$('arevisar').hidden=true;
    $('arevision').hidden=true;$('aacancelar').hidden=true;
    barra(0);
    estado(paginas.length
      ?`${paginas.length} página(s) listas. Se conservará cada página en la exportación.`
      :'No hay páginas compatibles. Elige PNG, JPEG o WEBP de hasta 30 MB.');
    botones();
  };

  async function abrirPagina(f,sesion){
    const revision=++revisionPaginaCarga;
    let img=null,url=null;
    try{
      if(typeof createImageBitmap==='function'){
        try{img=await createImageBitmap(f)}catch{}
      }
      if(!img){
        url=URL.createObjectURL(f);
        img=new Image();
        await new Promise((ok,mal)=>{
          img.onload=ok;
          img.onerror=()=>mal(new Error('El navegador no pudo decodificar '+f.name+'. Comprueba que el archivo no esté dañado y que su contenido sea JPG, PNG o WEBP.'));
          img.src=url;
        });
      }
      comprobarSesion(sesion);
      if(revision!==revisionPaginaCarga)throw new Error('la página cambió durante la carga');
      if(!img.width||!img.height||img.width*img.height>40e6)throw new Error('la página supera el límite seguro de 40 megapíxeles');
      base.width=c.width=img.width;base.height=c.height=img.height;
      b.drawImage(img,0,0);
      texts=[];hist=[];rehacer=[];sel=null;zoom=1;
      name=f.name.replace(/\.\w+$/,'');
      revisionPagina=revision;
      $('vacio').hidden=true;
      draw();fit();
      return revision;
    }finally{
      if(typeof img?.close==='function')img.close();
      if(url)URL.revokeObjectURL(url);
    }
  }

  function dibujarRevision(){
    const lienzo=$('arevisioncanvas'),g=lienzo.getContext('2d');
    if(lienzo.width!==c.width||lienzo.height!==c.height){lienzo.width=c.width;lienzo.height=c.height}
    g.drawImage(c,0,0);
    regiones.forEach((r,i)=>{
      g.save();
      g.fillStyle=r.accepted?(i===seleccionada?'#57e6ff55':'#57e6ff22'):(i===seleccionada?'#ff4d5a55':'#ff4d5a22');
      g.strokeStyle=r.accepted?(i===seleccionada?'#57e6ff':'#2ee59d'):(i===seleccionada?'#ffd23f':'#ff4d5a');
      g.lineWidth=2*Math.max(1,c.width/500);
      g.fillRect(r.x,r.y,r.w,r.h);g.strokeRect(r.x,r.y,r.w,r.h);
      const badge=Math.max(22,c.width/45);
      g.fillStyle='#090b16';g.fillRect(r.x,r.y,badge,badge*.78);
      g.fillStyle=r.accepted?'#2ee59d':'#ff4d5a';
      g.font=`800 ${Math.max(12,c.width/80)}px Nunito,sans-serif`;
      g.fillText(String(i+1),r.x+badge*.2,r.y+badge*.6);
      g.fillStyle=r.accepted?'#2ee59d':'#ff4d5a';
      g.beginPath();g.arc(r.x+r.w,r.y+r.h,Math.max(7,c.width/100),0,Math.PI*2);g.fill();
      g.restore();
    });
  }

  function actualizarRevision(){
    const aceptadas=regiones.filter(r=>r.accepted).length;
    $('arevisioninfo').textContent=ui(`${regiones.length} regiones · ${aceptadas} aceptadas · ${regiones.length-aceptadas} rechazadas. Arrastra una caja para moverla; usa su tirador redondo para cambiar el tamaño.`);
    $('arevisiontitulo').textContent=ui(`Página ${paginaRevision+1} de ${paginas.length}`);
    $('arevisionaplicar').textContent=ui(aceptadas?'Traducir regiones aceptadas':'Continuar sin traducir esta página');
    dibujarRevision();
  }

  let arrastreRevision=null;
  function posicionRevision(e){
    const rect=$('arevisioncanvas').getBoundingClientRect();
    const scale=Math.min(rect.width/c.width,rect.height/c.height);
    const dw=c.width*scale,dh=c.height*scale;
    return{x:(e.clientX-rect.left-(rect.width-dw)/2)/scale,y:(e.clientY-rect.top-(rect.height-dh)/2)/scale};
  }
  $('arevisioncanvas').onpointerdown=e=>{
    const p=posicionRevision(e);
    for(let i=regiones.length-1;i>=0;i--){
      const r=regiones[i];
      if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){
        seleccionada=i;
        const handle=Math.max(20,c.width/45);
        const resize=p.x>=r.x+r.w-handle&&p.y>=r.y+r.h-handle;
        arrastreRevision={i,x:p.x,y:p.y,resize};
        $('arevisioncanvas').setPointerCapture(e.pointerId);
        actualizarRevision();return;
      }
    }
    seleccionada=-1;actualizarRevision();
  };
  $('arevisioncanvas').onpointermove=e=>{
    if(!arrastreRevision)return;
    const p=posicionRevision(e),r=regiones[arrastreRevision.i];
    const dx=p.x-arrastreRevision.x,dy=p.y-arrastreRevision.y;
    if(arrastreRevision.resize){
      r.w=Math.max(12,Math.min(c.width-r.x,r.w+dx));
      r.h=Math.max(12,Math.min(c.height-r.y,r.h+dy));
    }else{
      r.x=Math.max(0,Math.min(c.width-r.w,r.x+dx));
      r.y=Math.max(0,Math.min(c.height-r.h,r.y+dy));
    }
    delete r.text;delete r.words;delete r.language;
    arrastreRevision.x=p.x;arrastreRevision.y=p.y;dibujarRevision();
  };
  $('arevisioncanvas').onpointerup=()=>arrastreRevision=null;
  $('arevisioncanvas').onpointercancel=()=>arrastreRevision=null;
  $('aseleccionada').onclick=()=>{if(seleccionada>=0){regiones[seleccionada].accepted=true;actualizarRevision()}};
  $('arechazar').onclick=()=>{if(seleccionada>=0){regiones[seleccionada].accepted=false;actualizarRevision()}};

  $('aacancelar').onclick=()=>{
    cancelado=true;revisionSesion++;MangaEngine.cancel();
    let finOCR,errorOCR;
    try{finOCR=window.cancelarMangaOCR?.()}catch(e){errorOCR=e}
    try{window.cancelarMangaTraduccion?.()}catch(e){errorOCR??=e}
    window.alProgreso=null;
    $('arevision').hidden=true;
    if(ocupado){
      $('aacancelar').disabled=true;$('aacancelar').textContent=ui('Cancelando…');
      estado('Deteniendo después de la operación en curso…');
    }else{
      $('aacancelar').hidden=true;$('aacancelar').disabled=false;$('aacancelar').textContent=ui('Cancelar');
      estado('Operación cancelada. Puedes iniciar de nuevo.');
    }
    if(errorOCR)estado('No se pudo detener el OCR: '+(errorOCR.message||errorOCR));
    finOCR?.catch?.(e=>estado('No se pudo detener el OCR: '+(e.message||e)));
  };

  function descargar(blob,nombre){
    let url,timer;
    try{
      url=URL.createObjectURL(blob);
      const a=document.createElement('a');a.href=url;a.download=nombre;a.click();
      timer=setTimeout(()=>URL.revokeObjectURL(url),60_000);
    }catch(e){
      if(timer)clearTimeout(timer);
      if(url)URL.revokeObjectURL(url);
      throw e;
    }
  }

  function imagenActual(){
    return new Promise((resolve,reject)=>c.toBlob(blob=>{
      if(blob)resolve(blob);else reject(new Error('no se pudo generar la imagen PNG'));
    },'image/png'));
  }

  async function detectarPagina(n,sesion){
    ocupado=true;botones();$('aacancelar').hidden=false;$('aacancelar').disabled=false;$('aacancelar').textContent=ui('Cancelar');
    try{
      if(n>=paginas.length){
        ocupado=false;botones();$('aacancelar').hidden=true;$('arevision').hidden=true;
        $('abajar').hidden=!hechas.length;$('apng').hidden=!hechas.length;
        estado(hechas.length===paginas.length
          ?`Capítulo completado: ${hechas.length} de ${paginas.length} páginas listas para exportar.`
          :`Proceso finalizado: ${hechas.length} de ${paginas.length} páginas están listas.`);
        barra(100);return;
      }
      paginaRevision=n;
      progresoOperacion(`Página ${n+1}/${paginas.length} · detectando regiones…`,n/paginas.length*100);
      await abrirPagina(paginas[n],sesion);
      comprobarSesion(sesion);
      const resultado=await MangaEngine.detect(c,{detectors:['clasico']});
      comprobarSesion(sesion);
      if(typeof window.extraerTextoOCR!=='function')throw new Error('El reconocedor OCR no está disponible.');
      progresoOperacion('Verificando regiones con OCR…',n/paginas.length*100);
      window.alProgreso=texto=>estado(`Página ${n+1}/${paginas.length} · ${texto}`);
      const verificacion=await MangaEngine.confirmTextRegions(
        resultado.regions,
        async(region,i,total)=>{
          comprobarSesion(sesion);
          estado(`Página ${n+1}/${paginas.length} · leyendo región ${i}/${total}…`);
          barra((n+i/Math.max(1,total))/paginas.length*100);
          const ocr=await window.extraerTextoOCR(region);
          comprobarSesion(sesion);
          return ocr;
        },
        $('cidioma').value,
        c.width,
        c.height
      );
      comprobarSesion(sesion);
      window.alProgreso=null;
      regiones=verificacion.regions.map(r=>({...r,accepted:true}));
      seleccionada=regiones.length?0:-1;
      const errores=resultado.errors?.length?` Detector: ${resultado.errors.map(e=>e.error).join('; ')}.`:'';
      if(!regiones.length){
        if(resultado.errors?.length)throw new Error('Falló el detector: '+resultado.errors.map(e=>e.error).join('; '));
        if(verificacion.errors.length)throw new Error('No se pudo verificar el texto con OCR: '+verificacion.errors[0].error);
        const original=await imagenActual();
        comprobarSesion(sesion);
        hechas.push({name:paginas[n].name,blob:original});
        progresoOperacion(`Página ${n+1}/${paginas.length}: no se detectó texto legible; se conserva sin cambios.${errores}`,(n+1)/paginas.length*100);
        ocupado=false;botones();
        await detectarPagina(n+1,sesion);return;
      }
      ocupado=false;botones();$('aacancelar').hidden=true;
      $('arevision').hidden=false;actualizarRevision();
      const avisos=[];
      if(verificacion.errors.length)avisos.push(`OCR no pudo comprobar ${verificacion.errors.length} zonas`);
      if(resultado.errors?.length)avisos.push(`falló ${resultado.errors.length} detector(es)`);
      const sufijo=avisos.length?` Aviso: ${avisos.join('; ')}.`:'';
      estado(`Página ${n+1}/${paginas.length}: revisa las ${regiones.length} regiones con texto legible.${sufijo}`);
    }catch(e){
      if(cancelado||sesion!==revisionSesion){
        estado('Operación cancelada. Puedes volver a intentarlo.');
      }else{
        estado('Falló la detección: '+(e.message||e));
      }
      ocupado=false;botones();$('arevision').hidden=true;$('aacancelar').hidden=true;
    }finally{
      if(sesion===revisionSesion)window.alProgreso=null;
    }
  }

  async function procesarRevision(){
    if(paginaRevision<0||paginaRevision>=paginas.length||cancelado||ocupado)return;
    const sesion=revisionSesion,n=paginaRevision;
    const aceptadas=regiones.filter(r=>r.accepted);
    ocupado=true;botones();$('arevision').hidden=true;$('aacancelar').hidden=false;
    let actualRegion=0;
    window.alProgreso=(texto,porcentaje)=>{
      estado(texto);
      if(Number.isFinite(porcentaje)&&aceptadas.length){
        barra((n+(actualRegion+porcentaje/100)/aceptadas.length)/paginas.length*100);
      }
    };
    let procesadas=0;
    try{
      for(let i=0;i<aceptadas.length;i++){
        actualRegion=i;
        comprobarSesion(sesion);
        progresoOperacion(`Página ${n+1}/${paginas.length} · región ${i+1}/${aceptadas.length} · traducidas ${procesadas}`,(n+(i+1)/Math.max(1,aceptadas.length))/paginas.length*100);
        const zona=aceptadas[i],caja={x:zona.x,y:zona.y,w:zona.w,h:zona.h,automatic:true};
        if(zona.words?.length)caja.ocr={text:zona.text,words:zona.words,language:zona.language};
        if(await traducirZona(caja))procesadas++;
        comprobarSesion(sesion);
      }
      draw(false);
      const blob=await imagenActual();
      comprobarSesion(sesion);
      hechas.push({name:paginas[n].name,blob});
      draw();
    }catch(e){
      if(!cancelado&&sesion===revisionSesion)estado('No se pudo procesar la página: '+(e.message||e));
    }finally{
      window.alProgreso=null;
      ocupado=false;botones();
      $('aacancelar').hidden=true;$('aacancelar').disabled=false;$('aacancelar').textContent=ui('Cancelar');
    }
    if(!cancelado&&sesion===revisionSesion){
      estado(`Página ${n+1}/${paginas.length}: ${procesadas}/${aceptadas.length} regiones traducidas.`);
      await detectarPagina(n+1,sesion);
    }else estado('Operación cancelada. Las páginas ya exportadas se conservaron.');
  }

  $('arevisionaplicar').onclick=procesarRevision;
  $('atraducir').onclick=()=>{
    if(!paginas.length||ocupado)return;
    cancelado=false;revisionSesion++;
    $('tidioma').value=$('cidioma').value;
    hechas=[];regiones=[];paginaRevision=-1;
    $('abajar').hidden=true;$('apng').hidden=true;barra(0);
    detectarPagina(0,revisionSesion);
  };

  $('abajar').onclick=async()=>{
    try{
      estado('Preparando el ZIP con todas las páginas…');
      const archivos=[];
      for(let i=0;i<hechas.length;i++){
        const bytes=new Uint8Array(await hechas[i].blob.arrayBuffer());
        archivos.push([`${String(i+1).padStart(3,'0')}.png`,bytes]);
      }
      descargar(MangaEngine.createZip(archivos),'capitulo-traducido.zip');
      estado(`ZIP descargado con ${archivos.length} página(s).`);
    }catch(e){estado('No se pudo descargar el ZIP: '+(e.message||e))}
  };
  $('apng').onclick=()=>{
    if(!hechas.length)return;
    try{
      const pagina=hechas[hechas.length-1];
      descargar(pagina.blob,pagina.name.replace(/\.[^.]+$/,'-traducida.png'));
      estado('PNG de la última página descargado.');
    }catch(e){estado('No se pudo descargar el PNG: '+(e.message||e))}
  };
  $('arevisar').onclick=()=>location.hash='manual';
  botones();
})();
