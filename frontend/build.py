#!/usr/bin/env python3
"""Construye el campus (frontend/nexora.html) y la portada (index.html) a partir de frontend/src/.
Solo biblioteca estándar. Uso:
  python frontend/build.py                  genera frontend/nexora.html e index.html
  python frontend/build.py --check          no escribe; sale con error si los archivos generados no coinciden con el código fuente
  python frontend/build.py --dist URL       además escribe dist/landing-publicada.html con los enlaces al campus apuntando a URL"""
import base64, json, pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parents[1]; SRC = ROOT / "frontend" / "src"
def read(p): return p.read_text(encoding="utf-8")
def icon(): return base64.b64encode((SRC / "assets" / "icon-96.png").read_bytes()).decode()
def version(): return read(ROOT / "VERSION").strip()
def campus():
    css = "\n".join(read(p) for p in sorted((SRC / "css").glob("*.css")))        # el orden de los archivos es el orden de la cascada
    js = "".join(read(p) for p in sorted((SRC / "js").glob("*.js")))              # el orden de los archivos es el orden de ejecución
    data = json.dumps(json.loads(read(SRC / "data" / "campus-data.json")), ensure_ascii=False)
    html = read(SRC / "campus.template.html").replace("__CSS__", css).replace("__JS__", js)
    return html.replace("__DATA__", data).replace("__ICON__", icon())
def landing(campus_url, docs=True):
    h = read(SRC / "landing.template.html").replace("__ICON__", icon()).replace("__CAMPUS__", campus_url).replace("__VERSION__", version())
    return re.sub(r"<!--DOCS-->.*?<!--/DOCS-->", "", h, flags=re.S) if not docs else h.replace("<!--DOCS-->", "").replace("<!--/DOCS-->", "")
def outputs(dist_url=None):
    out = {ROOT / "frontend" / "nexora.html": campus(), ROOT / "index.html": landing("frontend/nexora.html")}
    if dist_url: out[ROOT / "dist" / "landing-publicada.html"] = landing(dist_url, docs=False)
    return out
if __name__ == "__main__":
    a = sys.argv[1:]; dist = a[a.index("--dist") + 1] if "--dist" in a else None
    out = outputs(dist)
    if "--check" in a:
        bad = [str(p.relative_to(ROOT)) for p, h in out.items() if not p.exists() or read(p) != h]
        if bad: sys.exit("Desactualizado respecto a frontend/src/ (ejecuta python frontend/build.py): " + ", ".join(bad))
        print("OK: los archivos generados coinciden con el código fuente"); sys.exit(0)
    for p, h in out.items(): p.parent.mkdir(exist_ok=True); p.write_text(h, encoding="utf-8"); print("escrito", p.relative_to(ROOT), f"({len(h) // 1024} KB)")
