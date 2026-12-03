"""Trocea los PDF SSCE0145 en fragmentos para RAG y (opcional) genera embeddings con Ollama.
Uso (desde cualquier carpeta): python ai/rag/ingest_pdfs.py [salida.jsonl] [--embed]   (requiere pdftotext)
"""
import json, sys, re, subprocess, pathlib, urllib.request
ROOT = pathlib.Path(__file__).resolve().parents[2]      # raíz del repositorio, da igual desde dónde se ejecute
PDFS = sorted((ROOT / "content" / "courses").glob("Unidad0*.pdf"))
ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
OUT = pathlib.Path(ARGS[0]) if ARGS else ROOT / "content" / "pdf-chunks" / "chunks.jsonl"
if not PDFS: sys.exit(f"No se encuentran los PDF en {ROOT / 'content' / 'courses'}")
def chunks(text, size=900, overlap=150):
    text = re.sub(r"\s+", " ", text)
    i = 0
    while i < len(text):
        yield text[i:i+size]; i += size - overlap
def embed(t):
    req = urllib.request.Request("http://localhost:11434/api/embeddings",
        json.dumps({"model":"nomic-embed-text","prompt":t}).encode(), {"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(req))["embedding"]
OUT.parent.mkdir(parents=True, exist_ok=True)
out = open(OUT, "w", encoding="utf-8")
for pdf in PDFS:
    txt = subprocess.run(["pdftotext", str(pdf), "-"], capture_output=True, text=True).stdout
    for n, c in enumerate(chunks(txt)):
        rec = {"unit": pdf.stem, "n": n, "text": c}
        if "--embed" in sys.argv: rec["embedding"] = embed(c)
        out.write(json.dumps(rec, ensure_ascii=False) + "\n")
