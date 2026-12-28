// IA opcional (Gemini) con la clave del propio usuario. La clave queda solo en este navegador.
window.IA=(()=>{
  const leer=(k,d='')=>{try{return localStorage.getItem(k)||d}catch{return d}};
  const guardar=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
  async function llamar(modelo,parts,generationConfig){
    if(!leer('ia-clave'))throw new Error('Falta la clave de Gemini.');
    const r=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelo)}:generateContent`,{
      method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':leer('ia-clave')},
      body:JSON.stringify({contents:[{parts}],generationConfig})});
    const d=await r.json().catch(()=>({}));
    if(!r.ok)throw new Error(d.error?.message||'Error '+r.status);
    return d.candidates?.[0]?.content?.parts||[];
  }
  async function traducir(texto){
    const p=await llamar(leer('ia-mtexto','gemini-3.5-flash'),[{text:'Traduce al español de México, natural y coloquial, este diálogo de manga. Usa ustedes, nunca vosotros. Corrige errores evidentes de OCR. Conserva el tono. Responde solo la traducción:\n'+texto}]);
    const t=p.map(x=>x.text||'').join('').trim();
    if(!t)throw new Error('La IA no devolvió traducción.');
    return t;
  }
  return{leer,guardar,llamar,traducir,activa:()=>leer('ia-trad')==='1'&&!!leer('ia-clave')};
})();
