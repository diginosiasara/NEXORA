#!/usr/bin/env python3
"""Pruebas de interfaz: levanta un servidor temporal (SQLite, sin Ollama) y ejecuta cada guion con Node + jsdom.
Requisitos: Node.js y, una vez, `npm install` dentro de tests/ui.   Uso: python tests/ui/run_ui.py [filtro]
Es un DOM simulado: no sustituye a una prueba en un navegador real."""
import os, pathlib, shutil, subprocess, sys, tempfile, threading
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "server")); sys.path.insert(0, str(ROOT / "frontend"))
if not shutil.which("node"): sys.exit("Falta Node.js")
if not (HERE / "node_modules" / "jsdom").exists(): sys.exit("Falta jsdom: ejecuta `npm install` en tests/ui")
import build
subprocess.run([sys.executable, str(ROOT / "frontend" / "build.py"), "--dist", "https://example.test/campus"], check=True, capture_output=True)
PROFE = lambda ns, c: ns.create_user(c, "profe", "profe-pass-1", "Profe", "", "DOCENTE")
SETUP = {"01_acceso_alumno": (PROFE, False), "02_sin_servidor_y_docente": (lambda ns, c: (PROFE(ns, c), ns.create_user(c, "est1", "clave-larga-9", "Est Uno", "", "ALUMNO")), False),
         "03_wiki_editor": (PROFE, False), "04_contrasenas": (lambda ns, c: ns.bootstrap_admin(c), True), "05_cuestionario_servidor": (None, False),
         "06_gestor_cursos": (PROFE, False), "07_importar_cursos": (PROFE, False), "12_temario_editable": (PROFE, False)}
filtro = sys.argv[1] if len(sys.argv) > 1 else ""; fallos = 0
for js in sorted(HERE.glob("*.js")):
    if filtro not in js.stem: continue
    if js.stem in SETUP:
        d = tempfile.mkdtemp(); os.environ.update(NEXORA_DB=d + "/t.db", NEXORA_QUIET="1", OLLAMA_URL="http://127.0.0.1:9", NEXORA_OUTBOX=d + "/ob")
        import importlib, nexora_server as ns; importlib.reload(ns); ns.init_db(True); c = ns.conn()
        if SETUP[js.stem][0]: SETUP[js.stem][0](ns, c)
        c.commit(); c.close(); srv = ns.make_server(0); threading.Thread(target=srv.serve_forever, daemon=True).start()
        args = [f"http://127.0.0.1:{srv.server_address[1]}"] + ([d + "/ob"] if SETUP[js.stem][1] else [])
    else: srv, args = None, []
    r = subprocess.run(["node", str(js)] + args, capture_output=True, text=True, timeout=180)
    if srv: srv.shutdown()
    ok, bad = r.stdout.count("OK  "), [l for l in r.stdout.splitlines() if l.startswith(("FALLO", "ERROR", "JSDOM-ERR"))]
    print(f"{'✔' if not bad and r.returncode == 0 else '✘'} {js.stem}: {ok} comprobaciones" + ("" if not bad else " · " + " | ".join(bad)))
    fallos += bool(bad or r.returncode)
sys.exit(1 if fallos else 0)
