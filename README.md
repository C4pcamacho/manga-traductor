<div align="center">

<img src="portada.svg" alt="Manga Traductor" width="100%">

<a href="https://c4pcamacho.github.io/manga-traductor/"><img src="boton.svg" alt="Editar en línea" width="100%"></a>

![Gratis](https://img.shields.io/badge/100%25-gratis-ffd23f?style=for-the-badge)
![Open source](https://img.shields.io/badge/open-source-ff4d5a?style=for-the-badge)
![Sin cuentas](https://img.shields.io/badge/sin-cuentas-3457d5?style=for-the-badge)

</div>

> [!NOTE]
> Tus imágenes se editan **en tu propio celular**. No se suben a ningún servidor.

<img src="s-funciones.svg" alt="Herramientas" width="100%">

| Herramienta | Para qué |
|:-:|---|
| ✋ **Mover** | Desplazarte por la página |
| 🧽 **Borrar** | Quitar letras pequeñas |
| ⬛ **Área** | Tapar bloques grandes |
| ✍️ **Texto** | Escribir la traducción |
| 🎨 **Color** | Elegir color o dejar **Auto** |
| ↩️ ↪️ | Deshacer y rehacer |
| 💾 **Guardar** | Descargar en PNG |

<details>
<summary><b>🔤 Ver fuentes y detalles del texto</b></summary>

- **Fuentes:** Comic Neue, Bangers, Patrick Hand, Permanent Marker y Nunito.
- **Contorno:** hace legible el texto sobre dibujos.
- **Salto de línea:** escribe `/`, por ejemplo `¿Qué haces / aquí?`

</details>

<details>
<summary><b>🔍 Lupa y puntero</b></summary>

Al tocar con Borrar o Texto aparece una **gota con zoom** encima de tu dedo, para ver exactamente dónde estás tocando.

</details>

<img src="s-gestos.svg" alt="Gestos con los dedos" width="100%">

| Gesto | Qué hace |
|:-:|---|
| 🤏 Dos dedos | **Zoom** a la página |
| 🤏 Dos dedos con texto elegido | **Cambia su tamaño** |
| 🔄 Girar con texto elegido | **Gira** el texto |
| 👆 Arrastrar un texto | **Lo mueve** |
| 👉 Tocar fuera | **Quita** la selección |

<img src="s-uso.svg" alt="Cómo se usa" width="100%">

> **1️⃣ Entra** → toca **Editar manualmente** y luego **Añadir**.

> **2️⃣ Limpia** → usa **Área** o **Borrar** sobre el texto original.

> **3️⃣ Traduce** → toca **Texto**, escribe, cierra el panel y toca el globo.

> **4️⃣ Guarda** → toca **Guardar** y ¡listo! 🎉

> [!TIP]
> Si **Auto** toma un color equivocado, deshaz y empieza el trazo sobre una parte limpia.

## ⚡ Modo automático (CronosJC)

> [!WARNING]
> **En desarrollo y muy crudo.** Las traducciones pueden fallar y necesitan revisión.

[![Abrir en Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/C4pcamacho/manga-traductor/blob/main/CronosJC.ipynb)

Abre el cuaderno, toca ▶, elige las páginas de tu capítulo y se descargan en español. Usa tu propia cuenta de Google; la GPU gratis no siempre está disponible.

## 📰 Actualizaciones

<details open>
<summary><b>⚡ CronosJC: primeras pruebas</b></summary>

- Primera página japonesa traducida al español en Colab.
- Página automática con diseño propio, carga por capítulo, barra de progreso y descarga en ZIP.

</details>

<details>
<summary><b>✨ Mejoras del editor</b></summary>

- Texto multilínea, duplicar, borrar y doble toque para editar.
- Menú de fuentes, selector de color propio, tamaño y grosor de contorno.
- Zoom lateral, vista del pincel y explicación de **Auto**.

</details>

<details>
<summary><b>🆕 Diseño y navegación</b></summary>

- Menú de inicio con vistas separadas y barra flotante.
- Panel de ajustes compacto y botón **Añadir**.
- Estilo manga con fondo animado.

</details>

<details>
<summary><b>✍️ Edición</b></summary>

- Herramienta **Área**, color del borrador y **Rehacer**.
- 5 fuentes, contorno y texto que se agranda y gira con dos dedos.
- Lupa, puntero, zoom y página centrada.

</details>

<details>
<summary><b>🛡️ Seguridad y primera versión</b></summary>

- Política de contenido, límites de imagen y modo sin conexión.
- Abrir, borrar, escribir y guardar.

</details>

<img src="s-futuro.svg" alt="Próximos pasos" width="100%">

- [x] Edición manual, gestos, lupa y fuentes
- [ ] 🤖 Traducción automática
- [ ] 💬 Detección de globos
- [ ] 🖌️ Reconstrucción del dibujo
- [ ] 📱 APK para Android

## 🙌 Créditos

**Motor de traducción**

| Proyecto | Autores | Para qué | Licencia |
|---|---|---|---|
| [manga-image-translator](https://github.com/zyddnys/manga-image-translator) | zyddnys y colaboradores | Detectar, leer, traducir y escribir | GPL-3.0 |
| [M2M-100](https://github.com/facebookresearch/fairseq/tree/main/examples/m2m_100) | Meta AI | Traducción | MIT |
| [LaMa](https://github.com/advimman/lama) | Samsung AI y colaboradores | Reconstruir el fondo | Apache-2.0 |
| [AnimeMangaInpainting](https://huggingface.co/dreMaz/AnimeMangaInpainting) | dreMaz | Modelo de fondo para manga | Ver su página |
| [CTranslate2](https://github.com/OpenNMT/CTranslate2) | OpenNMT | Ejecutar el traductor | MIT |

**Diseño y pruebas**

- Tipografías de [Google Fonts](https://fonts.google.com): Bangers, Comic Neue, Patrick Hand y Nunito (OFL), y Permanent Marker (Apache-2.0).
- Página de prueba: [Pepper&Carrot](https://www.peppercarrot.com) de **David Revoy** y sus traductores, CC BY 4.0. El texto fue sustituido por una traducción automática.
- Insignias de [Shields.io](https://shields.io), alojamiento en GitHub Pages y ejecución en Google Colab.

**Inteligencia artificial**

- **Claude**, de Anthropic, ayudó a escribir el código, el diseño y la documentación.
- **CronosJC** es el nombre de nuestro cuaderno; los modelos que usa son los de la tabla.

**Idea y dirección:** [C4pcamacho](https://github.com/C4pcamacho)

---

---

<div align="center">

**¿Una idea o un error?** [Cuéntalo aquí](https://github.com/C4pcamacho/manga-traductor/issues) 💬

_Usa páginas propias o con permiso y apoya a los autores._

[GPL-3.0](LICENSE) · [Seguridad](SECURITY.md) · Hecho por [**C4pcamacho**](https://github.com/C4pcamacho) ⭐

</div>
