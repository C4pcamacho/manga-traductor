/* Motor modular de manga. Los detectores producen la misma forma de región. */
(() => {
  const detectors = new Map();
  let worker = null;
  let cancelVersion = 0;
  let workerResolve = null, workerReject = null;

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

  function mergeRegions(regions, width, height) {
    const list = regions.filter(r => Number.isFinite(r.x)&&Number.isFinite(r.y)&&Number.isFinite(r.w)&&Number.isFinite(r.h)&&r.w > 8 && r.h > 8)
      .map(r => {
        const x=clamp(Math.round(r.x),0,width),y=clamp(Math.round(r.y),0,height);
        return {
        x,y,
        w: Math.max(0,Math.min(Math.round(r.w),width-x)),
        h: Math.max(0,Math.min(Math.round(r.h),height-y)),
        kind: r.kind || "balloon",
        source: r.source || "adapter",
        confidence: r.confidence ?? .5,
        accepted: r.accepted !== false,
        text: r.text || "",
        language: r.language || "",
        words: r.words || []
      }}).filter(r=>r.w>8&&r.h>8);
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
        parent.text=[parent.text,r.text].filter(Boolean).filter((text,index,all)=>all.indexOf(text)===index).join(" ");
      }
    }
    return merged.sort((a,b) => a.y-b.y || a.x-b.x);
  }

  function isRecognizableText(text, language) {
    const compact=String(text||"").normalize("NFKC").replace(/\s+/g,"");
    if(language==="kor")return /[\uac00-\ud7a3]{2}/.test(compact)||/[A-Za-z]{3}/.test(compact);
    if(language==="jpn"||language==="jpn_vert")return /[\u3040-\u30ff\u3400-\u9fff]{2}/.test(compact)||/[A-Za-z]{3}/.test(compact);
    return /[A-Za-z]{2,}/.test(compact);
  }

  function boundsFromWords(words,width,height) {
    const boxes=words.map(word=>word.bbox);
    const x0=Math.min(...boxes.map(box=>box.x0)),y0=Math.min(...boxes.map(box=>box.y0));
    const x1=Math.max(...boxes.map(box=>box.x1)),y1=Math.max(...boxes.map(box=>box.y1));
    const pad=Math.max(8,Math.min(32,Math.round((y1-y0)*.8)));
    const left=clamp(Math.floor(x0-pad),0,width),top=clamp(Math.floor(y0-pad),0,height);
    const right=clamp(Math.ceil(x1+pad),0,width),bottom=clamp(Math.ceil(y1+pad),0,height);
    return{x:left,y:top,w:right-left,h:bottom-top};
  }

  function mergeNearbyTextRegions(regions,width,height,language) {
    const merged=[];
    for(const region of [...regions].sort((a,b)=>a.y-b.y||a.x-b.x)){
      let match=-1;
      for(let i=0;i<merged.length;i++){
        const other=merged[i];
        const overlapX=Math.max(0,Math.min(region.x+region.w,other.x+other.w)-Math.max(region.x,other.x));
        const overlapY=Math.max(0,Math.min(region.y+region.h,other.y+other.h)-Math.max(region.y,other.y));
        const gapX=Math.max(0,Math.max(region.x,other.x)-Math.min(region.x+region.w,other.x+other.w));
        const gapY=Math.max(0,Math.max(region.y,other.y)-Math.min(region.y+region.h,other.y+other.h));
        const sameLine=overlapY/Math.max(1,Math.min(region.h,other.h))>.35&&
          gapX<=Math.max(10,Math.min(region.h,other.h)*1.4);
        const stacked=overlapX/Math.max(1,Math.min(region.w,other.w))>.35&&
          gapY<=Math.max(10,Math.min(region.h,other.h)*1.4);
        const verticalJapanese=language.startsWith("jpn")&&overlapY/Math.max(1,Math.min(region.h,other.h))>.35&&
          gapX<=Math.max(10,Math.min(region.w,other.w)*1.4);
        const x0=Math.min(region.x,other.x),y0=Math.min(region.y,other.y);
        const x1=Math.max(region.x+region.w,other.x+other.w),y1=Math.max(region.y+region.h,other.y+other.h);
        if((sameLine||stacked||verticalJapanese)&&(x1-x0)*(y1-y0)<=width*height*.18){match=i;break}
      }
      if(match<0){merged.push({...region,words:[...region.words]});continue}
      const other=merged[match],x0=Math.min(region.x,other.x),y0=Math.min(region.y,other.y);
      const x1=Math.max(region.x+region.w,other.x+other.w),y1=Math.max(region.y+region.h,other.y+other.h);
      other.x=x0;other.y=y0;other.w=x1-x0;other.h=y1-y0;
      other.words.push(...region.words);
      other.text=[other.text,region.text].filter(Boolean).filter((text,index,all)=>all.indexOf(text)===index).join(" ");
      other.confidence=Math.max(other.confidence,region.confidence);
    }
    return merged;
  }

  async function confirmTextRegions(regions, recognize, language, width, height) {
    if(typeof recognize!=="function")throw new Error("Se necesita un reconocedor OCR");
    const pageArea=width*height;
    const candidates=regions.filter(region=>
      region.w>=20&&region.h>=20&&region.w<=width*.95&&region.h<=height*.85&&region.w*region.h<=pageArea*.42
    ).sort((a,b)=>a.w*a.h-b.w*b.h);
    const confirmed=[],errors=[];
    for(let i=0;i<candidates.length;i++){
      const candidate=candidates[i];
      try{
        const result=await recognize(candidate,i+1,candidates.length);
        const words=(result?.words||[]).filter(word=>{
          const box=word?.bbox;
          return typeof word?.text==="string"&&word.text.trim()&&
            (!Number.isFinite(word.confidence)||word.confidence>=35)&&box&&
            [box.x0,box.y0,box.x1,box.y1].every(Number.isFinite)&&box.x1>box.x0&&box.y1>box.y0;
        });
        if(!words.length||!isRecognizableText(result.text,language))continue;
        const scores=words.map(word=>word.confidence).filter(Number.isFinite);
        if(scores.length&&scores.reduce((sum,score)=>sum+score,0)/scores.length<45)continue;
        const bounds=boundsFromWords(words,width,height);
        confirmed.push({
          ...bounds,
          kind:"text-region",
          source:"ocr-confirmed",
          confidence:candidate.confidence||.68,
          text:result.text,
          language:result.language||language,
          words
        });
      }catch(error){
        const message=error?.message||String(error);
        errors.push({region:candidate,error:message});
        if(/sin conexión|network|failed to fetch|cancelad/i.test(message))break;
      }
    }
    return{regions:mergeRegions(mergeNearbyTextRegions(confirmed,width,height,language),width,height),errors};
  }

  function detectorClassic(canvas) {
    const maxDimension = 1200;
    const scale = Math.min(1, maxDimension/Math.max(canvas.width,canvas.height));
    const w = Math.max(1, Math.round(canvas.width*scale));
    const h = Math.max(1, Math.round(canvas.height*scale));
    const buffer = document.createElement("canvas");
    buffer.width=w; buffer.height=h;
    const ctx=buffer.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(canvas,0,0,w,h);
    const data=ctx.getImageData(0,0,w,h);
    return new Promise((resolve,reject)=>{
      if(worker) {
        worker.terminate();
        worker=null;
        workerReject?.(new Error("detección cancelada"));
      }
      worker=new Worker("manga-worker.js");
      workerResolve=resolve;
      workerReject=reject;
      worker.onmessage=event=>{
        worker=null;workerResolve=null;workerReject=null;
        resolve(event.data.regions||[]);
      };
      worker.onerror=e=>{
        worker=null;workerResolve=null;workerReject=null;
        reject(new Error(e.message||"falló el detector clásico"));
      };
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
      if(!detector){errors.push({adapter:name,error:"adaptador no registrado"});continue}
      try { regions.push(...await detector(canvas,options)); }
      catch(error){ errors.push({adapter:name,error:error.message||String(error)}); }
    }
    return {regions:mergeRegions(regions,canvas.width,canvas.height),errors};
  }

  function textMask(canvas, region, words) {
    const w=canvas.width,h=canvas.height;
    const x0=clamp(Math.floor(region.x),0,w),y0=clamp(Math.floor(region.y),0,h);
    const x1=clamp(Math.ceil(region.x+region.w),0,w),y1=clamp(Math.ceil(region.y+region.h),0,h);
    const rw=x1-x0,rh=y1-y0,mask=new Uint8Array(Math.max(0,rw*rh));
    const boxes=words?.filter(v=>v&&v.bbox);
    if(boxes?.length){
      for(const word of boxes){
        const b=word.bbox;
          const bx0=clamp(Math.floor(b.x0),x0,x1), by0=clamp(Math.floor(b.y0),y0,y1);
          const bx1=clamp(Math.ceil(b.x1),x0,x1), by1=clamp(Math.ceil(b.y1),y0,y1);
          for(let y=by0;y<by1;y++)for(let x=bx0;x<bx1;x++)mask[(y-y0)*rw+x-x0]=1;
      }
    }else if(rw&&rh){
      const ctx=canvas.getContext("2d",{willReadFrequently:true});
        const data=ctx.getImageData(x0,y0,rw,rh).data;
        for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
          const i=(y*rw+x)*4;
        const lum=data[i]*.299+data[i+1]*.587+data[i+2]*.114;
          if(lum<125)mask[y*rw+x]=1;
      }
    }
    return {x:x0,y:y0,width:rw,height:rh,data:mask};
  }

  function inpaintRegion(canvas, region, words, preparedMask) {
    const ctx=canvas.getContext("2d",{willReadFrequently:true});
    const x0=clamp(Math.floor(region.x),0,canvas.width);
    const y0=clamp(Math.floor(region.y),0,canvas.height);
    const x1=clamp(Math.ceil(region.x+region.w),0,canvas.width);
    const y1=clamp(Math.ceil(region.y+region.h),0,canvas.height);
    if(x1<=x0||y1<=y0)return;
    const rw=x1-x0,rh=y1-y0;
    if(rw*rh>4_000_000)throw new Error("la región es demasiado grande para limpiar con seguridad; redúcela en la revisión");
    const image=ctx.getImageData(x0,y0,rw,rh);
    const mask2=new Uint8Array(rw*rh);
    const fullMask=preparedMask||textMask(canvas,region,words);
    if(fullMask.width!==rw||fullMask.height!==rh)return;
    mask2.set(fullMask.data);
    const pixelsToClean=mask2.reduce((sum,value)=>sum+value,0);
    if(!pixelsToClean)return 0;
    const maxPasses=Math.min(80,Math.max(rw,rh));
    for(let pass=0;pass<maxPasses;pass++){
      let changed=false;
      const filled=[];
      for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
        const p=y*rw+x;if(!mask2[p])continue;
        let r=0,g=0,b=0,a=0,n=0;
        for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
          const nx=x+dx,ny=y+dy;
          if(nx<0||ny<0||nx>=rw||ny>=rh||mask2[ny*rw+nx])continue;
          const i=(ny*rw+nx)*4;r+=image.data[i];g+=image.data[i+1];b+=image.data[i+2];a+=image.data[i+3];n++;
        }
        if(n){
          filled.push([p,r/n,g/n,b/n,a/n]);changed=true;
        }
      }
      for(const [p,r,g,b,a] of filled){const i=p*4;image.data[i]=r;image.data[i+1]=g;image.data[i+2]=b;image.data[i+3]=a;mask2[p]=0}
      if(!changed)break;
    }
    ctx.putImageData(image,x0,y0);
    return pixelsToClean;
  }

  function cancel() {
    cancelVersion++;
    if(worker){worker.terminate();worker=null;workerReject?.(new Error("detección cancelada"));workerResolve=null;workerReject=null}
  }

  function createZip(archivos){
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
    if(!t)throw new Error("no hay páginas para exportar");
    if(t>65535||pos>0xffffffff||tam>0xffffffff)throw new Error("el capítulo supera el límite del formato ZIP clásico");
    return new Blob([...partes,...indice,new Uint8Array([...num(0x06054b50,4),...num(0,4),...num(t,2),...num(t,2),...num(tam,4),...num(pos,4),...num(0,2)])],{type:"application/zip"});
  }

  register("clasico", detectorClassic);
  window.MangaEngine={
    register, detect, mergeRegions, isRecognizableText, confirmTextRegions, textMask, inpaintRegion, createZip, cancel,
    cancelVersion:()=>cancelVersion
  };
})();
