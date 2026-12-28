/* Herramientas extra del editor manual */
(()=>{
  const en=document.documentElement.lang==='en',T=(es,i)=>en?i:es;
  const bt=(a,es,i)=>`<button type="button" data-x="${a}">${T(es,i)}</button>`;
  const p=document.createElement('div');p.id='extra';p.hidden=true;
  p.innerHTML=`<div class="cab"><b>${T('Más herramientas','More tools')}</b><button type="button" data-x="cerrar" aria-label="${T('Cerrar','Close')}">✕</button></div>
  <p id="xinfo" role="status"></p>
  <b>${T('Texto elegido','Selected text')}</b><div class="xg">
  ${bt('it','Cursiva','Italic')}${bt('up','Mayúsculas','Uppercase')}${bt('bg','Fondo','Box')}
  ${bt('frente','Al frente','To front')}${bt('atras','Al fondo','To back')}${bt('recto','Enderezar','Straighten')}
  ${bt('copiar','Copiar estilo','Copy style')}${bt('pegar','Pegar estilo','Paste style')}</div>
  <label>${T('Interlineado','Line spacing')}<input id="xlh" type="range" min="80" max="200" value="115"></label>
  <b>${T('Dibujar en la página','Draw on the page')}</b><div class="xg">
  ${bt('ovalo','Globo ovalado','Oval bubble')}${bt('caja','Cuadro','Box bubble')}${bt('pegatina','Pegar imagen','Place image')}${bt('recorte','Recortar','Crop')}</div>
  <b>${T('Imagen','Image')}</b><div class="xg">
  ${bt('claro','Más brillo','Brighter')}${bt('oscuro','Menos brillo','Darker')}${bt('contraste','Contraste','Contrast')}
  ${bt('gris','Grises','Grayscale')}${bt('jpg','Guardar JPG','Save JPG')}</div>
  <input id="ximg" type="file" accept="image/png,image/jpeg,image/webp" hidden>`;
  document.body.append(p);
  const abre=document.createElement('button');abre.type='button';abre.innerHTML=`<b aria-hidden="true">✚</b>${T('Más','More')}`;
  document.querySelector('.pastilla').append(abre);
  let herramienta=null,inicio=null,fin=null,pegatina=null,estilo=null;
  const aviso=t=>$('xinfo').textContent=t;
  const cerrar=()=>p.hidden=true;
  const usar=(h,t)=>{herramienta=h;sel=null;draw();cerrar();globo.textContent=t;globo.hidden=false};
  const globo=document.createElement('button');globo.type='button';globo.id='xmodo';globo.hidden=true;document.body.append(globo);
  const soltar=()=>{herramienta=inicio=fin=null;globo.hidden=true;if(c.width)draw()};
  globo.onclick=soltar;
  abre.onclick=()=>{soltar();aviso(c.width?'':T('Primero añade una página.','Add a page first.'));p.hidden=!p.hidden};
  document.querySelectorAll('[data-m]').forEach(o=>o.addEventListener('click',()=>{soltar();cerrar()}));
  addEventListener('hashchange',()=>{soltar();cerrar()});

  function pixeles(f){
    snapshot();
    const d=b.getImageData(0,0,base.width,base.height),a=d.data;
    for(let i=0;i<a.length;i+=4){
      const g=a[i]*.299+a[i+1]*.587+a[i+2]*.114;
      for(let j=0;j<3;j++)a[i+j]=f(a[i+j],g);
    }
    b.putImageData(d,0,0);draw();
  }
  const claves=['s','c','f','o','ow','b','it','up','bg','sh','al','op','lh'];
  const texto={
    it:()=>sel.it=!sel.it,up:()=>sel.up=!sel.up,
    bg:()=>sel.bg=sel.bg?null:(sel.c.toLowerCase()==='#ffffff'?'#000000':'#ffffff'),
    recto:()=>sel.r=0,
    frente:()=>texts.push(texts.splice(texts.indexOf(sel),1)[0]),
    atras:()=>texts.unshift(texts.splice(texts.indexOf(sel),1)[0]),
    pegar:()=>Object.assign(sel,estilo)
  };
  p.onclick=e=>{
    const a=e.target.closest('[data-x]')?.dataset.x;if(!a)return;
    if(a==='cerrar')return cerrar();
    if(!c.width)return aviso(T('Primero añade una página.','Add a page first.'));
    if(texto[a]||a==='copiar'){
      if(!sel)return aviso(T('Toca un texto primero.','Tap a text first.'));
      if(a==='pegar'&&!estilo)return aviso(T('Primero copia un estilo.','Copy a style first.'));
      if(a==='copiar'){estilo=Object.fromEntries(claves.map(k=>[k,sel[k]]));return aviso(T('Estilo copiado.','Style copied.'))}
      snapshot();texto[a]();sync();return draw();
    }
    if(a==='pegatina')return $('ximg').click();
    if(a==='ovalo'||a==='caja'||a==='recorte')return usar(a,T('Arrastra sobre la página · Cancelar','Drag on the page · Cancel'));
    if(a==='claro')return pixeles(v=>v+18);
    if(a==='oscuro')return pixeles(v=>v-18);
    if(a==='contraste')return pixeles(v=>(v-128)*1.2+128);
    if(a==='gris')return pixeles((v,g)=>g);
    if(a==='jpg'){
      draw(false);
      c.toBlob(bl=>{
        draw();if(!bl)return aviso(T('No se pudo generar la imagen.','Could not generate the image.'));
        const u=URL.createObjectURL(bl),l=document.createElement('a');
        l.href=u;l.download=name+'-traducida.jpg';l.click();setTimeout(()=>URL.revokeObjectURL(u),60000);
      },'image/jpeg',.92);
    }
  };
  let antesLh=false;
  $('xlh').oninput=()=>{if(!sel)return aviso(T('Toca un texto primero.','Tap a text first.'));if(!antesLh){snapshot();antesLh=true}sel.lh=$('xlh').value/100;draw()};
  $('xlh').onchange=()=>antesLh=false;
  $('ximg').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';if(!f)return;
    try{pegatina=await createImageBitmap(f)}catch{return aviso(T('No se pudo usar esa imagen.','Could not use that image.'))}
    usar('pegatina',T('Arrastra para colocar la imagen · Cancelar','Drag to place the image · Cancel'));
  };

  const caja=()=>{
    const lim=(v,m)=>Math.max(0,Math.min(m,Math.round(v)));
    const x0=lim(Math.min(inicio.x,fin.x),c.width),y0=lim(Math.min(inicio.y,fin.y),c.height);
    return{x:x0,y:y0,w:lim(Math.max(inicio.x,fin.x),c.width)-x0,h:lim(Math.max(inicio.y,fin.y),c.height)-y0};
  };
  function forma(g,r,k){
    g.beginPath();
    if(herramienta==='ovalo')g.ellipse(r.x+r.w/2,r.y+r.h/2,r.w/2,r.h/2,0,0,7);
    else g.rect(r.x,r.y,r.w,r.h);
    g.lineWidth=k;
  }
  function aplicar(){
    const r=caja();if(r.w<10||r.h<10)return;
    snapshot();
    if(herramienta==='recorte'){
      const copia=hist[hist.length-1].k;
      base.width=c.width=r.w;base.height=c.height=r.h;
      b.drawImage(copia,r.x,r.y,r.w,r.h,0,0,r.w,r.h);
      texts=texts.map(t=>({...t,x:t.x-r.x,y:t.y-r.y}));zoom=1;fit();
    }else if(herramienta==='pegatina'){
      const k=Math.min(r.w/pegatina.width,r.h/pegatina.height),w=pegatina.width*k,h=pegatina.height*k;
      b.drawImage(pegatina,r.x+(r.w-w)/2,r.y+(r.h-h)/2,w,h);
    }else{
      b.save();forma(b,r,Math.max(2,c.width/300));b.fillStyle='#fff';b.fill();b.strokeStyle='#000';b.stroke();b.restore();
    }
  }
  /* En captura sobre window: el editor no recibe el gesto mientras hay herramienta */
  const en_=(tipo,fn)=>addEventListener(tipo,e=>{if(herramienta&&e.target===c){e.stopPropagation();fn(e)}},true);
  en_('pointerdown',e=>{c.setPointerCapture(e.pointerId);inicio=fin=pos(e)});
  en_('pointermove',e=>{
    if(!inicio)return;fin=pos(e);draw();
    x.save();forma(x,caja(),2*fin.k);x.strokeStyle='#ff4d5a';x.setLineDash([8*fin.k,6*fin.k]);x.stroke();x.restore();
  });
  en_('pointerup',e=>{if(!inicio)return;fin=pos(e);aplicar();soltar()});
  en_('pointercancel',soltar);
})();
