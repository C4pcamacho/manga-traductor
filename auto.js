(()=>{
  const id=i=>document.getElementById(i);
  let pagina=null,resultado=null;
  try{id('aurl').value=localStorage.getItem('atenea')||''}catch(e){}
  const aviso=t=>id('ainfo').textContent=t;
  const listo=()=>id('atraducir').disabled=!(pagina&&id('aurl').value.trim());
  id('aurl').oninput=()=>{try{localStorage.setItem('atenea',id('aurl').value.trim())}catch(e){}listo()};
  id('afile').onchange=e=>{
    const f=e.target.files[0];e.target.value='';
    if(!f)return;
    if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>30e6)return aviso('Usa JPG, PNG o WEBP de menos de 30 MB.');
    pagina=f;resultado=null;id('aeditar').hidden=true;
    id('ares').src=URL.createObjectURL(f);id('ares').hidden=false;
    aviso('Página lista.');listo();
  };
  id('atraducir').onclick=async()=>{
    const base=id('aurl').value.trim().replace(/\/+$/,'');
    const datos=new FormData();
    datos.append('image',pagina);
    datos.append('config',JSON.stringify({translator:{translator:id('amodo').value,target_lang:'ESP'}}));
    id('atraducir').disabled=true;
    aviso('CronosJC está trabajando… la primera vez puede tardar varios minutos.');
    try{
      const r=await fetch(base+'/translate/with-form/image',{method:'POST',body:datos});
      if(!r.ok)throw new Error('AteneaJC respondió '+r.status);
      const blob=await r.blob();
      if(!blob.type.startsWith('image/'))throw new Error('La respuesta no es una imagen');
      resultado=new File([blob],'auto.png',{type:'image/png'});
      id('ares').src=URL.createObjectURL(blob);id('aeditar').hidden=false;
      aviso('¡Listo!');
    }catch(err){aviso('Falló: '+err.message)}
    listo();
  };
  id('aeditar').onclick=()=>{
    document.getElementById('file').onchange({target:{files:[resultado],value:''}});
    location.hash='manual';
  };
  listo();
})();
