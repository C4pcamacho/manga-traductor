const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = name => fs.readFileSync(path.join(root,name),"utf8");

function loadEngine() {
  const context = {
    window: {},
    Blob,
    TextEncoder,
    document: {
      createElement: () => ({width:0,height:0,getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(16)}}}}})
    }
  };
  vm.runInNewContext(read("manga-engine.js"), context, {filename:"manga-engine.js"});
  return context.window.MangaEngine;
}

function loadTranslationWorker() {
  const messages=[];
  const calls=[];
  const self={crossOriginIsolated:true,postMessage:message=>messages.push(message)};
  const env={useBrowserCache:false,backends:{onnx:{wasm:{numThreads:0}}}};
  const source=read("translation-worker.js")
    .replace('import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1")',"__loadTransformers()");
  vm.runInNewContext(source,{
    self,
    navigator:{hardwareConcurrency:8},
    __loadTransformers:async()=>({
      env,
      pipeline:async(task,model,options)=>{
        calls.push({task,model,options});
        options.progress_callback({status:"progress",progress:55});
        return async text=>[{translation_text:`translated ${text}`}];
      }
    })
  },{filename:"translation-worker.js"});
  return{messages,calls,self,env};
}

function loadPDFExporter() {
  const window={};
  vm.runInNewContext(read("pdf-export.js"),{
    window,
    TextEncoder,
    Uint8Array,
    Blob,
    URL,
    document:{createElement:()=>({click(){}})},
    setTimeout:()=>1,
  },{filename:"pdf-export.js"});
  return window.MangaPDF;
}

function pixelCanvas(width,height,color=[255,255,255,255]) {
  const data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<data.length;i+=4)data.set(color,i);
  const canvas={width,height};
  canvas.getContext=()=>({
    drawImage(){},
    getImageData(x,y,w,h){
      const out=new Uint8ClampedArray(w*h*4);
      for(let row=0;row<h;row++)for(let col=0;col<w;col++){
        const src=((y+row)*width+x+col)*4,dst=(row*w+col)*4;
        out.set(data.subarray(src,src+4),dst);
      }
      return {data:out,width:w,height:h};
    },
    putImageData(image,x,y){
      for(let row=0;row<image.height;row++)for(let col=0;col<image.width;col++){
        const src=(row*image.width+col)*4,dst=((y+row)*width+x+col)*4;
        data.set(image.data.subarray(src,src+4),dst);
      }
    }
  });
  canvas.pixel=(x,y)=>Array.from(data.subarray((y*width+x)*4,(y*width+x)*4+4));
  canvas.rect=(x0,y0,x1,y1,color)=>{
    for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)data.set(color,(y*width+x)*4);
  };
  return canvas;
}

test("the adapter engine merges overlapping regions", () => {
  const engine=loadEngine();
  const regions=engine.mergeRegions([
    {x:10,y:10,w:100,h:50,kind:"balloon",source:"clasico",confidence:.7},
    {x:12,y:12,w:96,h:48,kind:"text-region",source:"ocr",confidence:.9},
    {x:300,y:300,w:20,h:20,kind:"balloon",source:"clasico",confidence:.8}
  ],500,500);
  assert.equal(regions.length,2);
  assert.match(regions[0].source,/clasico/);
  assert.match(regions[0].source,/ocr/);
  assert.ok(regions[0].confidence>=.9);
});

test("the engine exposes cancel and reusable detector adapters", () => {
  const engine=loadEngine();
  let calls=0;
  engine.register("prueba",async()=>{calls++;return[{x:20,y:20,w:40,h:30,confidence:.9}]});
  assert.equal(typeof engine.detect,"function");
  assert.equal(typeof engine.textMask,"function");
  assert.equal(typeof engine.inpaintRegion,"function");
  assert.equal(typeof engine.cancel,"function");
  engine.cancel();
  assert.equal(calls,0);
});

