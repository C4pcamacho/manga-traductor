(()=>{
  let paginas=[],hechas=[],ocupado=false;
  const estado=t=>$('ainfo').textContent=t;
  const barra=p=>{$('abarra').hidden=false;$('arelleno').style.width=p+'%';$('apct').textContent=Math.floor(p)+'%'};
  const botones=()=>{$('atraducir').disabled=ocupado||!paginas.length;$('apreparar').disabled=ocupado;$('atraducir').classList.toggle('encendido',!$('atraducir').disabled)};
  $('apreparar').onclick=async()=>{
    ocupado=true;botones();$('tidioma').value=$('cidioma').value;window.alProgreso=estado;
    try{
      if(navigator.storage&&navigator.storage.persist)await navigator.storage.persist();
      await CJ.preparar($('cidioma').value,barra);
      estado('Traductor guardado en tu teléfono.');
    }catch(e){estado('No se pudo descargar: '+(e.message||e))}
    window.alProgreso=null;ocupado=false;botones();
  };
  $('afile').onchange=async e=>{
    const elegidos=[...e.target.files],copias=[];
    estado('Leyendo tus páginas…');
    for(const f of elegidos){
      try{
        if(f.size>30e6)continue;
        const datos=await f.arrayBuffer();
        if(datos.byteLength)copias.push(new File([datos],f.name,{type:f.type}));
      }catch(err){}
    }
    e.target.value='';
    paginas=copias.sort((x,y)=>x.name.localeCompare(y.name,undefined,{numeric:true}));
    $('abajar').hidden=$('arevisar').hidden=true;
    estado(paginas.length?`${paginas.length} página(s) listas.`:'No pude leer esas imágenes. Elígelas desde la galería o Descargas.');
    botones();
  };
  async function abrirPagina(f){
    const url=URL.createObjectURL(f);
    try{
      const img=new Image();
      await new Promise((ok,mal)=>{img.onload=ok;img.onerror=()=>mal(new Error('no se pudo abrir '+f.name+'. Usa JPG, PNG o WEBP.'));img.src=url});
      if(img.width*img.height>40e6)throw new Error('una página es demasiado grande');
      base.width=c.width=img.width;base.height=c.height=img.height;b.drawImage(img,0,0);
      texts=[];hist=[];rehacer=[];sel=null;zoom=1;name=f.name.replace(/\.\w+$/,'');$('vacio').hidden=true;draw();
    }finally{URL.revokeObjectURL(url)}
  }
  function buscarTexto(d,W,H){
  const lum=n=>d[n*4]*.3+d[n*4+1]*.6+d[n*4+2]*.1,visto=new Uint8Array(W*H),letras=[],u=W/1200;
  for(let s=0;s<W*H;s++){
    if(visto[s]||lum(s)>110)continue;
    const pila=[s];visto[s]=1;let x0=W,x1=0,y0=H,y1=0;
    while(pila.length){
      const n=pila.pop(),x=n%W,y=n/W|0;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      for(const v of [x>0?n-1:-1,x<W-1?n+1:-1,n-W,n+W,n-W-1,n-W+1,n+W-1,n+W+1])
        if(v>=0&&v<W*H&&!visto[v]&&lum(v)<=110){visto[v]=1;pila.push(v)}
    }
    const w=x1-x0+1,h=y1-y0+1;
    if(w>45*u||h>45*u||w*h<6*u*u)continue;
    let claro=0,total=0;const m=Math.max(2,Math.round(4*u));
    for(let x=x0-m;x<=x1+m;x+=2)for(const y of [y0-m,y1+m])if(x>=0&&x<W&&y>=0&&y<H){total++;if(lum(y*W+x)>225)claro++}
    for(let y=y0-m;y<=y1+m;y+=2)for(const x of [x0-m,x1+m])if(x>=0&&x<W&&y>=0&&y<H){total++;if(lum(y*W+x)>225)claro++}
    if(total&&claro/total>.7)letras.push({x0,y0,x1,y1,n:1});
  }
  const gx=10*u,gy=11*u;let unido=true;
  while(unido){
    unido=false;
    for(let i=0;i<letras.length;i++)for(let j=letras.length-1;j>i;j--){
      const a=letras[i],b=letras[j];
      const sv=(Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0))/Math.max(1,Math.min(a.y1-a.y0,b.y1-b.y0)),sh=(Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))/Math.max(1,Math.min(a.x1-a.x0,b.x1-b.x0));
      const hx=Math.max(a.x0,b.x0)-Math.min(a.x1,b.x1),hy=Math.max(a.y0,b.y0)-Math.min(a.y1,b.y1);
      if((hx<=0&&hy<=0)||(sv>.5&&hx<=gx)||(sh>.5&&hy<=gy)){
        a.x0=Math.min(a.x0,b.x0);a.y0=Math.min(a.y0,b.y0);a.x1=Math.max(a.x1,b.x1);a.y1=Math.max(a.y1,b.y1);a.n+=b.n;letras.splice(j,1);unido=true;
      }
    }
  }
  const p=6*u;
  return letras.filter(a=>a.n>=4&&a.x1-a.x0>30*u&&a.y1-a.y0>12*u)
    .map(a=>({x:Math.max(0,a.x0-p),y:Math.max(0,a.y0-p),w:Math.min(W,a.x1+p)-Math.max(0,a.x0-p),h:Math.min(H,a.y1+p)-Math.max(0,a.y0-p)}))
    .sort((a,b)=>a.y-b.y||a.x-b.x);
}
function globos(){
    const k=Math.min(1,1200/c.width),W=Math.round(c.width*k),H=Math.round(c.height*k);
    const l=document.createElement('canvas');l.width=W;l.height=H;
    const g=l.getContext('2d',{willReadFrequently:true});g.drawImage(base,0,0,W,H);
    return buscarTexto(g.getImageData(0,0,W,H).data,W,H).map(r=>({x:r.x/k,y:r.y/k,w:r.w/k,h:r.h/k}));
  }
  $('atraducir').onclick=async()=>{
    ocupado=true;botones();hechas=[];$('tidioma').value=$('cidioma').value;barra(0);
    let total=0,hallados=0;
    try{
      for(let n=0;n<paginas.length;n++){
        await abrirPagina(paginas[n]);
        const zonas=globos();hallados+=zonas.length;
        for(let i=0;i<zonas.length;i++){
          estado(`Página ${n+1} de ${paginas.length}: globo ${i+1} de ${zonas.length}`);
          if(await traducirZona(zonas[i]))total++;
          barra((n+(i+1)/zonas.length)/paginas.length*100);
        }
        draw(false);
        const png=await new Promise(ok=>c.toBlob(ok,'image/png'));
        if(!png)throw new Error('no se pudo generar el PNG de una página');
        hechas.push(new Uint8Array(await png.arrayBuffer()));
        draw();barra((n+1)/paginas.length*100);
      }
      estado(total?`Listo: ${total} de ${hallados} textos traducidos.${total<hallados?' Revisa los que faltan.':''}`:'No encontré texto. Prueba el botón Traducir del editor.');
    }catch(e){estado('Falló: '+(e.message||e))}
    ocupado=false;botones();
    $('abajar').hidden=!hechas.length;$('arevisar').hidden=!c.width;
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
    const blob=zip(hechas.map((d,i)=>[String(i+1).padStart(3,'0')+'.png',d]));
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='capitulo-traducido.zip';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('arevisar').onclick=()=>location.hash='manual';
  botones();
})();
