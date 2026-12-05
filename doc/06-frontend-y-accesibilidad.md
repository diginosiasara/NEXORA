# Campus web y accesibilidad
`frontend/nexora.html`: un único archivo autónomo, **generado** desde `frontend/src/` (ver [13](13-desarrollo-frontend.md)) (HTML, CSS y JavaScript, con los datos incrustados). Funciona de dos maneras: sin servidor, guardando el progreso en `localStorage`; con el simulador, con cuentas y persistencia en servidor.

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
Vista `#gestor` para DOCENTE y ADMIN: selector de curso, datos del curso (título, descripción, emoji, color y estado Borrador o Publicado), lecciones (crear, editar, subir, bajar, eliminar) y preguntas del cuestionario (de 2 a 4 opciones y número de la correcta). Los formularios se abren en la propia página con etiquetas, errores de validación anunciados (`role="alert"`) y confirmación antes de borrar. El alumnado ve los cambios al abrir o recargar el campus, excepto los cursos en borrador.

**Límites**: los PDF originales no se editan. Los borradores se ocultan al alumnado y al tutor (no cita su texto), pero la clave de corrección viaja en la respuesta de `/api/courses`.

**Importar y exportar (v0.12)**: cada curso tiene «Exportar (JSON)» y la barra del gestor «Importar curso (JSON)». Un curso importado entra siempre como borrador, se valida entero antes de guardarlo y los errores (JSON inválido, título corto, opción correcta inexistente…) se muestran en un aviso `role="alert"`. Sirve para copias de seguridad, para compartir cursos entre instalaciones y como paso previo a cargarlos en Oracle.

## Página de presentación (v0.12)
Rediseño de `index.html`: tema automático, claro u oscuro con botón (recuerda la elección), menú desplegable en móvil, secciones «Cómo funciona», «Qué cambia según cómo lo uses» (tabla comparativa con cabeceras de fila y columna) y preguntas frecuentes (`details`/`summary`, accesibles con teclado), botones para copiar los comandos de arranque con aviso en una región `role="status"`, fondo con degradados animados y aparición progresiva de las tarjetas al desplazarse. La animación solo se activa si el navegador soporta `IntersectionObserver` y se desactiva con «reducir movimiento»; sin JavaScript todo el contenido queda visible. **Sin verificar**: el aspecto real en un navegador, móvil y modos de contraste.

**Temario editable (v0.14)**: cada curso muestra en el gestor «Temario: texto de las unidades» con sus secciones (título y tamaño) y las acciones subir, bajar, editar, eliminar y «＋ Nueva sección». El contenido se escribe como texto con párrafos separados por una línea en blanco y viñetas que empiezan por «- ». Al guardar, el servidor reindexa el texto para el tutor; el alumnado lo lee en el mismo lector. La lectura se registra por identificador de sección, así que editar o reordenar no pierde las lecturas; eliminar una sección borra su registro de lectura. **Límites**: el editor es de texto plano (sin vista previa ni formato enriquecido), las secciones de menos de 60 caracteres no se indexan para el tutor, y el enlace «Abrir PDF original» sigue apuntando a los PDF de las cuatro unidades iniciales aunque se haya editado el texto.
