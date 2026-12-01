#!/usr/bin/env python3
"""Restablece la contraseña de un usuario (p. ej. el administrador). Uso: python server/tools/set_password.py usuario [ruta_db]
La contraseña se pide por teclado (no queda en el historial) y se cierran las sesiones abiertas de esa cuenta."""
import getpass, os, sqlite3, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
import nexora_server as ns
if len(sys.argv) < 2: sys.exit(__doc__)
if len(sys.argv) > 2: ns.DB = sys.argv[2]
if not os.path.isfile(ns.DB): sys.exit(f"No existe la base de datos: {ns.DB}")
c = ns.conn(); u = c.execute("select user_id from nx_users where username=?", (sys.argv[1].lower(),)).fetchone()
if not u: sys.exit("Usuario no encontrado")
p1 = getpass.getpass("Nueva contraseña (mínimo 8 caracteres): ")
if len(p1) < 8 or p1 != getpass.getpass("Repite la contraseña: "): sys.exit("Las contraseñas no coinciden o son demasiado cortas")
c.execute("update nx_users set pw_hash=? where user_id=?", (ns.hash_pw(p1), u[0])); c.execute("delete from nx_sessions where user_id=?", (u[0],))
ns.audit(c, "PASSWORD_RESET", "usuario", str(u[0]), "consola local"); c.commit(); print("Contraseña actualizada y sesiones cerradas.")
