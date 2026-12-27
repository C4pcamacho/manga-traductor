/* Detección clásica local. Sin red, sin modelos ni datos externos. */
self.respaldo = ({ data }) => {
  const { width, height, pixels, scale } = data;
  if (!width || !height || !pixels) {
    self.postMessage({ regions: [] });
    return;
  }

  const image = new Uint8ClampedArray(pixels);
  const seen = new Uint8Array(width * height);
  const regions = [];

  function component(match, minimum, maximum) {
    for (let seed = 0; seed < width * height; seed++) {
      if (seen[seed]) continue;
      const offset = seed * 4;
      if (!match(offset)) continue;
      seen[seed] = 1;
      const stack = [seed];
      let area = 0, x0 = width, y0 = height, x1 = 0, y1 = 0;
      while (stack.length) {
        const position = stack.pop();
        const x = position % width, y = (position / width) | 0;
        area++;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (x > 0) push(position - 1);
        if (x + 1 < width) push(position + 1);
        if (y > 0) push(position - width);
        if (y + 1 < height) push(position + width);
      }
      if (area < minimum || area > maximum) continue;
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      const fill = area / (w * h);
      if (w < 18 || h < 12 || w > width * .95 || h > height * .95) continue;
      if (fill < .28) continue;
      const pad = Math.max(3, Math.round(Math.min(w, h) * .035));
      regions.push({
        x: (Math.max(0, x0 - pad)) / scale,
        y: (Math.max(0, y0 - pad)) / scale,
        w: (Math.min(width, x1 + pad + 1) - Math.max(0, x0 - pad)) / scale,
        h: (Math.min(height, y1 + pad + 1) - Math.max(0, y0 - pad)) / scale,
        kind: "balloon",
        source: "clasico",
        confidence: Math.min(.92, .42 + fill * .45)
      });

      function push(next) {
        if (seen[next]) return;
        const i = next * 4;
        if (match(i)) {
          seen[next] = 1;
          stack.push(next);
        }
      }
    }
  }

  component(i => {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    return r > 218 && g > 218 && b > 218;
  }, Math.max(220, width * height * .00008), width * height * .65);

  seen.fill(0);
  component(i => {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    return r < 78 && g < 78 && b < 78;
  }, Math.max(220, width * height * .00008), width * height * .65);

  const textSeen = new Uint8Array(width * height);
  const textRegions = [];
  function dark(i) {
    const r = image[i], g = image[i + 1], b = image[i + 2];
    const lum = r * .299 + g * .587 + b * .114;
    return lum < 105;
  }
  for (let seed = 0; seed < width * height; seed++) {
    if (textSeen[seed]) continue;
    const i = seed * 4;
    if (!dark(i)) continue;
    textSeen[seed] = 1;
    const stack = [seed];
    let x0 = width, y0 = height, x1 = 0, y1 = 0, area = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % width, y = (p / width) | 0;
      area++; x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const next of [x > 0 ? p - 1 : -1, x + 1 < width ? p + 1 : -1, y > 0 ? p - width : -1, y + 1 < height ? p + width : -1, x > 0 && y > 0 ? p - width - 1 : -1, x + 1 < width && y + 1 < height ? p + width + 1 : -1]) {
        if (next >= 0 && !textSeen[next] && dark(next * 4)) {
          textSeen[next] = 1;
          stack.push(next);
        }
      }
    }
    const w = x1 - x0 + 1, h = y1 - y0 + 1;
    if (area >= 3 && w > 3 && h > 3 && w < width * .5 && h < height * .5) {
      textRegions.push({ x0, y0, x1, y1, area });
    }
  }

  const u = width / 1200;
  const merged = [];
  const gx = 10 * u, gy = 11 * u;
  for (const r of textRegions) {
    let placed = false;
    for (const m of merged) {
      const hx = Math.max(m.x0, r.x0) - Math.min(m.x1, r.x1);
      const hy = Math.max(m.y0, r.y0) - Math.min(m.y1, r.y1);
      const sv = (Math.min(m.y1, r.y1) - Math.max(m.y0, r.y0)) / Math.max(1, Math.min(m.y1-m.y0, r.y1-r.y0));
      const sh = (Math.min(m.x1, r.x1) - Math.max(m.x0, r.x0)) / Math.max(1, Math.min(m.x1-m.x0, r.x1-r.x0));
      if ((hx <= 0 && hy <= 0) || (sv > .5 && hx <= gx) || (sh > .5 && hy <= gy)) {
        m.x0 = Math.min(m.x0, r.x0); m.y0 = Math.min(m.y0, r.y0);
        m.x1 = Math.max(m.x1, r.x1); m.y1 = Math.max(m.y1, r.y1);
        m.area += r.area; placed = true; break;
      }
    }
    if (!placed) merged.push({ ...r });
  }
  for (const r of merged) {
    const w = r.x1-r.x0+1, h = r.y1-r.y0+1;
    if (r.area >= 18 && w > 30*u && h > 12*u) {
      const pad = 5*u;
      regions.push({
        x: Math.max(0, r.x0-pad)/scale,
        y: Math.max(0, r.y0-pad)/scale,
        w: (Math.min(width, r.x1+pad+1)-Math.max(0,r.x0-pad))/scale,
        h: (Math.min(height,r.y1+pad+1)-Math.max(0,r.y0-pad))/scale,
        kind: "text-region",
        source: "clasico",
        confidence: .68
      });
    }
  }

  self.postMessage({ regions });
};

