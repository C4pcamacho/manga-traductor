const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "../..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function appScripts() {
  return ["pdf-export.js", "app.js", "manga-engine.js", "local.js", "auto.js", "fx.js", "opciones.js", "color.js"];
}

function htmlIds(html) {
  return new Set(
    [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]),
  );
}

function scriptIds() {
  const ids = new Set();
  const references = new Set();

  for (const file of appScripts()) {
    const source = read(file);
    for (const match of source.matchAll(/\bid=["']([^"']+)["']/g)) {
      ids.add(match[1]);
    }
    for (const match of source.matchAll(/\.id\s*=\s*["']([^"']+)["']/g)) {
      ids.add(match[1]);
    }
    for (const match of source.matchAll(/\$\(["']([^"']+)["']\)/g)) {
      references.add(match[1]);
    }
    for (const match of source.matchAll(
      /querySelector(?:All)?\(\s*["'][^"']*#([\w-]+)/g,
    )) {
      references.add(match[1]);
    }
  }

  return { ids, references };
}

function pngDimensions(buffer) {
  assert.equal(buffer.toString("hex", 0, 8), "89504e470d0a1a0a");
  assert.equal(buffer.toString("ascii", 12, 16), "IHDR");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function jpegDimensions(buffer) {
  assert.equal(buffer[0], 0xff);
  assert.equal(buffer[1], 0xd8);

  let offset = 2;
  while (offset < buffer.length) {
    while (buffer[offset] === 0xff) offset++;
    const marker = buffer[offset++];
    if (marker === 0xd9 || marker === 0xda) break;
    if ([0x01, 0xd0, 0xd1, 0xd2, 0xd3, 0xd4, 0xd5, 0xd6, 0xd7].includes(marker)) {
      continue;
    }

    const length = buffer.readUInt16BE(offset);
    if ([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker)) {
      return {
        height: buffer.readUInt16BE(offset + 3),
        width: buffer.readUInt16BE(offset + 5),
      };
    }
    offset += length;
  }
  throw new Error("JPEG frame dimensions not found");
}

function webpDimensions(buffer) {
  assert.equal(buffer.toString("ascii", 0, 4), "RIFF");
  assert.equal(buffer.toString("ascii", 8, 12), "WEBP");

  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const kind = buffer.toString("ascii", offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;

    if (kind === "VP8X") {
      return {
        width: 1 + buffer.readUIntLE(data + 4, 3),
        height: 1 + buffer.readUIntLE(data + 7, 3),
      };
    }
    if (kind === "VP8 ") {
      const frame = buffer.indexOf(Buffer.from([0x9d, 0x01, 0x2a]), data);
      if (frame !== -1) {
        return {
          width: buffer.readUInt16LE(frame + 3) & 0x3fff,
          height: buffer.readUInt16LE(frame + 5) & 0x3fff,
        };
      }
    }
    if (kind === "VP8L" && buffer[data] === 0x2f) {
      const b1 = buffer[data + 1];
      const b2 = buffer[data + 2];
      const b3 = buffer[data + 3];
      const b4 = buffer[data + 4];
      return {
        width: 1 + b1 + ((b2 & 0x3f) << 8),
        height: 1 + ((b2 >> 6) & 0x03) + (b3 << 2) + ((b4 & 0x0f) << 10),
      };
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error("WebP dimensions not found");
}

test("application JavaScript parses with the installed Node runtime", () => {
  for (const file of appScripts()) {
    const result = spawnSync(process.execPath, ["--check", path.join(root, file)], {
      encoding: "utf8",
    });
    assert.equal(
      result.status,
      0,
      `${file} failed syntax check:\n${result.stderr || result.stdout}`,
    );
  }
});

test("index.html has balanced element tags", () => {
  const html = read("index.html");
  const stack = [];
  const voidTags = new Set([
    "area", "base", "br", "col", "embed", "hr", "img", "input", "link",
    "meta", "param", "source", "track", "wbr",
  ]);
  const tokens = html.match(/<!--[\s\S]*?-->|<![^>]*>|<\/?[A-Za-z][^>]*>/g) || [];

  for (const token of tokens) {
    if (token.startsWith("<!--") || token.startsWith("<!")) continue;
    const closing = token.startsWith("</");
    const name = token.match(/^<\/?([A-Za-z][\w:-]*)/)[1].toLowerCase();
    if (closing) {
      assert.equal(stack.pop(), name, `Unexpected closing tag ${token}`);
    } else if (!voidTags.has(name) && !token.endsWith("/>")) {
      stack.push(name);
    }
  }
  assert.deepEqual(stack, [], "Unclosed HTML elements remain");
});

test("local HTML references exist and production scripts retain their load order", () => {
  const html = read("index.html");
  for (const match of html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)) {
    const reference = match[1];
    if (/^(?:[a-z]+:|\/\/|#)/i.test(reference)) continue;
    const file = reference.split(/[?#]/, 1)[0];
    if (file) assert.ok(fs.existsSync(path.join(root, file)), `Missing ${reference}`);
  }

  const loadedScripts = [
    ...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),
  ].map((match) => match[1]);
  assert.deepEqual(loadedScripts, appScripts());
});

test("literal JavaScript ID references resolve to static or dynamically-created IDs", () => {
  const ids = htmlIds(read("index.html"));
  const dynamic = scriptIds();
  for (const id of dynamic.ids) ids.add(id);

  const missing = [...dynamic.references].filter((id) => !ids.has(id)).sort();
  assert.deepEqual(missing, [], `Missing IDs referenced by scripts: ${missing.join(", ")}`);
});

test("manifest parses and all declared icons exist", () => {
  const manifest = JSON.parse(read("manifest.json"));
  assert.equal(manifest.name, "Manga Traductor");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0);
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(path.join(root, icon.src)), `Missing icon ${icon.src}`);
  }
});

test("critical editor, OCR, translation, batch, and PWA entry points remain present", () => {
  const app = read("app.js");
  const local = read("local.js");
  const translationWorker = read("translation-worker.js");
  const automatic = read("auto.js");
  const serviceWorker = read("sw.js");

  for (const name of ["draw", "fit", "snapshot", "volver", "seleccionar", "escalar"]) {
    assert.match(app, new RegExp(`function ${name}\\s*\\(`), `Missing app.js function ${name}`);
  }
  assert.match(app, /navigator\.serviceWorker\.register\(['"]sw\.js['"]\)/);
  assert.match(local, /window\.traducirZona\s*=/);
  assert.match(local, /window\.CJ\s*=/);
  assert.match(local, /Tesseract\.createWorker/);
  assert.match(local, /new Worker\('translation-worker\.js'/);
  assert.match(translationWorker, /pipeline\(["']translation["']/);
  assert.match(translationWorker, /env\.useBrowserCache\s*=\s*true/);
  assert.match(automatic, /MangaEngine\.detect/);
  assert.match(automatic, /traducirZona\(/);
  assert.match(automatic, /MangaEngine\.createZip/);
  assert.match(serviceWorker, /addEventListener\(['"]install['"]/);
  assert.match(serviceWorker, /addEventListener\(['"]fetch['"]/);
});

test("fixture images have valid signatures and expected dimensions", () => {
  const fixtures = [
    ["png-small.png", pngDimensions, { width: 64, height: 48 }],
    ["jpeg-small.jpg", jpegDimensions, { width: 64, height: 48 }],
    ["webp-small.webp", webpDimensions, { width: 64, height: 48 }],
    ["png-large.png", pngDimensions, { width: 1024, height: 768 }],
  ];

  for (const [name, inspect, expected] of fixtures) {
    const file = path.join(__dirname, "fixtures", name);
    const bytes = fs.readFileSync(file);
    assert.ok(bytes.length > 0 && bytes.length < 100_000, `${name} must remain lightweight`);
    assert.deepEqual(inspect(bytes), expected, `${name} dimensions`);
  }
});
