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
- `local.js`: OCR y traducción locales, caché OCR por región, caché de traducción
  por página/modelo y aplicación de texto.
- `auto.js`: importación, revisión visual, procesamiento por página, cancelación y ZIP.
- `sw.js`: caché `manga-v28`, que incluye los scripts del motor y fuerza la
  actualización de recursos frente a la caché HTTP del navegador.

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

1. Abrir **Traducción automática**.
2. Subir páginas PNG/JPEG/WEBP.
3. Pulsar **Detectar y revisar**.
4. Revisar las cajas confirmadas por OCR: aceptar/rechazar, mover o redimensionar.
5. Pulsar **Traducir regiones aceptadas**. Si se rechazan todas, continuar conserva
   la página sin cambios.
6. En la primera traducción, los modelos se descargan automáticamente y se
    reutilizan desde la caché local en usos posteriores. La descarga inicial requiere
    conexión; las páginas siguen procesándose en el dispositivo.
7. Descargar la página o el capítulo cuando termine.
8. Usar **Cancelar** durante la detección o el procesamiento para invalidar esa
   operación; las páginas ya terminadas permanecen disponibles para exportar.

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
