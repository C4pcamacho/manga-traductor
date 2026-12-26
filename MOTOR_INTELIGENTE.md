# Motor inteligente de Manga Traductor

## Flujo integrado

1. Importar una o varias páginas PNG, JPEG o WEBP.
2. Ejecutar el detector clásico local mediante `manga-worker.js`.
3. Confirmar cada candidato con OCR y descartar zonas sin texto reconocible.
4. Ajustar las regiones a las cajas de palabras con margen y combinar superposiciones.
5. Revisar visualmente las regiones: aceptar, rechazar, mover y redimensionar.
6. Reutilizar el resultado OCR y conservar las coordenadas de cada palabra.
7. Traducir con el sistema Transformers.js existente.
8. Limpiar únicamente las cajas de texto detectadas antes de componer la frase.
9. Exportar una página o un capítulo ZIP.

No se envían páginas a servicios externos. Los scripts y modelos existentes pueden
descargar recursos desde CDNs que ya estaban configurados; esa descarga no incluye
imágenes ni páginas.

## Arquitectura

- `manga-engine.js`: registro de adaptadores, confirmación OCR, combinación de
  regiones, máscaras, limpieza local y cancelación.
- `manga-worker.js`: detector clásico aislado en Web Worker para globos claros,
  globos oscuros y regiones de texto.
- `local.js`: OCR local, caché OCR por región, caché de traducción por
  página/modelo, Worker de traducción bajo demanda y confirmación para aplicar
  cambios en la edición manual.
- `translation-worker.js`: descarga e inferencia de Transformers.js fuera del
  hilo de interfaz, informa progreso y limita los hilos WASM según el aislamiento
  del navegador y los núcleos disponibles.
- `auto.js`: importación, revisión visual, procesamiento por página, cancelación y ZIP.
- `pdf-export.js`: crea PDF de una sola página localmente con la página compuesta
  del Canvas, sin biblioteca ni servicio externo.
- `sw.js`: caché `manga-v31`, que incluye los scripts del motor, el Worker de
  traducción y el exportador PDF.

La interfaz existente conserva sus IDs y funciones. Los nuevos controles se
añaden dentro de la vista automática y no sustituyen el editor Canvas.

## Detectores y limpieza

El adaptador clásico detecta componentes claros y oscuros a escala máxima de 1200 px,
agrupa componentes oscuros cercanos y devuelve cajas con origen y confianza.
Los candidatos se verifican con el OCR existente antes de mostrarlos; las zonas
sin texto reconocible se descartan. Las cajas se ajustan al contorno de las
palabras con un margen, y las regiones superpuestas se fusionan. El OCR se
reutiliza al traducir si la caja no se ha movido ni redimensionado.

La limpieza automática requiere cajas de palabras proporcionadas por Tesseract.js.
Si el OCR no devuelve cajas válidas, se detiene esa región con un mensaje para usar
el borrador manual; no elimina píxeles de la ilustración a ciegas. La utilidad de
máscara conserva una alternativa basada en píxeles oscuros para integraciones futuras,
pero el flujo automático no la usa como sustituto de cajas OCR. La reconstrucción
extrapola píxeles desde el borde mediante iteraciones; no es LaMa ni inpainting
neuronal. Para ilustraciones complejas, el usuario conserva el borrado manual.

## Modelos y licencias

| Componente | Código/licencia | Peso/licencia del modelo | Estado |
|---|---|---|---|
| Detector clásico propio | GPL-3.0 compatible con este proyecto | No utiliza pesos | Integrado |
| Tesseract.js 5.1.1 | Apache-2.0 | Los traineddata se descargan bajo demanda; procedencia y restricciones deben revisarse por idioma en el catálogo usado | Integrado; OCR existente |
| Transformers.js 3.5.1 | MIT/Apache-2.0 según paquete | Evalúa cada modelo Xenova por separado | Integrado |
| Xenova/opus-mt-ja-en | Existencia usada por el proyecto; licencia individual desconocida hasta comprobar el model card exacto | Archivo ONNX descargado bajo demanda | Existente, no reemplazado |
| Xenova/opus-mt-ko-en | Existencia usada por el proyecto; licencia individual desconocida hasta comprobar el model card exacto | Archivo ONNX descargado bajo demanda | Existente, no reemplazado |
| Xenova/opus-mt-en-es | Existencia usada por el proyecto; licencia individual desconocida hasta comprobar el model card exacto | Archivo ONNX descargado bajo demanda | Existente, no reemplazado |

El detector no incorpora checkpoints de terceros con licencias desconocidas.
Los idiomas vertical/horizontal siguen el OCR Tesseract existente. Si el usuario
selecciona japonés y la región es más alta que ancha, se selecciona `jpn_vert`;
coreano e inglés conservan su configuración actual.

Fuentes principales:
- Tesseract.js: https://github.com/naptha/tesseract.js
- Transformers.js: https://github.com/huggingface/transformers.js
- Tesseract: https://github.com/tesseract-ocr/tesseract
- Modelos usados por el proyecto: https://huggingface.co/Xenova

