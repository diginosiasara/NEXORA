# NEXORA · Arquitectura de la aplicación web

## 1. Visión por capas

```mermaid
flowchart TB
  subgraph Cliente["Presentación (navegador, responsive, WCAG 2.2 AA)"]
    UI["Campus: Campus · Wiki · Academia · Juegos · Tutor IA · Panel docente"]
  end
  subgraph App["Aplicación (hoy: simulador · destino: Oracle APEX + ORDS)"]
    AUTH["Autenticación y roles"]
    API["API REST /api/*"]
    BIZ["Lógica: progreso · evaluación · puntos · auditoría"]
    RAG["RAG: recuperación de contexto autorizado"]
  end
  subgraph Datos["Datos (hoy: SQLite · destino: Oracle Database)"]
    DB[("nx_* tablas")]
  end
  subgraph IA["Capa de IA"]
    OLL["Ollama (local)"]
    EXT["Proveedores externos"]
  end
  UI -->|"fetch + cookie de sesión"| API
  API --> AUTH --> BIZ --> DB
  API --> RAG --> DB
  RAG -->|"solo contexto recuperado"| OLL
  RAG -.->|"modo cloud/híbrido"| EXT
```

## 2. Dos entornos, un mismo contrato
| Responsabilidad | Simulador (`server/`) | Producción (`database/` + APEX/ORDS) |
|---|---|---|
| Datos | SQLite, tablas `nx_*` | Oracle, 27+ tablas, `NX_UNIT_SECTIONS`, vectores |
| Lógica | funciones Python | paquetes `NX_PKG_*` (PL/SQL) |
| API | `http.server` en `/api/*` | ORDS REST (mismos paths y JSON) |
| Sesión | cookie HttpOnly + hash de token en BD | sesión de APEX |
| RAG | FTS5 + bm25 | Oracle Text → `VECTOR_DISTANCE` |
| IA | Ollama por HTTP | `APEX_WEB_SERVICE` / proveedores de IA de APEX |

El campus sólo conoce el contrato REST. Cambiar de simulador a Oracle no exige cambiar el frontend.

## 3. Contrato de la API
| Método y ruta | Acceso | Función |
|---|---|---|
| `GET /api/health` | público | estado, motor de IA |
| `POST /api/auth/register` · `login` · `logout` · `GET /api/auth/me` | público / sesión | cuentas |
| `POST /api/auth/forgot` · `reset` | público | recuperación de contraseña con código de un solo uso |
| `POST /api/me/password` | sesión | cambio de contraseña |
| `GET /api/wiki`, `/api/search` | público | consulta de conocimiento |
| `POST /api/wiki/save` · `wiki/delete` | DOCENTE, ADMIN | gestor de fichas (reindexa el RAG) |
| `GET /api/courses` | público (borradores solo DOCENTE, ADMIN) | cursos, lecciones y preguntas |
| `POST /api/course/save` · `course/delete` · `lesson/save` · `lesson/delete` · `lesson/move` · `question/save` · `question/delete` | DOCENTE, ADMIN | gestor de cursos |
| `GET /api/course/export` · `POST /api/course/import` | DOCENTE, ADMIN | exportar e importar cursos en JSON |
| `GET /api/units` · `POST /api/section/save` · `section/delete` · `section/move` | público (borradores: DOCENTE, ADMIN) / DOCENTE, ADMIN | texto de las unidades (temario) |
| `GET /api/state` | sesión | puntos, nivel, lecciones, secciones |
| `POST /api/lesson/complete` · `section/read` · `quiz/submit` · `points` | sesión | progreso (puntos calculados en servidor; el cuestionario se corrige allí) |
| `POST /api/chat` | sesión | tutor con RAG |
| `GET /api/me/export` · `POST /api/me/delete` | sesión | portabilidad y supresión de datos |
| `GET /api/teacher/overview` | DOCENTE, ADMIN | analítica agregada del alumnado |
| `GET /api/admin/stats` · `users` · `POST admin/user/role` · `user/active` · `user/reset` · `reset` | ADMIN | administración y códigos de recuperación |

## 4. Roles y permisos
| Capacidad | Alumnado | Docente | Admin |
|---|:-:|:-:|:-:|
| Estudiar, jugar, tutor, ver sus datos | ✔ | ✔ | ✔ |
| Crear, editar y borrar fichas de la wiki | | ✔ | ✔ |
| Crear, editar, ordenar y publicar cursos, lecciones y preguntas | | ✔ | ✔ |
| Panel docente (solo cuentas de alumnado) | | ✔ | ✔ |
| Gestionar usuarios y roles, auditoría, reinicio | | | ✔ |

Reglas: el cliente nunca decide los puntos (los cuestionarios se corrigen en el servidor y solo premian mejorar el mejor resultado; los puntos de juego tienen un tope diario de 100); el libro de puntos solo se añade; ningún agente de IA escribe notas ni matrículas; un administrador no puede quitarse el rol ni desactivarse, ni eliminarse si es el único.

## 5. Seguridad implementada en el simulador
- Contraseñas con PBKDF2-SHA256 (200 000 iteraciones) y sal por usuario.
- Sesiones con token aleatorio; en BD solo se guarda su hash; caducan a los 7 días y se revocan al cerrar sesión o desactivar la cuenta.
- Cookie `HttpOnly` + `SameSite=Strict`; las peticiones que cambian datos exigen `application/json`.
- Límite de 5 intentos fallidos de acceso por usuario e IP cada 5 minutos.
- Validación de todas las entradas; ruta estática protegida contra salida de `content/`.
- Auditoría de acceso, cambios de rol, consultas docentes y exportaciones. De las preguntas al tutor solo se guarda su longitud.
- El texto del navegador se escapa al pintarlo (`esc`).

Pendiente para producción: HTTPS y cookie `Secure`, recuperación de contraseña, verificación de correo, protección CSRF con token propio, copias de seguridad, política de conservación de datos y revisión de accesibilidad con usuarios reales.

## 6. Estructura del frontend (`frontend/nexora.html`)
Archivo único autónomo con vistas por hash (`#campus`, `#wiki`, `#academia`, `#juegos`, `#tutor`, `#docente`), tokens de color con modo claro, oscuro y alto contraste, modo concentración, reducción de movimiento, escala de texto y navegación por teclado. Si no hay servidor, funciona con `localStorage`; si lo hay, exige cuenta (o permite invitado) y delega persistencia, puntos y tutor en la API.

## 7. Ruta de migración a Oracle APEX
1. Instalar `database/000_install.sql` y exponer los paquetes `NX_PKG_*` como módulos ORDS con los paths de la sección 3.
2. Sustituir la autenticación del simulador por la de APEX (roles `NX_USER_ROLES`).
3. Servir el campus desde APEX (página con regiones estáticas) o mantenerlo como portal independiente contra ORDS.
4. Activar RAG vectorial (`NX_KNOWLEDGE_CHUNKS.EMBEDDING`) y `NX_PKG_AI_ROUTER` hacia Ollama o proveedor externo.
