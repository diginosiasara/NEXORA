# Pruebas y estado
## Automáticas
`python tests/test_server.py` (19 pruebas): temario editable (permisos, validaciones, borradores, orden, reindexado del tutor al editar y borrar, claves de lectura), migración de una base v0.13 (fragmentos y lecturas), exportación e importación de cursos (ida y vuelta idéntica, importación inválida sin dejar nada a medias, permisos), gestor de cursos (permisos, validaciones, borradores, orden, borrado en cascada), migración de una base anterior al gestor, borradores ocultos al tutor, recuperación por código (un solo uso, caducidad, bloqueo, no revela qué cuentas existen), cambio de contraseña, código emitido por el administrador, administrador predeterminado `Admin*123` y `reset_admin`, acceso exigido, registro y validaciones, inicio y cierre de sesión con revocación, aislamiento entre usuarios, permisos por rol, panel docente solo con alumnado, desactivación de cuentas, bloqueo por intentos, exportación y eliminación de cuenta, gestor de wiki con reindexado del RAG, RAG y auditoría. Resultado: todas correctas.

## Interfaz (jsdom, no en navegador real)
Se verificó con un DOM simulado conectado al servidor: registro y saludo, rol visible, lección persistida, tutor con origen, cierre de sesión, panel docente, modo sin servidor (wiki, temario, tutor local, juego, texto A+), editor de wiki (crear, editar, validar, eliminar; el alumnado no lo ve) gestor de cursos (crear curso en borrador, lección y pregunta; el alumnado no ve el borrador; publicar; estudiar y hacer el cuestionario; eliminar) importación de un curso desde archivo (JSON inválido, curso inválido, correcto), la portada (tema, menú móvil, copiar, preguntas frecuentes, aparición al desplazarse con y sin `IntersectionObserver`) y cuentas (entrada de `Admin` con `Admin*123`, aviso, cambio de contraseña, recuperación con código). `lanzar --reset-admin` se comprobó a mano con el lanzador real. Tras el rediseño se repitieron todas las pruebas de interfaz y se añadieron comprobaciones de los elementos nuevos; el aspecto visual real no se ha revisado en un navegador. Los guiones están en `tests/ui` (`python tests/ui/run_ui.py`).

## No probado
Navegador real y lectores de pantalla · `lanzar.bat` en Windows · Ollama · SQL y PL/SQL contra Oracle · carga y rendimiento · accesibilidad con usuarios.

## Errores encontrados y corregidos durante el desarrollo
Selector inválido `#tA+` que impedía cargar el script (corregido) · ids de botones renombrados · pruebas con interferencias entre casos.

## Revisión externa (01/12/2026) y estado de sus hallazgos
Una revisión del paquete valoró el desarrollo en 8,2/10 y señaló la capa Oracle como lo más débil. Estado:

| Hallazgo | Estado |
|---|---|
| `finish_attempt` podía volver a conceder puntos | Corregido en PL/SQL (sin validar en Oracle) |
| Faltaban validaciones de pertenencia, intento cerrado y pregunta/opción ajenas | Corregido en PL/SQL (sin validar) |
| Libro de puntos no protegido frente a UPDATE/DELETE | Trigger añadido; faltan privilegios y procedimiento de borrado de cuenta |
| `NX_PKG_RAG` solo buscaba en la wiki y no usaba vectores | Busca también en unidades; vectores pendientes |
| Paquetes basados en `p_user` recibido por parámetro | Sustituido por `NX_PKG_SECURITY` (sin validar) |
| Auditoría de IA en Oracle guardaba parte de la pregunta | Corregido: solo la longitud |
| `ingest_pdfs.py` buscaba los PDF en una ruta incorrecta | Corregido y comprobado (741 fragmentos desde cualquier carpeta) |
| Versión 0.7 en el resumen frente a 0.9 en el changelog | Unificado: archivo `VERSION` (0.10.0) |
| Oracle nunca ejecutado | Pendiente: ejecutar `infrastructure/validate_oracle.sh` |
| Frontend en un único archivo de ≈ 650 KB | Resuelto en v0.13: código fuente modular y script de construcción; el archivo generado sigue siendo único (necesario para alojarlo y publicarlo) |
| Auditoría WCAG, navegador real, Ollama | Pendiente |

Hallazgo propio, no señalado en la revisión: **hasta v0.9 la nota de los cuestionarios la enviaba el navegador** y el servidor solo la limitaba, a pesar de que la documentación decía que la calculaba. Desde v0.10 el servidor corrige las respuestas (`/api/quiz/submit`) y hay pruebas que lo verifican. Las claves de corrección siguen viajando en el código del campus, porque es estático: no sirve para exámenes con consecuencias académicas hasta que la corrección y los datos vivan solo en el servidor.
