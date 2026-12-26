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
    document: {
      createElement: () => ({width:0,height:0,getContext(){return {drawImage(){},getImageData(){return {data:new Uint8ClampedArray(16)}}}}})
    }
  };
  vm.runInNewContext(read("manga-engine.js"), context, {filename:"manga-engine.js"});
  return context.window.MangaEngine;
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
  assert.match(local,/window\.extraerTextoOCR=async/);
  assert.match(local,/ocrCache/);
  assert.match(local,/window\.traducirZona=async/);
  assert.match(local,/finally\{ocupado=false\}/);
  assert.match(local,/paginaActual/);
});

test("automatic review is wired to detector, region editing and cancellation", () => {
  const automatic=read("auto.js");
  assert.match(automatic,/MangaEngine\.detect/);
  assert.match(automatic,/arevisioncanvas/);
  assert.match(automatic,/arrastreRevision/);
  assert.match(automatic,/aacancelar/);
  assert.match(automatic,/r\.accepted/);
  assert.match(automatic,/MangaEngine\.cancel/);
});

test("inpainting masks OCR boxes and does not replace the whole balloon", () => {
  const engine=read("manga-engine.js");
  const local=read("local.js");
  assert.match(engine,/function textMask/);
  assert.match(engine,/for\(const word of boxes\)/);
  assert.match(engine,/fullMask/);
  assert.match(local,/MangaEngine\.inpaintRegion/);
  assert.match(local,/if\(window\.MangaEngine&&palabras\?\.length\)/);
});

test("the worker implements local regions and the app cache includes both engine files", () => {
  const worker=read("manga-worker.js");
  const sw=read("sw.js");
  assert.match(worker,/kind: "balloon"/);
  assert.match(worker,/kind: "text-region"/);
  assert.match(worker,/self\.postMessage/);
  assert.match(sw,/manga-engine\.js/);
  assert.match(sw,/manga-worker\.js/);
});
