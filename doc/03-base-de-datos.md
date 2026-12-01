# Base de datos
## Oracle (producción) · `database/`
29 tablas en `tables/001_core.sql`, 3 vistas (`views/002_views.sql`) y 6 paquetes PL/SQL. Requiere Oracle 23ai o superior para `VECTOR`. No se ha ejecutado contra una instancia Oracle en este entorno: valídalo antes de usarlo.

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

Paquetes: `NX_PKG_AUDIT`, `NX_PKG_GAMIFICATION`, `NX_PKG_PROGRESS`, `NX_PKG_ASSESSMENT`, `NX_PKG_RAG` (búsqueda de texto; vectorial pendiente) y `NX_PKG_AI_ROUTER` (Ollama o proveedor externo con Web Credentials de APEX).

Restricciones destacadas: `NX_AI_AGENTS.CAN_WRITE` solo admite `'N'`; el libro de puntos solo se inserta; las claves de proveedores no se guardan en tablas.

Instalación: crear el usuario con `seed-data/000_create_user.sql` y ejecutar `000_install.sql` (tablas, vistas, paquetes y datos semilla: roles, 24 fichas, 4 cursos, 14 lecciones, 12 preguntas, insignias, proveedor Ollama y 6 agentes, texto íntegro de las unidades y registro de multimedia).

## Simulador (desarrollo) · `server/nexora.db` (SQLite)
Mismas tablas con nombre `nx_*`, simplificadas, más `nx_sessions`, `nx_section_reads` y un índice FTS5 (`nx_chunks_fts`). Se crea y se carga solo en el primer arranque. Diferencias relevantes: las contraseñas (`pw_hash`) y sesiones viven en la propia base; en Oracle las gestionará APEX.

Cifras cargadas: 74 secciones (23, 19, 16, 16 por unidad) y 372 fragmentos de recuperación (348 de las unidades y 24 de la wiki).
