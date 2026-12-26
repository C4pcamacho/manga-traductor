(()=>{
  let paginas=[],hechas=[],ocupado=false,cancelado=false,revisionSesion=0;
  let regiones=[],seleccionada=-1,paginaRevision=-1,revisionPaginaCarga=0;
  const estado=t=>$('ainfo').textContent=t;
  const barra=p=>{$('abarra').hidden=false;$('arelleno').style.width=p+'%';$('apct').textContent=Math.floor(p)+'%'};
  const botones=()=>{$('atraducir').disabled=ocupado||!paginas.length;$('apreparar').disabled=ocupado;$('atraducir').classList.toggle('encendido',!$('atraducir').disabled)};

  $('apreparar').onclick=async()=>{
    ocupado=true;cancelado=false;botones();$('tidioma').value=$('cidioma').value;window.alProgreso=estado;
    try{
      if(navigator.storage?.persist)await navigator.storage.persist();
      await CJ.preparar($('cidioma').value,barra);
      estado('Traductor preparado y guardado en el navegador.');
    }catch(e){estado('No se pudo preparar: '+(e.message||e))}
    finally{window.alProgreso=null;ocupado=false;botones()}
  };

  $('afile').onchange=async e=>{
    const elegidos=[...e.target.files],copias=[];
    estado('Leyendo tus páginas…');
    for(const f of elegidos){
      try{
        if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>30e6)continue;
        const datos=await f.arrayBuffer();
        if(datos.byteLength)copias.push(new File([datos],f.name,{type:f.type}));
      }catch{}
    }
    e.target.value='';
    paginas=copias.sort((x,y)=>x.name.localeCompare(y.name,undefined,{numeric:true}));
    revisionSesion++;
    $('abajar').hidden=$('arevisar').hidden=true;
    $('arevision').hidden=true;
    estado(paginas.length?`${paginas.length} página(s) listas. Revisa las regiones antes de traducir.`:'No pude leer esas imágenes. Elígelas desde la galería o Descargas.');
    botones();
  };

  async function abrirPagina(f){
    const revision=++revisionPaginaCarga;
    const url=URL.createObjectURL(f);
    try{
      const img=new Image();
      await new Promise((ok,mal)=>{
        img.onload=ok;
        img.onerror=()=>mal(new Error('no se pudo abrir '+f.name+'. Usa JPG, PNG o WEBP.'));
        img.src=url;
      });
      if(revision!==revisionPaginaCarga)throw new Error('La página cambió durante la carga.');
      if(img.width*img.height>40e6)throw new Error('una página es demasiado grande');
      base.width=c.width=img.width;base.height=c.height=img.height;
      b.drawImage(img,0,0);
      texts=[];hist=[];rehacer=[];sel=null;zoom=1;
      name=f.name.replace(/\.\w+$/,'');
      revisionPagina=revision;
      $('vacio').hidden=true;
      draw();
      fit();
      return revision;
    }finally{URL.revokeObjectURL(url)}
  }

  function dibujarRevision(){
    const lienzo=$('arevisioncanvas'),g=lienzo.getContext('2d');
    lienzo.width=c.width;lienzo.height=c.height;
    g.drawImage(c,0,0);
    regiones.forEach((r,i)=>{
      g.save();
      g.fillStyle=r.accepted?(i===seleccionada?'#57e6ff55':'#57e6ff22'):(i===seleccionada?'#ff4d5a55':'#ff4d5a22');
      g.strokeStyle=r.accepted?(i===seleccionada?'#57e6ff':'#2ee59d'):(i===seleccionada?'#ffd23f':'#ff4d5a');
      g.lineWidth=2*Math.max(1,c.width/500);
      g.fillRect(r.x,r.y,r.w,r.h);g.strokeRect(r.x,r.y,r.w,r.h);
      g.fillStyle='#090b16';g.fillRect(r.x,r.y,22,18);
      g.fillStyle=r.accepted?'#2ee59d':'#ff4d5a';
      g.font=`800 ${Math.max(11,c.width/80)}px Nunito,sans-serif`;
      g.fillText(String(i+1),r.x+5,r.y+14);
      g.restore();
    });
  }

  function actualizarRevision(){
    const aceptadas=regiones.filter(r=>r.accepted).length;
    $('arevisioninfo').textContent=`${regiones.length} región(es): ${aceptadas} aceptada(s). Toca una caja para moverla o redimensionarla por la esquina inferior derecha.`;
    dibujarRevision();
  }

  let arrastreRevision=null;
  function posicionRevision(e){
    const rect=$('arevisioncanvas').getBoundingClientRect();
    return{x:(e.clientX-rect.left)*c.width/rect.width,y:(e.clientY-rect.top)*c.height/rect.height};
  }
  $('arevisioncanvas').onpointerdown=e=>{
    const p=posicionRevision(e);
    for(let i=regiones.length-1;i>=0;i--){
      const r=regiones[i];
      if(p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h){
        seleccionada=i;
        const resize=p.x>=r.x+r.w-24&&p.y>=r.y+r.h-24;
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
    arrastreRevision.x=p.x;arrastreRevision.y=p.y;dibujarRevision();
  };
  $('arevisioncanvas').onpointerup=()=>arrastreRevision=null;
  $('arevisioncanvas').onpointercancel=()=>arrastreRevision=null;
  $('aseleccionada').onclick=()=>{if(seleccionada>=0){regiones[seleccionada].accepted=true;actualizarRevision()}};
  $('arechazar').onclick=()=>{if(seleccionada>=0){regiones[seleccionada].accepted=false;actualizarRevision()}};
  $('aacancelar').onclick=()=>{
    cancelado=true;revisionSesion++;MangaEngine.cancel();
    ocupado=false;botones();$('aacancelar').hidden=true;$('arevision').hidden=true;
    estado('Operación cancelada.');
  };

  async function revisarPagina(n){
    if(cancelado||revisionSesion===0)return;
    ocupado=true;botones();hechas=[];
    const sesion=revisionSesion;
    try{
      if(n>=paginas.length){
        estado(hechas.length?'Traducción completada. Descarga el capítulo.':'No se procesó ninguna página.');
        $('abajar').hidden=!hechas.length;
        $('arevision').hidden=true;$('aacancelar').hidden=true;
        ocupado=false;botones();return;
      }
      paginaRevision=n;
      estado(`Detectando página ${n+1} de ${paginas.length}…`);
      barra(n/paginas.length*100);
      await abrirPagina(paginas[n]);
      if(sesion!==revisionSesion||cancelado)return;
      const deteccion=await MangaEngine.detect(c,{detectors:['clasico']});
      if(sesion!==revisionSesion||cancelado)return;
      regiones=deteccion.regions.map(r=>({...r,accepted:r.confidence>=.38}));
      seleccionada=regiones.length?0:-1;
      if(!regiones.length){
        estado(`No encontré regiones en la página ${n+1}. Puedes abrir el editor manual para corregir.`);
        if(n+1<paginas.length){await revisarPagina(n+1);return}
        ocupado=false;botones();return;
      }
      $('arevision').hidden=false;$('aacancelar').hidden=false;
      actualizarRevision();
      estado(`Página ${n+1}: acepta, rechaza, mueve o redimensiona las regiones y continúa.`);
    }catch(e){
      estado('Falló la detección: '+(e.message||e));
      $('arevision').hidden=true;
    }
  }

  async function procesarRevision(){
    if(paginaRevision<0||paginaRevision>=paginas.length||cancelado)return;
    const sesion=revisionSesion,n=paginaRevision;
    const aceptadas=regiones.filter(r=>r.accepted);
    ocupado=true;botones();$('arevision').hidden=true;$('aacancelar').hidden=false;
    let procesadas=0;
    try{
      for(let i=0;i<aceptadas.length;i++){
        if(cancelado||sesion!==revisionSesion)return;
        estado(`Página ${n+1}: traduciendo región ${i+1} de ${aceptadas.length}`);
        barra((n+(i+1)/Math.max(1,aceptadas.length))/paginas.length*100);
        if(await traducirZona({x:aceptadas[i].x,y:aceptadas[i].y,w:aceptadas[i].w,h:aceptadas[i].h}))procesadas++;
      }
      if(cancelado||sesion!==revisionSesion)return;
      draw(false);
      const png=await new Promise(ok=>c.toBlob(ok,'image/png'));
      if(!png)throw new Error('no se pudo generar el PNG de una página');
      const imagen=new Uint8Array(await png.arrayBuffer());
      hechas.push(imagen);
      draw();
      await revisarPagina(n+1);
    }catch(e){
      estado('Falló el procesamiento: '+(e.message||e));
      ocupado=false;botones();
    }
  }

  $('arevisionaplicar').onclick=procesarRevision;
  $('atraducir').onclick=()=>{
    if(!paginas.length||ocupado)return;
    cancelado=false;revisionSesion++;hechas=[];paginaRevision=-1;
    revisarPagina(0);
  };

  function zip(archivos){
    const tabla=[...Array(256)].map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
    const crc=d=>{let r=~0;for(const v of d)r=tabla[(r^v)&255]^(r>>>8);return ~r>>>0};
    const num=(v,l)=>Array.from({length:l},(_,i)=>(v>>>(8*i))&255);
    const partes=[],indice=[];let pos=0;
    for(const [nombre,d] of archivos){
      const n=new TextEncoder().encode(nombre);
      const comun=[...num(20,2),...num(0,8),...num(crc(d),4),...num(d.length,4),...num(d.length,4),...num(n.length,2),...num(0,2)];
      partes.push(new Uint8Array([...num(0x04034b50,4),...comun]),n,d);
      indice.push(new Uint8Array([...num(0x02014b50,4),...num(20,2),...comun,...num(0,10),...num(pos,4)]),n);
      pos+=30+n.length+d.length;
    }
    const tam=indice.reduce((s,v)=>s+v.length,0),t=archivos.length;
    return new Blob([...partes,...indice,new Uint8Array([...num(0x06054b50,4),...num(0,4),...num(t,2),...num(t,2),...num(tam,4),...num(pos,4),...num(0,2)])],{type:'application/zip'});
  }
  $('abajar').onclick=()=>{
    try{
      const blob=zip(hechas.map((d,i)=>[String(i+1).padStart(3,'0')+'.png',d]));
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='capitulo-traducido.zip';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(e){estado('No se pudo descargar el ZIP: '+(e.message||e))}
  };
  $('arevisar').onclick=()=>location.hash='manual';
  botones();
})();
