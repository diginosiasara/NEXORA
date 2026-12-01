# API REST
Base: `/api`. JSON en UTF-8. La sesión viaja en la cookie `nx_session` (HttpOnly, SameSite=Strict). Los POST exigen `Content-Type: application/json`. Errores: `{"error":"mensaje"}` con 400, 401, 403, 404, 429 o 500.

## Públicos
- `GET /api/health` → `{"ok":true,"mode":"simulador","ollama":null|"modelo","auth":true}`
- `GET /api/wiki?q=texto&cat=Categoría` → fichas `{article_id, category, term, emoji, definition, example, fun_fact}`
- `GET /api/search?q=texto` → fragmentos `{ref, typ, unit_no, section_no, txt}` ordenados por relevancia
- `POST /api/auth/register` `{username, password, full_name, email?}` → `{user}` + cookie (rol ALUMNO). Usuario 3-30 caracteres `[a-z0-9_.-]`, contraseña ≥ 8.
- `POST /api/auth/login` `{username, password}` → `{user}` + cookie. 5 fallos en 5 minutos bloquean (429).
- `POST /api/auth/logout` · `GET /api/auth/me` → `{user|null}`
- `POST /api/auth/forgot` `{username}` → `{ok, message}`; genera un código de un solo uso (10 caracteres, 30 min). Misma respuesta exista o no la cuenta; 5 solicitudes por 15 minutos por IP. Sin correo real: el código sale en la consola y en `server/outbox/correos.log`.
- `POST /api/auth/reset` `{username, code, password}` → `{ok}`; cambia la contraseña y cierra todas las sesiones. Código erróneo o caducado → 400; 5 fallos bloquean 5 minutos (429).

`user` = `{user_id, username, full_name, must_change, roles[], role}`; `must_change` es `true` mientras se use la contraseña predeterminada.

## Con sesión
- `GET /api/state` → `{pts, level, done:{"c1:0":1}, read:{"1:2":1}}`
- `POST /api/lesson/complete` `{key:"c1:0"}` → estado (+10 puntos la primera vez; idempotente)
- `POST /api/section/read` `{key:"1:2"}` → estado (+2 la primera vez)
- `POST /api/quiz/finish` `{score,total,pp,title}` → estado; crea intento y suma `score × pp` (pp 1-10)
- `POST /api/points` `{points,reason:"GAME"}` → estado (tope 50 por llamada)
- `POST /api/chat` `{question}` → `{answer, sources[], engine, verified}`
- `POST /api/me/password` `{current, new}` → `{ok}`; exige la actual, rechaza repetirla y cierra las demás sesiones (5 fallos bloquean 5 minutos)
- `GET /api/me/export` → descarga JSON con tus datos · `POST /api/me/delete` `{password}` → elimina la cuenta

## Docente / administración
- `POST /api/wiki/save` `{article_id?, term, category, emoji, definition, example, fun_fact}` (DOCENTE, ADMIN) → `{article_id}`. Límites: término 2-120, categoría 2-80, definición 10-1000, ejemplo ≤ 1000, dato ≤ 500.
- `POST /api/wiki/delete` `{article_id}` (DOCENTE, ADMIN)
- `GET /api/teacher/overview` (DOCENTE, ADMIN) → `{students[], courses[], quiz{}}`; solo cuentas de alumnado.
- `GET /api/admin/stats`, `GET /api/admin/users`, `POST /api/admin/user/role` `{user_id, role}`, `POST /api/admin/user/active` `{user_id, active}`, `POST /api/admin/reset` (ADMIN)
- `POST /api/admin/user/reset` `{user_id}` (ADMIN) → `{code, minutes, username}`: código de recuperación para entregar en persona; se muestra una vez

## Otras rutas
`/` campus · `/admin` consola · `/content/...` PDF y multimedia (con soporte de rangos).
