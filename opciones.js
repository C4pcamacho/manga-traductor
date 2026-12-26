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
  const escena=document.getElementById('guia-escena');
  if(!escena)return;
  escena.innerHTML=`<div class="d-tel">
  <div class="d-top"><i>✕</i><i>↶</i><i class="d-png">PNG</i><i>PDF</i></div>
  <div class="d-area"><b class="d-mas">＋</b>
   <div class="d-hoja"><div class="d-globo"><span class="d-jp">こんにちは</span><span class="d-goma"></span><span class="d-es">¡HOLA!</span></div><em class="d-caja"></em><em class="d-luz"></em></div>
   <b class="d-ok">✓</b></div>
  <div class="d-dock"><i>✋</i><i class="d-borrar">🧽</i><i>▭</i><i class="d-texto">T</i></div>
  <span class="d-dedo"></span></div>`;
})();
