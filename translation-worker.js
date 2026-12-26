const ALLOWED_MODELS = new Set([
  "opus-mt-ja-en",
  "opus-mt-ko-en",
  "opus-mt-en-es",
]);

let transformersPromise;
const pipelines = new Map();
let queue = Promise.resolve();

async function getPipeline(model, requestId) {
  if (!ALLOWED_MODELS.has(model)) throw new Error("Modelo de traducción no permitido.");
  if (!transformersPromise) {
    transformersPromise = import("https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1")
      .then(({ env, pipeline }) => {
        env.useBrowserCache = true;
        const cores = navigator.hardwareConcurrency || 2;
        env.backends.onnx.wasm.numThreads = self.crossOriginIsolated
          ? Math.max(1, Math.min(4, cores - 1))
          : 1;
        return pipeline;
      })
      .catch(error => {
        transformersPromise = null;
        throw error;
      });
  }
  const pipeline = await transformersPromise;
  if (!pipelines.has(model)) {
    const loading = pipeline("translation", `Xenova/${model}`, {
      dtype: "q8",
      progress_callback: progress => {
        self.postMessage({ id: requestId, type: "progress", progress });
      },
    }).catch(error => {
      pipelines.delete(model);
      throw error;
    });
    pipelines.set(model, loading);
  }
  return pipelines.get(model);
}

async function translate({ id, model, text }) {
  try {
    const translator = await getPipeline(model, id);
    self.postMessage({ id, type: "stage", stage: "translating" });
    const result = await translator(text);
    const translated = result?.[0]?.translation_text;
    if (typeof translated !== "string" || !translated.trim()) {
      throw new Error("El traductor no devolvió texto.");
    }
    self.postMessage({ id, type: "result", text: translated });
  } catch (error) {
    self.postMessage({ id, type: "error", error: error?.message || String(error) });
  }
}

self.onmessage = event => {
  queue = queue.then(() => translate(event.data)).catch(error => {
    self.postMessage({
      id: event.data?.id,
      type: "error",
      error: error?.message || String(error),
    });
  });
};
