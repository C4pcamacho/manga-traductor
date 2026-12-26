(() => {
  const nuevo = (html) => {
    const d = document.createElement("div");
    d.innerHTML = html;
    return d.firstElementChild;
  };
  const hoja =
    nuevo(`<div id="tx" hidden><div class="arriba"><button type="button" id="tok" aria-label="Listo">✓</button></div>
  <div class="tabs"><button type="button" data-t="0" class="on">⌨ Teclado</button><button type="button" data-t="1">A Estilo</button><button type="button" data-t="2">T Fuente</button></div>
  <div class="hojat"></div><div class="hojat" hidden><div class="tira"></div><div class="rejilla">
  <button type="button" data-k="b">Negrita</button><button type="button" data-k="sh">Sombra</button><button type="button" data-k="borde">Contorno</button>
  <button type="button" data-a="left">⇤ Izquierda</button><button type="button" data-a="center">↔ Centrar</button><button type="button" data-a="right">⇥ Derecha</button></div>
  <label class="fila">Opacidad<input id="topa" type="range" min="10" max="100" value="100"></label></div><div class="hojat" hidden></div></div>`);
  document.body.append(hoja);
  const [teclado, estilo, fuentes] = hoja.querySelectorAll(".hojat");
  hoja.querySelector(".arriba").prepend($("txt"));
  const grupos = [...document.querySelectorAll("footer .grupo")];
  fuentes.append(grupos[0]);
  estilo.append(grupos[1], grupos[2]);
  teclado.append(document.querySelector(".acciones"));
  hoja.querySelectorAll("[data-t]").forEach(
    (o) =>
      (o.onclick = () => {
        hoja
          .querySelectorAll("[data-t]")
          .forEach((q) => q.classList.toggle("on", q === o));
        [teclado, estilo, fuentes].forEach(
          (h, i) => (h.hidden = i != +o.dataset.t),
        );
        if (o.dataset.t === "0") $("txt").focus();
        else $("txt").blur();
      }),
  );
  const cambiar = (k, v) => {
    if (!sel) return;
    snapshot();
    sel[k] = v;
    draw();
  };
  for (const v of [
    "#ffffff",
    "#000000",
    "#ff4d5a",
    "#ff7b00",
    "#ffd23f",
    "#2ec27e",
    "#00b4d8",
    "#3457d5",
    "#8e44ec",
    "#ff5ca8",
  ]) {
    const o = nuevo('<button type="button"></button>');
    o.style.background = v;
    o.setAttribute("aria-label", v);
    o.onclick = () => {
      $("color").value = $("ctexto").value = v;
      cambiar("c", v);
    };
    hoja.querySelector(".tira").append(o);
  }
  hoja.querySelectorAll("[data-k]").forEach(
    (o) =>
      (o.onclick = () => {
        if (!sel) return;
        if (o.dataset.k === "borde") {
          $("borde").checked = !sel.o;
          cambiar("o", borde());
          sync();
        } else
          cambiar(o.dataset.k, o.dataset.k === "b" ? sel.b === false : !sel.sh);
      }),
  );
  hoja
    .querySelectorAll("[data-a]")
    .forEach((o) => (o.onclick = () => cambiar("al", o.dataset.a)));
  $("topa").oninput = () => edit("op", $("topa").value / 100);
  const quitar = nuevo(
    '<button type="button" class="asa" aria-label="Borrar texto" hidden>✕</button>',
  );
  const estirar = nuevo(
    '<button type="button" class="asa" aria-label="Cambiar tamaño" hidden>⤡</button>',
  );
  document.body.append(quitar, estirar);
  function marcas() {
    const ver = sel && c.width && location.hash === "#manual";
    quitar.hidden = estirar.hidden = !ver;
    if (!sel) {
      hoja.hidden = true;
      return;
    }
    if (!ver) return;
    const r = c.getBoundingClientRect(),
      k = r.width / c.width,
      x0 = r.left + sel.x * k,
      y0 = r.top + sel.y * k,
      w = ((sel.w || 0) * k) / 2,
      h = ((sel.h || 0) * k) / 2,
      a = sel.r || 0;
    const poner = (el, dx, dy) => {
      el.style.left = x0 + dx * Math.cos(a) - dy * Math.sin(a) - 17 + "px";
      el.style.top = y0 + dx * Math.sin(a) + dy * Math.cos(a) - 17 + "px";
    };
    poner(quitar, w + 14, -h - 14);
    poner(estirar, w + 14, h + 14);
    hoja
      .querySelectorAll("[data-k]")
      .forEach((o) =>
        o.classList.toggle(
          "on",
          o.dataset.k === "b"
            ? sel.b !== false
            : o.dataset.k === "sh"
              ? !!sel.sh
              : !!sel.o,
        ),
      );
    hoja
      .querySelectorAll("[data-a]")
      .forEach((o) =>
        o.classList.toggle("on", (sel.al || "center") === o.dataset.a),
      );
    $("topa").value = (sel.op ?? 1) * 100;
  }
  const dibujar = draw;
  draw = function (v) {
    dibujar(v);
    marcas();
  };
  document.querySelector("main").addEventListener("scroll", marcas);
  addEventListener("resize", marcas);
  addEventListener("hashchange", () => {
    hoja.hidden = true;
    marcas();
  });
  quitar.onclick = () => $("tdel").onclick();
  let ini = null;
  estirar.onpointerdown = (e) => {
    estirar.setPointerCapture(e.pointerId);
    snapshot();
    const r = c.getBoundingClientRect(),
      k = r.width / c.width,
      cx = r.left + sel.x * k,
      cy = r.top + sel.y * k;
    ini = {
      cx,
      cy,
      d: Math.hypot(e.clientX - cx, e.clientY - cy) || 1,
      s: sel.s,
    };
  };
  estirar.onpointermove = (e) => {
    if (ini && sel) {
      escalar(
        Math.max(
          8,
          (ini.s * Math.hypot(e.clientX - ini.cx, e.clientY - ini.cy)) / ini.d,
        ),
      );
      sync();
      draw();
    }
  };
  estirar.onpointerup = estirar.onpointercancel = () => (ini = null);
  window.abrirTexto = () => {
    if (!sel) return;
    hoja.hidden = false;
    hoja.querySelector('[data-t="0"]').click();
    draw();
    $("txt").select();
  };
  window.nuevoTexto = () => {
    if (!c.width) return alert("Primero añade una página.");
    const r = c.getBoundingClientRect(),
      m = document.querySelector("main").getBoundingClientRect(),
      k = c.width / r.width;
    const x0 = (Math.max(r.left, m.left) + Math.min(r.right, m.right)) / 2,
      y0 = Math.max(r.top, m.top) + Math.min(r.height, m.height) * 0.3;
    snapshot();
    const t = {
      v: "Texto",
      x: (x0 - r.left) * k,
      y: (y0 - r.top) * k,
      r: 0,
      s: 24 * U(),
      ow: 5 * U(),
      c: $("color").value,
      f: $("fuente").value,
      o: borde(),
    };
    texts.push(t);
    seleccionar(t);
    abrirTexto();
  };
  $("tok").onclick = () => {
    $("txt").blur();
    hoja.hidden = true;
    seleccionar(null);
  };
  const sec = $("auto"),
    paso = (n, t, d, ...els) => {
      const p = nuevo(
        `<div class="paso"><b>${n}. ${t}</b><small>${d}</small></div>`,
      );
      p.append(...els);
      return p;
    };
  const idiomas = nuevo('<div class="idiomas"></div>'),
    sel_ = $("cidioma");
  for (const op of sel_.options) {
    const o = nuevo(`<button type="button">${op.text}</button>`);
    o.onclick = () => {
      sel_.value = op.value;
      [...idiomas.children].forEach((q) => q.classList.toggle("on", q === o));
    };
    idiomas.append(o);
  }
  idiomas.firstElementChild.classList.add("on");
  sel_.hidden = true;
  const antes = $("abarra");
  sec.insertBefore(
    paso(
      1,
      "Idioma del manga",
      "El idioma que está escrito en tus páginas.",
      idiomas,
    ),
    antes,
  );
  sec.insertBefore(
    paso(
      2,
      "Preparar traductor",
      "Descarga los modelos una sola vez. Usa Wi-Fi.",
      $("apreparar"),
    ),
    antes,
  );
  sec.insertBefore(
    paso(
      3,
      "Subir páginas",
      "Elige una o varias imágenes del capítulo.",
      $("afile").parentElement,
    ),
    antes,
  );
  sec.insertBefore(
    paso(
      4,
      "Traducir",
      "Al terminar podrás descargar o revisar.",
      $("atraducir"),
    ),
    antes,
  );
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    e.preventDefault();
    document.body.classList.add("saliendo");
    setTimeout(() => {
      location.hash = a.getAttribute("href");
      document.body.classList.remove("saliendo");
    }, 180);
  });
})();

