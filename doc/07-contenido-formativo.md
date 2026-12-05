# Contenido formativo
Origen: SSCE0145 *Gestión de sistemas e-learning* (≈ 83 000 palabras en 4 PDF) y el prototipo visual.

| Unidad | Título del curso en el campus | Secciones de texto íntegro |
|---|---|---|
| 01 | Introducción y Ecosistema | 23 |
| 02 | Plataformas y Contenido | 19 |
| 03 | Servicios e Interactividad | 16 |
| 04 | Gestión, Fases y Equipos | 16 |

Además: 14 lecciones resumidas con ejemplo y "recuerda", 12 preguntas con explicación, 24 fichas de wiki (6 categorías), 12 preguntas del quiz relámpago, 8 parejas de memoria y 6 competencias.

## Cómo se extrajo
Con PyMuPDF a partir de los PDF: títulos por tamaño de letra, párrafos por longitud de línea y viñetas. Se descartaron cabeceras, pies y marcas. Resultado: 74 secciones, ≈ 498 000 caracteres. Los PDF originales están en `content/courses/`.

## Edición
Desde v0.14 el texto de las unidades se edita en el gestor de cursos del campus (crear, editar, ordenar y eliminar secciones). La extracción de los PDF es solo el punto de partida: tras editarlo, el texto deja de coincidir con el PDF original, que se conserva sin cambios en `content/courses/`.

## Limitaciones
- No se conservan tablas, diagramas ni figuras; consúltalos en el PDF.
- Algunos párrafos pueden estar unidos o cortados de forma imperfecta, y algunos títulos de varias líneas se han perdido; conviene una revisión editorial.
- Multimedia (4 vídeos, 3 audios, 23 imágenes) registrado en `NX_MEDIA` sin asignar a unidad. Va en `NEXORA_multimedia.zip` (descomprimir en `content/`). No se muestra en el campus.