test("the browser module preserves the current OCR/translation entry points", () => {
  const local=read("local.js");
  const fx=read("fx.js");
  assert.match(local,/window\.extraerTextoOCR=async/);
  assert.match(local,/ocrCache/);
  assert.match(local,/window\.cancelarMangaOCR=/);
  assert.match(local,/caja\.ocr\?\.text/);
  assert.match(local,/new Worker\('translation-worker\.js'/);
  assert.match(local,/confirmarCambio\(original,frase\)/);
  assert.match(local,/window\.traducirZona=async/);
  const translationWorker=read("translation-worker.js");
  assert.match(translationWorker,/env\.useBrowserCache\s*=\s*true/);
  assert.match(translationWorker,/numThreads/);
  assert.match(fx,/'Preparando el traductor…':'Preparing translator…'/);
  assert.match(fx,/Downloading translator…/);
  assert.match(local,/finally\{ocupado=false\}/);
  assert.match(local,/paginaActual/);
});

test("automatic review is wired to detector, region editing and cancellation", () => {
  const automatic=read("auto.js");
  assert.match(automatic,/MangaEngine\.detect/);
  assert.match(automatic,/MangaEngine\.confirmTextRegions/);
  assert.match(automatic,/caja\.ocr=/);
  assert.match(automatic,/arevisioncanvas/);
  assert.match(automatic,/arrastreRevision/);
  assert.match(automatic,/aacancelar/);
  assert.match(automatic,/r\.accepted/);
  assert.match(automatic,/MangaEngine\.cancel/);
  assert.match(automatic,/cancelarMangaOCR/);
});

test("inpainting masks OCR boxes and does not replace the whole balloon", () => {
  const engine=read("manga-engine.js");
  const local=read("local.js");
  assert.match(engine,/function textMask/);
  assert.match(engine,/for\(const word of boxes\)/);
  assert.match(engine,/fullMask/);
  assert.match(local,/MangaEngine\.inpaintRegion/);
  assert.match(local,/OCR no proporcionó cajas seguras/);
});

test("the worker implements local regions and the app cache includes both engine files", () => {
  const worker=read("manga-worker.js");
  const sw=read("sw.js");
  assert.match(worker,/kind: "balloon"/);
  assert.match(worker,/kind: "text-region"/);
  assert.match(worker,/self\.postMessage/);
  assert.match(sw,/manga-engine\.js/);
  assert.match(sw,/manga-worker\.js/);
  assert.match(sw,/new Request\(new URL\(file,self\.registration\.scope\),\{cache:'reload'\}\)/);
});

test("OCR mask removes a word box without erasing neighboring line art", () => {
  const engine=loadEngine(),canvas=pixelCanvas(40,30);
  canvas.rect(5,5,35,6,[0,0,0,255]);
  canvas.rect(5,24,35,25,[0,0,0,255]);
  canvas.rect(5,5,6,25,[0,0,0,255]);
  canvas.rect(34,5,35,25,[0,0,0,255]);
  canvas.rect(14,12,20,18,[0,0,0,255]);
  const word={bbox:{x0:14,y0:12,x1:20,y1:18},text:"A"};
  const region={x:5,y:5,w:30,h:20};
  const mask=engine.textMask(canvas,region,[word]);
  assert.equal(mask.width,30);
  assert.ok(mask.data.some(Boolean));
  const cleaned=engine.inpaintRegion(canvas,region,[word],mask);
  assert.ok(cleaned>0);
  assert.ok(canvas.pixel(16,14)[0]>180);
  assert.deepEqual(canvas.pixel(5,10).slice(0,3),[0,0,0]);
});

test("chapter ZIP preserves every page in the central directory", async () => {
  const engine=loadEngine();
  const zip=await engine.createZip([
    ["001.png",new Uint8Array([1,2,3])],
    ["002.png",new Uint8Array([4,5,6,7])]
  ]).arrayBuffer();
  const bytes=new Uint8Array(zip),view=new DataView(zip);
  let end=-1;
  for(let i=bytes.length-22;i>=0;i--)if(view.getUint32(i,true)===0x06054b50){end=i;break}
  assert.notEqual(end,-1);
  assert.equal(view.getUint16(end+10,true),2);
  const directory=view.getUint32(end+16,true),names=[];
  let offset=directory;
  for(let i=0;i<2;i++){
    assert.equal(view.getUint32(offset,true),0x02014b50);
    const n=view.getUint16(offset+28,true),extra=view.getUint16(offset+30,true),comment=view.getUint16(offset+32,true);
    names.push(new TextDecoder().decode(bytes.subarray(offset+46,offset+46+n)));
    offset+=46+n+extra+comment;
  }
  assert.deepEqual(names,["001.png","002.png"]);
});

test("classic worker detects a synthetic balloon and text region with valid boxes", () => {
  const width=240,height=180;
  const pixels=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<pixels.length;i+=4)pixels.set([255,255,255,255],i);
  const paint=(x,y,color)=>pixels.set(color,(y*width+x)*4);
  for(let x=40;x<200;x++){paint(x,35,[0,0,0,255]);paint(x,145,[0,0,0,255])}
  for(let y=35;y<146;y++){paint(40,y,[0,0,0,255]);paint(199,y,[0,0,0,255])}
  for(let x=90;x<114;x++)for(let y=80;y<94;y++)paint(x,y,[0,0,0,255]);
  const result={},self={postMessage:value=>Object.assign(result,value)};
  vm.runInNewContext(read("manga-worker.js"),{self},{filename:"manga-worker.js"});
  self.onmessage({data:{width,height,pixels:pixels.buffer,scale:1}});
  assert.ok(result.regions.some(region=>region.kind==="balloon"));
  assert.ok(result.regions.some(region=>region.kind==="text-region"));
  assert.ok(result.regions.every(region=>region.x>=0&&region.y>=0&&region.x+region.w<=width&&region.y+region.h<=height));
});

