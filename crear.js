(()=>{
const $=id=>document.getElementById(id),v=$('lienzo'),x=v.getContext('2d');
const capas=[0,1].map(()=>document.createElement('canvas'));
let textos=[],historial=[],sel=null,herr='lapiz',trazo=null;
const estado=t=>$('estado').textContent=t;

function pintar(vista){
  x.filter='none';x.fillStyle='#fff';x.fillRect(0,0,v.width,v.height);
  x.filter=$('bn').checked?'grayscale(1)':'none';
  if($('ver').checked){x.globalAlpha=.45;x.drawImage(capas[0],0,0);x.globalAlpha=1}
  x.drawImage(capas[1],0,0);
  for(const t of textos){
    x.font=`bold ${t.s}px "Comic Neue",sans-serif`;x.textAlign='center';x.textBaseline='middle';
    const lineas=[];
    for(const p of t.v.split('\n')){
      let l='';
      for(const w of p.split(' ')){
        if(l&&x.measureText(l+' '+w).width>v.width*.4){lineas.push(l);l=w}else l=l?l+' '+w:w;
      }
      lineas.push(l);
    }
    const an=Math.max(...lineas.map(l=>x.measureText(l).width)),al=lineas.length*t.s*1.15;
    t.rx=an/2*1.3+t.s/2;t.ry=al/2*1.3+t.s/2;
    if(t.globo){x.beginPath();x.ellipse(t.x,t.y,t.rx,t.ry,0,0,7);x.fillStyle='#fff';x.fill();x.lineWidth=3;x.strokeStyle='#111';x.stroke()}
    x.fillStyle='#111';lineas.forEach((l,i)=>x.fillText(l,t.x,t.y-al/2+t.s*1.15*(i+.5)));
    if(vista!==false&&t===sel){x.setLineDash([8,6]);x.strokeStyle='#ff4d5e';x.lineWidth=2;x.strokeRect(t.x-t.rx,t.y-t.ry,t.rx*2,t.ry*2);x.setLineDash([])}
  }
  x.filter='none';
}
function guardarPaso(){
  historial.push({img:capas.map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height)),textos:JSON.stringify(textos)});
  if(historial.length>10)historial.shift();
}
function nueva(an,al){
  for(const c of [v,...capas]){c.width=an;c.height=al}
  textos=[];historial=[];sel=null;pintar();
}
const punto=e=>{const r=v.getBoundingClientRect();return{x:(e.clientX-r.left)*v.width/r.width,y:(e.clientY-r.top)*v.height/r.height}};
function estilo(c){
  c.globalCompositeOperation=herr==='borrar'?'destination-out':'source-over';
  c.globalAlpha=$('opacidad').value/100;c.strokeStyle=$('color').value;c.lineCap=c.lineJoin='round';
  c.lineWidth=+$('grosor').value*(herr==='pincel'?3:1);
  c.shadowColor=c.strokeStyle;c.shadowBlur=herr==='pincel'?c.lineWidth/2:0;
}
v.onpointerdown=e=>{
  if(trazo)return;
  v.setPointerCapture(e.pointerId);const p=punto(e);
  if(herr==='texto'){
    let t=[...textos].reverse().find(t=>Math.abs(p.x-t.x)<t.rx&&Math.abs(p.y-t.y)<t.ry);
    if(!t&&!$('txt').value.trim()){estado('Escribe el texto primero.');return}
    guardarPaso();
    if(!t){t={...p,v:$('txt').value.trim(),s:+$('tam').value,globo:$('globo').checked};textos.push(t)}
    sel=t;$('txt').value=t.v;$('tam').value=t.s;$('globo').checked=t.globo;
    trazo={t,dx:p.x-t.x,dy:p.y-t.y};
  }else{guardarPaso();trazo={ini:p,ult:p}}
  pintar();
};
v.onpointermove=e=>{
  if(!trazo)return;const p=punto(e);
  if(trazo.t){trazo.t.x=p.x-trazo.dx;trazo.t.y=p.y-trazo.dy;return pintar()}
  const c=capas[$('capa').value].getContext('2d');
  if(herr==='vineta'){trazo.fin=p;pintar();x.strokeStyle='#111';x.lineWidth=5;x.strokeRect(trazo.ini.x,trazo.ini.y,p.x-trazo.ini.x,p.y-trazo.ini.y);return}
  c.save();estilo(c);c.beginPath();c.moveTo(trazo.ult.x,trazo.ult.y);c.lineTo(p.x,p.y);c.stroke();c.restore();
  trazo.ult=p;pintar();
};
v.onpointerup=v.onpointercancel=()=>{
  if(trazo?.fin){const c=capas[$('capa').value].getContext('2d'),a=trazo.ini,b=trazo.fin;c.strokeStyle='#111';c.lineWidth=5;c.strokeRect(a.x,a.y,b.x-a.x,b.y-a.y)}
  trazo=null;pintar();
};
$('herr').onclick=e=>{
  if(!e.target.dataset.h)return;herr=e.target.dataset.h;sel=null;
  for(const b of $('herr').children)b.classList.toggle('on',b===e.target);
  pintar();
};
const editar=()=>{if(sel){sel.v=$('txt').value;sel.s=+$('tam').value;sel.globo=$('globo').checked;pintar()}};
$('txt').oninput=$('tam').oninput=$('globo').onchange=editar;
$('quitar').onclick=()=>{if(!sel)return;guardarPaso();textos=textos.filter(t=>t!==sel);sel=null;$('txt').value='';pintar()};
$('bn').onchange=$('ver').onchange=()=>pintar();
$('nueva').onclick=()=>{if(confirm('¿Borrar la página actual?'))nueva(800,+$('formato').value)};
$('deshacer').onclick=()=>{
  const h=historial.pop();if(!h)return;
  h.img.forEach((d,i)=>capas[i].getContext('2d').putImageData(d,0,0));
  textos=JSON.parse(h.textos);sel=null;pintar();
};
$('png').onclick=()=>{pintar(false);v.toBlob(b=>{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='mi-manga.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);pintar()})};
async function cargar(blob){
  const img=await createImageBitmap(blob),k=Math.min(1,1600/img.width,4000/img.height);
  nueva(Math.round(img.width*k),Math.round(img.height*k));
  capas[1].getContext('2d').drawImage(img,0,0,v.width,v.height);img.close();pintar();
}
$('abrir').onchange=async e=>{try{await cargar(e.target.files[0])}catch{estado('No se pudo abrir esa imagen.')}e.target.value=''};

for(const [id,k,d] of [['clave','ia-clave',''],['mimagen','ia-mimagen','gemini-nano-banana-2.1'],['mtexto','ia-mtexto','gemini-3.5-flash']]){
  $(id).value=IA.leer(k,d);$(id).onchange=()=>IA.guardar(k,$(id).value.trim());
}
$('trad').checked=IA.leer('ia-trad')==='1';$('trad').onchange=()=>IA.guardar('ia-trad',$('trad').checked?'1':'0');

async function ia(corregir){
  const pedido=$('prompt').value.trim();if(!pedido)return estado('Escribe un prompt.');
  const tipo=$('formato').value==='2400'?'tira vertical de manhwa':'página de manga';
  const parts=[{text:`${corregir?'Corrige esta imagen':'Crea una '+tipo}, ${$('bn').checked?'en blanco y negro':'a color'}. Deja los globos de diálogo vacíos, sin letras. Indicaciones: ${pedido}`}];
  if(corregir){pintar(false);parts.push({inlineData:{mimeType:'image/png',data:v.toDataURL().split(',')[1]}})}
  $('generar').disabled=$('corregir').disabled=true;estado('Generando, puede tardar…');
  try{
    const r=await IA.llamar($('mimagen').value,parts,{responseModalities:['TEXT','IMAGE']});
    const d=r.find(p=>p.inlineData)?.inlineData;
    if(!d)throw new Error(r.map(p=>p.text||'').join(' ')||'No llegó ninguna imagen.');
    const antes=capas.map(c=>c.getContext('2d').getImageData(0,0,c.width,c.height)),previo={img:antes,textos:JSON.stringify(textos),an:v.width,al:v.height};
    const bytes=Uint8Array.from(atob(d.data),c=>c.charCodeAt(0));
    await cargar(new Blob([bytes],{type:d.mimeType}));
    ultimaIA=previo;$('volverIA').hidden=false;
    estado('Listo. Si no te gusta, usa Corregir o Recuperar anterior.');
  }catch(e){estado('No se pudo: '+e.message)}
  $('generar').disabled=$('corregir').disabled=false;
}
let ultimaIA=null;
const volver=document.createElement('button');volver.id='volverIA';volver.textContent='Recuperar anterior';volver.hidden=true;$('generar').after(volver);
volver.onclick=()=>{
  const p=ultimaIA;nueva(p.an,p.al);p.img.forEach((d,i)=>capas[i].getContext('2d').putImageData(d,0,0));
  textos=JSON.parse(p.textos);volver.hidden=true;pintar();
};
$('generar').onclick=()=>ia(false);$('corregir').onclick=()=>ia(true);
nueva(800,1200);
})();
