# API REST
Base: `/api`. JSON en UTF-8. La sesión viaja en la cookie `nx_session` (HttpOnly, SameSite=Strict). Los POST exigen `Content-Type: application/json`. Errores: `{"error":"mensaje"}` con 400, 401, 403, 404, 429 o 500.

## Públicos
- `GET /api/health` → `{"ok":true,"mode":"simulador","ollama":null|"modelo","auth":true}`
- `GET /api/wiki?q=texto&cat=Categoría` → fichas `{article_id, category, term, emoji, definition, example, fun_fact}`
- `GET /api/courses` → `[{id:"c1", course_id, num, title, desc, emoji, color, status, lessons:[{id,title,bullets,example,retro}], quiz:[{id,q,options,answer,why}]}]`. El alumnado y las visitas solo ven cursos publicados; DOCENTE y ADMIN ven también los borradores. Las claves de corrección (`answer`) viajan en la respuesta: no usar para exámenes con consecuencias.
- `GET /api/search?q=texto` → fragmentos `{ref, typ, unit_no, section_no, txt}` ordenados por relevancia
- `POST /api/auth/register` `{username, password, full_name, email?}` → `{user}` + cookie (rol ALUMNO). Usuario 3-30 caracteres `[a-z0-9_.-]`, contraseña ≥ 8.
- `POST /api/auth/login` `{username, password}` → `{user}` + cookie. 5 fallos en 5 minutos bloquean (429).
- `POST /api/auth/logout` · `GET /api/auth/me` → `{user|null}`
- `POST /api/auth/forgot` `{username}` → `{ok, message}`; genera un código de un solo uso (10 caracteres, 30 min). Misma respuesta exista o no la cuenta; 5 solicitudes por 15 minutos por IP. Sin correo real: el código sale en la consola y en `server/outbox/correos.log`.
- `POST /api/auth/reset` `{username, code, password}` → `{ok}`; cambia la contraseña y cierra todas las sesiones. Código erróneo o caducado → 400; 5 fallos bloquean 5 minutos (429).

`user` = `{user_id, username, full_name, must_change, roles[], role}`; `must_change` es `true` mientras se use la contraseña predeterminada.

## Con sesión
- `GET /api/state` → `{pts, level, done:{"c1:0":1}, read:{"1:2":1}}`
- `POST /api/lesson/complete` `{key:"L12"}` → estado (+10 puntos la primera vez; idempotente). La clave es `L` + identificador de la lección (estable al reordenar); solo lecciones de cursos publicados
- `POST /api/section/read` `{key:"S12"}` → estado (+2 la primera vez). La clave es `S` + identificador de la sección (estable al editar o reordenar); solo secciones de cursos publicados. Las claves antiguas `unidad:posición` se migran solas
- `POST /api/quiz/submit` `{course:"c1", answers:[0,2,1]}` → estado + `result{score,total,pct,passed,gain,correct[]}`. **El servidor corrige**: el navegador solo envía las opciones elegidas. Se premia con 5 puntos por acierto adicional sobre el mejor intento previo; repetir sin mejorar no suma. Respuestas de longitud o valor no válidos → 400.
- `POST /api/points` `{points,reason:"GAME"}` → estado (tope 50 por llamada y 100 al día)
- `POST /api/chat` `{question}` → `{answer, sources[], engine, verified}`
- `POST /api/me/password` `{current, new}` → `{ok}`; exige la actual, rechaza repetirla y cierra las demás sesiones (5 fallos bloquean 5 minutos)
- `GET /api/me/export` → descarga JSON con tus datos · `POST /api/me/delete` `{password}` → elimina la cuenta

## Docente / administración
- `POST /api/wiki/save` `{article_id?, term, category, emoji, definition, example, fun_fact}` (DOCENTE, ADMIN) → `{article_id}`. Límites: término 2-120, categoría 2-80, definición 10-1000, ejemplo ≤ 1000, dato ≤ 500.
- `POST /api/wiki/delete` `{article_id}` (DOCENTE, ADMIN)
- **Gestor de cursos** (DOCENTE, ADMIN): `POST /api/course/save` `{course_id?, title, description, emoji, color:"#RRGGBB", status:"DRAFT"|"PUBLISHED"}` → `{course_id}` · `course/delete` `{course_id}` (borra lecciones, preguntas, texto de unidad, finalizaciones y fragmentos del tutor) · `lesson/save` `{course_id, lesson_id?, title 3-200, bullets[0-8], example, takeaway}` → `{lesson_id}` · `lesson/delete` `{lesson_id}` (borra su finalización) · `lesson/move` `{lesson_id, dir:-1|1}` · `question/save` `{course_id, question_id?, prompt 5-500, options[2-4], answer, explanation}` → `{question_id}` · `question/delete` `{question_id}` · `GET /api/course/export?id=N` (descarga `curso-N.json`: `{nexora_course:1, title, description, emoji, color, lessons[], questions[]}`) · `POST /api/course/import` `{data}` → `{course_id, lessons, questions}`: crea siempre un curso **nuevo en borrador**, valida todo antes de escribir (si algo falla no queda nada a medias), máximo 50 lecciones y 100 preguntas, cuerpo de hasta 400 KB. Errores: 400 validación, 404 inexistente o de otro curso, 403/401 permisos.
- **Temario** (editable por DOCENTE y ADMIN): `GET /api/units` (público; los borradores solo los ven docentes) → `{"c1":[{id,title,md},…],…}` · `POST /api/section/save` `{course_id, section_id?, title 3-300, content 10-100 000 caracteres}` → `{section_id}` (el tutor reindexa el texto al guardar) · `section/delete` `{section_id}` · `section/move` `{section_id, dir:-1|1}`. Cuerpo de hasta 400 KB.
- `GET /api/teacher/overview` (DOCENTE, ADMIN) → `{students[], courses[], quiz{}}`; solo cuentas de alumnado.
- `GET /api/admin/stats`, `GET /api/admin/users`, `POST /api/admin/user/role` `{user_id, role}`, `POST /api/admin/user/active` `{user_id, active}`, `POST /api/admin/reset` (ADMIN)
- `POST /api/admin/user/reset` `{user_id}` (ADMIN) → `{code, minutes, username}`: código de recuperación para entregar en persona; se muestra una vez

## Otras rutas
`/` página de presentación · `/campus` (también `/frontend/nexora.html`) campus · `/admin` consola · `/content/...` PDF y multimedia (con soporte de rangos) · `/doc/...` documentación en texto.
