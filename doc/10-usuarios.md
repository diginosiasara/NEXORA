# Usuarios, roles y datos personales
Documento generado el 01/12/2026 a partir del código y de una ejecución real del lanzador con `--demo`.

## 1. Estado actual
**El paquete no incluye ninguna base de datos ni usuarios precargados.** Las cuentas se crean al arrancar NEXORA por primera vez (base nueva) o cuando alguien se registra. El administrador se crea con la contraseña predeterminada `Admin*123` (o la de la variable `NEXORA_ADMIN_PASSWORD`) y la web muestra un aviso hasta que la cambies. Esa clave es pública (está en esta documentación): úsala solo en local y cámbiala en cuanto entres.

## 2. Cuentas que se crean
| Usuario | Cuándo se crea | Rol | Contraseña |
|---|---|---|---|
| `admin` (también vale `Admin`) | Primer arranque, siempre que no haya administrador | ADMIN | `Admin*123` (predeterminada, con aviso para cambiarla) |
| `docente` | Solo con `--demo` | DOCENTE | `nexora-demo` (pública: solo para pruebas locales) |
| `alumno` | Solo con `--demo` | ALUMNO | `nexora-demo` (pública: solo para pruebas locales) |
| cualquier otro | Registro desde la web | ALUMNO | La elige la persona (≥ 8 caracteres) |

El rol docente o administrador solo lo asigna un administrador en `/admin`. Si pierdes la contraseña del administrador: `lanzar --reset-admin` (la vuelve a dejar en `Admin*123`, reactiva la cuenta y cierra sus sesiones) o `python server/tools/set_password.py admin` (eliges tú la clave).

## 3. Informe de ejemplo (ejecución con `--demo`, base nueva)
| id | usuario | nombre | roles | activo | alta | puntos | lecciones | intentos | sesiones |
|---|---|---|---|---|---|---|---|---|---|
| 1 | admin | Administración | ADMIN | sí | 2026-12-01 08:56:19 | 0 | 0 | 0 | 0 |
| 2 | docente | Docente Demo | DOCENTE | sí | 2026-12-01 08:56:19 | 0 | 0 | 0 | 0 |
| 3 | alumno | Alumno Demo | ALUMNO | sí | 2026-12-01 08:56:19 | 0 | 0 | 0 | 0 |

Para obtener el informe de tu base real: `python server/tools/list_users.py` (añade `--json` para JSON). Nunca muestra contraseñas ni hashes.

## 4. Datos que se guardan por usuario
| Dato | Tabla | Notas |
|---|---|---|
| Usuario, nombre, correo (opcional), activo, aviso de cambio de contraseña, fecha de alta | `nx_users` | El correo solo sirve de destino del correo simulado de recuperación |
| Hash de contraseña | `nx_users.pw_hash` | PBKDF2-SHA256 con sal; no reversible |
| Código de recuperación | `nx_password_resets` | Solo su hash, el usuario, la caducidad (30 min) y quién lo emitió; de un solo uso |
| Rol | `nx_user_roles` | Un rol principal: ALUMNO, DOCENTE o ADMIN (`TUTOR` existe pero no se asigna) |
| Sesión | `nx_sessions` | Solo el hash del token; caduca a los 7 días |
| Lecciones y secciones completadas | `nx_lesson_completions`, `nx_section_reads` | |
| Puntos | `nx_points_ledger` | Libro de movimientos; el total se calcula |
| Intentos de cuestionarios | `nx_attempts` | Resultado y fecha, sin respuestas individuales |
| Eventos de aprendizaje | `nx_learning_events` | Estilo xAPI (verbo y objeto) |
| Auditoría | `nx_audit_log` | Acciones con el nombre de usuario como actor |

No se guarda el texto de las preguntas al tutor (solo su longitud), ni la IP ni el dispositivo en la base de datos (el límite de intentos fallidos usa la IP solo en memoria, mientras el servidor está en marcha).

## 5. Permisos
| Capacidad | ALUMNO | DOCENTE | ADMIN |
|---|:-:|:-:|:-:|
| Estudiar, jugar, tutor, ver y exportar sus datos, eliminar su cuenta | ✔ | ✔ | ✔ |
| Crear, editar y borrar fichas de wiki | | ✔ | ✔ |
| Crear, editar, ordenar y publicar cursos, lecciones y preguntas | | ✔ | ✔ |
| Panel docente (solo cuentas de alumnado) | | ✔ | ✔ |
| Consola `/admin`: usuarios, roles, activación, auditoría, reinicio | | | ✔ |

Salvaguardas: un administrador no puede quitarse el rol, desactivarse ni eliminarse si es el único; el alumnado nunca ve datos de otras personas.

## 6. Ciclo de vida de una cuenta
1. **Alta**: registro web (alumnado) o creación por el sistema (admin y demo).
2. **Acceso**: usuario y contraseña; 5 fallos en 5 minutos bloquean 5 minutos. Se inicia sesión automáticamente al registrarse.
3. **Cambio de rol / desactivación**: solo ADMIN. Desactivar cierra las sesiones y bloquea el acceso, conservando los datos.
4. **Exportación**: `GET /api/me/export` descarga un JSON con los datos de la persona.
5. **Eliminación**: `POST /api/me/delete` con la contraseña borra cuenta, progreso, intentos, eventos, sesiones y rol.
6. **Cambiar la contraseña**: desde «Mi cuenta» (pide la actual; cierra las demás sesiones).
7. **Contraseña olvidada**: en el acceso, «¿Has olvidado tu contraseña?». Se pide un código de un solo uso (10 caracteres, 30 minutos) y se usa para elegir una contraseña nueva. En este simulador no hay correo real: el código aparece en la consola del servidor y en `server/outbox/correos.log` (trata ese archivo como sensible). La respuesta es la misma exista o no la cuenta, hay un máximo de 5 solicitudes por 15 minutos y 5 intentos de código fallidos bloquean 5 minutos.
8. **Restablecimiento por el administrador**: en `/admin`, botón «Código de recuperación» de cada usuario; el código se muestra una sola vez y se entrega en persona.
9. **Acceso al servidor**: `lanzar --reset-admin` o `set_password.py`.

**Limitación de la eliminación:** las filas de `nx_audit_log` ya escritas conservan el nombre de usuario como texto. Si la normativa exige borrarlas o anonimizarlas, hay que añadir esa operación.

## 7. Cuentas de las pruebas automáticas
Solo existen en bases temporales durante `tests/test_server.py` y desaparecen al terminar; **no existen en el paquete**: `admin` / `admin-pass-1`, `profe` / `profe-pass-1`, `lockme` / `lock-pass-1`, más cuentas de alumnado creadas por cada prueba. No uses estas contraseñas en ningún entorno real.

## 8. Consultas útiles (SQLite)
```sql
select u.username, r.role_code, u.is_active from nx_users u left join nx_user_roles r using(user_id);
select reason, sum(points) from nx_points_ledger where user_id = 2 group by reason;
select action, actor, created_at from nx_audit_log order by audit_id desc limit 20;
```

## 9. En Oracle
`NX_USERS` guarda usuario, correo, nombre, activo y fecha; `NX_USER_ROLES` los roles; `NX_USER_PREFERENCES` ajustes de accesibilidad (tema, escala de texto, movimiento, lectura fácil y consentimiento para guardar conversaciones con la IA). La autenticación y las contraseñas las gestionará APEX, por lo que no hay `pw_hash` en ese esquema.
