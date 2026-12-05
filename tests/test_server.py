"""Pruebas del simulador: python tests/test_server.py"""
import json, os, re, subprocess, sys, tempfile, threading, unittest, urllib.request, urllib.error
os.environ["NEXORA_DB"] = os.path.join(tempfile.mkdtemp(), "t.db"); os.environ["NEXORA_QUIET"] = "1"; os.environ["OLLAMA_URL"] = "http://127.0.0.1:9"; os.environ["NEXORA_OUTBOX"] = tempfile.mkdtemp()
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "server"))
import nexora_server as ns
def quiz(cid):
    db = ns.conn(); rows = [{"options": json.loads(r["options"]), "answer": r["answer"]} for r in db.execute("select options,answer from nx_quiz_questions where course_id=? order by sort_order,question_id", (cid,))]; db.close(); return rows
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
        self.assertEqual(a("/api/lesson/complete", {"key": "L1"})["_status"], 401)
        self.assertTrue(a("/api/health")["ok"]); self.assertGreater(len(a("/api/wiki?q=SCORM")), 0)
    def test_register_login_flow(self):
        a = self.cli()
        self.assertEqual(a("/api/auth/register", {"username": "x", "password": "12345678", "full_name": "Ana"})["_status"], 400)
        self.assertEqual(a("/api/auth/register", {"username": "ana", "password": "corta", "full_name": "Ana"})["_status"], 400)
        r = a("/api/auth/register", {"username": "ana", "password": "clave-larga-1", "full_name": "Ana Pérez"}); self.assertEqual(r["user"]["role"], "ALUMNO")
        self.assertEqual(a("/api/auth/register", {"username": "ana", "password": "clave-larga-1", "full_name": "Otra"})["_status"], 400)
        self.assertEqual(a("/api/auth/me")["user"]["username"], "ana")
        self.assertEqual(a("/api/lesson/complete", {"key": "L1"})["pts"], 10)
        self.assertEqual(a("/api/lesson/complete", {"key": "L1"})["pts"], 10)
        self.assertEqual(a("/api/lesson/complete", {"key": "x"})["_status"], 400)
        self.assertEqual(a("/api/section/read", {"key": "S3"})["pts"], 12)
        good = [q["answer"] for q in quiz(1)]
        r = a("/api/quiz/submit", {"course": "c1", "answers": good}); self.assertEqual((r["pts"], r["result"]["gain"], r["result"]["passed"]), (27, 15, True))
        self.assertEqual(a("/api/quiz/submit", {"course": "c1", "answers": good})["pts"], 27)          # repetir no suma
        self.assertEqual(a("/api/quiz/finish", {"score": 3, "total": 3, "pp": 5})["_status"], 404)       # ya no se acepta la nota del navegador
        self.assertEqual(a("/api/points", {"points": 999, "reason": "GAME"})["pts"], 77)
        self.assertEqual(a("/api/points", {"points": 999, "reason": "GAME"})["pts"], 127)
        self.assertEqual(a("/api/points", {"points": 999, "reason": "GAME"})["pts"], 127)                # tope diario de 100
        self.assertEqual(a("/api/points", {"points": 5, "reason": "HACK"})["_status"], 400)
        self.assertEqual(a("/api/me/export")["nx_points_ledger"][0]["points"], 10)
        old = a.ck; a("/api/auth/logout", {}); a.ck = old                      # reutilizar la cookie anterior
        self.assertEqual(a("/api/state")["_status"], 401)                      # la sesión se revocó en el servidor
    def test_isolation_and_roles(self):
        b, c = self.cli(), self.cli()
        b("/api/auth/register", {"username": "bea", "password": "clave-larga-2", "full_name": "Bea"}); b("/api/lesson/complete", {"key": "L4"})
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
    def test_quiz_grading(self):
        a = self.cli(); a("/api/auth/register", {"username": "nota", "password": "clave-larga-11", "full_name": "Nota"})
        qs = quiz(2); good = [q["answer"] for q in qs]; bad = [(q["answer"] + 1) % len(q["options"]) for q in qs]
        r = a("/api/quiz/submit", {"course": "c2", "answers": good[:1] + bad[1:]}); self.assertEqual((r["result"]["score"], r["result"]["gain"], r["result"]["passed"]), (1, 5, False))
        r = a("/api/quiz/submit", {"course": "c2", "answers": good}); self.assertEqual((r["result"]["gain"], r["pts"]), (10, 15))      # solo la mejora
        self.assertEqual(a("/api/quiz/submit", {"course": "c2", "answers": bad})["result"]["gain"], 0)
        for body in ({"course": "c9", "answers": good}, {"course": "c2", "answers": good[:-1]}, {"course": "c2", "answers": [True] * len(good)}, {"course": "c2", "answers": [99] * len(good)}, {"course": "c2"}):
            self.assertEqual(a("/api/quiz/submit", body)["_status"], 400)
        self.assertEqual(self.cli()("/api/quiz/submit", {"course": "c2", "answers": good})["_status"], 401)
        self.assertEqual(a("/api/me/export")["nx_attempts"][0]["total"], len(qs))
    def test_portada_y_rutas(self):
        def get(path):
            try: r = urllib.request.urlopen(self.base + path); return r.status, r.headers.get("Content-Type", ""), r.read()
            except urllib.error.HTTPError as e: return e.code, "", b""
        st, ct, body = get("/"); self.assertEqual(st, 200); self.assertIn(b"Estudia, consulta y practica", body)      # portada
        for p in ("/campus", "/frontend/nexora.html"): st, ct, body = get(p); self.assertEqual(st, 200); self.assertIn(b"id=\"main\"", body)
        st, ct, body = get("/doc/README.md"); self.assertEqual((st, ct.startswith("text/plain")), (200, True)); self.assertIn("Documentación".encode(), body)
        for bad in ("/doc/../server/nexora_server.py", "/doc/..%2Fserver%2Fnexora_server.py", "/content/../index.html", "/doc/nada.md"):
            self.assertIn(get(bad)[0], (403, 404))
    def test_course_manager(self):
        t, al, ad = self.cli(), self.cli(), self.cli()
        t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"}); al("/api/auth/register", {"username": "alu_cur", "password": "clave-larga-12", "full_name": "Alu Cur"})
        pub = self.cli()("/api/courses"); self.assertEqual([c["id"] for c in pub], ["c1", "c2", "c3", "c4"])               # contenido existente migrado
        self.assertEqual((len(pub[0]["lessons"]), len(pub[0]["quiz"]), pub[0]["lessons"][0]["id"]), (3, 3, 1))
        curso = {"title": "Curso nuevo", "description": "Probando el gestor", "emoji": "🧪", "color": "#0F766E", "status": "DRAFT"}
        for who, code in ((self.cli(), 401), (al, 403)):                                                                  # solo docentes y administración
            for path in ("/api/course/save", "/api/lesson/save", "/api/question/save", "/api/lesson/move", "/api/course/delete"): self.assertEqual(who(path, curso)["_status"], code)
        self.assertEqual(t("/api/course/save", {**curso, "title": "ab"})["_status"], 400)
        self.assertEqual(t("/api/course/save", {**curso, "color": "rojo"})["_status"], 400)
        self.assertEqual(t("/api/course/save", {**curso, "status": "X"})["_status"], 400)
        cid = t("/api/course/save", curso)["course_id"]
        self.assertNotIn(cid, [c["course_id"] for c in al("/api/courses")])                                                # borrador oculto al alumnado
        self.assertIn(cid, [c["course_id"] for c in t("/api/courses")])
        l1 = t("/api/lesson/save", {"course_id": cid, "title": "Primera", "bullets": ["a", "b"], "example": "ej", "takeaway": "rec"})["lesson_id"]
        l2 = t("/api/lesson/save", {"course_id": cid, "title": "Segunda", "bullets": [], "example": "", "takeaway": ""})["lesson_id"]
        self.assertEqual(t("/api/lesson/save", {"course_id": cid, "title": "x", "bullets": []})["_status"], 400)
        self.assertEqual(t("/api/lesson/save", {"course_id": cid, "title": "Tercera", "bullets": ["x"] * 9})["_status"], 400)
        self.assertEqual(t("/api/lesson/save", {"course_id": 999, "title": "Tercera", "bullets": []})["_status"], 404)
        self.assertEqual(t("/api/lesson/save", {"course_id": 1, "lesson_id": l1, "title": "Ajena", "bullets": []})["_status"], 404)   # no se edita en otro curso
        t("/api/lesson/move", {"lesson_id": l2, "dir": -1}); orden = [x["title"] for x in next(c for c in t("/api/courses") if c["course_id"] == cid)["lessons"]]
        self.assertEqual(orden, ["Segunda", "Primera"]); self.assertEqual(t("/api/lesson/move", {"lesson_id": l2, "dir": 5})["_status"], 400)
        q = {"course_id": cid, "prompt": "¿Pregunta de prueba?", "options": ["Sí", "No", "Quizá"], "answer": 1, "explanation": "porque sí"}
        qid = t("/api/question/save", q)["question_id"]
        self.assertEqual(t("/api/question/save", {**q, "answer": 3})["_status"], 400); self.assertEqual(t("/api/question/save", {**q, "options": ["solo una"]})["_status"], 400)
        self.assertEqual(al("/api/lesson/complete", {"key": f"L{l1}"})["_status"], 400)                                    # curso en borrador: no se puede estudiar
        self.assertEqual(al("/api/quiz/submit", {"course": f"c{cid}", "answers": [1]})["_status"], 400)
        t("/api/course/save", {**curso, "course_id": cid, "status": "PUBLISHED"}); self.assertIn(cid, [c["course_id"] for c in al("/api/courses")])
        self.assertEqual(al("/api/lesson/complete", {"key": f"L{l1}"})["pts"], 10)
        r = al("/api/quiz/submit", {"course": f"c{cid}", "answers": [1]}); self.assertEqual((r["result"]["score"], r["result"]["gain"]), (1, 5))
        ov = t("/api/teacher/overview"); esperado = round(100 * 1 / (len(ov["students"]) * 2))        # 1 finalización de (alumnado x 2 lecciones)
        self.assertTrue(any(c["course"] == f"c{cid}" and c["pct"] == esperado for c in ov["courses"]))
        t("/api/lesson/delete", {"lesson_id": l1}); self.assertNotIn(f"L{l1}", al("/api/state")["done"])                   # borra su finalización
        self.assertEqual(t("/api/lesson/delete", {"lesson_id": l1})["_status"], 404)
        t("/api/question/delete", {"question_id": qid}); self.assertEqual(al("/api/quiz/submit", {"course": f"c{cid}", "answers": [1]})["_status"], 400)
        # borrar un curso con texto de unidad retira sus fragmentos del tutor
        antes = len(self.cli()("/api/search?q=SCORM")); self.assertGreater(antes, 0)
        t("/api/course/delete", {"course_id": cid}); self.assertNotIn(cid, [c["course_id"] for c in t("/api/courses")]); self.assertEqual(t("/api/course/delete", {"course_id": cid})["_status"], 404)
        ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"}); acts = {x["action"] for x in ad("/api/admin/stats")["audit"]}
        self.assertTrue({"COURSE_SAVE", "LESSON_SAVE", "QUESTION_SAVE", "COURSE_DELETE", "LESSON_MOVE"} <= acts)
    def test_migration_from_v09(self):
        # una base creada antes del gestor (progreso 'c1:0', sin tablas de lecciones) se migra sin perder nada
        code = ("import os,sys,sqlite3,json;sys.path.insert(0,r'%s');import nexora_server as ns;ns.init_db(True);c=ns.conn();"
                "c.execute('drop table nx_lessons');c.execute('drop table nx_quiz_questions');c.execute('alter table nx_courses drop column color');c.execute('alter table nx_courses drop column status');c.execute('alter table nx_courses drop column sort_order');"
                "c.execute(\"insert into nx_users(username,full_name) values ('viejo','Viejo')\");c.execute(\"insert into nx_lesson_completions(user_id,lesson_key) values (1,'c2:1')\");c.commit();c.close();"
                "ns.init_db();c=ns.conn();print(c.execute('select count(*) from nx_lessons').fetchone()[0],c.execute('select count(*) from nx_quiz_questions').fetchone()[0],[r[0] for r in c.execute('select lesson_key from nx_lesson_completions')],c.execute('select status,color from nx_courses where course_id=1').fetchone()[:])") % os.path.join(os.path.dirname(__file__), "..", "server")
        env = {**os.environ, "NEXORA_DB": os.path.join(tempfile.mkdtemp(), "m.db"), "NEXORA_QUIET": "1"}
        out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=env); self.assertEqual(out.stderr.strip().split("\n")[-1] if out.stderr.strip() else "", "", out.stderr)
        self.assertEqual(out.stdout.strip(), "14 12 ['L5'] ('PUBLISHED', '#171233')")     # 14 lecciones, 12 preguntas; c2:1 -> segunda lección del curso 2 (id 5)
    def test_borrador_oculta_al_tutor(self):
        t, al = self.cli(), self.cli(); t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"})
        al("/api/auth/register", {"username": "alu_bor", "password": "clave-larga-13", "full_name": "Alu Bor"})
        cur = next(c for c in t("/api/courses") if c["course_id"] == 4)
        datos = {"course_id": 4, "title": cur["title"], "description": cur["desc"], "emoji": cur["emoji"], "color": cur["color"]}
        antes = [h for h in al("/api/search?q=Kirkpatrick") if h["ref"].startswith("Unidad 4")]; self.assertTrue(antes)       # el tutor conoce la unidad 4
        t("/api/course/save", {**datos, "status": "DRAFT"})
        try:
            self.assertEqual([h for h in al("/api/search?q=Kirkpatrick") if h["ref"].startswith("Unidad 4")], [])          # en borrador, el tutor no la cita
            r = al("/api/chat", {"question": "¿Qué es el modelo Kirkpatrick?"}); self.assertFalse(any(x.startswith("Unidad 4") for x in r["sources"]))
        finally: t("/api/course/save", {**datos, "status": "PUBLISHED"})
        self.assertTrue([h for h in al("/api/search?q=Kirkpatrick") if h["ref"].startswith("Unidad 4")])                    # al publicar vuelve
    def test_import_export(self):
        t, al = self.cli(), self.cli(); t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"}); al("/api/auth/register", {"username": "alu_ie", "password": "clave-larga-14", "full_name": "Alu Ie"})
        self.assertEqual(al("/api/course/export?id=1")["_status"], 403); self.assertEqual(self.cli()("/api/course/export?id=1")["_status"], 401)
        self.assertEqual(al("/api/course/import", {"data": {}})["_status"], 403)
        self.assertEqual(t("/api/course/export?id=999")["_status"], 404); self.assertEqual(t("/api/course/export?id=x")["_status"], 400)
        ex = t("/api/course/export?id=1"); self.assertEqual((ex["nexora_course"], len(ex["lessons"]), len(ex["questions"])), (1, 3, 3))
        antes = len(t("/api/courses")); r = t("/api/course/import", {"data": ex}); self.assertEqual((r["lessons"], r["questions"]), (3, 3))
        nuevo = next(c for c in t("/api/courses") if c["course_id"] == r["course_id"])
        self.assertEqual((nuevo["status"], nuevo["title"], [l["title"] for l in nuevo["lessons"]]), ("DRAFT", ex["title"], [l["title"] for l in ex["lessons"]]))   # siempre borrador y ordenado
        self.assertEqual(len(t("/api/courses")), antes + 1); self.assertEqual(len(al("/api/courses")), antes)                                                # el alumnado no lo ve
        self.assertEqual(t("/api/course/export?id=%d" % r["course_id"])["questions"], ex["questions"])                                                      # ida y vuelta idéntica
        malos = [({"title": "x"}, "nexora_course"), ({**ex, "title": "ab"}, "Título"), ({**ex, "color": "rojo"}, "Color"), ({**ex, "lessons": [{**ex["lessons"][0], "title": "a"}]}, "Lección 1"),
                 ({**ex, "questions": [{**ex["questions"][0], "answer": 9}]}, "Pregunta 1"), ({**ex, "questions": [{**ex["questions"][0], "options": ["una"]}]}, "Pregunta 1"),
                 ({**ex, "lessons": [ex["lessons"][0]] * 51}, "Demasiadas"), ({**ex, "lessons": ["texto"]}, "Lección 1")]
        total = len(t("/api/courses"))
        for body, msg in malos:
            r2 = t("/api/course/import", {"data": body}); self.assertEqual(r2["_status"], 400); self.assertIn(msg, r2["error"])
        self.assertEqual(len(t("/api/courses")), total)                                             # una importación inválida no deja nada a medias
        t("/api/course/delete", {"course_id": r["course_id"]})
    def test_temario_editable(self):
        t, al = self.cli(), self.cli(); t("/api/auth/login", {"username": "profe", "password": "profe-pass-1"}); al("/api/auth/register", {"username": "alu_tem", "password": "clave-larga-15", "full_name": "Alu Tem"})
        pub = self.cli()("/api/units"); self.assertEqual([len(pub[k]) for k in ("c1", "c2", "c3", "c4")], [23, 19, 16, 16]); self.assertTrue(all(s["md"] and s["id"] for s in pub["c1"]))
        self.assertEqual(al("/api/section/save", {"course_id": 1, "title": "Nueva", "content": "x" * 20})["_status"], 403); self.assertEqual(self.cli()("/api/section/delete", {"section_id": 1})["_status"], 401)
        cid = t("/api/course/save", {"title": "Curso con temario", "description": "", "emoji": "📘", "color": "#0F766E", "status": "DRAFT"})["course_id"]
        self.assertNotIn(f"c{cid}", al("/api/units")); self.assertEqual(t("/api/units")[f"c{cid}"], [])                   # el borrador solo lo ven docentes
        for body in ({"title": "ab", "content": "x" * 20}, {"title": "Título", "content": "corto"}, {"title": "Título", "content": "x" * 100_001}):
            self.assertEqual(t("/api/section/save", {"course_id": cid, **body})["_status"], 400)
        self.assertEqual(t("/api/section/save", {"course_id": 999, "title": "Título", "content": "x" * 20})["_status"], 404)
        s1 = t("/api/section/save", {"course_id": cid, "title": "Primera sección", "content": "La palabra zxqwunico aparece solo aquí.\n\n- una viñeta\n\n" + "Relleno. " * 30})["section_id"]
        s2 = t("/api/section/save", {"course_id": cid, "title": "Segunda sección", "content": "Contenido de la segunda sección, suficientemente largo."})["section_id"]
        self.assertEqual([s["title"] for s in t("/api/units")[f"c{cid}"]], ["Primera sección", "Segunda sección"])
        self.assertEqual(t("/api/section/save", {"course_id": 1, "section_id": s1, "title": "Ajena", "content": "x" * 20})["_status"], 404)      # no se edita en otro curso
        self.assertEqual(al("/api/section/read", {"key": f"S{s1}"})["_status"], 400)                                                                # borrador: no se lee
        self.assertEqual(al("/api/section/read", {"key": "1:2"})["_status"], 400)                                                                   # clave antigua ya no vale
        self.assertEqual([h for h in al("/api/search?q=zxqwunico")], [])                                                                            # borrador: el tutor no lo cita
        curso = {"title": "Curso con temario", "description": "", "emoji": "📘", "color": "#0F766E"}
        t("/api/course/save", {**curso, "course_id": cid, "status": "PUBLISHED"})
        hit = al("/api/search?q=zxqwunico"); self.assertTrue(hit and hit[0]["ref"] == f"Unidad {cid} · Primera sección")                          # entra en el índice del tutor
        r = al("/api/section/read", {"key": f"S{s1}"}); self.assertGreaterEqual(r["pts"], 2); self.assertIn(f"S{s1}", r["read"])
        t("/api/section/save", {"course_id": cid, "section_id": s1, "title": "Primera (editada)", "content": "Ahora dice qwertyuniq y ya no la otra palabra.\n\n" + "Relleno. " * 30})
        self.assertEqual(al("/api/search?q=zxqwunico"), []); self.assertEqual(al("/api/search?q=qwertyuniq")[0]["ref"], f"Unidad {cid} · Primera (editada)")   # reindexado al editar
        t("/api/section/move", {"section_id": s2, "dir": -1}); self.assertEqual([s["title"] for s in t("/api/units")[f"c{cid}"]], ["Segunda sección", "Primera (editada)"])
        self.assertEqual(t("/api/section/move", {"section_id": s2, "dir": 3})["_status"], 400)
        t("/api/section/delete", {"section_id": s1}); self.assertEqual(al("/api/search?q=qwertyuniq"), []); self.assertNotIn(f"S{s1}", al("/api/state")["read"])
        self.assertEqual(t("/api/section/delete", {"section_id": s1})["_status"], 404)
        t("/api/course/delete", {"course_id": cid}); self.assertNotIn(f"c{cid}", t("/api/units"))
        ad = self.cli(); ad("/api/auth/login", {"username": "admin", "password": "admin-pass-1"}); self.assertTrue({"SECTION_SAVE", "SECTION_MOVE", "SECTION_DELETE"} <= {x["action"] for x in ad("/api/admin/stats")["audit"]})
    def test_migration_temario(self):
        # una base v0.13 (fragmentos sin section_id y lecturas 'unidad:posición') se migra sin perder nada
        code = ("import os,sys;sys.path.insert(0,r'%s');import nexora_server as ns;ns.init_db(True);c=ns.conn();"
                "c.execute('alter table nx_knowledge_chunks drop column section_id');c.execute(\"insert into nx_users(username,full_name) values ('viejo','Viejo')\");"
                "c.execute(\"insert into nx_section_reads(user_id,section_key) values (1,'2:3')\");c.execute(\"insert into nx_section_reads(user_id,section_key) values (1,'9:9')\");c.commit();c.close();"
                "ns.init_db();c=ns.conn();sid=c.execute('select section_id from nx_unit_sections where course_id=2 and sort_order=4').fetchone()[0];"
                "print(c.execute(\"select count(*) from nx_knowledge_chunks where source_type='UNIT' and section_id is null\").fetchone()[0],"
                "c.execute(\"select count(*) from nx_knowledge_chunks where source_type='UNIT' and section_id=?\",(sid,)).fetchone()[0]>0,"
                "sorted(r[0] for r in c.execute('select section_key from nx_section_reads')),sid)") % os.path.join(os.path.dirname(__file__), "..", "server")
        env = {**os.environ, "NEXORA_DB": os.path.join(tempfile.mkdtemp(), "m2.db"), "NEXORA_QUIET": "1"}
        out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, env=env); self.assertEqual(out.stderr.strip(), "", out.stderr)
        sin, enlazado, claves, sid = out.stdout.split(None, 3)[0], out.stdout.split()[1], out.stdout.strip().split(" ", 2)[2], None
        self.assertEqual((sin, enlazado), ("0", "True"))                                   # todos los fragmentos de unidad quedan enlazados a su sección
        self.assertTrue(claves.startswith("['9:9', 'S") and claves.split(", ")[1].startswith("'S"), claves)   # '2:3' -> 'S<id>'; la clave huérfana '9:9' se conserva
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
