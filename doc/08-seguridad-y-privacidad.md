# Seguridad y privacidad
## Aplicado en el simulador
Contraseñas PBKDF2-SHA256 (200 000 iteraciones, sal propia) · tokens de sesión aleatorios, con solo su hash en la base, caducidad de 7 días y revocación · cookie HttpOnly + SameSite=Strict · límite de intentos de acceso · validación de entradas y límites de tamaño · permisos por rol comprobados en el servidor · aislamiento de datos entre usuarios · el servidor calcula y limita los puntos · escape de texto en el navegador · acceso a `content/` restringido · auditoría de accesos, cambios de rol, consultas docentes, exportaciones y gestión de wiki · del tutor solo se registra la longitud de la pregunta · recuperación de contraseña por código de un solo uso (10 caracteres, 30 minutos, solo se guarda su hash, un código nuevo anula el anterior, 5 intentos y bloqueo, misma respuesta exista o no la cuenta) · cambiar o recuperar la contraseña cierra las demás sesiones · se rechaza una contraseña igual al usuario o a la anterior.

**Contraseña predeterminada.** El administrador nace con `Admin*123`, una clave pública (aparece en esta documentación). La web avisa hasta que se cambie, pero no obliga. El servidor solo escucha en `127.0.0.1`; si lo expones a otras máquinas, cámbiala antes o arranca con `NEXORA_ADMIN_PASSWORD`.

## Privacidad
Derecho de acceso y portabilidad (`/api/me/export`) y de supresión (`/api/me/delete`). La eliminación borra cuenta, progreso, intentos, eventos y sesiones; el registro de auditoría conserva el nombre de usuario como texto en las acciones ya registradas (ver [10-usuarios.md](10-usuarios.md)). No se usan conversaciones para entrenar modelos. Este documento es técnico, no asesoramiento jurídico: antes de usar NEXORA con personas reales hay que definir base legal, información al usuario y plazos de conservación.

## Pendiente
HTTPS y cookie `Secure` · envío real de correo (SMTP) para los códigos y verificación de correo · obligar a cambiar la contraseña predeterminada (hoy solo se avisa) · token CSRF propio · registro de intentos y alertas · copias de seguridad · política de conservación · revisión de seguridad externa.