Estas referencias no sustituyen la lectura individual del model card antes de
redistribuir o renovar pesos.

## Uso

En la primera apertura, una guía animada de seis pasos explica importar,
herramientas manuales, estilo, exportación y traducción automática. Se recuerda en
el almacenamiento local del navegador y no vuelve a abrirse automáticamente; el
menú **Guía de inicio** permite repasarla. Es una secuencia HTML/CSS accesible,
no un video descargado, para no añadir peso y adaptarse a móvil, idioma y movimiento
reducido.

1. Abrir **Traducción automática**.
2. Subir páginas PNG/JPEG/WEBP.
3. Pulsar **Detectar y revisar**.
4. Revisar las cajas confirmadas por OCR: aceptar/rechazar, mover o redimensionar.
5. Pulsar **Traducir regiones aceptadas**. Si se rechazan todas, continuar conserva
   la página sin cambios.
6. En la primera traducción, los modelos se descargan automáticamente y se
   reutilizan desde la caché del navegador. La descarga inicial requiere conexión;
   OCR, traducción y páginas se procesan en el dispositivo. El Worker mantiene la
   interfaz disponible mientras trabaja, pero no es una descarga persistente: el
   sistema operativo puede pausarlo al cerrar o suspender la PWA/TWA.
7. En el editor manual, abre una imagen; **PNG** guarda una copia y **PDF** exporta
   la página compuesta actual en un PDF de una página. Ambos se generan localmente.
8. Revisa el texto y pulsa **Aplicar** para modificar la imagen; cancelar deja
   intacto el lienzo.
9. Descargar la página o el capítulo cuando termine.
10. Usar **Cancelar** durante la detección o el procesamiento para invalidar esa
   operación; las páginas ya terminadas permanecen disponibles para exportar.

## Funciones PDF y próximos pasos

La referencia «lover PDF» se interpretó como iLovePDF. El sitio no respondió desde
este entorno por un fallo DNS, así que no se verificó su catálogo actual. Como
patrones comunes en herramientas PDF, estas son incorporaciones razonables para
Manga Traductor:

| Idea | Estado | Valor y coste |
|---|---|---|
| Exportar la página editada a PDF | Implementado | Local, sin dependencia; cada exportación manual produce una página. |
| Rotar una página | Ya disponible | El editor manual ya incluye giro de página y deshacer. |
| Combinar/ordenar varias páginas y exportar un PDF de capítulo | Candidato prioritario | Útil junto al ZIP automático; requiere una colección de páginas y cuidar memoria/disposición en móvil. |
| Importar PDF y convertir sus páginas a imágenes editables | Candidato | Requiere un parser PDF como PDF.js y especificar licencia/tamaño/almacenamiento antes de integrarlo. |
| Comprimir o cambiar resolución | Candidato | Permitiría controlar descargas grandes; debe ser una opción explícita porque reduce calidad. |
| Recortar página | Candidato | Conveniente para márgenes, pero requiere UI de recorte y actualizar coordenadas de Canvas con pruebas de historial. |

No se anuncian como disponibles la importación, combinación, compresión ni
recorte de PDF. La exportación PDF actual rasteriza la página activa a JPEG dentro
del documento; conserva la apariencia compuesta pero no produce texto seleccionable
y puede perder transparencia en imágenes PNG transparentes.

La descarga de Transformers.js 3.5.1 y los modelos autorizados ocurre dentro del
Worker. El progreso de descarga se muestra aparte del porcentaje de páginas
procesadas. Se configura como máximo un hilo WASM en navegadores sin
`crossOriginIsolated`; con aislamiento se limita a cuatro y se reserva un núcleo.
Tras dos minutos sin solicitudes, el Worker se termina para soltar memoria. La
caché del navegador puede conservar los recursos para próximas sesiones; el
comportamiento de cuotas y limpieza lo controla el navegador.

No se integró un checkpoint neuronal adicional de detección, OCR o inpainting:
no se verificó licencia individual de pesos y su runtime no forma parte de la
aplicación web actual. No redistribuir los checkpoints de Comic Text Detector
hasta confirmar sus condiciones.

## Limitaciones reales

- La detección clásica solo propone candidatos. El OCR reduce falsos positivos,
  pero puede omitir texto estilizado; revisa y ajusta las cajas antes de traducir.
- No está integrado un detector neuronal ONNX ni segmentación neuronal.
- El inpainting actual es clásico, no LaMa u otro modelo neuronal.
- Los modelos actuales usan japonés/coreano hacia inglés y después inglés-español.
  No existe todavía traducción directa japonés-español verificada.
- La consistencia de nombres se conserva al reutilizar traducciones exactas repetidas
  dentro de la misma página; no incluye todavía un léxico editorial completo.
- No se ha realizado una compilación Android real ni pruebas en TWA/Play Store.
- No se ha verificado en un Android físico cuánto tardan la primera descarga y
  la inferencia; el Worker evita bloquear la interfaz, pero no acelera CPU, red
  ni garantiza trabajo en segundo plano cuando el sistema suspende la app.
