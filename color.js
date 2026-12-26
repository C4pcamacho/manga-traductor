(() => {
  const colores = [
    "#000000",
    "#ffffff",
    "#6b6b6b",
    "#e5383b",
    "#ff7b00",
    "#ffd23f",
    "#2ec27e",
    "#00b4d8",
    "#3457d5",
    "#8e44ec",
    "#ff5ca8",
    "#8d5524",
  ];
  const p = document.createElement("div");
  p.id = "paleta";
  p.hidden = true;
  p.innerHTML =
    '<div class="hoja"><h3>¡COLOR!</h3><div id="muestras"></div><input id="tono" type="range" max="360" aria-label="Tono"><input id="luz" type="range" max="100" value="50" aria-label="Claridad"><div id="vista"></div><button id="listo" type="button">Listo</button></div>';
  document.body.append(p);
  let destino;
  const q = (s) => p.querySelector(s);
  function poner(v) {
    destino.value = v;
    q("#vista").style.background = v;
    destino.dispatchEvent(new Event("input"));
  }
  function hsl(h, l) {
    const a = Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
        .toString(16)
        .padStart(2, "0");
    };
    return "#" + f(0) + f(8) + f(4);
  }
  for (const v of colores) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.background = v;
    b.setAttribute("aria-label", v);
    b.onclick = () => poner(v);
    q("#muestras").append(b);
  }
  q("#tono").oninput = q("#luz").oninput = () =>
    poner(hsl(+q("#tono").value, q("#luz").value / 100));
  q("#listo").onclick = () => (p.hidden = true);
  p.onclick = (e) => {
    if (e.target === p) p.hidden = true;
  };
  for (const i of document.querySelectorAll("input[type=color]"))
    i.addEventListener("click", (e) => {
      e.preventDefault();
      destino = i;
      q("#vista").style.background = i.value;
      p.hidden = false;
    });
})();
