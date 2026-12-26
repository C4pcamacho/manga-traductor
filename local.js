(()=>{
  const CDN='https://cdn.jsdelivr.net/npm/';
  const modelos={};
  let lector=null,idiomaLector='',ocupado=false;
  const ocrCache=new Map();
  const traduccionesPagina=new Map();
  const aviso=t=>{$('tinfo').textContent=t;if(window.alProgreso)alProgreso(t)};
  const cargarScript=src=>new Promise((ok,mal)=>{
    const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();mal(new Error('sin conexión'))};document.head.append(s);
  });
  async function leer(lienzo,idioma){
    if(!window.Tesseract)await cargarScript(CDN+'tesseract.js@5.1.1/dist/tesseract.min.js');
    if(idiomaLector!==idioma){
      if(lector)await lector.terminate();
      lector=null;idiomaLector='';
      lector=await Tesseract.createWorker(idioma);
      await lector.setParameters({tessedit_pageseg_mode:idioma==='jpn_vert'?'5':'6'});
      idiomaLector=idioma;
    }
    const{data}=await lector.recognize(lienzo);
    if(typeof data?.text!=='string')throw new Error('OCR no devolvió texto');
    return data;
  }
  async function traducir(modelo,texto){
    const claveLexicon=`${name}|${modelo}|${texto.trim()}`;
    if(traduccionesPagina.has(claveLexicon))return traduccionesPagina.get(claveLexicon);
    if(!modelos[modelo]){
      const{pipeline}=await import(CDN+'@huggingface/transformers@3.5.1');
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
    const lienzo=recorte(r);
    const k=Math.max(1,Math.min(4,900/Math.max(r.w,r.h)));
    return data.words.filter(p=>p.text&&p.bbox).map(p=>({
      text:p.text,
      confidence:p.confidence,
      bbox:{
        x0:r.x+(p.bbox.x0-20)/k,
        y0:r.y+(p.bbox.y0-20)/k,
        x1:r.x+(p.bbox.x1-20)/k,
        y1:r.y+(p.bbox.y1-20)/k
      }
    })).map(p=>({...p,bbox:{x0:p.bbox.x0,y0:p.bbox.y0,x1:p.bbox.x1,y1:p.bbox.y1}}));
  }
  function escribir(r,frase,palabras){
    const d=b.getImageData(r.x+2,r.y+2,1,1).data,fondo=`rgb(${d[0]},${d[1]},${d[2]})`;
    const oscuro=d[0]*.3+d[1]*.6+d[2]*.1<120;
    snapshot();
    if(window.MangaEngine&&palabras?.length){
      MangaEngine.inpaintRegion(base,r,palabras.map(p=>({bbox:p.bbox,text:p.text})));
    }else{
      b.fillStyle=fondo;b.fillRect(r.x,r.y,r.w,r.h);
    }
    let s=Math.round(c.width/18),lineas;
    for(;;s--){
      x.font=`bold ${s}px "Comic Neue"`;
      lineas=[''];
      for(const p of frase.toUpperCase().split(/\s+/)){
        const u=lineas[lineas.length-1],n=u?u+' '+p:p;
        if(!u||x.measureText(n).width<=r.w)lineas[lineas.length-1]=n;else lineas.push(p);
      }
      if(s<=8||(lineas.length*s*1.15<=r.h&&lineas.every(l=>x.measureText(l).width<=r.w)))break;
    }
    const t={v:lineas.join('\n'),x:r.x+r.w/2,y:r.y+r.h/2,r:0,s,c:oscuro?'#ffffff':'#000000',f:'Comic Neue',o:null,ow:s*.2};
    texts.push(t);draw();
  }
  window.extraerTextoOCR=async caja=>{
    const x0=Math.max(0,Math.round(Math.min(caja.x,caja.x+caja.w))),y0=Math.max(0,Math.round(Math.min(caja.y,caja.y+caja.h)));
    const r={x:x0,y:y0,w:Math.min(c.width-x0,Math.round(Math.abs(caja.w))),h:Math.min(c.height-y0,Math.round(Math.abs(caja.h)))};
    if(r.w<20||r.h<20)throw new Error('marca un recuadro más grande');
    let idioma=$('tidioma').value;
    if(idioma==='jpn'&&r.h>r.w*1.8)idioma='jpn_vert';
    const clave=`${name}|${r.x}|${r.y}|${r.w}|${r.h}|${idioma}`;
    if(ocrCache.has(clave))return ocrCache.get(clave);
    const lienzo=recorte(r);
    const data=await leer(lienzo,idioma);
    const texto=data.text.replace(/\s+/g,idioma.startsWith('jpn')?'':' ').trim();
    const palabras=palabrasOriginales(data,r);
    const resultado={text:texto,words:palabras,language:idioma,region:r};
    ocrCache.set(clave,resultado);
    while(ocrCache.size>40)ocrCache.delete(ocrCache.keys().next().value);
    return resultado;
  };
  window.traducirZona=async caja=>{
    if(ocupado)return aviso('Espera, sigo con el anterior…');
    const x0=Math.max(0,Math.round(Math.min(caja.x,caja.x+caja.w))),y0=Math.max(0,Math.round(Math.min(caja.y,caja.y+caja.h)));
    const r={x:x0,y:y0,w:Math.min(c.width-x0,Math.round(Math.abs(caja.w))),h:Math.min(c.height-y0,Math.round(Math.abs(caja.h)))};
    if(r.w<20||r.h<20)return aviso('Marca un recuadro más grande sobre el texto.');
    ocupado=true;
    const revision=revisionPagina;
    const paginaActual=()=>{if(revision!==revisionPagina)throw new Error('cambiaste de página')};
    try{
      let idioma=$('tidioma').value;
      if(idioma==='jpn'&&r.h>r.w*1.8)idioma='jpn_vert';
      aviso('Leyendo el texto…');
      const ocr=await window.extraerTextoOCR(r);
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
