# Pruebas y estado
## Automáticas
`python tests/test_server.py` (11 pruebas): recuperación por código (un solo uso, caducidad, bloqueo, no revela qué cuentas existen), cambio de contraseña, código emitido por el administrador, administrador predeterminado `Admin*123` y `reset_admin`, acceso exigido, registro y validaciones, inicio y cierre de sesión con revocación, aislamiento entre usuarios, permisos por rol, panel docente solo con alumnado, desactivación de cuentas, bloqueo por intentos, exportación y eliminación de cuenta, gestor de wiki con reindexado del RAG, RAG y auditoría. Resultado: todas correctas.

## Interfaz (jsdom, no en navegador real)
Se verificó con un DOM simulado conectado al servidor: registro y saludo, rol visible, lección persistida, tutor con origen, cierre de sesión, panel docente, modo sin servidor (wiki, temario, tutor local, juego, texto A+), editor de wiki (crear, editar, validar, eliminar; el alumnado no lo ve) y cuentas (entrada de `Admin` con `Admin*123`, aviso, cambio de contraseña, recuperación con código). `lanzar --reset-admin` se comprobó a mano con el lanzador real. Tras el rediseño se repitieron todas las pruebas de interfaz y se añadieron comprobaciones de los elementos nuevos; el aspecto visual real no se ha revisado en un navegador. Estos guiones no se incluyen en el repositorio.

## No probado
Navegador real y lectores de pantalla · `lanzar.bat` en Windows · Ollama · SQL y PL/SQL contra Oracle · carga y rendimiento · accesibilidad con usuarios.

## Errores encontrados y corregidos durante el desarrollo
Selector inválido `#tA+` que impedía cargar el script (corregido) · ids de botones renombrados · pruebas con interferencias entre casos.
