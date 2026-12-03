# Base de datos
## Oracle (producción) · `database/`
29 tablas en `tables/001_core.sql`, 3 vistas (`views/002_views.sql`) 7 paquetes PL/SQL y 1 trigger. Requiere Oracle 23ai o superior para `VECTOR`. No se ha ejecutado contra una instancia Oracle en este entorno: valídalo antes de usarlo.

| Dominio | Tablas |
|---|---|
| Usuarios | `NX_ROLES`, `NX_USERS`, `NX_USER_ROLES`, `NX_USER_PREFERENCES` |
| Cursos | `NX_COURSES`, `NX_LESSONS`, `NX_ENROLLMENTS`, `NX_UNIT_SECTIONS`, `NX_MEDIA` |
| Wiki | `NX_WIKI_CATEGORIES`, `NX_WIKI_ARTICLES`, `NX_WIKI_RELATIONS` |
| Evaluación | `NX_QUIZZES`, `NX_QUESTIONS`, `NX_ANSWER_OPTIONS`, `NX_ATTEMPTS`, `NX_ATTEMPT_ANSWERS` |
| Progreso y gamificación | `NX_LESSON_COMPLETIONS`, `NX_POINTS_LEDGER`, `NX_BADGES`, `NX_USER_BADGES` |
| IA | `NX_AI_PROVIDERS`, `NX_AI_MODELS`, `NX_AI_AGENTS`, `NX_AI_CONVERSATIONS`, `NX_AI_MESSAGES`, `NX_KNOWLEDGE_CHUNKS` |
| Analítica y auditoría | `NX_LEARNING_EVENTS`, `NX_AUDIT_LOG` |

Vistas: `NX_V_USER_PROGRESS`, `NX_V_USER_POINTS`, `NX_V_QUIZ_STATS`.

Paquetes: `NX_PKG_AUDIT`, `NX_PKG_SECURITY` (identidad y roles de la petición), `NX_PKG_GAMIFICATION`, `NX_PKG_PROGRESS`, `NX_PKG_ASSESSMENT`, `NX_PKG_RAG` (Oracle Text sobre wiki y unidades; vectorial pendiente) y `NX_PKG_AI_ROUTER` (Ollama o proveedor externo con Web Credentials de APEX). Trigger `NX_TRG_LEDGER_IMMUTABLE` sobre el libro de puntos.

Restricciones destacadas: `NX_AI_AGENTS.CAN_WRITE` solo admite `'N'`; el libro de puntos solo se inserta; las claves de proveedores no se guardan en tablas.

Instalación: crear el usuario con `seed-data/000_create_user.sql` y ejecutar `000_install.sql` (tablas, vistas, paquetes y datos semilla: roles, 24 fichas, 4 cursos, 14 lecciones, 12 preguntas, insignias, proveedor Ollama y 6 agentes, texto íntegro de las unidades y registro de multimedia).

## Simulador (desarrollo) · `server/nexora.db` (SQLite)
Mismas tablas con nombre `nx_*`, simplificadas, más `nx_sessions`, `nx_section_reads` y un índice FTS5 (`nx_chunks_fts`). Se crea y se carga solo en el primer arranque. Diferencias relevantes: las contraseñas (`pw_hash`) y sesiones viven en la propia base; en Oracle las gestionará APEX.

Cursos editables: `nx_courses` (color, estado BORRADOR/PUBLICADO, orden), `nx_lessons` y `nx_quiz_questions` (opciones en JSON) guardan lo que edita el gestor. En Oracle equivalen a `NX_COURSES`, `NX_LESSONS` y `NX_QUESTIONS`/`NX_ANSWER_OPTIONS` (las opciones normalizadas). Al arrancar con una base creada antes del gestor, se cargan las lecciones y preguntas de los cuatro cursos y el progreso antiguo (`c1:0`) pasa a `L<id>` sin perder datos.

Cifras cargadas: 74 secciones (23, 19, 16, 16 por unidad) y 372 fragmentos de recuperación (348 de las unidades y 24 de la wiki).

## Cambios de seguridad en PL/SQL (v0.10)
Tras una revisión externa del código se corrigió lo siguiente. **Nada de esto se ha ejecutado en Oracle**: está escrito y revisado, pero sin validar.
- **Identidad**: los paquetes ya no reciben `p_user`; usan `NX_PKG_SECURITY.CURRENT_USER_ID` (sesión de APEX o `dbms_session.set_identifier`). Sin sesión válida fallan con `-20001`.
- **Evaluaciones**: el intento debe pertenecer a quien opera, no puede responderse ni cerrarse si ya está cerrado (no se duplican puntos), y la pregunta y la opción deben corresponder al cuestionario. Solo se premia mejorar el mejor resultado previo, igual que en el simulador.
- **Libro de puntos**: el trigger impide `UPDATE` y `DELETE`. Falta completarlo con privilegios (el esquema de aplicación no debe poder modificar la tabla) y con el procedimiento de borrado de cuenta que active `g_erasing`.
- **IA**: la auditoría guarda la longitud de la pregunta, no su texto (igual que el simulador).
- **RAG**: `NX_PKG_RAG` busca también en las secciones de las unidades (fragmento de 1 500 caracteres al inicio de la sección: provisional hasta tener fragmentos y vectores).
- **Índices de texto**: sincronización al confirmar (`sync (on commit)`).

## Cómo validarlo
Con Docker: `infrastructure/validate_oracle.sh` levanta Oracle Free, instala el esquema, lista los errores de compilación (`USER_ERRORS`) y ejecuta `tests/database/smoke_test.sql`, que debe terminar con «TODO OK». Cualquier `ORA-` o `PLS-` es un fallo a corregir. Comprobación estática ya hecha: 29 tablas, claves foráneas en orden y 34 de 35 sentencias DDL analizadas sin error.
