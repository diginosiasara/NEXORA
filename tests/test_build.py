"""Pruebas de la construcción del frontend: python tests/test_build.py"""
import json, pathlib, re, shutil, subprocess, sys, unittest
ROOT = pathlib.Path(__file__).resolve().parents[1]; sys.path.insert(0, str(ROOT / "frontend"))
import build
class T(unittest.TestCase):
    def test_generado_al_dia(self):
        for p, h in build.outputs().items(): self.assertEqual(p.read_text(encoding="utf-8"), h, f"{p.name} desactualizado: ejecuta python frontend/build.py")
    def test_sin_marcadores_pendientes(self):
        for p, h in build.outputs("https://example.test/campus").items():
            for m in ("__CSS__", "__JS__", "__DATA__", "__ICON__", "__CAMPUS__", "__VERSION__"): self.assertNotIn(m, h, f"{p.name} contiene {m}")
    def test_modulos_numerados_y_consecutivos(self):
        for kind in ("css", "js"):
            nombres = [p.name for p in sorted((build.SRC / kind).glob(f"*.{kind}"))]; nums = [int(re.match(r"(\d\d)-", n).group(1)) for n in nombres]
            self.assertEqual(nums, list(range(nums[0], nums[0] + len(nums))), f"{kind}: la numeración debe ser consecutiva")
    @unittest.skipUnless(shutil.which("node"), "requiere Node.js")
    def test_cada_modulo_js_es_sintacticamente_completo(self):
        for p in sorted((build.SRC / "js").glob("*.js")):       # los cortes deben caer entre sentencias, no a mitad de una
            r = subprocess.run(["node", "--check", str(p)], capture_output=True, text=True); self.assertEqual(r.returncode, 0, f"{p.name}: {r.stderr[:300]}")
    @unittest.skipUnless(shutil.which("node"), "requiere Node.js")
    def test_campus_completo_es_valido(self):
        js = build.campus().split("<script>")[1].split("</script>")[0]
        r = subprocess.run(["node", "--check", "-"], input=js, capture_output=True, text=True); self.assertEqual(r.returncode, 0, r.stderr[:300])
    def test_datos_coinciden_con_el_servidor(self):
        campus = json.loads((build.SRC / "data" / "campus-data.json").read_text(encoding="utf-8")); srv = ROOT / "server" / "data"
        sdata = json.loads((srv / "data.json").read_text(encoding="utf-8")); units = json.loads((srv / "units.json").read_text(encoding="utf-8"))
        self.assertEqual(campus["wikiTerms"], sdata["wikiTerms"]); self.assertEqual(campus["courses"], sdata["courses"]); self.assertEqual(campus["units"], units)
    def test_portada_publicada_sin_enlaces_a_documentacion(self):
        self.assertNotIn('href="doc/', build.landing("https://example.test/c", docs=False)); self.assertIn('href="doc/', build.landing("frontend/nexora.html"))
    def test_version_de_la_portada(self):
        self.assertIn(build.version(), build.landing("x")); self.assertRegex(build.version(), r"^\d+\.\d+\.\d+$")
if __name__ == "__main__": unittest.main(verbosity=1)
