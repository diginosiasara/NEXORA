"""Trocea los PDF SSCE0145 en fragmentos para RAG y (opcional) genera embeddings con Ollama.
Uso: python ingest_pdfs.py ../../content/pdf-chunks/chunks.jsonl [--embed]
"""
import json, sys, re, subprocess, pathlib, urllib.request
PDFS = sorted(pathlib.Path("pdfs").glob("Unidad0*.pdf"))
def chunks(text, size=900, overlap=150):
    text = re.sub(r"\s+", " ", text)
    i = 0
    while i < len(text):
        yield text[i:i+size]; i += size - overlap
def embed(t):
    req = urllib.request.Request("http://localhost:11434/api/embeddings",
        json.dumps({"model":"nomic-embed-text","prompt":t}).encode(), {"Content-Type":"application/json"})
    return json.load(urllib.request.urlopen(req))["embedding"]
out = open(sys.argv[1], "w", encoding="utf-8")
for pdf in PDFS:
    txt = subprocess.run(["pdftotext", str(pdf), "-"], capture_output=True, text=True).stdout
    for n, c in enumerate(chunks(txt)):
        rec = {"unit": pdf.stem, "n": n, "text": c}
        if "--embed" in sys.argv: rec["embedding"] = embed(c)
        out.write(json.dumps(rec, ensure_ascii=False) + "\n")
