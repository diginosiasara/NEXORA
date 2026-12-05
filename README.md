# NEXORA · Intelligent Learning Ecosystem
NEX (conexión) + ORA (conocimiento, origen, inteligencia). Plataforma E-Learning sobre Oracle Database, SQL, PL/SQL y APEX, con IA local (Ollama) o externa.

## Qué contiene este repositorio
| Carpeta | Contenido |
|---|---|
| `frontend/src/`, `frontend/build.py` | **Código fuente modular del campus y de la portada** y su script de construcción (ver `doc/13-desarrollo-frontend.md`) |
| `index.html` | **Página de presentación** con acceso al campus (se sirve en `/`; también publicable como sitio estático) |
| `tests/` | `test_server.py` (servidor), `test_build.py` (construcción del frontend), `ui/` (guiones de interfaz con jsdom) y `database/` (prueba de humo de PL/SQL) |
| `doc/` | **Documentación completa** (índice en `doc/README.md`; empieza por `doc/00-resumen-ejecutivo.md`), incluido el informe de usuarios `doc/10-usuarios.md` |
| `database/` | Esquema Oracle (27 tablas, 3 vistas), paquetes PL/SQL, datos semilla (24 artículos wiki, 4 cursos, 14 lecciones, 12 preguntas, 6 agentes IA) |
| `frontend/nexora.html` | Campus navegable autónomo (Campus, Wiki, Academia, Juegos, Tutor IA) con accesibilidad |
| `frontend/prototype-original/` | Prototipo React original, conservado como referencia |
| `ai/` | Prompts, ingesta RAG de los PDF SSCE0145 |
| `content/courses/` | Los 4 PDF originales de SSCE0145 |
| `content/multimedia/` | 4 vídeos, 3 audios y 23 imágenes (se entregan en `NEXORA_multimedia.zip`) |
| `content/pdf-chunks/chunks.jsonl` | 741 fragmentos del temario listos para RAG |
| `infrastructure/` | `docker-compose.yml` (Oracle Free + ORDS + Ollama) y `setup.sh` |
| `apex/` | Reservada para la exportación de la aplicación APEX |
| `server/`, `launcher.py`, `lanzar.*` | Simulador de servidor y lanzador; `server/tools/` con `list_users.py` y `set_password.py` |

## Inicio rápido (sin Oracle): lanzador con simulador de servidor
Requiere solo Python 3.9 o superior, sin instalar nada más.
- **Windows**: doble clic en `lanzar.bat`
- **Linux / macOS**: `./lanzar.sh`
- Opciones: `--port 8080`, `--reset` (recrea la base), `--demo`, `--reset-admin`, `--no-browser`, `--ollama http://host:11434`

Abre la página de presentación en `http://127.0.0.1:8080`, el campus en `/campus` y una consola de administración en `/admin`. Para publicarlo en la web, ver `doc/12-publicar-en-la-web.md`.
**Cuentas**: en el primer arranque se crea el usuario `admin` con la contraseña `Admin*123` (pública: la web avisa de cambiarla; `lanzar --reset-admin` la restablece). Cada persona puede registrarse (rol alumnado); el administrador asigna el rol docente en `/admin`. Con `--demo` se crean `docente` y `alumno` (contraseña `nexora-demo`, solo para pruebas locales). La arquitectura completa está en `doc/02-arquitectura.md`.
El simulador (`server/nexora_server.py`) reproduce el comportamiento del backend Oracle con SQLite: tablas `nx_*`, libro de puntos inmutable, intentos de cuestionarios trazables, auditoría, validación de entradas y RAG con búsqueda de texto (FTS5) sobre los 372 fragmentos de las unidades y la wiki. Si hay un Ollama en marcha, el tutor lo usa solo con el contexto recuperado; si no, responde de forma extractiva y cita su origen. Pruebas: `python tests/test_server.py` (cuentas, roles, aislamiento de datos, límites de acceso, RAG).
No es Oracle: sirve para desarrollar y demostrar el flujo. El esquema de producción sigue siendo `database/`.

## Puesta en marcha con Oracle
1. `cd infrastructure && ./setup.sh` (levanta Oracle Free y Ollama y descarga `llama3.2` y `nomic-embed-text`).
2. Como SYSTEM en `FREEPDB1`: `@database/seed-data/000_create_user.sql`.
3. Como NEXORA: `@database/000_install.sql`.
4. Instala APEX/ORDS en la base, crea la aplicación y define la Web Credential para los proveedores de IA.
5. Opcional RAG: `python ai/rag/ingest_pdfs.py content/pdf-chunks/chunks.jsonl --embed`.

## Contenido completo
`database/seed-data/020_content_full.sql` carga en `NX_UNIT_SECTIONS` el texto íntegro de las 4 unidades (74 secciones, unos 498 000 caracteres), extraído de los PDF. `030_media.sql` registra los PDF y el multimedia en `NX_MEDIA`.
Limitaciones: la extracción conserva párrafos y viñetas, pero no tablas, diagramas ni figuras de los PDF, que se consultan en el PDF original. Los recursos multimedia están registrados sin asignar a unidad; asígnalos con `course_id` cuando los revises.

## Decisiones de diseño
- Ledger de puntos inmutable e intentos de evaluación trazables (no se sobrescriben notas).
- Los agentes IA tienen `can_write = 'N'` forzado por constraint: no modifican notas, matrículas ni certificados.
- Las claves de APIs externas nunca se guardan en tablas: se usan Web Credentials de APEX.
- Cada respuesta del tutor se etiqueta como CURSO, WIKI, IA o NO_VERIFICADO.

## Estado y siguientes pasos
Hecho: modelo de datos, lógica PL/SQL base (progreso, evaluación, gamificación, auditoría, router IA, RAG v1), campus navegable.
Pendiente: aplicación APEX (páginas y administración), autenticación real, RAG vectorial (`VECTOR_DISTANCE`), analítica, SCORM/xAPI.
Nota: el esquema y los paquetes no se han podido ejecutar contra una instancia Oracle en este entorno; valídalos en tu base antes de continuar (en especial la columna `VECTOR(*, *)`, que requiere Oracle 23ai o superior).
