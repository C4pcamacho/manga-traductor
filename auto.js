(() => {
  let paginas = [],
    hechas = [],
    ocupado = false;
  const estado = (t) => ($("ainfo").textContent = t);
  const barra = (p) => {
    $("abarra").hidden = false;
    $("arelleno").style.width = p + "%";
    $("apct").textContent = Math.floor(p) + "%";
  };
  const botones = () => {
    $("atraducir").disabled = ocupado || !paginas.length;
    $("apreparar").disabled = ocupado;
    $("atraducir").classList.toggle("encendido", !$("atraducir").disabled);
  };
  $("apreparar").onclick = async () => {
    ocupado = true;
    botones();
    $("tidioma").value = $("cidioma").value;
    window.alProgreso = estado;
    try {
      if (navigator.storage && navigator.storage.persist)
        await navigator.storage.persist();
      await CJ.preparar($("cidioma").value, barra);
      estado("Traductor guardado en tu teléfono.");
    } catch (e) {
      estado("No se pudo descargar: " + (e.message || e));
    }
    window.alProgreso = null;
    ocupado = false;
    botones();
  };
  $("afile").onchange = (e) => {
    paginas = [...e.target.files]
      .filter(
        (f) =>
          ["image/png", "image/jpeg", "image/webp"].includes(f.type) &&
          f.size < 30e6,
      )
      .sort((a, z) =>
        a.name.localeCompare(z.name, undefined, { numeric: true }),
      );
    e.target.value = "";
    $("abajar").hidden = $("arevisar").hidden = true;
    estado(`${paginas.length} página(s) listas.`);
    botones();
  };
  async function abrirPagina(f) {
    const url = URL.createObjectURL(f);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (img.width * img.height > 40e6)
        throw new Error("una página es demasiado grande");
      base.width = c.width = img.width;
      base.height = c.height = img.height;
      b.drawImage(img, 0, 0);
      texts = [];
      hist = [];
      rehacer = [];
      sel = null;
      zoom = 1;
      name = f.name.replace(/\.\w+$/, "");
      $("vacio").hidden = true;
      draw();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function globos() {
    const k = Math.min(1, 600 / c.width),
      W = Math.round(c.width * k),
      H = Math.round(c.height * k);
    const l = document.createElement("canvas");
    l.width = W;
    l.height = H;
    const g = l.getContext("2d", { willReadFrequently: true });
    g.drawImage(base, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H).data,
      visto = new Uint8Array(W * H),
      res = [];
    const claro = (n) =>
      d[n * 4] > 235 && d[n * 4 + 1] > 235 && d[n * 4 + 2] > 235;
    for (let s = 0; s < W * H; s++) {
      if (visto[s] || !claro(s)) continue;
      const pila = [s];
      visto[s] = 1;
      let area = 0,
        x0 = W,
        x1 = 0,
        y0 = H,
        y1 = 0;
      while (pila.length) {
        const n = pila.pop(),
          px = n % W,
          py = (n / W) | 0;
        area++;
        x0 = Math.min(x0, px);
        x1 = Math.max(x1, px);
        y0 = Math.min(y0, py);
        y1 = Math.max(y1, py);
        for (const v of [
          px > 0 ? n - 1 : -1,
          px < W - 1 ? n + 1 : -1,
          n - W,
          n + W,
        ])
          if (v >= 0 && v < W * H && !visto[v] && claro(v)) {
            visto[v] = 1;
            pila.push(v);
          }
      }
      const w = x1 - x0,
        h = y1 - y0;
      if (area > W * W * 0.006 && w < W * 0.9 && area / (w * h) > 0.5)
        res.push({
          x: (x0 + w * 0.1) / k,
          y: (y0 + h * 0.1) / k,
          w: (w * 0.8) / k,
          h: (h * 0.8) / k,
        });
    }
    return res.sort((a, z) => a.y - z.y);
  }
  $("atraducir").onclick = async () => {
    ocupado = true;
    botones();
    hechas = [];
    $("tidioma").value = $("cidioma").value;
    barra(0);
    let total = 0;
    try {
      for (let n = 0; n < paginas.length; n++) {
        await abrirPagina(paginas[n]);
        const zonas = globos();
        for (let i = 0; i < zonas.length; i++) {
          estado(
            `Página ${n + 1} de ${paginas.length}: globo ${i + 1} de ${zonas.length}`,
          );
          if (await traducirZona(zonas[i])) total++;
          barra(((n + (i + 1) / zonas.length) / paginas.length) * 100);
        }
        draw(false);
        const png = await new Promise((ok) => c.toBlob(ok, "image/png"));
        if (!png) throw new Error("no se pudo generar el PNG de una página");
        hechas.push(new Uint8Array(await png.arrayBuffer()));
        draw();
        barra(((n + 1) / paginas.length) * 100);
      }
      estado(
        total
          ? `Listo: ${total} globos traducidos.`
          : "No encontré texto. Prueba el botón Traducir del editor.",
      );
    } catch (e) {
      estado("Falló: " + (e.message || e));
    }
    ocupado = false;
    botones();
    $("abajar").hidden = !hechas.length;
    $("arevisar").hidden = !c.width;
  };
  function zip(archivos) {
    const tabla = [...Array(256)].map((_, n) => {
      for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
      return n >>> 0;
    });
    const crc = (d) => {
      let r = ~0;
      for (const v of d) r = tabla[(r ^ v) & 255] ^ (r >>> 8);
      return ~r >>> 0;
    };
    const num = (v, l) =>
      Array.from({ length: l }, (_, i) => (v >>> (8 * i)) & 255);
    const partes = [],
      indice = [];
    let pos = 0;
    for (const [nombre, d] of archivos) {
      const n = new TextEncoder().encode(nombre);
      const comun = [
        ...num(20, 2),
        ...num(0, 8),
        ...num(crc(d), 4),
        ...num(d.length, 4),
        ...num(d.length, 4),
        ...num(n.length, 2),
        ...num(0, 2),
      ];
      partes.push(new Uint8Array([...num(0x04034b50, 4), ...comun]), n, d);
      indice.push(
        new Uint8Array([
          ...num(0x02014b50, 4),
          ...num(20, 2),
          ...comun,
          ...num(0, 10),
          ...num(pos, 4),
        ]),
        n,
      );
      pos += 30 + n.length + d.length;
    }
    const tam = indice.reduce((s, v) => s + v.length, 0),
      t = archivos.length;
    return new Blob(
      [
        ...partes,
        ...indice,
        new Uint8Array([
          ...num(0x06054b50, 4),
          ...num(0, 4),
          ...num(t, 2),
          ...num(t, 2),
          ...num(tam, 4),
          ...num(pos, 4),
          ...num(0, 2),
        ]),
      ],
      { type: "application/zip" },
    );
  }
  $("abajar").onclick = () => {
    const blob = zip(
      hechas.map((d, i) => [String(i + 1).padStart(3, "0") + ".png", d]),
    );
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "capitulo-traducido.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  $("arevisar").onclick = () => (location.hash = "manual");
  botones();
})();
