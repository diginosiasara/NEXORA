#!/usr/bin/env python3
"""Informe de usuarios del simulador (sin contraseñas ni hashes). Uso: python server/tools/list_users.py [ruta_db] [--json]"""
import json, os, sqlite3, sys
args = [a for a in sys.argv[1:] if not a.startswith("--")]
db = args[0] if args else os.environ.get("NEXORA_DB", os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "nexora.db"))
if not os.path.isfile(db): sys.exit(f"No existe la base de datos: {db}\nArranca antes NEXORA con lanzar.bat / lanzar.sh")
c = sqlite3.connect(db); c.row_factory = sqlite3.Row
rows = []
for u in c.execute("select user_id,username,full_name,email,is_active,created_at from nx_users order by user_id"):
    uid = u["user_id"]; one = lambda q: c.execute(q, (uid,)).fetchone()[0]
    rows.append({"id": uid, "usuario": u["username"], "nombre": u["full_name"], "correo": u["email"] or "", "activo": bool(u["is_active"]),
                 "roles": ",".join(r[0] for r in c.execute("select role_code from nx_user_roles where user_id=?", (uid,))) or "-",
                 "alta": u["created_at"] or "", "puntos": one("select coalesce(sum(points),0) from nx_points_ledger where user_id=?"),
                 "lecciones": one("select count(*) from nx_lesson_completions where user_id=?"), "intentos": one("select count(*) from nx_attempts where user_id=?"),
                 "sesiones_activas": one("select count(*) from nx_sessions where user_id=? and expires_at>strftime('%s','now')")})
if "--json" in sys.argv: print(json.dumps(rows, ensure_ascii=False, indent=1))
else:
    cols = ["id", "usuario", "nombre", "roles", "activo", "alta", "puntos", "lecciones", "intentos", "sesiones_activas"]
    w = {k: max(len(k), *(len(str(r[k])) for r in rows)) if rows else len(k) for k in cols}
    print("  ".join(k.ljust(w[k]) for k in cols)); print("  ".join("-" * w[k] for k in cols))
    for r in rows: print("  ".join(str(r[k]).ljust(w[k]) for k in cols))
    print(f"\n{len(rows)} usuario(s) en {os.path.abspath(db)}")
