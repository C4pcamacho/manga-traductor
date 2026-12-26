const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function createTranslatorHarness(options = {}) {
  const status = { textContent: "" };
  const texts = [];
  const state = { snapshots: 0, draws: 0 };
  const context2d = {
    fillRect() {},
    drawImage() {},
    getImageData() {
      return { data: [255, 255, 255, 255] };
    },
    measureText(value) {
      return { width: value.length * 8 };
    },
  };
  const window = {};
  window.confirm = () => options.confirm ?? true;
  window.MangaEngine = {
    textMask: () => ({ data: new Uint8Array([1]) }),
    inpaintRegion: () => 1,
  };
  const context = {
    $: (id) => id === "tidioma" ? { value: "eng" } : status,
    Tesseract: {
      createWorker: async () => ({
        setParameters: async () => {},
        recognize: options.recognize || (async () => ({
          data: {
            text: "Hello",
            words: [{ text: "Hello", confidence: 95, bbox: { x0: 30, y0: 30, x1: 70, y1: 60 } }],
          },
        })),
      }),
    },
    b: context2d,
    base: { width: 800, height: 600 },
    c: { width: 800, height: 600 },
    document: {
      createElement: () => ({
        getContext: () => context2d,
      }),
      fonts: { load: async () => {} },
      querySelectorAll: () => [],
    },
    draw: () => state.draws++,
    MangaEngine: window.MangaEngine,
    Worker: class {
      constructor() {
        this.pipelines = new Map();
      }
      postMessage(request) {
        Promise.resolve().then(async () => {
          try {
            if (!this.pipelines.has(request.model)) {
              const { pipeline } = await context.__loadPipeline();
              this.pipelines.set(request.model, await pipeline(
                "translation",
                `Xenova/${request.model}`,
                {},
              ));
            }
            const result = await this.pipelines.get(request.model)(request.text);
            this.onmessage({
              data: { id: request.id, type: "result", text: result[0].translation_text },
            });
          } catch (error) {
            this.onmessage({
              data: { id: request.id, type: "error", error: error.message },
            });
          }
        });
      }
      terminate() {}
    },
    name: "test-page",
    revisionPagina: 1,
    snapshot: () => state.snapshots++,
    texts,
    window,
    x: context2d,
    setTimeout: () => 1,
    clearTimeout: () => {},
  };
  window.window = window;
  window.Tesseract = context.Tesseract;
  context.__loadPipeline = options.loadPipeline || (async () => ({
    pipeline: async () => async () => [{ translation_text: "Hola" }],
  }));

  const source = read("local.js");
  assert.match(source, /new Worker\('translation-worker\.js',\{type:'module'\}\)/);
  vm.runInNewContext(source, context, { filename: "local.js" });
  return { context, state, status, texts, window };
}

test("translation success still applies the translated text", async () => {
  const harness = createTranslatorHarness();
  const result = await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 });

  assert.equal(result, true, harness.status.textContent);
  assert.equal(harness.state.snapshots, 1);
  assert.equal(harness.texts.length, 1);
  assert.equal(harness.texts[0].v, "HOLA");
  assert.match(harness.status.textContent, /^Leí: Hello$/);
});

test("a translation that cannot fit is rejected before cleaning the image", async () => {
  const harness = createTranslatorHarness({
    loadPipeline: async () => ({
      pipeline: async () => async () => [{ translation_text: "X".repeat(200) }],
    }),
  });
  let cleaned = 0;
  harness.window.MangaEngine.inpaintRegion = () => {
    cleaned++;
    return 1;
  };

  assert.equal(
    await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 }),
    false,
  );
  assert.match(harness.status.textContent, /no cabe dentro de esta región/);
  assert.equal(cleaned, 0);
  assert.equal(harness.state.snapshots, 0);
  assert.equal(harness.texts.length, 0);
});

test("manual translation can be cancelled without changing the image", async () => {
  const harness = createTranslatorHarness({ confirm: false });
  const result = await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 });

  assert.equal(result, false);
  assert.equal(harness.state.snapshots, 0);
  assert.equal(harness.texts.length, 0);
  assert.equal(harness.status.textContent, "No se aplicaron cambios.");
});

test("a result from an earlier page is discarded before it can edit the new page", async () => {
  let beginTranslation;
  let finishTranslation;
  const translationStarted = new Promise((resolve) => {
    beginTranslation = resolve;
  });
  const translated = new Promise((resolve) => {
    finishTranslation = resolve;
  });
  const harness = createTranslatorHarness({
    loadPipeline: async () => ({
      pipeline: async () => async () => {
        beginTranslation();
        return translated;
      },
    }),
  });

  const operation = harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 });
  await translationStarted;
  harness.context.revisionPagina++;
  finishTranslation([{ translation_text: "Hola" }]);

  assert.equal(await operation, false);
  assert.equal(harness.state.snapshots, 0);
  assert.equal(harness.texts.length, 0);
  assert.match(harness.status.textContent, /cambiaste de página/);
});

