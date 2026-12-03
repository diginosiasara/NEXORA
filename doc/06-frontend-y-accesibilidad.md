# Campus web y accesibilidad
`frontend/nexora.html`: un único archivo autónomo (HTML, CSS y JavaScript, con los datos incrustados). Funciona de dos maneras: sin servidor, guardando el progreso en `localStorage`; con el simulador, con cuentas y persistencia en servidor.

## Vistas (hash)
`#campus` · `#wiki` (con gestor para docentes) · `#academia` (cursos, lecciones, temario íntegro, cuestionarios) · `#juegos` · `#tutor` · `#docente` y `#gestor` (solo DOCENTE y ADMIN). Sin sesión, el servidor muestra el acceso, con opción de continuar como invitado.

## Accesibilidad implementada
Enlace de salto al contenido, foco visible, navegación por teclado, `aria-live` en respuestas y mensajes, barras de progreso con `role="progressbar"`, tablas con cabeceras, escala de texto (A− / A+), temas automático, claro, oscuro y alto contraste, modo concentración, reducción de movimiento (botón y preferencia del sistema), diseño adaptable y botones de tamaño generoso (sin medir aún frente a los criterios de objetivo táctil de WCAG).

No se ha realizado una auditoría WCAG ni pruebas con lectores de pantalla o usuarios reales. El objetivo sigue siendo WCAG 2.2 AA. Los juegos de clasificar y el ahorcado del prototipo original no se han migrado.

## Archivos
`frontend/assets/` logotipos NEXORA · `frontend/prototype-original/` prototipo React de referencia.

## Sistema de diseño (v0.8)
Basado en la paleta del logotipo: azul marino, azul `#2563EB`, violeta `#7C3AED` y cian.

- **Estructura**: panel lateral fijo con logotipo, navegación con iconos, usuario y ajustes de accesibilidad en pantallas de 900 px o más; en móvil, cabecera compacta y barra de navegación inferior con iconos y etiquetas.
- **Portada**: cabecera con degradado, botón «Continuar aprendiendo» (abre el primer curso sin terminar), puntos, nivel y anillo de progreso con etiqueta accesible.
- **Tarjetas**: cursos con el color de cada unidad; fichas de wiki con color por categoría; elevación suave al pasar el ratón (desactivada con «reducir movimiento»).
- **Lectura**: texto del temario limitado a 68 caracteres de ancho, interlineado amplio y tiempo estimado de lectura.
- **Cuestionarios**: barra de avance, opciones con letra (A, B, C) y acierto o error indicados también con ✓ / ✗, no solo con color.
- **Tutor**: burbujas con avatar de NEXORA y preguntas sugeridas.
- **Contraste**: los botones usan colores de marca fijos con texto blanco (antes, en modo oscuro, el texto blanco sobre azul claro tenía poco contraste); el tema de alto contraste usa texto negro sobre amarillo.
- **Otros**: icono de pestaña, entrada animada de cada vista, escala tipográfica fluida y espaciado coherente.

### Segunda tanda (v0.9)
- **Acceso**: panel de marca con tres ventajas junto al formulario (en móvil se apilan) y botón para mostrar u ocultar la contraseña, anunciado como pulsado o no para lectores de pantalla.
- **Lecciones**: número de paso en círculo (✓ al completarla), recuadros «Ejemplo» y «Recuerda», y contador de lecciones y secciones en la cabecera del curso. El título incluye texto oculto «Lección N, completada» para lectores de pantalla.
- **Portada y panel docente**: paneles de estadísticas (puntos, nivel y puntos que faltan, lecciones, secciones leídas; estudiantes, intentos, nota media, aprobados); filas alternas en tablas.
- **Juegos**: tarjetas con icono y cartas de memoria boca abajo con giro (sin animación si se reduce el movimiento).
- **Avisos**: mensaje emergente al ganar puntos; el aviso accesible sigue siendo la región `aria-live`.
- **Lector**: barra fina de progreso de lectura y estados vacíos con mensaje en la wiki.

**Sin verificar**: el aspecto real. Esta versión se comprobó con un navegador simulado (estructura, comportamiento y reglas CSS), pero no se ha visto renderizada en un navegador ni en móvil. Conviene una revisión visual (anchos de 360, 768 y 1280 px) y medir los contrastes con una herramienta.

## Gestor de cursos (v0.11)
Vista `#gestor` para DOCENTE y ADMIN: selector de curso, datos del curso (título, descripción, emoji, color y estado Borrador o Publicado), lecciones (crear, editar, subir, bajar, eliminar) y preguntas del cuestionario (de 2 a 4 opciones y número de la correcta). Los formularios se abren en la propia página con etiquetas, errores de validación anunciados (`role="alert"`) y confirmación antes de borrar. El alumnado ve los cambios al instante, excepto los cursos en borrador.

**Límites**: los textos íntegros de las unidades (temario) y los PDF no se editan desde el gestor; un curso nuevo tiene lecciones y cuestionario, pero no bloque de temario. Los borradores se ocultan al alumnado y al tutor (no cita su texto), pero la clave de corrección viaja en la respuesta de `/api/courses`.
