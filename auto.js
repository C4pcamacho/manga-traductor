(()=>{
  const id=i=>document.getElementById(i);
  const lienzo=id('acanvas'),g=lienzo.getContext('2d',{willReadFrequently:true});
  let imagen=null;
  id('afile').onchange=e=>{
    const f=e.target.files[0];e.target.value='';
    if(!f||!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>30e6)return;
    const i=new Image();
    i.onload=()=>{
      const k=Math.min(1,600/i.width,2400/i.height);
      lienzo.width=i.width*k;lienzo.height=i.height*k;
      g.drawImage(i,0,0,lienzo.width,lienzo.height);
      URL.revokeObjectURL(i.src);imagen=i;id('adetect').disabled=false;id('ainfo').textContent='Página lista.';
    };
    i.src=URL.createObjectURL(f);
  };
  function globos(){
    const W=lienzo.width,H=lienzo.height,d=g.getImageData(0,0,W,H).data,visto=new Uint8Array(W*H),res=[];
    const claro=n=>d[n*4]>235&&d[n*4+1]>235&&d[n*4+2]>235;
    for(let s=0;s<W*H;s++){
      if(visto[s]||!claro(s))continue;
      const pila=[s];visto[s]=1;let area=0,x0=W,x1=0,y0=H,y1=0;
      while(pila.length){
        const n=pila.pop(),x=n%W,y=n/W|0;area++;
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        for(const v of [x>0?n-1:-1,x<W-1?n+1:-1,n-W,n+W])
          if(v>=0&&v<W*H&&!visto[v]&&claro(v)){visto[v]=1;pila.push(v)}
      }
      const w=x1-x0,h=y1-y0;
      if(area>W*W*.008&&w<W*.9&&area/(w*h)>.5)res.push([x0,y0,w,h]);
    }
    return res;
  }
  id('adetect').onclick=()=>{
    if(!imagen)return;
    g.drawImage(imagen,0,0,lienzo.width,lienzo.height);
    const r=globos();
    g.strokeStyle='#ff4d5a';g.lineWidth=4;r.forEach(c=>g.strokeRect(...c));
    id('ainfo').textContent=`Posibles globos encontrados: ${r.length}`;
  };
})();
