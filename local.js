(() => {
  const CDN = "https://cdn.jsdelivr.net/npm/";
  const modelos = {};
  let lector = null,
    idiomaLector = "",
    ocupado = false;
  const aviso = (t) => {
    $("tinfo").textContent = t;
    if (window.alProgreso) alProgreso(t);
  };
  const cargarScript = (src) =>
    new Promise((ok, mal) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = ok;
      s.onerror = () => {
        s.remove();
        mal(new Error("sin conexión"));
      };
      document.head.append(s);
    });
  async function leer(lienzo, idioma) {
    if (!window.Tesseract)
      await cargarScript(CDN + "tesseract.js@5.1.1/dist/tesseract.min.js");
    if (idiomaLector !== idioma) {
      if (lector) await lector.terminate();
      lector = null;
      idiomaLector = "";
      lector = await Tesseract.createWorker(idioma);
      await lector.setParameters({
        tessedit_pageseg_mode: idioma === "jpn_vert" ? "5" : "6",
      });
      idiomaLector = idioma;
    }
    const { data } = await lector.recognize(lienzo);
    return data.text
      .replace(/\s+/g, idioma.startsWith("jpn") ? "" : " ")
      .trim();
  }
  async function traducir(modelo, texto) {
    if (!modelos[modelo]) {
      const { pipeline } = await import(
        CDN + "@huggingface/transformers@3.5.1"
      );
      modelos[modelo] = await pipeline("translation", "Xenova/" + modelo, {
        dtype: "q8",
        progress_callback: (p) => {
          if (p.status === "progress")
            aviso(`Descargando traductor… ${Math.round(p.progress)}%`);
        },
      });
    }
    const r = await modelos[modelo](texto);
    return r[0].translation_text;
  }
  function recorte(r) {
    const k = Math.max(1, Math.min(4, 900 / Math.max(r.w, r.h)));
    const l = document.createElement("canvas");
    l.width = r.w * k + 40;
    l.height = r.h * k + 40;
    const g = l.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, l.width, l.height);
    g.filter = "grayscale(1) contrast(1.4)";
    g.drawImage(base, r.x, r.y, r.w, r.h, 20, 20, r.w * k, r.h * k);
    return l;
  }
  function escribir(r, frase) {
    const d = b.getImageData(r.x + 2, r.y + 2, 1, 1).data,
      fondo = `rgb(${d[0]},${d[1]},${d[2]})`;
    const oscuro = d[0] * 0.3 + d[1] * 0.6 + d[2] * 0.1 < 120;
    snapshot();
    b.fillStyle = fondo;
    b.fillRect(r.x, r.y, r.w, r.h);
    let s = Math.round(c.width / 18),
      lineas;
    for (; ; s--) {
      x.font = `bold ${s}px "Comic Neue"`;
      lineas = [""];
      for (const p of frase.toUpperCase().split(/\s+/)) {
        const u = lineas[lineas.length - 1],
          n = u ? u + " " + p : p;
        if (!u || x.measureText(n).width <= r.w) lineas[lineas.length - 1] = n;
        else lineas.push(p);
      }
      if (
        s <= 8 ||
        (lineas.length * s * 1.15 <= r.h &&
          lineas.every((l) => x.measureText(l).width <= r.w))
      )
        break;
    }
    const t = {
      v: lineas.join("\n"),
      x: r.x + r.w / 2,
      y: r.y + r.h / 2,
      r: 0,
      s,
      c: oscuro ? "#ffffff" : "#000000",
      f: "Comic Neue",
      o: null,
      ow: s * 0.2,
    };
    texts.push(t);
    draw();
  }
  window.traducirZona = async (caja) => {
    if (ocupado) return aviso("Espera, sigo con el anterior…");
    const x0 = Math.max(0, Math.round(Math.min(caja.x, caja.x + caja.w))),
      y0 = Math.max(0, Math.round(Math.min(caja.y, caja.y + caja.h)));
    const r = {
      x: x0,
      y: y0,
      w: Math.min(c.width - x0, Math.round(Math.abs(caja.w))),
      h: Math.min(c.height - y0, Math.round(Math.abs(caja.h))),
    };
    if (r.w < 20 || r.h < 20)
      return aviso("Marca un recuadro más grande sobre el texto.");
    ocupado = true;
    const pagina = name + c.width + "x" + c.height;
    try {
      let idioma = $("tidioma").value;
      if (idioma === "jpn" && r.h > r.w * 1.2) idioma = "jpn_vert";
      aviso("Leyendo el texto…");
      const original = await leer(recorte(r), idioma);
      const patron = {
        jpn: /[\u3040-\u30ff\u4e00-\u9faf]{2}/,
        jpn_vert: /[\u3040-\u30ff\u4e00-\u9faf]{2}/,
        kor: /[\uac00-\ud7a3]{2}/,
        eng: /[A-Za-z]{2}/,
      }[idioma];
      if (!patron.test(original))
        throw new Error("no pude leer texto, ajusta el recuadro");
      aviso("Traduciendo…");
      const base_ =
        { eng: "", kor: "opus-mt-ko-en" }[idioma] ?? "opus-mt-ja-en";
      const ingles = base_ ? await traducir(base_, original) : original;
      const frase = await traducir("opus-mt-en-es", ingles);
      await document.fonts.load('bold 30px "Comic Neue"');
      if (pagina !== name + c.width + "x" + c.height)
        throw new Error("cambiaste de página");
      escribir(r, frase);
      aviso(`Leí: ${original}`);
      ocupado = false;
      return true;
    } catch (err) {
      aviso("No se pudo: " + (err.message || err));
    }
    ocupado = false;
    return false;
  };
  window.CJ = {
    async preparar(idioma, barra) {
      const lienzo = document.createElement("canvas");
      lienzo.width = lienzo.height = 64;
      lienzo.getContext("2d").fillRect(0, 0, 8, 8);
      barra(5);
      await leer(lienzo, idioma);
      if (idioma === "jpn") {
        barra(25);
        await leer(lienzo, "jpn_vert");
      }
      barra(40);
      if (idioma !== "eng")
        await traducir(
          idioma === "kor" ? "opus-mt-ko-en" : "opus-mt-ja-en",
          "a",
        );
      barra(70);
      await traducir("opus-mt-en-es", "hello");
      barra(100);
    },
  };
  document
    .querySelectorAll("[data-m]")
    .forEach((o) =>
      o.addEventListener(
        "click",
        () => ($("tbar").hidden = o.dataset.m !== "trad"),
      ),
    );
})();
