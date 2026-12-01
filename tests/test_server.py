"""Pruebas del simulador: python tests/test_server.py"""
import json, os, re, subprocess, sys, tempfile, threading, unittest, urllib.request, urllib.error
os.environ["NEXORA_DB"] = os.path.join(tempfile.mkdtemp(), "t.db"); os.environ["NEXORA_QUIET"] = "1"; os.environ["OLLAMA_URL"] = "http://127.0.0.1:9"; os.environ["NEXORA_OUTBOX"] = tempfile.mkdtemp()
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import nexora_server as ns
class Cli:
    def __init__(s, base): s.base = base; s.ck = None
    def __call__(s, path, body=None):
        h = {"Content-Type": "application/json"}
        if s.ck: h["Cookie"] = s.ck
        r = urllib.request.Request(s.base + path, json.dumps(body).encode() if body is not None else None, h)
        try: resp = urllib.request.urlopen(r)
        except urllib.error.HTTPError as e: return {"_status": e.code, **json.loads(e.read() or b"{}")}
        sc = resp.headers.get("Set-Cookie")
        if sc: s.ck = sc.split(";")[0]
        return json.load(resp)
class T(unittest.TestCase):
    @classmethod
    def setUpClass(c):
        ns.init_db(True); db = ns.conn(); ns.create_user(db, "admin", "admin-pass-1", "Admin", "", "ADMIN"); ns.create_user(db, "profe", "profe-pass-1", "Profe", "", "DOCENTE"); ns.create_user(db, "lockme", "lock-pass-1", "Lock", "", "ALUMNO"); db.commit(); db.close()
        c.s = ns.make_server(0); c.base = f"http://127.0.0.1:{c.s.server_address[1]}"; threading.Thread(target=c.s.serve_forever, daemon=True).start()
    @classmethod
    def tearDownClass(c): c.s.shutdown()
    def cli(self): return Cli(self.base)
    def test_auth_required(self):
        a = self.cli()
        for p in ("/api/state", "/api/teacher/overview", "/api/admin/stats", "/api/me/export"): self.assertEqual(a(p)["_status"], 401)
        self.assertEqual(a("/api/lesson/complete", {"key": "c1:0"})["_status"], 401)
        self.assertTrue(a("/api/health")["ok"]); self.assertGreater(len(a("/api/wiki?q=SCORM")), 0)
    def test_register_login_flow(self):
        a = self.cli()
        self.assertEqual(a("/api/auth/register", {"username": "x", "password": "12345678", "full_name": "Ana"})["_status"], 400)
        self.assertEqual(a("/api/auth/register", {"username": "ana", "password": "corta", "full_name": "Ana"})["_status"], 400)
        r = a("/api/auth/register", {"username": "ana", "password": "clave-larga-1", "full_name": "Ana Pérez"}); self.assertEqual(r["user"]["role"], "ALUMNO")
        self.assertEqual(a("/api/auth/register", {"username": "ana", "password": "clave-larga-1", "full_name": "Otra"})["_status"], 400)
        self.assertEqual(a("/api/auth/me")["user"]["username"], "ana")
        self.assertEqual(a("/api/lesson/complete", {"key": "c1:0"})["pts"], 10)
        self.assertEqual(a("/api/lesson/complete", {"key": "c1:0"})["pts"], 10)
        self.assertEqual(a("/api/lesson/complete", {"key": "x"})["_status"], 400)
        self.assertEqual(a("/api/section/read", {"key": "1:2"})["pts"], 12)
        self.assertEqual(a("/api/quiz/finish", {"score": 2, "total": 3, "pp": 5})["pts"], 22)
        self.assertEqual(a("/api/quiz/finish", {"score": 9, "total": 3, "pp": 5})["_status"], 400)
        self.assertEqual(a("/api/points", {"points": 999, "reason": "GAME"})["pts"], 72)
        self.assertEqual(a("/api/points", {"points": 5, "reason": "HACK"})["_status"], 400)
        self.assertEqual(a("/api/me/export")["nx_points_ledger"][0]["points"], 10)
        old = a.ck; a("/api/auth/logout", {}); a.ck = old                      # reutilizar la cookie anterior
        self.assertEqual(a("/api/state")["_status"], 401)                      # la sesión se revocó en el servidor
    def test_isolation_and_roles(self):
        b, c = self.cli(), self.cli()
        b("/api/auth/register", {"username": "bea", "password": "clave-larga-2", "full_name": "Bea"}); b("/api/lesson/complete", {"key": "c2:0"})
        c("/api/auth/register", {"username": "carl", "password": "clave-larga-3", "full_name": "Carlos"})
        self.assertEqual(c("/api/state")["pts"], 0)                                   # no ve datos ajenos
        self.assertEqual(c("/api/teacher/overview")["_status"], 403)                    # alumno no es docente
        self.assertEqual(c("/api/admin/stats")["_status"], 403)
        self.assertEqual(c("/api/admin/user/role", {"user_id": 1, "role": "ADMIN"})["_status"], 403)
        t = self.cli(); self.assertEqual(t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"})["user"]["role"], "DOCENTE")
        ov = t("/api/teacher/overview"); self.assertTrue(any(s["username"] == "bea" and s["lessons"] == 1 for s in ov["students"]))
        self.assertNotIn("profe", [s["username"] for s in ov["students"]])             # solo alumnado
        self.assertEqual(t("/api/admin/stats")["_status"], 403)
        ad = self.cli(); ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"})
        users = ad("/api/admin/users"); bea = next(u for u in users if u["username"] == "bea")
        self.assertIn("pts", ad("/api/admin/user/role", {"user_id": bea["user_id"], "role": "DOCENTE"}))
        self.assertEqual(ad("/api/admin/user/role", {"user_id": bea["user_id"], "role": "SUPER"})["_status"], 400)
        ad("/api/admin/user/active", {"user_id": bea["user_id"], "active": 0}); self.assertEqual(b("/api/state")["_status"], 401)  # sesión revocada
        self.assertEqual(self.cli()("/api/auth/login", {"username": "bea", "password": "clave-larga-2"})["_status"], 401)
        self.assertEqual(ad("/api/admin/user/active", {"user_id": 1, "active": 0})["_status"], 400)
    def test_login_throttle_and_delete(self):
        a = self.cli()
        for _ in range(5): self.assertEqual(a("/api/auth/login", {"username": "lockme", "password": "mala"})["_status"], 401)
        self.assertEqual(a("/api/auth/login", {"username": "lockme", "password": "lock-pass-1"})["_status"], 429)
        d = self.cli(); d("/api/auth/register", {"username": "dani", "password": "clave-larga-4", "full_name": "Dani"})
        self.assertEqual(d("/api/me/delete", {"password": "no"})["_status"], 403)
        self.assertTrue(d("/api/me/delete", {"password": "clave-larga-4"})["ok"]); self.assertEqual(d("/api/state")["_status"], 401)
    def code_for(self, user):
        txt = open(os.path.join(os.environ["NEXORA_OUTBOX"], "correos.log"), encoding="utf-8").read()
        return re.findall(rf"A: {user} ·[^\n]*\n[^\n]*código es ([A-Z2-9]{{10}})", txt)[-1]
    def test_recovery_by_code(self):
        a = self.cli(); a("/api/auth/register", {"username": "olvido", "password": "clave-larga-7", "full_name": "Olvido"})
        viejo = Cli(self.base); viejo.ck = a.ck
        r1 = self.cli()("/api/auth/forgot", {"username": "olvido"}); r2 = self.cli()("/api/auth/forgot", {"username": "no_existe"})
        self.assertEqual(r1, r2)                                                            # no revela qué cuentas existen
        code = self.code_for("olvido"); c = self.cli()
        self.assertEqual(c("/api/auth/reset", {"username": "olvido", "code": "AAAAAAAAAA", "password": "nueva-clave-1"})["_status"], 400)
        self.assertEqual(c("/api/auth/reset", {"username": "olvido", "code": code, "password": "corta"})["_status"], 400)   # política; el código sigue vigente
        self.assertTrue(c("/api/auth/reset", {"username": "OLVIDO", "code": code.lower(), "password": "nueva-clave-1"})["ok"])
        self.assertEqual(c("/api/auth/reset", {"username": "olvido", "code": code, "password": "otra-clave-22"})["_status"], 400)   # un solo uso
        self.assertEqual(c("/api/auth/login", {"username": "olvido", "password": "clave-larga-7"})["_status"], 401)
        self.assertEqual(c("/api/auth/login", {"username": "olvido", "password": "nueva-clave-1"})["user"]["username"], "olvido")
        self.assertEqual(viejo("/api/state")["_status"], 401)                               # sesiones anteriores revocadas
        c("/api/auth/forgot", {"username": "olvido"}); c2 = self.code_for("olvido")
        db = ns.conn(); db.execute("update nx_password_resets set expires_at=1"); db.commit(); db.close()                    # caducado
        self.assertEqual(self.cli()("/api/auth/reset", {"username": "olvido", "code": c2, "password": "tercera-clave-3"})["_status"], 400)
    def test_recovery_throttle(self):
        a = self.cli(); a("/api/auth/register", {"username": "fuerza", "password": "clave-larga-8", "full_name": "Fuerza"})
        a("/api/auth/forgot", {"username": "fuerza"}); real = self.code_for("fuerza"); c = self.cli()
        for _ in range(5): self.assertEqual(c("/api/auth/reset", {"username": "fuerza", "code": "BBBBBBBBBB", "password": "nueva-clave-2"})["_status"], 400)
        self.assertEqual(c("/api/auth/reset", {"username": "fuerza", "code": real, "password": "nueva-clave-2"})["_status"], 429)   # bloqueado aunque acierte
    def test_change_password(self):
        a, b = self.cli(), self.cli()
        a("/api/auth/register", {"username": "cambia", "password": "clave-larga-9", "full_name": "Cambia"}); b("/api/auth/login", {"username": "cambia", "password": "clave-larga-9"})
        self.assertEqual(a("/api/me/password", {"current": "mala", "new": "nueva-clave-3"})["_status"], 403)
        self.assertEqual(a("/api/me/password", {"current": "clave-larga-9", "new": "clave-larga-9"})["_status"], 400)
        self.assertEqual(a("/api/me/password", {"current": "clave-larga-9", "new": "corta"})["_status"], 400)
        self.assertTrue(a("/api/me/password", {"current": "clave-larga-9", "new": "nueva-clave-3"})["ok"])
        self.assertEqual(a("/api/auth/me")["user"]["username"], "cambia")                    # la sesión actual sigue
        self.assertEqual(b("/api/state")["_status"], 401)                                    # las demás se cierran
        self.assertEqual(self.cli()("/api/auth/login", {"username": "cambia", "password": "clave-larga-9"})["_status"], 401)
        self.assertEqual(self.cli()("/api/me/password", {"current": "x", "new": "y"})["_status"], 401)
    def test_admin_issues_code(self):
        ad, al = self.cli(), self.cli(); ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"})
        al("/api/auth/register", {"username": "perdida", "password": "clave-larga-10", "full_name": "Perdida"})
        uid = next(u["user_id"] for u in ad("/api/admin/users") if u["username"] == "perdida")
        self.assertEqual(al("/api/admin/user/reset", {"user_id": uid})["_status"], 403)       # alumnado no puede
        r = ad("/api/admin/user/reset", {"user_id": uid}); self.assertEqual(len(r["code"]), 10); self.assertEqual(r["minutes"], 30)
        self.assertEqual(ad("/api/admin/user/reset", {"user_id": 9999})["_status"], 404)
        self.assertTrue(self.cli()("/api/auth/reset", {"username": "perdida", "code": r["code"], "password": "restablecida-1"})["ok"])
        self.assertTrue(any(x["action"] == "ADMIN_ISSUE_RESET" for x in ad("/api/admin/stats")["audit"]))
        self.assertNotIn(r["code"], json.dumps(ad("/api/admin/stats")))                       # el código no queda en claro en la auditoría
    def test_default_admin(self):
        code = ("import os,sys;sys.path.insert(0,r'%s');import nexora_server as ns;ns.init_db(True);c=ns.conn();pw=ns.bootstrap_admin(c);"
                "u=c.execute(\"select pw_hash,must_change from nx_users where username='admin'\").fetchone();"
                "print(pw,ns.check_pw('Admin*123',u[0]),u[1]);c.execute(\"update nx_users set is_active=0,must_change=0 where username='admin'\");tok=ns.new_session(c,1);c.commit();"
                "ns.reset_admin(c);u=c.execute(\"select pw_hash,must_change,is_active from nx_users where username='admin'\").fetchone();"
                "print(ns.check_pw('Admin*123',u[0]),u[1],u[2],c.execute('select count(*) from nx_sessions').fetchone()[0],ns.roles_of(c,1))") % os.path.join(os.path.dirname(__file__), "..", "server")
        env = {**os.environ, "NEXORA_DB": os.path.join(tempfile.mkdtemp(), "a.db"), "NEXORA_QUIET": "1"}; env.pop("NEXORA_ADMIN_PASSWORD", None)
        out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=env).stdout.split("\n")
        self.assertEqual(out[0], "Admin*123 True 1")                                          # clave predeterminada y aviso de cambio
        self.assertEqual(out[1], "True 1 1 0 ['ADMIN']")                                      # reset: clave, aviso, reactivado, sin sesiones, rol
    def test_wiki_cms(self):
        t, al = self.cli(), self.cli()
        t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"})
        al("/api/auth/register", {"username": "alu_wiki", "password": "clave-larga-6", "full_name": "Alu Wiki"})
        ficha = {"term": "Microlearning", "category": "Contenido", "emoji": "⏱️", "definition": "Aprendizaje en píldoras breves y enfocadas en un objetivo.", "example": "Vídeos de tres minutos.", "fun_fact": "Encaja bien en móvil."}
        self.assertEqual(al("/api/wiki/save", ficha)["_status"], 403)                      # alumnado no edita
        self.assertEqual(self.cli()("/api/wiki/save", ficha)["_status"], 401)
        r = t("/api/wiki/save", ficha); aid = r["article_id"]; self.assertGreater(aid, 0)
        self.assertEqual(t("/api/wiki/save", ficha)["_status"], 400)                      # término duplicado
        self.assertEqual(t("/api/wiki/save", {**ficha, "term": "X2", "definition": "corta"})["_status"], 400)
        self.assertTrue(any(w["term"] == "Microlearning" for w in al("/api/wiki?q=Microlearning")))
        self.assertTrue(any("Microlearning" in h["txt"] for h in al("/api/search?q=p%C3%ADldoras")))   # entra en el índice RAG
        t("/api/wiki/save", {**ficha, "article_id": aid, "term": "Microaprendizaje"})
        self.assertFalse(any("Microlearning" in h["txt"] for h in al("/api/search?q=p%C3%ADldoras")))  # se reindexa al editar
        self.assertTrue(any("Microaprendizaje" in h["txt"] for h in al("/api/search?q=p%C3%ADldoras")))
        self.assertEqual(al("/api/wiki/delete", {"article_id": aid})["_status"], 403)
        self.assertTrue(t("/api/wiki/delete", {"article_id": aid})["ok"])
        self.assertFalse(any(h["ref"].startswith("Wiki") for h in al("/api/search?q=p%C3%ADldoras")))   # desaparece del índice al borrar
        self.assertEqual(t("/api/wiki/delete", {"article_id": aid})["_status"], 404)
        ad = self.cli(); ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"})
        self.assertTrue({"WIKI_SAVE", "WIKI_DELETE"} <= {x["action"] for x in ad("/api/admin/stats")["audit"]})
    def test_rag(self):
        a = self.cli(); a("/api/auth/register", {"username": "rag", "password": "clave-larga-5", "full_name": "Rag"})
        r = a("/api/chat", {"question": "¿Qué diferencia hay entre LMS y LXP?"}); self.assertTrue(r["verified"] and r["sources"]); self.assertIn("extractivo", r["engine"])
        self.assertFalse(a("/api/chat", {"question": "zzzqqq xyzxyz"})["verified"])
        ad = self.cli(); ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"}); st = ad("/api/admin/stats")
        self.assertGreater(st["counts"]["nx_knowledge_chunks"], 300)
        self.assertFalse(any("LMS" in (x["detail"] or "") for x in st["audit"]))        # la pregunta no se guarda
if __name__ == "__main__": unittest.main(verbosity=1)
