# Lanzador y simulador de servidor
Requisito: Python 3.9 o superior (solo biblioteca estándar).

## Arranque
- Windows: doble clic en `lanzar.bat` · Linux/macOS: `./lanzar.sh`
- Directo: `python launcher.py [--port 8080] [--reset] [--no-browser] [--demo] [--ollama URL] [--quiet]`

Qué hace: comprueba la versión de Python, crea y carga `server/nexora.db` si no existe, crea el administrador inicial (`admin` / `Admin*123`, con aviso para cambiarla), busca un puerto libre, detecta Ollama, arranca el servidor en `127.0.0.1` y abre el navegador.

| Opción | Efecto |
|---|---|
| `--reset` | borra y recrea la base (se pierden usuarios y progreso) |
| `--demo` | crea los usuarios `docente` y `alumno` (contraseña `nexora-demo`; solo para pruebas locales) |
| `--reset-admin` | deja el usuario `admin` con la contraseña `Admin*123` (o `NEXORA_ADMIN_PASSWORD`), lo reactiva y cierra sus sesiones; lo crea si no existe |
| `--ollama URL` | usa otro servidor Ollama (por defecto `http://localhost:11434`) |
| `--no-browser` | no abre el navegador |

Variables de entorno: `NEXORA_ADMIN_PASSWORD` (clave inicial del administrador), `NEXORA_OUTBOX` (carpeta del correo simulado), `NEXORA_DB`, `OLLAMA_URL`, `NEXORA_MODEL`, `PORT`, `NEXORA_QUIET`.

## IA
Con Ollama en marcha, el tutor usa el primer modelo de chat instalado (o `NEXORA_MODEL`) y solo el contexto recuperado; si responde `NO_VERIFICADO`, se informa de que no está en el temario. Sin Ollama, responde de forma extractiva con el fragmento más relevante y cita su origen.

## Recuperación de contraseñas
Sin correo real, los códigos de recuperación se escriben en `server/outbox/correos.log` y en la consola. Ese archivo contiene códigos válidos hasta 30 minutos: no lo compartas. Con un servidor de correo real habría que sustituir `send_mail()` en `server/nexora_server.py`.

## Herramientas (`server/tools/`)
- `list_users.py [ruta_db] [--json]`: informe de usuarios sin contraseñas ni hashes.
- `set_password.py usuario [ruta_db]`: restablece una contraseña (por ejemplo, la del administrador) y cierra sus sesiones.

## Limitaciones
Es un entorno de desarrollo y demostración: escucha solo en localhost, sin HTTPS y con una única base SQLite. No es Oracle.
