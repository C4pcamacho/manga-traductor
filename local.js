(()=>{
  const CDN='https://cdn.jsdelivr.net/npm/';
  const modelos={};
  let lector=null,idiomaLector='',ocupado=false;
  let epochOperacion=0,epochOCR=0;
  const ocrCache=new Map();
  const traduccionesPagina=new Map();
  const ui=t=>window.MangaUI?window.MangaUI(t):t;
  const aviso=t=>{$('tinfo').textContent=ui(t);if(window.alProgreso)alProgreso(t)};
  const cargarScript=src=>new Promise((ok,mal)=>{
    const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();mal(new Error('sin conexión'))};document.head.append(s);
  });
  async function leer(lienzo,idioma){
    const epoch=epochOCR;
    if(!window.Tesseract)await cargarScript(CDN+'tesseract.js@5.1.1/dist/tesseract.min.js');
    if(epoch!==epochOCR)throw new Error('operación cancelada');
    if(idiomaLector!==idioma){
      const anterior=lector;
      lector=null;idiomaLector='';
      if(anterior)await anterior.terminate();
      if(epoch!==epochOCR)throw new Error('operación cancelada');
      const nuevo=await Tesseract.createWorker(idioma);
      if(epoch!==epochOCR){await nuevo.terminate();throw new Error('operación cancelada')}
      lector=nuevo;
      await nuevo.setParameters({tessedit_pageseg_mode:idioma==='jpn_vert'?'5':'6'});
      if(epoch!==epochOCR){if(lector===nuevo)lector=null;await nuevo.terminate();throw new Error('operación cancelada')}
      idiomaLector=idioma;
    }
    const actual=lector;
    const{data}=await actual.recognize(lienzo);
    if(epoch!==epochOCR)throw new Error('operación cancelada');
    if(typeof data?.text!=='string')throw new Error('OCR no devolvió texto');
    return data;
  }
  async function traducir(modelo,texto){
    const claveLexicon=`${name}|${modelo}|${texto.trim()}`;
    if(traduccionesPagina.has(claveLexicon))return traduccionesPagina.get(claveLexicon);
    if(!modelos[modelo]){
      const{pipeline,env}=await import(CDN+'@huggingface/transformers@3.5.1');
      env.useBrowserCache=true;
      modelos[modelo]=await pipeline('translation','Xenova/'+modelo,{dtype:'q8',progress_callback:p=>{if(p.status==='progress')aviso(`Descargando traductor… ${Math.round(p.progress)}%`)}});
    }
    const r=await modelos[modelo](texto);
    const frase=r?.[0]?.translation_text;
    if(typeof frase!=='string'||!frase.trim())throw new Error('el traductor no devolvió texto');
    traduccionesPagina.set(claveLexicon,frase);
    while(traduccionesPagina.size>200)traduccionesPagina.delete(traduccionesPagina.keys().next().value);
    return frase;
  }
  function recorte(r){
    const k=Math.max(1,Math.min(4,900/Math.max(r.w,r.h)));
    const l=document.createElement('canvas');l.width=r.w*k+40;l.height=r.h*k+40;
    const g=l.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,l.width,l.height);
    g.filter='grayscale(1) contrast(1.4)';
    g.drawImage(base,r.x,r.y,r.w,r.h,20,20,r.w*k,r.h*k);
    return l;
  }
  function palabrasOriginales(data,r){
    if(!data?.words)return [];
    const k=Math.max(1,Math.min(4,900/Math.max(r.w,r.h)));
    return data.words.filter(p=>p.text&&p.bbox).map(p=>{
      const box={
        x0:Math.max(r.x,Math.min(r.x+r.w,r.x+(p.bbox.x0-20)/k)),
        y0:Math.max(r.y,Math.min(r.y+r.h,r.y+(p.bbox.y0-20)/k)),
        x1:Math.max(r.x,Math.min(r.x+r.w,r.x+(p.bbox.x1-20)/k)),
        y1:Math.max(r.y,Math.min(r.y+r.h,r.y+(p.bbox.y1-20)/k))
      };
      return {text:p.text,confidence:p.confidence,bbox:box};
    }).filter(p=>p.bbox.x1>p.bbox.x0&&p.bbox.y1>p.bbox.y0);
  }
  function ajustarTexto(frase,ancho,alto){
    const texto=frase.trim().replace(/\s+/g,' ').toUpperCase();
    if(!texto)throw new Error('La traducción está vacía; no se modificó la página.');
    const maximo=Math.max(8,Math.floor(Math.min(56,ancho*.28,alto*.36)));
    for(let s=maximo;s>=8;s--){
      x.font=`bold ${s}px "Comic Neue",sans-serif`;
      const lineas=[];let linea='';
      for(const palabra of texto.split(' ')){
        const piezas=x.measureText(palabra).width<=ancho?[palabra]:[...palabra];
        for(const pieza of piezas){
          const siguiente=linea?linea+(piezas.length===1?' ':'')+pieza:pieza;
          if(linea&&x.measureText(siguiente).width>ancho){lineas.push(linea);linea=pieza}
          else linea=siguiente;
        }
      }
      if(linea)lineas.push(linea);
      const altoLinea=s*1.12;
      if(lineas.every(l=>x.measureText(l).width<=ancho)&&lineas.length*altoLinea<=alto){
        return{lineas,s,altoLinea};
      }
    }
    throw new Error('La traducción no cabe dentro de esta región. Amplía la caja o corrige el texto antes de aplicarla.');
  }
  function escribir(r,frase,palabras){
    if(!window.MangaEngine||!palabras?.length)throw new Error('OCR no proporcionó cajas seguras para limpiar el texto. Usa el borrador manual y vuelve a traducir.');
    const margen=Math.min(10,Math.max(2,Math.round(Math.min(r.w,r.h)*.06)));
    const ajuste=ajustarTexto(frase,r.w-margen*2,r.h-margen*2);
    const cajas=palabras.map(p=>({bbox:p.bbox,text:p.text}));
    const mascara=MangaEngine.textMask(base,r,cajas);
    if(!mascara.data.some(Boolean))throw new Error('no se pudo crear una máscara segura; limpia esta región manualmente');
    snapshot();
    const limpio=MangaEngine.inpaintRegion(base,r,cajas,mascara);
    if(!limpio)throw new Error('no se pudo limpiar esta región; usa el borrador manual');
    const puntos=[
      [r.x+r.w*.5,r.y+Math.min(2,r.h*.1)],
      [r.x+r.w*.5,r.y+r.h-Math.min(3,r.h*.1)],
      [r.x+Math.min(2,r.w*.1),r.y+r.h*.5],
      [r.x+r.w-Math.min(3,r.w*.1),r.y+r.h*.5]
    ].map(([px,py])=>b.getImageData(Math.max(0,Math.min(c.width-1,px|0)),Math.max(0,Math.min(c.height-1,py|0)),1,1).data);
    const rgb=[0,1,2].map(i=>Math.round(puntos.reduce((s,d)=>s+d[i],0)/puntos.length));
    const oscuro=rgb[0]*.3+rgb[1]*.6+rgb[2]*.1<120;
    const t={v:ajuste.lineas.join('\n'),x:r.x+r.w/2,y:r.y+r.h/2,r:0,s:ajuste.s,c:oscuro?'#ffffff':'#000000',f:'Comic Neue',o:null,ow:ajuste.s*.2};
    texts.push(t);draw();
  }
  window.extraerTextoOCR=async caja=>{
    const x0=Math.max(0,Math.round(Math.min(caja.x,caja.x+caja.w))),y0=Math.max(0,Math.round(Math.min(caja.y,caja.y+caja.h)));
    if(x0>=c.width||y0>=c.height)throw new Error('la región queda fuera de la página');
    const r={x:x0,y:y0,w:Math.min(c.width-x0,Math.round(Math.abs(caja.w))),h:Math.min(c.height-y0,Math.round(Math.abs(caja.h)))};
    if(r.w<20||r.h<20)throw new Error('marca un recuadro más grande');
    let idioma=$('tidioma').value;
    if(idioma==='jpn'&&r.h>r.w*1.8)idioma='jpn_vert';
    const clave=`${revisionPagina}|${name}|${r.x}|${r.y}|${r.w}|${r.h}|${idioma}`;
    if(ocrCache.has(clave))return ocrCache.get(clave);
    const lienzo=recorte(r);
    const revision=revisionPagina,epoch=epochOperacion;
    const data=await leer(lienzo,idioma);
    if(revision!==revisionPagina||epoch!==epochOperacion)throw new Error('operación cancelada o página cambiada');
    const texto=data.text.replace(/\s+/g,idioma.startsWith('jpn')?'':' ').trim();
    const palabras=palabrasOriginales(data,r);
    const resultado={text:texto,words:palabras,language:idioma,region:r};
    ocrCache.set(clave,resultado);
    while(ocrCache.size>40)ocrCache.delete(ocrCache.keys().next().value);
    return resultado;
  };
  window.cancelarMangaOCR=()=>{
    epochOperacion++;epochOCR++;
    const anterior=lector;
    lector=null;idiomaLector='';
    return anterior?.terminate();
  };
  window.traducirZona=async caja=>{
    if(ocupado)return aviso('Espera, sigo con el anterior…');
    const x0=Math.max(0,Math.round(Math.min(caja.x,caja.x+caja.w))),y0=Math.max(0,Math.round(Math.min(caja.y,caja.y+caja.h)));
    if(x0>=c.width||y0>=c.height)return aviso('La región queda fuera de la página.');
    const r={x:x0,y:y0,w:Math.min(c.width-x0,Math.round(Math.abs(caja.w))),h:Math.min(c.height-y0,Math.round(Math.abs(caja.h)))};
    if(r.w<20||r.h<20)return aviso('Marca un recuadro más grande sobre el texto.');
    ocupado=true;
    const revision=revisionPagina,epoch=epochOperacion;
    const paginaActual=()=>{if(revision!==revisionPagina||epoch!==epochOperacion)throw new Error(epoch!==epochOperacion?'operación cancelada':'cambiaste de página')};
    try{
      let idioma=$('tidioma').value;
      if(idioma==='jpn'&&r.h>r.w*1.8)idioma='jpn_vert';
      aviso('Leyendo el texto…');
      const ocr=caja.ocr?.text&&caja.ocr?.words?.length?caja.ocr:await window.extraerTextoOCR(r);
      const original=ocr.text;
      paginaActual();
      const patron={jpn:/[\u3040-\u30ff\u4e00-\u9faf]{2}/,jpn_vert:/[\u3040-\u30ff\u4e00-\u9faf]{2}/,kor:/[\uac00-\ud7a3]{2}/,eng:/[A-Za-z]{2}/}[idioma];
      if(!patron.test(original))throw new Error('no pude leer texto, ajusta el recuadro');
      aviso('Traduciendo…');
      const base_={eng:'',kor:'opus-mt-ko-en'}[idioma]??'opus-mt-ja-en';
      const ingles=base_?await traducir(base_,original):original;
      paginaActual();
      const frase=await traducir('opus-mt-en-es',ingles);
      paginaActual();
      await document.fonts.load('bold 30px "Comic Neue"');
      paginaActual();
      escribir(r,frase,ocr.words);
      aviso(`Leí: ${original}`);return true;
    }catch(err){aviso('No se pudo: '+(err.message||err));return false}
    finally{ocupado=false}
  };
  window.CJ={async preparar(idioma,barra){
    const lienzo=document.createElement('canvas');lienzo.width=lienzo.height=64;
    lienzo.getContext('2d').fillRect(0,0,8,8);
    barra(5);await leer(lienzo,idioma);
    if(idioma==='jpn'){barra(25);await leer(lienzo,'jpn_vert')}
    barra(40);
    if(idioma!=='eng')await traducir(idioma==='kor'?'opus-mt-ko-en':'opus-mt-ja-en','a');
    barra(70);await traducir('opus-mt-en-es','hello');barra(100);
  }};
  document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>$('tbar').hidden=o.dataset.m!=='trad'));
})();
