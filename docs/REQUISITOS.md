# PictoHabla — Documento de requisitos

Aplicación de comunicación aumentativa y alternativa (CAA) para una persona que ha
sufrido un ictus y presenta **afasia** y **apraxia del habla**. Permite formar frases
pulsando pictogramas o fotos, escucharlas con síntesis de voz y practicar su repetición.

## 1. Contexto y usuarios

| Aspecto | Decisión |
|---|---|
| Destinatario | Un paciente concreto, uso personal, sin fines comerciales |
| Movilidad | Usa ambas manos sin limitación relevante |
| Visión | Sin alteraciones (puede usar toda la pantalla) |
| Lectura | Lee palabras sueltas → texto corto bajo cada imagen como apoyo |
| Tipo de apraxia | Apraxia del habla → la práctica de repetición es central |
| Configuración | La realiza un familiar/cuidador |

### Roles
- **Paciente**: construye frases, escucha, practica. Interfaz simple, sin opciones de edición visibles.
- **Cuidador**: configura vocabulario, fotos, grabaciones, frases rápidas, ejercicios y ajustes.

## 2. Plataforma

- **PWA** (aplicación web instalable desde Chrome) para **móvil Android**, orientación vertical.
- **100 % offline**: vocabulario, pictogramas, fotos, grabaciones e historial almacenados en el
  dispositivo (Cache Storage + IndexedDB). Ningún dato sale del móvil.
- Publicación en GitHub Pages (HTTPS, requisito de las PWA). Tras la primera carga funciona sin red.

## 3. Requisitos funcionales

### RF1 — Construcción guiada de frases
1. La frase se construye paso a paso: **¿Quién?** → **¿Qué?** (verbo) → **complemento**.
2. En cada paso solo se muestran opciones válidas para lo elegido antes
   (p. ej. *beber* → bebidas; *me duele* → partes del cuerpo; *ir* → lugares).
3. Los verbos modales (*querer*, *necesitar*) permiten elegir una **acción** (infinitivo) y,
   después, el complemento de esa acción: *Yo + quiero + ir + baño* → «Yo quiero ir al baño».
4. Un botón **«no»** en el paso del verbo niega la frase: «Yo no quiero café».
5. Siempre se puede retroceder un paso, borrar la última palabra o limpiar la frase.
6. La frase se puede decir en cualquier momento, aunque esté incompleta.

### RF2 — Gramática automática
1. Conjugación en **presente** según el sujeto (yo/tú/él/ella/nosotros/ellos/personas).
2. Verbos irregulares y pronominales frecuentes (*quiero*, *voy*, *me ducho*, *quiero ducharme*).
3. Construcción con dativo para *doler*: «A mí me duele la cabeza», «Me duelen las piernas».
4. Concordancia de género y número de adjetivos con *estar*: «Estoy cansado / cansada».
   El sexo del paciente es configurable.
5. Preposiciones y contracciones: «voy **al** baño», «llamar **a** mi hija».
6. Peticiones con *poder* en forma de pregunta: «¿Puedes encender la luz, por favor?»,
   «¿Puedo ir al baño, por favor?» («yo»/«tú» se muestran pero no se pronuncian).

### RF3 — Frases rápidas
Barra fija y siempre visible con frases de un toque (por defecto: *Sí*, *No*, *Ayuda*,
*Baño*, *Dolor*, *Gracias*). Configurable por el cuidador.

### RF4 — Vocabulario
1. Set inicial de ~140 palabras en categorías: personas, verbos, acciones, comida, bebida,
   cosas, lugares, cuerpo, sensaciones, estados, ocio, aparatos (encender/apagar),
   ventanas y puertas (abrir/cerrar) y subir/bajar.
2. Pictogramas **ARASAAC** incluidos en la app (funcionan sin conexión).
3. **Código de colores** por tipo de palabra (clave Fitzgerald):
   personas amarillo, verbos verde, nombres naranja, adjetivos azul, social rosa.
4. Texto corto visible bajo cada imagen (se puede ocultar).

### RF5 — Voz
1. Síntesis de voz del propio Android (Web Speech API), **español de España, voz masculina**,
   sin conexión.
2. Suena **cada palabra al pulsarla** y **la frase completa al terminarla**.
3. Velocidad normal y lenta configurables.
4. El cuidador puede **grabar su voz** para palabras concretas; si existe grabación, se usa
   en lugar de la voz sintética.

### RF6 — Práctica del habla (escuchar y repetir)
1. Desde cualquier frase o palabra: **escuchar**, **despacio**, **palabra a palabra** y
   **sílaba a sílaba**, con resaltado visual de la parte que suena.
2. Separación silábica automática del español.
3. **Ejercicios guiados** (lista simple): el cuidador crea listas de palabras o frases; la app
   muestra imagen y texto, lo dice, el paciente repite y avanza a la siguiente.

### RF7 — Modo cuidador
1. Acceso mediante **pulsación mantenida de 3 s** sobre un botón discreto.
2. Añadir, editar, ocultar y reordenar palabras y categorías.
3. Cambiar imagen (buscar en ARASAAC con conexión, hacer foto con la cámara o elegir de la galería).
4. Grabar audio por palabra.
5. Editar frases rápidas y ejercicios.
6. Ajustes: voz, velocidades, sexo del paciente, mostrar texto, tamaño de los botones.

### RF8 — Copias de seguridad
Exportar toda la configuración (incluidas fotos y grabaciones) a un archivo e importarla en
el mismo u otro móvil. Sin servidores.

### RF9 — Historial
Registro local de frases dichas y ejercicios realizados. Uso: mostrar las frases más
frecuentes para reutilizarlas con un toque y que el cuidador vea la actividad. No sale del móvil.

## 4. Requisitos no funcionales

- **Accesibilidad**: botones ≥ 1,5 cm, contraste alto, sin gestos complejos (solo tocar y
  mantener pulsado), respuesta inmediata al toque.
- **Fiabilidad**: funciona sin conexión; sin cuentas ni inicios de sesión.
- **Privacidad**: los datos de salud y uso se quedan en el dispositivo (RGPD: no hay tratamiento
  por terceros).
- **Rendimiento**: arranque < 2 s en un móvil Android de gama media.
- **Mantenibilidad**: JavaScript sin dependencias en tiempo de ejecución ni paso de compilación.

## 5. Licencias

Los pictogramas son propiedad del Gobierno de Aragón, creados por Sergio Palao para ARASAAC
(https://arasaac.org), y se distribuyen bajo licencia **Creative Commons BY-NC-SA**.
El uso previsto (personal, no comercial) es compatible. La app muestra la atribución.

## 6. Fuera de alcance (por ahora)

- Reconocimiento de voz para evaluar la pronunciación (poco fiable con habla afectada).
- Grabación del paciente para compararse con el modelo.
- Sincronización en la nube y varios perfiles.
- Tiempos verbales distintos del presente.
- Versión iOS nativa (la PWA puede funcionar en iPhone, pero no es objetivo de pruebas).
