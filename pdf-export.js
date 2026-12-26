(()=>{
  const encoder=new TextEncoder();
  const texto=value=>encoder.encode(value);

  async function createPDF(canvas){
    if(!canvas||!Number.isSafeInteger(canvas.width)||!Number.isSafeInteger(canvas.height)||canvas.width<1||canvas.height<1)
      throw new Error('Abre una página antes de exportar a PDF.');
    const image=await new Promise((resolve,reject)=>{
      try{
        canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('No se pudo preparar la imagen para el PDF.')),'image/jpeg',.94);
      }catch(error){reject(error)}
    });
    if(!image.size)throw new Error('La página está vacía.');

    const parts=[],offsets=Array(6).fill(0);
    let length=0;
    const append=part=>{
      parts.push(part);
      length+=part.size??part.byteLength;
    };
    const write=value=>append(texto(value));
    const start=id=>{offsets[id]=length;write(`${id} 0 obj\n`)};
    const end=()=>write('endobj\n');

    write('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    start(1);write('<< /Type /Catalog /Pages 2 0 R >>\n');end();
    start(2);write('<< /Type /Pages /Kids [3 0 R] /Count 1 >>\n');end();
    start(3);
    write(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${canvas.width} ${canvas.height}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\n`);
    end();
    start(4);
    write(`<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.size} >>\nstream\n`);
    append(image);
    write('\nendstream\n');
    end();
    const content=texto(`q\n${canvas.width} 0 0 ${canvas.height} 0 0 cm\n/Im0 Do\nQ\n`);
    start(5);write(`<< /Length ${content.byteLength} >>\nstream\n`);append(content);write('endstream\n');end();

    const xref=length;
    write(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
    for(let id=1;id<offsets.length;id++)write(`${String(offsets[id]).padStart(10,'0')} 00000 n \n`);
    write(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts,{type:'application/pdf'});
  }

  async function download(canvas,filename){
    const pdf=await createPDF(canvas),url=URL.createObjectURL(pdf);
    try{
      const link=document.createElement('a');
      link.href=url;link.download=filename;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60_000);
    }catch(error){
      URL.revokeObjectURL(url);
      throw error;
    }
    return pdf.size;
  }

  window.MangaPDF={createPDF,download};
})();