(() => {
  const crear = (tag, clase, texto) => {
    const e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto) e.textContent = texto;
    return e;
  };
  function letras(el) {
    const t = el.textContent;
    el.textContent = "";
    el.classList.add("letras");
    el.setAttribute("aria-label", t);
    [...t].forEach((l, n) => {
      const i = crear("i", "", l);
      i.style.setProperty("--n", n);
      el.append(i);
    });
  }
  const nav = document.querySelector("#menu nav"),
    autor = nav.querySelector("p");
  const foto = crear("img", "avatar");
  foto.src = "avatar.jpg";
  foto.alt = "Foto de C4pcamacho";
  autor.before(foto);
  const ficha = crear(
    "div",
    "ficha",
    "Editor manual · Traductor en el teléfono · Código abierto GPL-3.0",
  );
  autor.after(ficha);
  for (const [t, u] of [["Seguridad", "security"]]) {
    const a = crear("a", "", t);
    a.href = "https://github.com/C4pcamacho/manga-traductor/" + u;
    a.target = "_blank";
    a.rel = "noopener";
    $("mcerrar").before(a);
  }
  const rep = crear("button", "", "🐞 Reportar un problema");
  rep.type = "button";
  $("mver").after(rep);
  const caja = crear("div");
  caja.id = "reporte";
  caja.hidden = true;
  caja.innerHTML = `<form><h3>¿Qué pasó? 🛠️</h3><p>Cuéntalo con tus palabras. No escribas datos personales.</p>
  <select id="rtipo"><option>😵 Algo no funciona</option><option>🔤 La traducción salió mal</option><option>👀 Se ve raro</option><option>💡 Tengo una idea</option></select>
  <textarea id="rtexto" rows="4" placeholder="Ejemplo: toqué Guardar y no pasó nada" required></textarea>
  <button type="button" id="rshare">📤 Enviar desde mi teléfono</button>
  <button type="button" id="rgit">🐙 Publicar en GitHub (pide cuenta)</button>
  <button type="button" id="rno">Cancelar</button><p id="rinfo" role="status"></p></form>`;
  document.body.append(caja);
  const informe = () => {
    if (!$("rtexto").value.trim()) {
      $("rinfo").textContent = "Escribe primero qué pasó.";
      return null;
    }
    return {
      title: "Manga Traductor: " + $("rtipo").value,
      text:
        $("rtipo").value +
        "\n\n" +
        $("rtexto").value.trim() +
        "\n\nTeléfono y navegador: " +
        navigator.userAgent,
    };
  };
  rep.onclick = () => {
    $("menu").hidden = true;
    $("rinfo").textContent = "";
    caja.hidden = false;
  };
  $("rno").onclick = () => (caja.hidden = true);
  $("rshare").onclick = async () => {
    const r = informe();
    if (!r) return;
    try {
      if (navigator.share) {
        await navigator.share(r);
        $("rinfo").textContent = "¡Gracias! 💛";
      } else {
        await navigator.clipboard.writeText(r.title + "\n" + r.text);
        $("rinfo").textContent = "Copiado. Pégalo en un mensaje.";
      }
    } catch (e) {
      if (e.name !== "AbortError")
        $("rinfo").textContent = "No se pudo enviar.";
    }
  };
  $("rgit").onclick = () => {
    const r = informe();
    if (!r) return;
    window.open(
      "https://github.com/C4pcamacho/manga-traductor/issues/new?title=" +
        encodeURIComponent(r.title) +
        "&body=" +
        encodeURIComponent(r.text),
      "_blank",
      "noopener",
    );
  };
  const lang = crear("button", "", "🌐 English");
  lang.type = "button";
  $("mver").after(lang);
  document
    .querySelector("#inicio")
    .append(crear("p", "firma", "Creado por C4pcamacho"));

  const dudas = [];
  const duda = (caja, donde) => {
    const q = crear("button", "duda", "?");
    q.type = "button";
    q.setAttribute("aria-label", "Ayuda");
    donde.append(q);
    dudas.push([q, caja]);
  };
  const dq = $("dock");
  duda($("ayuda"), dq);
  dq.prepend(dq.lastElementChild);
  const q0 = dudas[dudas.length - 1][0];
  document
    .querySelectorAll("[data-m]")
    .forEach((o) =>
      o.addEventListener(
        "click",
        () => (q0.hidden = !["erase", "area"].includes(o.dataset.m)),
      ),
    );
  q0.hidden = true;
  document.addEventListener("pointerdown", (e) => {
    for (const [q, caja] of dudas) {
      if (e.target === q) caja.classList.toggle("ver");
      else if (!caja.contains(e.target)) caja.classList.remove("ver");
    }
  });

  const girar = crear("button", "asa", "↻");
  girar.type = "button";
  girar.setAttribute("aria-label", "Girar texto");
  girar.hidden = true;
  document.body.append(girar);
  const dibujar = draw;
  draw = function (v) {
    dibujar(v);
    girar.hidden = !(sel && location.hash === "#manual");
    if (girar.hidden) return;
    const r = c.getBoundingClientRect(),
      k = r.width / c.width,
      a = sel.r || 0,
      dx = -(((sel.w || 0) * k) / 2 + 14),
      dy = -(((sel.h || 0) * k) / 2 + 14);
    girar.style.left =
      r.left + sel.x * k + dx * Math.cos(a) - dy * Math.sin(a) - 17 + "px";
    girar.style.top =
      r.top + sel.y * k + dx * Math.sin(a) + dy * Math.cos(a) - 17 + "px";
  };
  document.querySelector("main").addEventListener("scroll", () => {
    if (sel) draw();
  });
  addEventListener("hashchange", () => (girar.hidden = true));
  let giro = null;
  const angulo = (e) => {
    const r = c.getBoundingClientRect(),
      k = r.width / c.width;
    return Math.atan2(
      e.clientY - r.top - sel.y * k,
      e.clientX - r.left - sel.x * k,
    );
  };
  girar.onpointerdown = (e) => {
    girar.setPointerCapture(e.pointerId);
    snapshot();
    giro = angulo(e) - (sel.r || 0);
  };
  girar.onpointermove = (e) => {
    if (giro !== null && sel) {
      sel.r = angulo(e) - giro;
      draw();
    }
  };
  girar.onpointerup = girar.onpointercancel = () => (giro = null);

  const medida = (w, h) => {
    base.width = c.width = w;
    base.height = c.height = h;
  };
  volver = (de, a) => {
    const s = de.pop();
    if (!s) return;
    a.push(estado());
    medida(s.k.width, s.k.height);
    b.drawImage(s.k, 0, 0);
    texts = s.texts;
    sel = null;
    fit();
    draw();
  };
  const rot = crear("button", "", "⟳");
  rot.type = "button";
  rot.setAttribute("aria-label", "Girar página");
  $("zoomcaja").append(rot);
  rot.onclick = () => {
    if (!c.width) return;
    snapshot();
    const k = hist[hist.length - 1].k,
      H = k.height;
    medida(H, k.width);
    b.save();
    b.translate(H, 0);
    b.rotate(Math.PI / 2);
    b.drawImage(k, 0, 0);
    b.restore();
    texts = texts.map((t) => ({
      ...t,
      x: H - t.y,
      y: t.x,
      r: (t.r || 0) + Math.PI / 2,
    }));
    sel = null;
    fit();
    draw();
  };

  const EN = {
    "¿Qué quieres hacer hoy?": "What do you want to do today?",
    "Editar manualmente": "Edit manually",
    "Borra y escribe la traducción tú mismo":
      "Erase and write the translation yourself",
    "Traducción automática": "Auto translation",
    "En desarrollo: muy crudo todavía": "In development: still very rough",
    "Autor de la app": "App author",
    "¿Qué incluye?": "What is included?",
    "Proyecto en GitHub": "Project on GitHub",
    "🐞 Reportar un problema": "🐞 Report a problem",
    "¿Qué pasó? 🛠️": "What happened? 🛠️",
    "Cuéntalo con tus palabras. No escribas datos personales.":
      "Tell it in your own words. Do not write personal data.",
    "😵 Algo no funciona": "😵 Something does not work",
    "🔤 La traducción salió mal": "🔤 The translation is wrong",
    "👀 Se ve raro": "👀 It looks odd",
    "💡 Tengo una idea": "💡 I have an idea",
    "📤 Enviar desde mi teléfono": "📤 Send from my phone",
    "🐙 Publicar en GitHub (pide cuenta)": "🐙 Post on GitHub (account needed)",
    Cancelar: "Cancel",
    Seguridad: "Security",
    Cerrar: "Close",
    "Editor manual · Traductor en el teléfono · Código abierto GPL-3.0":
      "Manual editor · On-phone translator · Open source GPL-3.0",
    "Creado por C4pcamacho": "Made by C4pcamacho",
    "¡Bienvenido!": "Welcome!",
    Empezar: "Start",
    Guardar: "Save",
    Añadir: "Add",
    Mover: "Move",
    Borrar: "Erase",
    Área: "Area",
    Texto: "Text",
    Traducir: "Translate",
    Ajustes: "Settings",
    "Idioma del manga": "Manga language",
    "El idioma que está escrito en tus páginas.":
      "The language written on your pages.",
    "Preparar traductor": "Prepare translator",
    "Descarga los modelos una sola vez. Usa Wi-Fi.":
      "Downloads the models once. Use Wi-Fi.",
    "Subir páginas": "Upload pages",
    "Elige una o varias imágenes del capítulo.":
      "Pick one or more chapter images.",
    "Al terminar podrás descargar o revisar.":
      "When done you can download or review.",
    Japonés: "Japanese",
    Coreano: "Korean",
    Inglés: "English",
    "⬇ Preparar traductor (una vez, con Wi-Fi)":
      "⬇ Prepare translator (once, on Wi-Fi)",
    "⬆ Subir capítulo": "⬆ Upload chapter",
    "⚡ Traducir": "⚡ Translate",
    "⬇ Descargar capítulo": "⬇ Download chapter",
    "‹ Volver al inicio": "‹ Back to home",
    "📱 Todo en tu teléfono · en desarrollo":
      "📱 All on your phone · in development",
    "⌨ Teclado": "⌨ Keyboard",
    "A Estilo": "A Style",
    "T Fuente": "T Font",
    Negrita: "Bold",
    Sombra: "Shadow",
    Contorno: "Outline",
    Opacidad: "Opacity",
    Tamaño: "Size",
    Grosor: "Width",
    Fuente: "Font",
  };
  let ingles = false;
  try {
    ingles = localStorage.getItem("idioma") === "en";
  } catch (e) {}
  lang.onclick = () => {
    try {
      localStorage.setItem("idioma", ingles ? "es" : "en");
    } catch (e) {}
    location.reload();
  };
  if (ingles) {
    lang.textContent = "🌐 Español";
    document.documentElement.lang = "en";
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      const t = n.data.trim();
      if (EN[t]) n.data = n.data.replace(t, EN[t]);
    }
  }
  letras(document.querySelector("#auto h2"));
  letras(document.querySelector('#auto>a[href="#inicio"]'));
})();
