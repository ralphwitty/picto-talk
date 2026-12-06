# PictoHabla — Plan de desarrollo

## Arquitectura

```
index.html            Estructura de la pantalla única
css/app.css           Estilos (móvil vertical)
js/app.js             Arranque, interfaz y navegación entre pasos
js/sentence.js        Máquina de pasos y construcción de la frase (lógica pura, con tests)
js/grammar.js         Conjugación, concordancia, contracciones (lógica pura, con tests)
js/syllables.js       Separación silábica del español (lógica pura, con tests)
js/tts.js             Síntesis de voz y reproducción de grabaciones
js/db.js              Envoltorio de IndexedDB
js/custom.js          Personalizaciones del cuidador sobre el vocabulario (lógica pura, con tests)
js/store.js           Vocabulario efectivo, fotos/grabaciones y copia de seguridad
js/editor.js          Modo cuidador: edición de palabras y categorías
js/media.js           Fotos, grabación de voz y búsqueda en ARASAAC
js/ui.js              Utilidades de interfaz
js/data/vocab.js      Vocabulario por defecto (editable a mano)
js/data/pictos.js     Mapa palabra → pictograma ARASAAC (generado)
assets/pictos/        Pictogramas ARASAAC descargados (generados)
sw.js                 Service worker: caché offline
sw-manifest.js        Lista de ficheros a cachear y versión (generado)
scripts/              Descarga de pictogramas, iconos y manifiesto offline
tests/                Tests unitarios (node --test) y de interfaz (Playwright)
```

Sin frameworks ni compilación: se sirve tal cual desde GitHub Pages.

## Fases

| Fase | Contenido | Estado |
|---|---|---|
| 1. Base | Estructura PWA, offline, voz, pantalla de construir frases | ✅ |
| 2. Contenido | Vocabulario inicial con ARASAAC, gramática (conjugación, dativo, concordancia), frases rápidas, práctica por sílabas | ✅ |
| 3. Modo cuidador | Edición de palabras/categorías, fotos, grabaciones, frases rápidas, exportar/importar | ✅ |
| 4. Práctica | Ejercicios guiados, historial y frases frecuentes | ⏳ |
| 5. Ajustes finales | Pruebas en el móvil real con el paciente y ajustes de vocabulario y diseño | ⏳ |

## Criterios de aceptación por fase

**Fase 1–2**
- La app se instala en Android desde Chrome y abre sin conexión.
- «Yo + quiero + ir + baño» se muestra y se dice como «Yo quiero ir al baño».
- «Yo + me duele + piernas» → «A mí me duelen las piernas».
- «Ella + estar + cansado» → «Ella está cansada».
- Cada palabra suena al pulsarla y la frase completa al terminarla.
- La práctica permite escuchar despacio, palabra a palabra y sílaba a sílaba.

**Fase 3**
- El cuidador entra con pulsación de 3 s; el paciente no puede entrar por accidente.
- Puede añadir «María» con una foto y su voz grabada, y aparece como sujeto y como persona.
- Exportar en un móvil e importar en otro restaura todo, incluidas fotos y audios.

**Fase 4**
- El cuidador crea una lista de ejercicios; el paciente la recorre con imagen, voz y avance.
- Las frases más usadas aparecen para repetirlas con un toque.
