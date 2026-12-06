# PictoHabla

Aplicación de comunicación con pictogramas para una persona con **afasia y apraxia del habla**
tras un ictus. Permite formar frases pulsando dibujos, oírlas con voz y practicar su repetición.

- 📄 [Requisitos](docs/REQUISITOS.md) · 🗺️ [Plan de desarrollo](docs/PLAN.md)

## Cómo se usa

1. **¿Quién?** → **¿Qué pasa?** → **¿Qué?**: la app guía la frase paso a paso y solo muestra lo que encaja
   («Yo» → «quiero» → «ir» → «al baño»). Cada palabra suena al tocarla y la frase entera al terminar.
2. El botón **no** del segundo paso niega la frase («Yo no quiero café»).
3. **Frases rápidas** (abajo): Sí, No, Ayuda, Baño, Dolor, Gracias con un solo toque.
4. **Practicar**: escuchar normal o despacio, palabra a palabra o sílaba a sílaba, con resaltado.
   Mantener pulsado cualquier dibujo abre la práctica de esa palabra.
5. **Ajustes** (cuidador): mantener pulsado ⚙︎ durante 3 segundos.

## Modo cuidador: personalizar el vocabulario

En **Ajustes → Vocabulario → ✏️ Editar palabras, fotos y voces** (la barra se vuelve morada):

- Toca una categoría y después una palabra para cambiarla:
  - **Foto**: hazla con la cámara, elígela de la galería o busca otro dibujo de ARASAAC (🔎 Dibujos; hace falta internet).
  - **Texto**: cómo se dice en la frase («mi hija» → «Lucía») y, si quieres, otro texto para el botón.
  - **🎙️ Grabar**: graba tu voz diciendo la palabra o la frase rápida. La grabación sustituye a la voz del móvil cuando se dice exactamente ese texto.
  - **Posición** (◀ ▶), **Esconder** (el paciente no la ve), **Borrar** (las añadidas) o **Volver a la original**.
- **＋ Añadir** crea palabras nuevas: personas (con su nombre y si es hombre o mujer; aparecen como «quién» y como persona a la que llamar o ver), acciones («jugar a las cartas»), cosas, lugares, frases rápidas…
- **✎ Cambiar categoría**: nombre, foto, posición o esconder la categoría entera.
- Pulsa **✓** para volver al modo del paciente.

**Copia de seguridad**: *⬇️ Guardar copia* crea un archivo con todo (palabras, fotos, grabaciones y ajustes);
guárdalo fuera del móvil. *⬆️ Restaurar copia* lo carga en este u otro móvil (sustituye lo que haya).

## Instalar en el móvil Android

1. Abrir **https://ralphwitty.github.io/picto-talk/** en **Chrome**.
2. Menú ⋮ → **Instalar aplicación** (o «Añadir a pantalla de inicio»).
3. A partir de ahí funciona **sin conexión**.

### En iPhone o iPad (para pruebas)

1. Abrir la dirección en **Safari** (otros navegadores de iOS no permiten instalar).
2. Botón **Compartir** → **Añadir a pantalla de inicio**.
3. Voz: Ajustes del iPhone → Accesibilidad → Contenido leído → Voces → Español (España) →
   **Jorge** (descargar la versión «mejorada»). En PictoHabla → Ajustes, elegir Jorge.

### Voz en Android

**Voz masculina de España, sin conexión:** Ajustes del móvil → Accesibilidad → Texto a voz →
Motor de Google → ⚙︎ → Instalar datos de voz → Español (España) → elegir una voz masculina y
descargarla. Después, en PictoHabla → Ajustes → «Probar voz».

### Si no suena la voz en Android

En **Ajustes de PictoHabla** (⚙︎ 3 s) → «Probar voz», la línea gris indica cuántas voces ve el navegador.
Si pone **«0 voces (de 0)»**, el navegador no tiene acceso al motor de voz del sistema. Pasa en algunos
**Xiaomi** con Chrome aunque la voz funcione en los ajustes del móvil. Solución: usar **Firefox**, que sí
accede a las voces: abrir la dirección en Firefox → menú ⋮ → *Instalar* / *Añadir a pantalla de inicio*.
Página de prueba independiente: https://mdn.github.io/dom-examples/web-speech-api/speak-easy-synthesis/

## Desarrollo

Sin dependencias ni compilación: HTML, CSS y JavaScript (módulos ES).

```bash
npm run serve        # servidor local en http://localhost:8080
npm test             # tests unitarios (gramática, sílabas, frases)
npm run test:e2e     # prueba de interfaz en un Android simulado (Playwright)
npm run pictos       # descarga los pictogramas ARASAAC que falten del vocabulario
npm run build        # regenera sw-manifest.js (ejecutar tras cambiar ficheros)
```

El vocabulario está en [`js/data/vocab.js`](js/data/vocab.js). Para añadir una palabra, añádela allí,
ejecuta `npm run pictos` y `npm run build`.

## Licencias

- Código: [MIT](LICENSE).
- Pictogramas: los símbolos pictográficos utilizados son propiedad del Gobierno de Aragón y han sido creados por
Sergio Palao para [ARASAAC](https://arasaac.org), que los distribuye bajo Licencia
Creative Commons BY-NC-SA. Uso no comercial.

## Privacidad

Este repositorio y la web publicada no contienen datos del paciente. Los ajustes, el historial y
(más adelante) fotos, grabaciones y nombres de familiares se guardan solo en el móvil.
