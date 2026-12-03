#!/usr/bin/env python3
"""NEXORA · Lanzador. Uso: python launcher.py [--port 8080] [--reset] [--no-browser] [--ollama URL]"""
import argparse, os, socket, sys, threading, time, webbrowser
if sys.version_info < (3, 9): sys.exit("NEXORA necesita Python 3.9 o superior.")
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "server"))
ap = argparse.ArgumentParser(); ap.add_argument("--port", type=int, default=8080); ap.add_argument("--reset", action="store_true")
ap.add_argument("--no-browser", action="store_true"); ap.add_argument("--ollama"); ap.add_argument("--quiet", action="store_true"); ap.add_argument("--demo", action="store_true", help="crea usuarios de prueba docente y alumno"); ap.add_argument("--reset-admin", action="store_true", help="restablece el usuario admin a la contraseña predeterminada (Admin*123)")
a = ap.parse_args()
if a.ollama: os.environ["OLLAMA_URL"] = a.ollama
if a.quiet: os.environ["NEXORA_QUIET"] = "1"
import nexora_server as ns
def free(p):
    for q in range(p, p + 30):
        with socket.socket() as s:
            if s.connect_ex(("127.0.0.1", q)) != 0: return q
    sys.exit("No hay puertos libres.")
if not os.path.isfile(ns.FRONT): sys.exit("Falta frontend/nexora.html")
new = ns.init_db(a.reset)
c = ns.conn(); apw = ns.bootstrap_admin(c)
if a.reset_admin:
    try: apw = ns.reset_admin(c)
    except ValueError as e: sys.exit(f"No se pudo restablecer el administrador: {e}")
demo = []
if a.demo:
    for u, n, r in [("docente", "Docente Demo", "DOCENTE"), ("alumno", "Alumno Demo", "ALUMNO")]:
        try: ns.create_user(c, u, "nexora-demo", n, "", r); demo.append(u)
        except ValueError: pass
    c.commit()
c.close(); port = free(a.port); url = f"http://127.0.0.1:{port}"
print("\n  ╭───────────────────────────────────────────╮\n  │  NEXORA · Intelligent Learning Ecosystem  │\n  │  Simulador de servidor (Oracle/APEX/ORDS) │\n  ╰───────────────────────────────────────────╯")
print(f"  Base de datos : {ns.DB} ({'creada y cargada' if new else 'existente'})")
m = ns.ollama_model(); print(f"  Motor IA      : {'Ollama · ' + m if m else 'extractivo (Ollama no detectado en ' + ns.OLLAMA + ')'}")
if apw: print(f"  ADMIN         : usuario 'admin' · contraseña {apw}" + ("   (predeterminada: cámbiala al entrar)" if apw == ns.DEFAULT_ADMIN_PW else ""))
if demo: print(f"  Usuarios demo : {', '.join(demo)} · contraseña nexora-demo (solo para pruebas locales)")
print(f"  Presentación  : {url}\n  Campus        : {url}/campus\n  Consola admin : {url}/admin\n  Detener       : Ctrl+C\n")
srv = ns.make_server(port)
if not a.no_browser: threading.Timer(1.0, lambda: webbrowser.open(url)).start()
try: srv.serve_forever()
except KeyboardInterrupt: print("\n  Servidor detenido."); srv.server_close()
