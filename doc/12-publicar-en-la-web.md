# Publicar NEXORA en la web
La raíz del repositorio contiene `index.html`: la **página de presentación** con acceso al campus. Hay dos formas de ofrecer NEXORA en internet, con capacidades muy distintas.

## 1. Alojamiento estático (portada + campus en modo demostración)
Sirve para presentar la app y dejar que cualquiera la pruebe sin instalar nada.

| Funciona | No funciona |
|---|---|
| Portada, wiki, cursos, temario, juegos, tutor local | Cuentas, roles y panel docente |
| Progreso guardado en el navegador de cada persona | Progreso compartido entre dispositivos |
| Tema, tamaño de texto y modo concentración | Gestor de wiki, consola `/admin`, recuperación de contraseña |

**GitHub Pages** (gratuito):
1. Sube el repositorio a GitHub (el archivo `.gitignore` ya excluye bases de datos, códigos de recuperación y el multimedia pesado).
2. En *Settings → Pages* elige *Deploy from a branch*, rama `main`, carpeta `/ (root)`.
3. Al cabo de un minuto, `https://<usuario>.github.io/<repositorio>/` muestra la portada; el botón «Abrir el campus» lleva a `frontend/nexora.html`.

Netlify, Cloudflare Pages o cualquier hosting estático valen igual: basta con subir la carpeta.

## 2. Con servidor (cuentas, roles, tutor con Ollama)
`lanzar.bat` o `./lanzar.sh` arrancan el simulador y abren la portada en `/`; el campus está en `/campus`. La portada detecta el servidor y cambia el botón para entrar con cuenta.

**No expongas el simulador directamente a internet.** Escucha solo en `127.0.0.1`, sin HTTPS, con SQLite y una contraseña inicial pública (`Admin*123`). Si hay que compartirlo fuera de tu equipo, ponlo detrás de un proxy inverso con HTTPS, cambia la contraseña del administrador y no uses datos personales reales. El camino previsto para producción es Oracle + ORDS/APEX (ver [03](03-base-de-datos.md) y [11](11-roadmap.md)).

## Antes de publicar: derechos y datos
- **Contenido del temario**: el campus incrusta el texto íntegro de las 4 unidades SSCE0145 (≈ 498 000 caracteres) y los PDF llevan la marca de campusadams.com. Publicarlo abiertamente exige confirmar que tienes derecho a hacerlo. Si no lo tienes, publica solo la portada o una versión con contenido propio.
- **Datos personales**: un alojamiento estático no recoge datos en servidor, pero el campus guarda progreso en el navegador. No añadas formularios ni analítica sin informar a las personas usuarias.
- **Nombre y logotipo**: no se ha comprobado la disponibilidad de «NEXORA» como marca.

## Variante publicada en esta conversación
La portada y el campus se publicaron como dos páginas enlazadas de Claude. Son privadas hasta que las compartas; para que otras personas entren desde la portada, comparte las dos.

## Antes de subir cambios
`index.html` y `frontend/nexora.html` se generan: tras editar `frontend/src/` ejecuta `python frontend/build.py` y comprueba con `python frontend/build.py --check` (también lo hace `tests/test_build.py`).