test("OCR confirmation filters artwork and narrows detections to recognized words", async () => {
  const engine=loadEngine();
  const result=await engine.confirmTextRegions([
    {x:10,y:10,w:220,h:180,kind:"balloon",source:"clasico",confidence:.8},
    {x:250,y:30,w:40,h:30,kind:"text-region",source:"clasico",confidence:.68}
  ],async region=>region.x===10
    ?{text:"こんにちは",language:"jpn",words:[{text:"こんにちは",bbox:{x0:80,y0:80,x1:145,y1:100}}]}
    :{text:"",words:[]},
  "jpn",400,300);

  assert.equal(result.errors.length,0);
  assert.equal(result.regions.length,1);
  assert.equal(result.regions[0].kind,"text-region");
  assert.equal(result.regions[0].source,"ocr-confirmed");
  assert.ok(result.regions[0].x>=48&&result.regions[0].x<80);
  assert.ok(result.regions[0].x+result.regions[0].w<=177);
  assert.equal(result.regions[0].text,"こんにちは");
  assert.equal(result.regions[0].language,"jpn");
});

test("OCR confirmation recognizes Japanese, Korean and English without accepting noise", () => {
  const engine=loadEngine();
  assert.equal(engine.isRecognizableText("こんにちは","jpn"),true);
  assert.equal(engine.isRecognizableText("안녕하세요","kor"),true);
  assert.equal(engine.isRecognizableText("hello world","eng"),true);
  assert.equal(engine.isRecognizableText("~~~~","jpn"),false);
});

test("OCR confirmation reports inference errors and stops after a network failure", async () => {
  const engine=loadEngine();
  let calls=0;
  const result=await engine.confirmTextRegions([
    {x:10,y:10,w:50,h:40,kind:"text-region"},
    {x:80,y:10,w:50,h:40,kind:"text-region"}
  ],async()=>{calls++;throw new Error("network unavailable")},"eng",200,100);

  assert.equal(calls,1);
  assert.equal(result.regions.length,0);
  assert.match(result.errors[0].error,/network/);
});

