# NEXORA · Resumen ejecutivo
*Intelligent Learning Ecosystem · informe de 01/12/2026 · versión 0.14.0*

## En una frase
NEXORA es una plataforma de formación online con campus visual, wiki, cursos, juegos y un tutor con IA que responde solo con el contenido del temario y cita su origen. Hoy es un **prototipo funcional para demostración y desarrollo**, no un producto listo para personas reales.

## Qué es y para quién
- **Qué resuelve**: reunir en un solo sitio el conocimiento (wiki), la formación (cursos, lecciones y cuestionarios) y la ayuda inteligente (tutor), con seguimiento del progreso para el alumnado y analítica para el profesorado.
- **Para quién**: alumnado, docentes y administración, cada perfil con sus permisos.
- **Punto de partida**: el temario oficial SSCE0145 *Gestión de sistemas e-learning* (4 unidades en PDF) y un prototipo visual en React.
- **Objetivo del proyecto**: servir a la vez como portfolio técnico (Oracle, SQL, PL/SQL, APEX, IA) y como base de un producto real.

## Qué funciona hoy
| Área | Estado |
|---|---|
| Campus personal: puntos, nivel, progreso, competencias | Funciona |
| Wiki: 24 fichas, 6 categorías, buscador; docentes pueden crear, editar y borrar | Funciona |
| Academia: 4 unidades, 14 lecciones, 12 preguntas y el temario íntegro (74 secciones); docentes crean, editan, importan y exportan cursos, lecciones, preguntas y el texto de las unidades | Funciona |
| Juegos: quiz relámpago y memoria (otros del prototipo original sin migrar) | Parcial |
| Tutor IA con búsqueda en el temario y origen citado | Funciona; con Ollama o en modo extractivo (sin IA generativa) |
| Cuentas y roles (alumnado, docente, administrador), recuperación y cambio de contraseña | Funciona |
| Panel docente (progreso, notas medias, finalización) y consola de administración | Funciona |
| Accesibilidad (texto ajustable, temas, alto contraste, modo concentración, teclado) | Implementada; sin auditar |
| Base de datos Oracle y paquetes PL/SQL | Escritos; **nunca ejecutados** contra Oracle |
| Aplicación Oracle APEX | No iniciada |
| SCORM, xAPI, LTI, QTI, aprendizaje adaptativo | No iniciados |

## Cifras clave
- **4** unidades, **74** secciones de texto íntegro (≈ 498 000 caracteres) a partir de ≈ 83 000 palabras en PDF.
- **41** endpoints de API; **29** tablas Oracle y **7** paquetes PL/SQL; **3** roles.
- **27** pruebas automáticas (19 del servidor y 8 de construcción del frontend) más 12 guiones de interfaz del servidor, todas correctas, más pruebas de interfaz con navegador simulado.
- **14** documentos en `doc/` (≈ 5 500 palabras).

## Cómo está construido (en 30 segundos)
Un campus web en un único archivo se comunica por una API REST con un servidor. Hoy ese servidor es un **simulador** (Python y SQLite, sin instalar nada más que Python) que reproduce el comportamiento del futuro backend **Oracle + APEX + ORDS**. Como el campus solo conoce el contrato de la API, pasar del simulador a Oracle no obliga a rehacer la interfaz. La IA es intercambiable: Ollama en local, proveedores externos o modo híbrido.

## Por qué tiene valor
- **Respuestas fiables**: el tutor no inventa; responde con fragmentos del temario y marca lo que no puede verificar.
- **Datos que sirven al docente**: progreso, resultados y finalización por curso, sin perfilar al alumnado.
- **Arranque inmediato**: `lanzar.bat` o `./lanzar.sh` y en minutos hay un campus con datos reales.
- **Trazabilidad**: puntos como libro de movimientos, intentos de evaluación conservados, auditoría de acciones sensibles, y ninguna capacidad de la IA para cambiar notas o matrículas.
- **Camino claro a producción** documentado: contrato de API, esquema Oracle y hoja de ruta.

