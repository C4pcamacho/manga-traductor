/* Motor modular de manga. Los detectores producen la misma forma de región. */
(() => {
  const detectors = new Map();
  let worker = null;
  let cancelVersion = 0;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function mergeRegions(regions, width, height) {
    const list = regions.filter(r => r.w > 8 && r.h > 8)
      .map(r => ({
        x: clamp(Math.round(r.x), 0, width),
        y: clamp(Math.round(r.y), 0, height),
        w: clamp(Math.round(r.w), 8, width),
        h: clamp(Math.round(r.h), 8, height),
        kind: r.kind || "balloon",
        source: r.source || "adapter",
        confidence: r.confidence ?? .5,
        accepted: r.accepted !== false,
        words: r.words || []
      }));
    const merged = [];
    for (const r of list.sort((a,b) => b.confidence-a.confidence)) {
      let parent = null;
      for (const m of merged) {
        const ix = Math.max(0, Math.min(r.x+r.w, m.x+m.w)-Math.max(r.x,m.x));
        const iy = Math.max(0, Math.min(r.y+r.h, m.y+m.h)-Math.max(r.y,m.y));
        const inter = ix*iy;
        const union = r.w*r.h+m.w*m.h-inter;
        const contained = r.x>=m.x && r.y>=m.y && r.x+r.w<=m.x+m.w && r.y+r.h<=m.y+m.h;
        if (union && inter/union>.25 || contained) { parent=m; break; }
      }
      if (!parent) merged.push(r);
      else {
        const x0=Math.min(parent.x,r.x), y0=Math.min(parent.y,r.y);
        const x1=Math.max(parent.x+parent.w,r.x+r.w), y1=Math.max(parent.y+parent.h,r.y+r.h);
        parent.x=x0; parent.y=y0; parent.w=x1-x0; parent.h=y1-y0;
        parent.confidence=Math.max(parent.confidence,r.confidence);
        parent.source=parent.source===r.source?parent.source:`${parent.source}+${r.source}`;
        parent.words=[...parent.words,...r.words];
      }
    }
    return merged.sort((a,b) => a.y-b.y || a.x-b.x);
  }

  function detectorClassic(canvas) {
    const maxWidth = 1200;
    const scale = Math.min(1, maxWidth/canvas.width);
    const w = Math.max(1, Math.round(canvas.width*scale));
    const h = Math.max(1, Math.round(canvas.height*scale));
    const buffer = document.createElement("canvas");
    buffer.width=w; buffer.height=h;
    const ctx=buffer.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(canvas,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h);
    return new Promise((resolve,reject)=>{
      if(worker) worker.terminate();
      worker=new Worker("manga-worker.js");
      worker.onmessage=event=>resolve(event.data.regions||[]);
      worker.onerror=e=>reject(new Error(e.message||"falló el detector clásico"));
      worker.postMessage({width:w,height:h,pixels:data.data.buffer,scale},{transfer:[data.data.buffer]});
    });
  }

  function register(name, detector) {
    if(typeof detector!=="function") throw new Error("El detector debe ser una función");
    detectors.set(name, detector);
  }

  async function detect(canvas, options={}) {
    const active=options.detectors?.length ? options.detectors : ["clasico"];
    const regions=[];
    const errors=[];
    for(const name of active) {
      const detector=detectors.get(name);
      if(!detector) continue;
      try { regions.push(...await detector(canvas,options)); }
      catch(error){ errors.push({adapter:name,error:error.message||String(error)}); }
    }
    return {regions:mergeRegions(regions,canvas.width,canvas.height),errors};
  }

  function textMask(canvas, region, words) {
    const w=canvas.width,h=canvas.height;
    const mask=new Uint8Array(w*h);
    const boxes=words?.filter(v=>v&&v.bbox);
    if(boxes?.length){
      for(const word of boxes){
        const b=word.bbox;
        const x0=clamp(Math.floor(b.x0),0,w), y0=clamp(Math.floor(b.y0),0,h);
        const x1=clamp(Math.ceil(b.x1),0,w), y1=clamp(Math.ceil(b.y1),0,h);
        for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)mask[y*w+x]=1;
      }
    }else{
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
      const x0=clamp(region.x|0,0,w), y0=clamp(region.y|0,0,h);
      const x1=clamp(x0+region.w|0,0,w), y1=clamp(y0+region.h|0,0,h);
      const data=ctx.getImageData(x0,y0,x1-x0,y1-y0).data;
      for(let y=0;y<y1-y0;y++)for(let x=0;x<x1-x0;x++){
        const i=(y*(x1-x0)+x)*4;
        const lum=data[i]*.299+data[i+1]*.587+data[i+2]*.114;
        if(lum<125)mask[(y+y0)*w+x+x0]=1;
      }
    }
    return mask;
  }

  function inpaintRegion(canvas, region, words) {
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    const x0=clamp(Math.floor(region.x),0,canvas.width);
    const y0=clamp(Math.floor(region.y),0,canvas.height);
    const x1=clamp(Math.ceil(region.x+region.w),0,canvas.width);
    const y1=clamp(Math.ceil(region.y+region.h),0,canvas.height);
    if(x1<=x0||y1<=y0)return;
    const rw=x1-x0,rh=y1-y0;
    const image=ctx.getImageData(x0,y0,rw,rh);
    const mask2=new Uint8Array(rw*rh);
    const fullMask=textMask(canvas,region,words);
    for(let y=0;y<rh;y++)for(let x=0;x<rw;x++)
      mask2[y*rw+x]=fullMask[(y+y0)*canvas.width+x+x0];
    const original=new Uint8ClampedArray(image.data);
    for(let pass=0;pass<18;pass++){
      let changed=false;
      for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
        const p=y*rw+x;if(!mask2[p])continue;
        let r=0,g=0,b=0,a=0,n=0;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const nx=x+dx,ny=y+dy;
          if(nx<0||ny<0||nx>=rw||ny>=rh||mask2[ny*rw+nx])continue;
          const i=(ny*rw+nx)*4;r+=original[i];g+=original[i+1];b+=original[i+2];a+=original[i+3];n++;
        }
        if(n){
          const i=p*4;image.data[i]=r/n;image.data[i+1]=g/n;image.data[i+2]=b/n;image.data[i+3]=a/n;
          mask2[p]=0;changed=true;
        }
      }
      if(!changed)break;
    }
    ctx.putImageData(image,x0,y0);
  }

  function cancel() {
    cancelVersion++;
    if(worker){worker.terminate();worker=null;}
  }

  register("clasico", detectorClassic);
  window.MangaEngine={
    register, detect, mergeRegions, textMask, inpaintRegion, cancel,
    cancelVersion:()=>cancelVersion
  };
})();
