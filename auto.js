(()=>{
  const el=i=>document.getElementById(i);
  let paginas=[],hechas=[],ocupado=false;
  const servidor=()=>el('aurl').value.trim().replace(/\/+$/,'');
  try{el('aurl').value=localStorage.getItem('atenea')||''}catch(e){}
  function estado(t){
    const ok=paginas.length&&servidor()&&!ocupado;
    el('atraducir').disabled=!ok;
    el('atraducir').classList.toggle('encendido',!!ok);
    el('ainfo').textContent=t||(!servidor()?'CronosJC está en desarrollo: todavía no hay un servidor conectado.':paginas.length?`${paginas.length} página(s) listas.`:'Sube un capítulo para empezar.');
  }
  el('aurl').oninput=()=>{try{localStorage.setItem('atenea',servidor())}catch(e){}estado()};
  el('afile').onchange=e=>{
    paginas=[...e.target.files].filter(f=>['image/png','image/jpeg','image/webp'].includes(f.type)&&f.size<30e6)
      .sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    e.target.value='';hechas=[];el('abajar').hidden=el('abarra').hidden=true;estado();
  };
  const barra=p=>{el('arelleno').style.width=p+'%';el('apct').textContent=Math.floor(p)+'%'};
  el('atraducir').onclick=async()=>{
    ocupado=true;hechas=[];el('abarra').hidden=false;el('abajar').hidden=true;barra(0);estado('CronosJC está trabajando…');
    const total=paginas.length;
    let fallo='';
    for(let n=0;n<total&&!fallo;n++){
      const inicio=Date.now();
      const reloj=setInterval(()=>barra((n+.95*(1-Math.exp(-(Date.now()-inicio)/60000)))/total*100),300);
      try{
        const datos=new FormData();
        datos.append('image',paginas[n]);
        datos.append('config',JSON.stringify({translator:{translator:'offline',target_lang:'ESP'},render:{direction:'horizontal',alignment:'center',uppercase:true}}));
        const r=await fetch(servidor()+'/translate/with-form/image',{method:'POST',body:datos});
        if(!r.ok)throw new Error('el servidor respondió '+r.status);
        const blob=await r.blob();
        if(!blob.type.startsWith('image/'))throw new Error('la respuesta no es una imagen');
        hechas.push(new Uint8Array(await blob.arrayBuffer()));
        barra((n+1)/total*100);
      }catch(err){fallo=err.message}
      clearInterval(reloj);
    }
    ocupado=false;el('abajar').hidden=!hechas.length;
    estado(fallo?`Falló en la página ${hechas.length+1}: ${fallo}`:'¡Capítulo traducido!');
  };
  function zip(archivos){
    const tabla=[...Array(256)].map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
    const crc=d=>{let c=~0;for(const x of d)c=tabla[(c^x)&255]^(c>>>8);return ~c>>>0};
    const num=(v,l)=>Array.from({length:l},(_,i)=>(v>>>(8*i))&255);
    const partes=[],indice=[];let pos=0;
    for(const [nombre,d] of archivos){
      const n=new TextEncoder().encode(nombre);
      const comun=[...num(20,2),...num(0,8),...num(crc(d),4),...num(d.length,4),...num(d.length,4),...num(n.length,2),...num(0,2)];
      partes.push(new Uint8Array([...num(0x04034b50,4),...comun]),n,d);
      indice.push(new Uint8Array([...num(0x02014b50,4),...num(20,2),...comun,...num(0,10),...num(pos,4)]),n);
      pos+=30+n.length+d.length;
    }
    const tam=indice.reduce((s,x)=>s+x.length,0),c=archivos.length;
    const fin=new Uint8Array([...num(0x06054b50,4),...num(0,4),...num(c,2),...num(c,2),...num(tam,4),...num(pos,4),...num(0,2)]);
    return new Blob([...partes,...indice,fin],{type:'application/zip'});
  }
  el('abajar').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(zip(hechas.map((d,i)=>[String(i+1).padStart(3,'0')+'.png',d])));
    a.download='capitulo-traducido.zip';a.click();
  };
  estado();
})();
