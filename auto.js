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

(()=>{
  const el=i=>document.getElementById(i);
  function acomodar(t){
    const g=document.createElement('canvas').getContext('2d');
    const ancho=t.w*1.15,alto=t.h*1.2;
    let s=Math.max(8,Math.round(t.s)),lineas;
    for(;;s--){
      g.font=`bold ${s}px "Comic Neue"`;
      lineas=[''];
      for(const p of String(t.v).toUpperCase().split(/\s+/)){
        const u=lineas[lineas.length-1],n=u?u+' '+p:p;
        if(!u||g.measureText(n).width<=ancho)lineas[lineas.length-1]=n;else lineas.push(p);
      }
      const cabe=lineas.length*s*1.15<=alto&&lineas.every(l=>g.measureText(l).width<=ancho);
      if(cabe||s<=8)break;
    }
    return{v:lineas.join('\n'),x:+t.x,y:+t.y,r:0,s,c:'#000000',f:'Comic Neue',o:null,ow:s*.2};
  }
  el('ajson').onchange=async e=>{
    const f=e.target.files[0];e.target.value='';
    if(!f)return;
    try{
      const d=JSON.parse(await f.text());
      if(!String(d.imagen).startsWith('data:image/')||!Array.isArray(d.textos))throw 0;
      await document.fonts.load('bold 30px "Comic Neue"');
      const img=new Image();img.src=d.imagen;await img.decode();
      base.width=c.width=img.width;base.height=c.height=img.height;
      b.drawImage(img,0,0);
      texts=d.textos.map(acomodar);hist=[];rehacer=[];sel=null;zoom=1;name='traduccion';
      el('vacio').hidden=true;location.hash='manual';
      setTimeout(()=>{fit();draw()},100);
    }catch(err){el('ainfo').textContent='No se pudo leer ese archivo.'}
  };
})();