test("translation models load and infer in the dedicated worker with browser caching", async () => {
  const worker=loadTranslationWorker();
  worker.self.onmessage({data:{id:1,model:"opus-mt-ja-en",text:"猫"}});
  worker.self.onmessage({data:{id:2,model:"opus-mt-ja-en",text:"犬"}});
  for(let i=0;i<20&&!worker.messages.some(message=>message.type==="result"&&message.id===2);i++)
    await new Promise(resolve=>setTimeout(resolve,0));

  assert.equal(worker.calls.length,1);
  assert.equal(worker.env.useBrowserCache,true);
  assert.equal(worker.env.backends.onnx.wasm.numThreads,4);
  assert.ok(worker.messages.some(message=>message.type==="progress"&&message.progress.progress===55));
  assert.equal(worker.messages.filter(message=>message.type==="result").length,2);
  assert.ok(worker.messages.every(message=>message.type!=="error"));
});

test("translation worker rejects unapproved model identifiers", async () => {
  const worker=loadTranslationWorker();
  worker.self.onmessage({data:{id:1,model:"unknown-model",text:"test"}});
  for(let i=0;i<10&&!worker.messages.some(message=>message.type==="error");i++)
    await new Promise(resolve=>setTimeout(resolve,0));
  assert.match(worker.messages.find(message=>message.type==="error").error,/no permitido/);
  assert.equal(worker.calls.length,0);
});

test("manual PDF export creates a valid one-page PDF with consistent xref offsets", async () => {
  const pdf=loadPDFExporter();
  let requestedType="",requestedQuality=0;
  const canvas={
    width:80,
    height:40,
    toBlob(callback,type,quality){
      requestedType=type;requestedQuality=quality;
      callback(new Blob([Uint8Array.from([0xff,0xd8,0xff,0xd9])],{type}));
    }
  };
  const blob=await pdf.createPDF(canvas);
  const bytes=new Uint8Array(await blob.arrayBuffer());
  const contents=new TextDecoder().decode(bytes);
  const xrefOffset=Number(contents.match(/startxref\n(\d+)/)[1]);
  const xrefBytes=new TextEncoder().encode("xref\n0 6\n");
  const xrefPosition=bytes.findIndex((_,index)=>xrefBytes.every((value,offset)=>bytes[index+offset]===value));
  assert.equal(blob.type,"application/pdf");
  assert.equal(requestedType,"image/jpeg");
  assert.equal(requestedQuality,.94);
  assert.match(contents,/\/MediaBox \[0 0 80 40\]/);
  assert.match(contents,/\/Filter \/DCTDecode/);
  assert.equal(xrefOffset,xrefPosition);
  const entries=new TextDecoder().decode(bytes.slice(xrefOffset)).split("\n").slice(3,8);
  for(let id=1;id<=5;id++){
    const offset=Number(entries[id-1].slice(0,10));
    assert.equal(new TextDecoder().decode(bytes.slice(offset,offset+`${id} 0 obj`.length)),`${id} 0 obj`);
  }
});

test("first-run guide and manual PDF action are wired and cached offline", () => {
  const html=read("index.html");
  const app=read("app.js");
  const fx=read("fx.js");
  const serviceWorker=read("sw.js");
  assert.match(html,/id="bienvenida"[^>]*aria-modal="true"/);
  assert.match(html,/id="guia-siguiente"/);
  assert.match(html,/GUÍA ANIMADA/);
  assert.match(html,/id="savepdf"/);
  assert.ok(fx.includes("^Paso (\\d+) de"));
  assert.match(app,/bienvenida\(!localStorage\.getItem\('visto'\)\)/);
  assert.match(app,/MangaPDF\.download\(c,name\+'-traducida\.pdf'\)/);
  assert.match(serviceWorker,/pdf-export\.js/);
});