test("a failed translation releases its busy state and a retry can succeed", async () => {
  let attempts = 0;
  const harness = createTranslatorHarness({
    loadPipeline: async () => {
      attempts++;
      if (attempts === 1) throw new Error("offline");
      return { pipeline: async () => async () => [{ translation_text: "Hola" }] };
    },
  });

  assert.equal(
    await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 }),
    false,
  );
  assert.match(harness.status.textContent, /No se pudo: offline/);
  assert.equal(
    await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 }),
    true,
  );
  assert.equal(harness.state.snapshots, 1);
});

test("an OCR failure is reported and does not keep the translator busy", async () => {
  let attempts = 0;
  const harness = createTranslatorHarness({
    recognize: async () => {
      attempts++;
      if (attempts === 1) throw new Error("OCR unavailable");
      return {
        data: {
          text: "Hello",
          words: [{ text: "Hello", confidence: 95, bbox: { x0: 30, y0: 30, x1: 70, y1: 60 } }],
        },
      };
    },
  });
  harness.context.__loadPipeline = async () => ({
    pipeline: async () => async () => [{ translation_text: "Hola" }],
  });

  assert.equal(
    await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 }),
    false,
  );
  assert.match(harness.status.textContent, /No se pudo: OCR unavailable/);
  assert.equal(
    await harness.window.traducirZona({ x: 10, y: 10, w: 100, h: 60 }),
    true,
  );
});

test("object URLs have cleanup paths for image loads and downloads", () => {
  const app = read("app.js");
  const automatic = read("auto.js");
  const options = read("opciones.js");
  assert.equal((app.match(/URL\.createObjectURL\(/g) || []).length, 2);
  assert.equal((app.match(/URL\.revokeObjectURL\(/g) || []).length, 2);
  assert.equal((automatic.match(/URL\.createObjectURL\(/g) || []).length, 2);
  assert.equal((automatic.match(/URL\.revokeObjectURL\(/g) || []).length, 3);
  assert.match(app, /const liberar=\(\)=>\{if\(!liberada\)\{liberada=true;URL\.revokeObjectURL\(url\)\}\}/);
  assert.match(app, /img\.onerror=img\.onabort=\(\)=>\{liberar\(\)/);
  assert.match(app, /timer=setTimeout\(liberar,1000\)/);
  assert.match(app, /if\(timer\)clearTimeout\(timer\);\s*if\(liberar\)liberar\(\)/);
  assert.match(automatic, /if\(url\)URL\.revokeObjectURL\(url\)/);
  assert.match(automatic, /if\(typeof img\?\.close==='function'\)img\.close\(\)/);
  assert.match(automatic, /timer=setTimeout\(\(\)=>URL\.revokeObjectURL\(url\),60_000\)/);
  assert.match(automatic, /if\(timer\)clearTimeout\(timer\);\s*if\(url\)URL\.revokeObjectURL\(url\)/);
  assert.match(options, /finally\{if\(u\)URL\.revokeObjectURL\(u\);e\.target\.value=''\}/);
});

test("protected Canvas/editor functions and coordinate helpers match the main baseline", () => {
  const { execFileSync } = require("node:child_process");
  const current = read("app.js");
  const baseline = execFileSync("git", ["show", "main:app.js"], {
    cwd: root,
    encoding: "utf8",
  });
  const functions = ["draw", "fit", "snapshot", "volver", "seleccionar", "escalar"];

  function functionSource(source, name) {
    const start = source.indexOf(`function ${name}(`);
    assert.notEqual(start, -1, `Missing ${name}`);
    const open = source.indexOf("{", start);
    let depth = 0;
    for (let i = open; i < source.length; i++) {
      if (source[i] === "{") depth++;
      if (source[i] === "}" && --depth === 0) return source.slice(start, i + 1);
    }
    throw new Error(`Unclosed ${name}`);
  }

  for (const name of functions) {
    assert.equal(functionSource(current, name), functionSource(baseline, name), `${name} changed`);
  }
  const currentPosition = current.split("\n").find((line) => line.startsWith("const pos="));
  const baselinePosition = baseline.split("\n").find((line) => line.startsWith("const pos="));
  assert.ok(currentPosition && baselinePosition);
  assert.equal(currentPosition, baselinePosition);
});

test("batch summaries expose unsuccessful regions and always restore operation state", () => {
  const app = read("app.js");
  const local = read("local.js");
  const automatic = read("auto.js");
  assert.match(app, /let revisionPagina=0/);
  assert.match(app, /const revision=\+\+revisionPagina/);
  assert.match(local, /const revision=revisionPagina/);
  assert.match(local, /revision!==revisionPagina/);
  assert.match(automatic, /const revision=\+\+revisionPaginaCarga/);
  assert.match(automatic, /const aceptadas=regiones\.filter\(r=>r\.accepted\)/);
  assert.match(automatic, /const zona=aceptadas\[i\]/);
  assert.match(automatic, /caja\.ocr=/);
  assert.match(automatic, /traducirZona\(caja\)/);
  assert.match(automatic, /finally\{\s*window\.alProgreso=null;\s*ocupado=false;botones\(\)/);
  assert.match(automatic, /if\(!cancelado&&sesion===revisionSesion\)/);
});
