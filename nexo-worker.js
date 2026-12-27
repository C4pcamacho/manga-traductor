let listo;
async function iniciar(){
  let base='./pyodide/';
  try{importScripts(base+'pyodide.js')}
  catch(e){base='https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';importScripts(base+'pyodide.js')}
  const py=await loadPyodide({indexURL:new URL(base,self.location.href).href});
  py.runPython(await (await fetch('nexo.py')).text());
  return py;
}
self.onmessage=async({data})=>{
  const{id,funcion,args}=data;
  try{
    listo=listo||iniciar();
    const py=await listo,f=py.globals.get(funcion),valor=f(...args);
    f.destroy();
    self.postMessage({id,valor});
  }catch(e){listo=null;self.postMessage({id,error:String(e.message||e)})}
};