function buscarTexto(d,W,H){
  const lum=n=>d[n*4]*.3+d[n*4+1]*.6+d[n*4+2]*.1,visto=new Uint8Array(W*H),letras=[],u=W/1200;
  for(let s=0;s<W*H;s++){
    if(visto[s]||lum(s)>150)continue;
    const pila=[s];visto[s]=1;let x0=W,x1=0,y0=H,y1=0;
    while(pila.length){
      const n=pila.pop(),x=n%W,y=n/W|0;
      x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      for(const v of [x>0?n-1:-1,x<W-1?n+1:-1,n-W,n+W,n-W-1,n-W+1,n+W-1,n+W+1])
        if(v>=0&&v<W*H&&!visto[v]&&lum(v)<=150){visto[v]=1;pila.push(v)}
    }
    const w=x1-x0+1,h=y1-y0+1;
    if(w>45*u||h>45*u||w*h<6*u*u)continue;
    let claro=0,total=0;const m=Math.max(2,Math.round(4*u));
    for(let x=x0-m;x<=x1+m;x+=2)for(const y of [y0-m,y1+m])if(x>=0&&x<W&&y>=0&&y<H){total++;if(lum(y*W+x)>200)claro++}
    for(let y=y0-m;y<=y1+m;y+=2)for(const x of [x0-m,x1+m])if(x>=0&&x<W&&y>=0&&y<H){total++;if(lum(y*W+x)>200)claro++}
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
  const globo=new Int32Array(W*H),areas=[0];
  for(let s0=0;s0<W*H;s0++){
    if(globo[s0]||lum(s0)<=200)continue;
    const id=areas.length,pila=[s0];globo[s0]=id;let area=0;
    while(pila.length){
      const n=pila.pop(),x=n%W;area++;
      for(const v of [x>0?n-1:-1,x<W-1?n+1:-1,n-W,n+W])if(v>=0&&v<W*H&&!globo[v]&&lum(v)>200){globo[v]=id;pila.push(v)}
    }
    areas.push(area);
  }
  const deQuien=a=>{
    const votos={},m=Math.max(2,Math.round(5*u)),cy=(a.y0+a.y1)>>1,cx=(a.x0+a.x1)>>1;
    for(const[x,y]of [[a.x0-m,cy],[a.x1+m,cy],[cx,a.y0-m],[cx,a.y1+m],[a.x0-m,a.y0-m],[a.x1+m,a.y1+m]])
      if(x>=0&&x<W&&y>=0&&y<H){const g=globo[y*W+x];if(g)votos[g]=(votos[g]||0)+1}
    return+Object.keys(votos).sort((p,q)=>votos[q]-votos[p])[0]||0;
  };
  for(const a of letras)a.g=deQuien(a);
  unido=true;
  while(unido){
    unido=false;
    for(let i=0;i<letras.length;i++)for(let j=letras.length-1;j>i;j--){
      const a=letras[i],b=letras[j];
      if(!a.g||a.g!==b.g||areas[a.g]>W*H*.12)continue;
      const ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),oy=Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0);
      const wm=Math.max(1,Math.min(a.x1-a.x0,b.x1-b.x0)),hm=Math.max(1,Math.min(a.y1-a.y0,b.y1-b.y0));
      if((ox/wm>.5&&-oy<=Math.min(40*u,hm*1.3))||(oy/hm>.7&&-ox<=Math.min(40*u,hm*1.8))){
        a.x0=Math.min(a.x0,b.x0);a.y0=Math.min(a.y0,b.y0);a.x1=Math.max(a.x1,b.x1);a.y1=Math.max(a.y1,b.y1);a.n+=b.n;letras.splice(j,1);unido=true;
      }
    }
  }
  unido=true;
  while(unido){
    unido=false;
    for(let i=0;i<letras.length;i++)for(let j=letras.length-1;j>i;j--){
      const a=letras[i],b=letras[j],ox=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0),hueco=Math.max(a.y0,b.y0)-Math.min(a.y1,b.y1);
      if(ox>.8*Math.min(a.x1-a.x0,b.x1-b.x0)&&hueco<=14*u){
        a.x0=Math.min(a.x0,b.x0);a.y0=Math.min(a.y0,b.y0);a.x1=Math.max(a.x1,b.x1);a.y1=Math.max(a.y1,b.y1);a.n+=b.n;letras.splice(j,1);unido=true;
      }
    }
  }
  const p=6*u;
  return letras.filter(a=>a.n>=4&&a.x1-a.x0>30*u&&a.y1-a.y0>12*u)
    .map(a=>({x:Math.max(0,a.x0-p),y:Math.max(0,a.y0-p),w:Math.min(W,a.x1+p)-Math.max(0,a.x0-p),h:Math.min(H,a.y1+p)-Math.max(0,a.y0-p)}))
    .sort((a,b)=>a.y-b.y||a.x-b.x);
}

self.onmessage=event=>{
  const{width,height,pixels,scale}=event.data;
  const regions=buscarTexto(new Uint8ClampedArray(pixels),width,height).slice(0,40)
    .map(r=>({x:r.x/scale,y:r.y/scale,w:r.w/scale,h:r.h/scale,kind:'balloon',source:'letras',confidence:.7}));
  if(regions.length)self.postMessage({regions});
  else self.respaldo(event);
};
