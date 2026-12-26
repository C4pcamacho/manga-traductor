# ESTABILIDAD 02-A — línea base

Pruebas y fixtures independientes de la aplicación. No se cargan desde
`index.html` y no requieren instalar paquetes.

## Requisitos

- Node.js con `node:test` y `node --check` (Node 18 o posterior).
- Para las comprobaciones estáticas no se necesita navegador.
- Los fixtures se generaron desde patrones geométricos neutros con Chrome;
  no contienen páginas de manga ni modelos.

## Ejecutar

Desde la raíz del repositorio:

```sh
node --test tests/estabilidad-02-a/checks.test.cjs
```

El proceso falla con código distinto de cero si una comprobación no pasa.

## Qué verifica

- Sintaxis de los cinco scripts cargados por la aplicación.
- Balance básico de las etiquetas de `index.html`.
- Existencia de recursos locales referenciados desde el HTML.
- Orden actual de carga: `app.js`, `local.js`, `auto.js`, `fx.js`, `color.js`.
- Resolución de referencias literales a IDs estáticos y dinámicos.
- JSON del manifiesto y existencia de sus iconos.
- Presencia de funciones/entradas clave del editor, OCR, traducción, lotes,
  ZIP y Service Worker.
- Firmas y dimensiones de PNG/JPEG/WEBP de prueba pequeños.

El validador HTML es deliberadamente ligero: comprueba balance de etiquetas y
referencias, no implementa toda la especificación HTML ni valida accesibilidad.
Las comprobaciones de funciones son estáticas y no prueban su comportamiento.

## Fixtures

| Archivo | Formato | Dimensiones | Uso |
|---|---|---:|---|
| `fixtures/png-small.png` | PNG | 64×48 | Imagen pequeña |
| `fixtures/jpeg-small.jpg` | JPEG | 64×48 | Importación JPEG |
| `fixtures/webp-small.webp` | WEBP | 64×48 | Importación WEBP |
| `fixtures/png-large.png` | PNG | 1024×768 | Dimensiones grandes controladas |

Los fixtures son patrones de dos colores; no son corpus de calidad OCR ni
permiten medir precisión de detección o traducción.

## Comprobaciones manuales requeridas

Abrir la aplicación en un navegador y, con los fixtures, verificar:

1. Importar PNG, JPEG y WEBP; comprobar que la imagen aparece y conserva
   proporciones.
2. Crear texto, modificarlo, moverlo, cambiar estilo y eliminarlo.
3. Deshacer y rehacer cambios de texto y de imagen.
4. Usar zoom de botones y gestos multitáctiles.
5. Rotar la página y comprobar visualmente la posición/orientación del texto.
6. Ejecutar OCR y traducción con modelos preparados y conexión disponible.
   Estos fixtures **no contienen texto**, así que no sirven para validar OCR.
7. Ejecutar Automática, revisar progreso y resultado con páginas de prueba
   autorizadas que sí contengan globos.
8. Exportar PNG y abrir el archivo resultante.
9. Procesar varias imágenes y abrir el ZIP para revisar páginas y nombres.
10. Comprobar Inicio, Manual y Automática; recargar sin conexión después de
    haber visitado/cargado los recursos necesarios para modo offline.

La prueba en TWA/WebView de Android es adicional y no queda cubierta por
ejecutar el test Node. Repetir allí importación, zoom, rotación, OCR/traducción,
procesamiento por lotes, exportación y reapertura offline; registrar modelo de
dispositivo, versión de Android y navegador/TWA.

## Interpretación y límites

- `pass`: solo pasó la aserción estática indicada; no prueba el comportamiento
  completo de la aplicación.
- `fail`: revisar el mensaje de la prueba y confirmar si el cambio era
  intencional antes de modificar el baseline.
- Los tests no cargan la app en DOM, no ejecutan Canvas ni simulan interacciones.
- No verifican disponibilidad de CDN, OCR real, calidad de traducción,
  detección visual, ZIP en otro lector, caché efectiva, memoria, rendimiento,
  funcionamiento offline ni compatibilidad Android.
- No se ejecutó prueba en Android para preparar esta línea base.
