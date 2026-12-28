(()=>{
  const REPO='C4pcamacho/manga-traductor';
  const ui=t=>window.MangaUI?window.MangaUI(t):t;
  const leer=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const guardar=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v);return true}catch(e){return false}};
  const fondo=document.createElement('div');fondo.id='fondo';document.body.prepend(fondo);
  function aplicar(){
    const img=leer('fondo'),osc=(leer('oscuro')??60)/100;
    fondo.style.backgroundImage=img?`linear-gradient(rgba(15,15,23,${osc}),rgba(15,15,23,${osc})),url(${img})`:'';
    document.body.classList.toggle('quieto',leer('quieto')==='1');
  }
  const panel=document.createElement('div');panel.id='opciones';panel.hidden=true;
  panel.innerHTML=`<div><h3>⚙️ Opciones</h3>
  <section><b>Fondo</b><label class="btn">🖼 Elegir imagen<input id="ofondo" type="file" accept="image/*" hidden></label>
  <label>Oscurecer<input id="oosc" type="range" min="20" max="90" value="60"></label>
  <button type="button" id="oquitar">Quitar imagen</button></section>
  <section><b>Animaciones</b><label class="fila">Fondo en movimiento<input id="oanim" type="checkbox" checked></label></section>
  <section><b>Actualización</b><p id="oinfo" role="status"></p><button type="button" id="obuscar">🔄 Buscar actualización</button><button type="button" id="obajar" hidden>⬇ Descargar</button></section>
  <button type="button" id="ocerrar">Cerrar</button></div>`;
  document.body.append(panel);
  window.aplicarIdioma?.(panel);
  const boton=document.createElement('button');boton.type='button';boton.textContent=ui('⚙️ Opciones');$('mver').before(boton);
  const version=window.Android&&Android.version?Android.version():'';
  $('oinfo').textContent=version?ui('Versión instalada: ')+version:ui('Estás en la versión web: se actualiza sola.');
  $('oosc').value=leer('oscuro')??60;$('oanim').checked=leer('quieto')!=='1';
  boton.onclick=()=>{$('menu').hidden=true;panel.hidden=false};
  $('ocerrar').onclick=()=>panel.hidden=true;
  $('ofondo').onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    let u;
    try{
      u=URL.createObjectURL(new Blob([await f.arrayBuffer()],{type:f.type}));
      const img=new Image();
      await new Promise((ok,mal)=>{img.onload=ok;img.onerror=mal;img.src=u});
      const k=Math.min(1,1280/Math.max(img.width,img.height)),l=document.createElement('canvas');
      l.width=img.width*k;l.height=img.height*k;l.getContext('2d').drawImage(img,0,0,l.width,l.height);
      if(!guardar('fondo',l.toDataURL('image/jpeg',.8)))throw 0;
      aplicar();
    }catch(err){$('oinfo').textContent=ui('No se pudo usar esa imagen.')}
    finally{if(u)URL.revokeObjectURL(u);e.target.value=''}
  };
  $('oosc').oninput=()=>{guardar('oscuro',$('oosc').value);aplicar()};
  $('oquitar').onclick=()=>{guardar('fondo',null);aplicar()};
  $('oanim').onchange=()=>{guardar('quieto',$('oanim').checked?null:'1');aplicar()};
  let enlace='';
  $('obuscar').onclick=async()=>{
    $('oinfo').textContent=ui('Buscando…');$('obajar').hidden=true;
    try{
      const r=await fetch(`https://api.github.com/repos/${REPO}/releases/latest`,{cache:'no-store'});
      if(r.status===404)throw new Error(ui('todavía no hay versiones publicadas'));
      if(!r.ok)throw new Error(ui('GitHub no respondió, prueba más tarde'));
      const d=await r.json(),apk=(d.assets||[]).find(a=>a.name.endsWith('.apk'));
      const nueva=String(d.tag_name).replace(/^v/,'');
      const n=v=>v.split('.').map(Number),[a,b]=[n(nueva),n(version||'0')];
      const mayor=[0,1,2].map(i=>(a[i]||0)-(b[i]||0)).find(x=>x)>0;
      if(apk&&(!version||mayor)){enlace=apk.browser_download_url;$('obajar').hidden=false;$('oinfo').textContent=ui(version?'Hay una versión nueva: ':'Última app para Android: ')+nueva}
      else $('oinfo').textContent=ui('Ya tienes la última versión (')+version+').';
    }catch(err){$('oinfo').textContent=ui('No se pudo comprobar:')+' '+err.message}
  };
  $('obajar').onclick=()=>{location.href=enlace};
  aplicar();
})();
(()=>{
  const esperas=new Map();
  let obrero=null,numero=0,arranque=null,activo=false;
  const leer=()=>{try{return localStorage.getItem('nexo')||''}catch(e){return''}};
  function pedir(funcion,...args){
    if(!obrero){
      obrero=new Worker('nexo-worker.js');
      obrero.onmessage=({data})=>{const p=esperas.get(data.id);if(p){esperas.delete(data.id);data.error?p[1](new Error(data.error)):p[0](data.valor)}};
    }
    return new Promise((ok,mal)=>{esperas.set(++numero,[ok,mal]);obrero.postMessage({id:numero,funcion,args})});
  }
  const despertar=()=>arranque||(arranque=pedir('cargar',leer()).then(()=>{activo=true}).catch(e=>{arranque=null;throw e}));
  async function cambiar(funcion,...args){
    await despertar();
    const r=await pedir(funcion,...args);
    try{localStorage.setItem('nexo',await pedir('guardar'))}catch(e){}
    return JSON.parse(r);
  }
  const conLimite=(p,sino)=>Promise.race([p,new Promise(ok=>setTimeout(()=>ok(sino),1500))]).catch(()=>sino);
  window.Nexo={
    async traducir(idioma,original,automatica){
      despertar().catch(()=>{});
      if(!activo)return automatica;
      const memoria=await conLimite(pedir('recordar',idioma,original),'');
      return memoria||conLimite(pedir('aplicar',automatica),automatica);
    },
    cambiar
  };
  function enseñar(){
    for(const t of texts){
      if(!t.orig)continue;
      const ahora=t.v.replace(/\s+/g,' ').trim();
      if(ahora&&ahora.toUpperCase()!==t.orig.frase.toUpperCase()){
        cambiar('aprender',t.orig.idioma,t.orig.original,ahora).catch(()=>{});
        t.orig={...t.orig,frase:ahora};
      }
    }
  }
  document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#tok,#save'))enseñar()},true);

  const panel=document.createElement('div');panel.id='nexo';panel.hidden=true;
  panel.innerHTML=`<div><h3>🧠 Nexo</h3><p>Aprende de tus correcciones y las recuerda en este teléfono.</p>
  <p id="ninfo" role="status"></p>
  <b>Corregir un nombre</b>
  <input id="nmal" type="text" placeholder="Cuando traduzca…" aria-label="Palabra mal traducida">
  <input id="nbien" type="text" placeholder="Escribe… (vacío = quitar)" aria-label="Palabra correcta">
  <button type="button" id="nadd">Guardar nombre</button>
  <button type="button" id="nolvidar">Olvidar todo</button>
  <button type="button" id="ncerrar">Cerrar</button></div>`;
  document.body.append(panel);
  const boton=document.createElement('button');boton.type='button';boton.textContent='🧠 Nexo';
  document.getElementById('mver').before(boton);
  const info=t=>document.getElementById('ninfo').textContent=t;
  const ver=r=>info(`Recuerda ${r.frases} frases y ${r.nombres} nombres.`);
  const hacer=async(...a)=>{info('Despertando a Nexo…');try{ver(await cambiar(...a))}catch(e){info('Nexo no pudo iniciar: '+e.message)}};
  boton.onclick=()=>{document.getElementById('menu').hidden=true;panel.hidden=false;hacer('resumen')};
  document.getElementById('nadd').onclick=()=>{hacer('nombre',document.getElementById('nmal').value,document.getElementById('nbien').value)};
  document.getElementById('nolvidar').onclick=()=>{if(confirm('¿Borrar todo lo que Nexo recuerda?'))hacer('olvidar')};
  document.getElementById('ncerrar').onclick=()=>panel.hidden=true;
})();