## Seguridad y privacidad (resumen)
Contraseñas con PBKDF2, sesiones revocables, permisos por rol comprobados en el servidor, límite de intentos, aislamiento entre usuarios, auditoría, exportación y eliminación de datos propios, y de las preguntas al tutor solo se guarda su longitud. Detalle en `08-seguridad-y-privacidad.md` y `10-usuarios.md`.

## Limitaciones y riesgos
1. **Oracle sin validar**: el esquema y los paquetes PL/SQL no se han ejecutado nunca. Solo se ha hecho una comprobación sintáctica estática del esquema (34 de 35 sentencias; la restante usa `VECTOR`, que el analizador no reconoce) y se incluye `infrastructure/validate_oracle.sh` para validarlo en Oracle Free. Pueden requerir ajustes (los vectores exigen Oracle 23ai o superior).
2. **Contraseña predeterminada**: el administrador nace con `Admin*123`, que es pública. La web avisa, pero no obliga a cambiarla. Solo es admisible en local.
3. **No apto para producción**: faltan HTTPS, correo real para recuperar contraseñas, verificación de correo, copias de seguridad y revisión de seguridad externa.
4. **Derechos del contenido**: los PDF del temario llevan la marca de campusadams.com. Hay que confirmar que se puede reutilizar y publicar ese contenido antes de abrirlo a otras personas.
5. **Calidad del texto extraído**: la extracción automática pierde tablas, diagramas y figuras, y algunos párrafos o títulos pueden estar cortados. Requiere revisión editorial.
6. **Accesibilidad no verificada**: se aplicó como requisito, pero no hay auditoría WCAG ni pruebas con lectores de pantalla o personas usuarias.
7. **Tutor sin IA generativa por defecto**: sin Ollama responde con el fragmento más relevante; la calidad conversacional no se ha probado con un modelo real.
8. **Datos personales**: antes de usar la plataforma con personas reales hay que definir base legal, información a las personas usuarias y plazos de conservación. La eliminación de cuenta no borra el nombre de usuario ya escrito en la auditoría.
9. **Marca**: no se ha comprobado la disponibilidad del nombre «NEXORA» ni su registro.

## Estado de madurez
| Nivel | Valoración |
|---|---|
| Demostración y desarrollo local | Listo |
| Piloto con grupo reducido y datos no sensibles | Posible tras revisar contenido, cambiar claves y añadir HTTPS |
| Producción con datos reales | No listo |

## Decisiones que necesita el responsable del proyecto
1. **Interfaz definitiva**: mantener este campus como portal independiente contra ORDS, o integrarlo en páginas de APEX.
2. **Alcance inicial**: portfolio técnico, plataforma para impartir formación, o ambos (determina el nivel de seguridad y cumplimiento exigible).
3. **IA**: solo local (Ollama), solo externa o híbrida; condiciona costes, privacidad y hardware.
4. **Contenido**: confirmación de derechos del temario y responsable de su revisión editorial.

## Recomendación y siguientes pasos
1. Validar el esquema Oracle en una instancia real y corregir lo necesario.
2. Ampliar el gestor de cursos (texto de las unidades, importación y exportación ya existen para cursos).
3. Revisión editorial del temario y confirmación de licencia.
4. Aplicación APEX usando la API actual como contrato.
5. RAG vectorial y agentes especializados con herramientas limitadas.
6. Endurecimiento previo a un piloto: HTTPS, correo real, copias de seguridad, auditoría de accesibilidad.

Las prioridades 1 y 3 son las que más reducen riesgo. Esta lista no incluye plazos ni costes porque no se han estimado.

## Cómo verlo en dos minutos
1. Instalar Python 3.9 o superior.
2. Ejecutar `lanzar.bat` (Windows) o `./lanzar.sh` (Linux/macOS); añadir `--demo` para crear un docente y un alumno de prueba. Se abre la página de presentación (`/`); el campus está en `/campus`.
3. Entrar con `admin` / `Admin*123` (aparecerá el aviso para cambiarla) y recorrer Campus, Wiki, Academia, Tutor y la consola `/admin`.

## Mapa de la documentación
Índice completo en [README.md](README.md): visión, arquitectura, base de datos, API, lanzador, frontend, contenido, seguridad, pruebas, usuarios y roadmap.