(()=>{
  const original=window.traducirZona;
  if(!original)return;
  const caja=document.createElement('div');caja.id='vivo';caja.hidden=true;
  caja.innerHTML='<div><b id="vtitulo"></b><canvas id="vlienzo"></canvas><p id="vestado" role="status"></p><button type="button" id="vcerrar">Ocultar</button></div>';
  document.body.append(caja);
  const lienzo=caja.querySelector('canvas'),g=lienzo.getContext('2d');
  const antes=document.createElement('canvas');
  let cuadro=0,reloj=0,oculto='';
  caja.querySelector('#vcerrar').onclick=()=>{oculto=name;caja.hidden=true};
  function pintar(z,t,fundido){
    const k=lienzo.width/c.width;
    g.globalAlpha=1;g.drawImage(c,0,0,lienzo.width,lienzo.height);
    if(fundido!==undefined){g.globalAlpha=1-fundido;g.drawImage(antes,0,0);g.globalAlpha=1}
    const x0=Math.min(z.x,z.x+z.w)*k,y0=Math.min(z.y,z.y+z.h)*k,w=Math.abs(z.w)*k,h=Math.abs(z.h)*k;
    g.strokeStyle=fundido===undefined?'#57e6ff':'#2ee59d';g.lineWidth=3;g.strokeRect(x0,y0,w,h);
    if(fundido===undefined){g.fillStyle='#57e6ff88';g.fillRect(x0,y0+(t/900%1)*h,w,4)}
  }
  window.traducirZona=async z=>{
    if(location.hash!=='#auto'||oculto===name)return original(z);
    clearTimeout(reloj);cancelAnimationFrame(cuadro);
    caja.hidden=false;
    lienzo.width=Math.min(640,c.width);lienzo.height=Math.round(lienzo.width*c.height/c.width);
    antes.width=lienzo.width;antes.height=lienzo.height;antes.getContext('2d').drawImage(c,0,0,antes.width,antes.height);
    $('vtitulo').textContent=name;$('vestado').textContent='🔍 Leyendo y traduciendo…';
    const animar=t=>{pintar(z,t);cuadro=requestAnimationFrame(animar)};
    cuadro=requestAnimationFrame(animar);
    let listo=false;
    try{listo=await original(z);return listo}
    finally{
      cancelAnimationFrame(cuadro);
      $('vestado').textContent=listo?'✨ Limpiado y traducido':'⏭ Sin texto que traducir';
      const inicio=performance.now();
      const fundir=t=>{const a=Math.min(1,(t-inicio)/500);pintar(z,t,Math.max(0,a));if(a<1)cuadro=requestAnimationFrame(fundir)};
      cuadro=requestAnimationFrame(fundir);
      reloj=setTimeout(()=>caja.hidden=true,3000);
    }
  };
  addEventListener('hashchange',()=>caja.hidden=true);
})();

// IA opcional (Gemini) con la clave del propio usuario. La clave queda solo en este navegador.
window.IA=(()=>{
  const leer=(k,d='')=>{try{return localStorage.getItem(k)||d}catch{return d}};
  const guardar=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  async function llamar(modelo,parts,generationConfig){
    if(!leer('ia-clave'))throw new Error('Falta la clave de Gemini.');
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':leer('ia-clave')},
      body:JSON.stringify({contents:[{parts}],generationConfig})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error?.message||'Error '+r.status);
    return d.candidates?.[0]?.content?.parts||[];
  }
  async function traducir(texto){
    const p=await llamar(leer('ia-mtexto','gemini-3.5-flash'),[{text:'Traduce al español de México, natural y coloquial, este diálogo de manga. Usa ustedes, nunca vosotros. Corrige errores evidentes de OCR. Conserva el tono. Responde solo la traducción:\n'+texto}]);
    const t=p.map(x=>x.text||'').join('').trim();
    if(!t)throw new Error('La IA no devolvió traducción.');
    return t;
  }
  return{leer,guardar,llamar,traducir,activa:()=>leer('ia-trad')==='1'&&!!leer('ia-clave')};
})();
