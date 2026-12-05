#!/usr/bin/env python3
"""NEXORA · Simulador de servidor.
Equivale funcionalmente a Oracle APEX + ORDS + Oracle DB, con SQLite y sólo la librería estándar de Python:
modelo nx_* , libro de puntos inmutable, intentos trazables, auditoría, RAG (FTS5) y Ollama opcional."""
import hashlib, hmac, json, os, re, secrets, sqlite3, threading, time, urllib.request, urllib.error, mimetypes
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs, unquote

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DB = os.environ.get("NEXORA_DB", os.path.join(HERE, "nexora.db"))
FRONT = os.path.join(ROOT, "frontend", "nexora.html")
LANDING = os.path.join(ROOT, "index.html")
OLLAMA = os.environ.get("OLLAMA_URL", "http://localhost:11434")
LOCK = threading.Lock()
SESSION_SECS = 7 * 24 * 3600
FAILS = {}
with open(os.path.join(HERE, 'data', 'data.json'), encoding='utf-8') as _f: _COURSES = json.load(_f)['courses']

SCHEMA = """
create table nx_users(user_id integer primary key, username text unique, full_name text, email text, pw_hash text, is_active integer default 1, must_change integer default 0, created_at text default current_timestamp);
create table nx_roles(role_code text primary key);
create table nx_user_roles(user_id integer, role_code text, primary key(user_id, role_code));
create table nx_sessions(token_hash text primary key, user_id integer, expires_at integer);
create table nx_password_resets(token_hash text primary key, user_id integer, expires_at integer, created_by text);
create table nx_courses(course_id integer primary key, code text unique, title text, description text, emoji text, color text, status text default 'PUBLISHED', sort_order integer default 0);
create table nx_lessons(lesson_id integer primary key, course_id integer not null, sort_order integer, title text, bullets text, example text, takeaway text);
create table nx_quiz_questions(question_id integer primary key, course_id integer not null, sort_order integer, prompt text, options text, answer integer, explanation text);
create table nx_wiki_articles(article_id integer primary key, category text, term text unique, emoji text, definition text, example text, fun_fact text);
create table nx_unit_sections(section_id integer primary key, course_id integer, sort_order integer, title text, content_md text);
create table nx_knowledge_chunks(chunk_id integer primary key, source_type text, source_ref text, unit_no integer, section_no integer, chunk_text text, section_id integer);
create virtual table nx_chunks_fts using fts5(chunk_text, tokenize='unicode61 remove_diacritics 2');
create table nx_lesson_completions(user_id integer, lesson_key text, completed_at text default current_timestamp, primary key(user_id, lesson_key));
create table nx_section_reads(user_id integer, section_key text, read_at text default current_timestamp, primary key(user_id, section_key));
create table nx_points_ledger(entry_id integer primary key autoincrement, user_id integer, points integer, reason text, ref text, created_at text default current_timestamp);
create table nx_attempts(attempt_id integer primary key autoincrement, user_id integer, title text, score integer, total integer, score_pct real, passed text, created_at text default current_timestamp);
create table nx_learning_events(event_id integer primary key autoincrement, user_id integer, verb text, object_type text, object_id text, result_json text, created_at text default current_timestamp);
create table nx_audit_log(audit_id integer primary key autoincrement, actor text, action text, entity text, detail text, created_at text default current_timestamp);
"""
MIGRATE = ["create table if not exists nx_roles(role_code text primary key)",
 "create table if not exists nx_user_roles(user_id integer, role_code text, primary key(user_id, role_code))",
 "create table if not exists nx_sessions(token_hash text primary key, user_id integer, expires_at integer)",
 "create table if not exists nx_password_resets(token_hash text primary key, user_id integer, expires_at integer, created_by text)",
 "create table if not exists nx_lessons(lesson_id integer primary key, course_id integer not null, sort_order integer, title text, bullets text, example text, takeaway text)",
 "create table if not exists nx_quiz_questions(question_id integer primary key, course_id integer not null, sort_order integer, prompt text, options text, answer integer, explanation text)"]
RESET_TABLES = ["nx_lesson_completions", "nx_section_reads", "nx_points_ledger", "nx_attempts", "nx_learning_events", "nx_audit_log"]

def conn():
    c = sqlite3.connect(DB, check_same_thread=False); c.row_factory = sqlite3.Row; return c

def init_db(reset=False):
    if reset and os.path.exists(DB): os.remove(DB)
    if os.path.exists(DB):
        c = conn()
        for q in MIGRATE: c.execute(q)
        cols = [r[1] for r in c.execute("pragma table_info(nx_users)")]
        for col, ddl in [("email", "text"), ("pw_hash", "text"), ("is_active", "integer default 1"), ("must_change", "integer default 0"), ("created_at", "text")]:
            if col not in cols: c.execute(f"alter table nx_users add column {col} {ddl}")
        for r in ("ALUMNO", "DOCENTE", "TUTOR", "ADMIN"): c.execute("insert or ignore into nx_roles values (?)", (r,))
        ccols = [r[1] for r in c.execute("pragma table_info(nx_courses)")]
        for col, ddl in [("color", "text"), ("status", "text default 'PUBLISHED'"), ("sort_order", "integer default 0")]:
            if col not in ccols: c.execute(f"alter table nx_courses add column {col} {ddl}")
        if not c.execute("select 1 from nx_lessons").fetchone(): seed_curriculum(c, _COURSES); migrate_keys(c)   # bases creadas antes del gestor de cursos
        migrate_sections(c)                                                                                        # bases anteriores al editor de temario
        c.commit(); c.close(); return False
    c = conn(); c.executescript(SCHEMA)
    data = json.load(open(os.path.join(HERE, "data", "data.json"), encoding="utf-8"))
    units = json.load(open(os.path.join(HERE, "data", "units.json"), encoding="utf-8"))
    for r in ('ALUMNO', 'DOCENTE', 'TUTOR', 'ADMIN'): c.execute('insert into nx_roles values (?)', (r,))
    for i, co in enumerate(data["courses"], 1):
        c.execute("insert into nx_courses(course_id,code,title,description,emoji) values (?,?,?,?,?)", (i, f"U0{i}", co["title"], co["desc"], co["emoji"]))
    seed_curriculum(c, data["courses"])
    for t in data["wikiTerms"]:
        c.execute("insert into nx_wiki_articles(category,term,emoji,definition,example,fun_fact) values (?,?,?,?,?,?)", (t["cat"], t["term"], t["emoji"], t["def"], t["example"], t["fact"]))
        c.execute("insert into nx_knowledge_chunks(source_type,source_ref,chunk_text) values ('WIKI',?,?)", (f"Wiki · {t['term']}", f"{t['term']}: {t['def']} {t['example']}"))
    for u, secs in enumerate(units, 1):
        for i, sec in enumerate(secs):
            sid = c.execute("insert into nx_unit_sections(course_id,sort_order,title,content_md) values (?,?,?,?)", (u, i + 1, sec["title"], sec["md"])).lastrowid
            add_section_chunks(c, u, sid, i + 1, sec["title"], sec["md"], fts=False)
    c.execute("insert into nx_chunks_fts(rowid,chunk_text) select chunk_id,chunk_text from nx_knowledge_chunks")
    c.commit(); c.close(); return True

# ---------- lógica de negocio (equivale a los paquetes PL/SQL) ----------
class NotFound(Exception): pass
def chunk_md(md):
    out, buf = [], ""
    for p in md.split("\n\n"):
        buf = (buf + "\n" + p).strip()
        if len(buf) > 1100: out.append(buf); buf = ""
    if len(buf) > 60: out.append(buf)
    return out
def add_section_chunks(c, cid, sid, order, title, md, fts=True):
    """Fragmentos de recuperación (RAG) de una sección; el tutor cita «Unidad N · título»."""
    for txt in chunk_md(md):
        cur = c.execute("insert into nx_knowledge_chunks(source_type,source_ref,unit_no,section_no,section_id,chunk_text) values ('UNIT',?,?,?,?,?)", (f"Unidad {cid} · {title}", cid, order - 1, sid, txt))
        if fts: c.execute("insert into nx_chunks_fts(rowid,chunk_text) values (?,?)", (cur.lastrowid, txt))
def drop_section_chunks(c, sid):
    for (ch,) in c.execute("select chunk_id from nx_knowledge_chunks where section_id=?", (sid,)).fetchall():
        c.execute("delete from nx_chunks_fts where rowid=?", (ch,)); c.execute("delete from nx_knowledge_chunks where chunk_id=?", (ch,))
def sync_chunk_orders(c, cid):
    for sid, order in c.execute("select section_id, sort_order from nx_unit_sections where course_id=?", (cid,)).fetchall():
        c.execute("update nx_knowledge_chunks set section_no=? where section_id=?", (order - 1, sid))
def migrate_sections(c):
    """Bases anteriores: fragmentos enlazados a su sección y lecturas 'u:i' -> 'S<id>' (estable al reordenar o editar)."""
    if "section_id" not in [r[1] for r in c.execute("pragma table_info(nx_knowledge_chunks)")]: c.execute("alter table nx_knowledge_chunks add column section_id integer")
    c.execute("update nx_knowledge_chunks set section_id=(select s.section_id from nx_unit_sections s where s.course_id=nx_knowledge_chunks.unit_no and s.sort_order=nx_knowledge_chunks.section_no+1) where source_type='UNIT' and section_id is null")
    for (k,) in c.execute("select section_key from nx_section_reads where section_key like '%:%'").fetchall():
        m = re.fullmatch(r"(\d+):(\d+)", k); r = c.execute("select section_id from nx_unit_sections where course_id=? and sort_order=?", (int(m[1]), int(m[2]) + 1)).fetchone() if m else None
        if r: c.execute("update or ignore nx_section_reads set section_key=? where section_key=?", ("S%d" % r[0], k))
def units_payload(c, drafts):
    out = {}
    for (cid,) in c.execute("select course_id from nx_courses where (?=1 or status='PUBLISHED') order by sort_order,course_id", (1 if drafts else 0,)).fetchall():
        out[f"c{cid}"] = [{"id": s["section_id"], "title": s["title"], "md": s["content_md"]} for s in c.execute("select * from nx_unit_sections where course_id=? order by sort_order,section_id", (cid,))]
    return out
def seed_curriculum(c, courses):
    for i, co in enumerate(courses, 1):
        c.execute("update nx_courses set color=?, status='PUBLISHED', sort_order=? where course_id=?", (co.get("color"), i, i))
        for j, l in enumerate(co["lessons"], 1):
            c.execute("insert into nx_lessons(course_id,sort_order,title,bullets,example,takeaway) values (?,?,?,?,?,?)", (i, j, l["title"], json.dumps(l["bullets"], ensure_ascii=False), l["example"], l["retro"]))
        for j, q in enumerate(co["quiz"], 1):
            c.execute("insert into nx_quiz_questions(course_id,sort_order,prompt,options,answer,explanation) values (?,?,?,?,?,?)", (i, j, q["q"], json.dumps(q["options"], ensure_ascii=False), q["answer"], q["why"]))
def migrate_keys(c):
    """Progreso antiguo 'c1:0' (curso:posición) -> 'L<id>' (identificador de lección, estable al reordenar)."""
    for (k,) in c.execute("select lesson_key from nx_lesson_completions where lesson_key like 'c%:%'").fetchall():
        m = re.fullmatch(r"c(\d+):(\d+)", k)
        ids = [r[0] for r in c.execute("select lesson_id from nx_lessons where course_id=? order by sort_order,lesson_id", (int(m[1]),))] if m else []
        if m and int(m[2]) < len(ids): c.execute("update or ignore nx_lesson_completions set lesson_key=? where lesson_key=?", ("L%d" % ids[int(m[2])], k))
def courses_payload(c, drafts):
    out = []
    for n, r in enumerate(c.execute("select * from nx_courses where (?=1 or status='PUBLISHED') order by sort_order,course_id", (1 if drafts else 0,)).fetchall(), 1):
        cid = r["course_id"]
        out.append({"id": f"c{cid}", "course_id": cid, "num": f"{n:02d}", "title": r["title"], "desc": r["description"] or "", "emoji": r["emoji"] or "📘", "color": r["color"] or "#7C3AED", "status": r["status"],
            "lessons": [{"id": l["lesson_id"], "title": l["title"], "bullets": json.loads(l["bullets"] or "[]"), "example": l["example"] or "", "retro": l["takeaway"] or ""} for l in c.execute("select * from nx_lessons where course_id=? order by sort_order,lesson_id", (cid,))],
            "quiz": [{"id": q["question_id"], "q": q["prompt"], "options": json.loads(q["options"]), "answer": q["answer"], "why": q["explanation"] or ""} for q in c.execute("select * from nx_quiz_questions where course_id=? order by sort_order,question_id", (cid,))]})
    return out
CMS_PATHS = {"/api/section/save", "/api/section/delete", "/api/section/move", "/api/course/import", "/api/course/save", "/api/course/delete", "/api/lesson/save", "/api/lesson/delete", "/api/lesson/move", "/api/question/save", "/api/question/delete"}
def _s(d, k, lo, hi, nm):
    v = str(d.get(k) or "").strip()
    if not lo <= len(v) <= hi: raise ValueError(f"{nm}: entre {lo} y {hi} caracteres")
    return v
def _list(d, k, lo, hi, maxlen, nm):
    v = d.get(k)
    if not isinstance(v, list) or not lo <= len(v) <= hi: raise ValueError(f"{nm}: entre {lo} y {hi} elementos")
    v = [str(x).strip() for x in v]
    if any(not 1 <= len(x) <= maxlen for x in v): raise ValueError(f"{nm}: cada elemento entre 1 y {maxlen} caracteres")
    return v
def _int(d, k):
    try: return int(d.get(k))
    except (TypeError, ValueError): raise ValueError(f"{k} no válido")
def _course(c, cid):
    r = c.execute("select * from nx_courses where course_id=?", (cid,)).fetchone()
    if not r: raise NotFound("curso no encontrado")
    return r
def _owned(c, table, idcol, rid, cid):
    r = c.execute(f"select course_id from {table} where {idcol}=?", (rid,)).fetchone()
    if not r or (cid is not None and r[0] != cid): raise NotFound("elemento no encontrado")
    return r[0]
def _renumber(c, table, idcol, cid):
    for n, (i,) in enumerate(c.execute(f"select {idcol} from {table} where course_id=? order by sort_order,{idcol}", (cid,)).fetchall(), 1):
        c.execute(f"update {table} set sort_order=? where {idcol}=?", (n, i))
def export_course(c, cid):
    x = next((x for x in courses_payload(c, True) if x["course_id"] == cid), None)
    if not x: raise NotFound("curso no encontrado")
    return {"nexora_course": 1, "title": x["title"], "description": x["desc"], "emoji": x["emoji"], "color": x["color"],
            "lessons": [{"title": l["title"], "bullets": l["bullets"], "example": l["example"], "takeaway": l["retro"]} for l in x["lessons"]],
            "questions": [{"prompt": q["q"], "options": q["options"], "answer": q["answer"], "explanation": q["why"]} for q in x["quiz"]]}
def import_course(c, d, who):
    """Crea un curso NUEVO en borrador desde un archivo exportado. Se valida todo antes de escribir nada."""
    if not isinstance(d, dict) or d.get("nexora_course") != 1: raise ValueError("Archivo no válido: no es un curso de NEXORA (falta nexora_course: 1)")
    color = str(d.get("color") or "#7C3AED")
    if not re.fullmatch(r"#[0-9A-Fa-f]{6}", color): raise ValueError("Color no válido")
    head = (_s(d, "title", 3, 120, "Título"), _s(d, "description", 0, 500, "Descripción"), _s(d, "emoji", 0, 8, "Emoji") or "📘")
    ls, qs = d.get("lessons") or [], d.get("questions") or []
    if not isinstance(ls, list) or not isinstance(qs, list) or len(ls) > 50 or len(qs) > 100: raise ValueError("Demasiadas lecciones (máximo 50) o preguntas (máximo 100)")
    L, Q = [], []
    for i, l in enumerate(ls, 1):
        try:
            if not isinstance(l, dict): raise ValueError("formato no válido")
            L.append((_s(l, "title", 3, 200, "Título"), json.dumps(_list(l, "bullets", 0, 8, 300, "Puntos clave"), ensure_ascii=False), _s(l, "example", 0, 1000, "Ejemplo"), _s(l, "takeaway", 0, 500, "Recuerda")))
        except ValueError as e: raise ValueError(f"Lección {i}: {e}")
    for i, q in enumerate(qs, 1):
        try:
            if not isinstance(q, dict): raise ValueError("formato no válido")
            opts = _list(q, "options", 2, 4, 300, "Opciones"); ans = _int(q, "answer")
            if not 0 <= ans < len(opts): raise ValueError("la opción correcta no existe")
            Q.append((_s(q, "prompt", 5, 500, "Pregunta"), json.dumps(opts, ensure_ascii=False), ans, _s(q, "explanation", 0, 500, "Explicación")))
        except ValueError as e: raise ValueError(f"Pregunta {i}: {e}")
    cid = c.execute("insert into nx_courses(code,title,description,emoji,color,status,sort_order) values (?,?,?,?,?,'DRAFT',(select coalesce(max(sort_order),0)+1 from nx_courses))", ("X" + secrets.token_hex(3), *head, color)).lastrowid
    for n, l in enumerate(L, 1): c.execute("insert into nx_lessons(course_id,sort_order,title,bullets,example,takeaway) values (?,?,?,?,?,?)", (cid, n, *l))
    for n, q in enumerate(Q, 1): c.execute("insert into nx_quiz_questions(course_id,sort_order,prompt,options,answer,explanation) values (?,?,?,?,?,?)", (cid, n, *q))
    audit(c, "COURSE_IMPORT", "curso", f"{cid} {head[0][:60]} ({len(L)} lecciones, {len(Q)} preguntas)", who)
    return {"course_id": int(cid), "lessons": len(L), "questions": len(Q)}
def cms(c, p, d, who):
    """Gestor de cursos: solo DOCENTE y ADMIN (lo comprueba el manejador)."""
    if p == "/api/course/import": return import_course(c, d.get("data"), who)
    if p == "/api/section/save":
        cid = _int(d, "course_id"); _course(c, cid); title, md = _s(d, "title", 3, 300, "Título"), _s(d, "content", 10, 100_000, "Contenido"); sid = d.get("section_id")
        if sid:
            sid = int(sid); _owned(c, "nx_unit_sections", "section_id", sid, cid)
            c.execute("update nx_unit_sections set title=?,content_md=? where section_id=?", (title, md, sid)); drop_section_chunks(c, sid)     # el tutor deja de citar el texto antiguo
        else: sid = c.execute("insert into nx_unit_sections(course_id,sort_order,title,content_md) values (?,(select coalesce(max(sort_order),0)+1 from nx_unit_sections where course_id=?),?,?)", (cid, cid, title, md)).lastrowid
        add_section_chunks(c, cid, sid, c.execute("select sort_order from nx_unit_sections where section_id=?", (sid,)).fetchone()[0], title, md)
        audit(c, "SECTION_SAVE", "sección", f"{sid} {title[:60]}", who); return {"section_id": int(sid)}
    if p == "/api/section/delete":
        sid = _int(d, "section_id"); cid = _owned(c, "nx_unit_sections", "section_id", sid, None)
        drop_section_chunks(c, sid); c.execute("delete from nx_section_reads where section_key=?", ("S%d" % sid,)); c.execute("delete from nx_unit_sections where section_id=?", (sid,))
        _renumber(c, "nx_unit_sections", "section_id", cid); sync_chunk_orders(c, cid); audit(c, "SECTION_DELETE", "sección", str(sid), who); return {"ok": True}
    if p == "/api/section/move":
        sid, step = _int(d, "section_id"), _int(d, "dir")
        if step not in (-1, 1): raise ValueError("dir debe ser -1 o 1")
        cid = _owned(c, "nx_unit_sections", "section_id", sid, None); ids = [r[0] for r in c.execute("select section_id from nx_unit_sections where course_id=? order by sort_order,section_id", (cid,))]
        i = ids.index(sid); j = i + step
        if 0 <= j < len(ids):
            ids[i], ids[j] = ids[j], ids[i]
            for n, x in enumerate(ids, 1): c.execute("update nx_unit_sections set sort_order=? where section_id=?", (n, x))
            sync_chunk_orders(c, cid)
        audit(c, "SECTION_MOVE", "sección", f"{sid} {step:+d}", who); return {"ok": True}
    if p == "/api/course/save":
        title, desc, emoji = _s(d, "title", 3, 120, "Título"), _s(d, "description", 0, 500, "Descripción"), _s(d, "emoji", 0, 8, "Emoji") or "📘"
        color, status = str(d.get("color") or "#7C3AED"), d.get("status", "DRAFT")
        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", color): raise ValueError("Color no válido")
        if status not in ("DRAFT", "PUBLISHED"): raise ValueError("Estado no válido")
        cid = d.get("course_id")
        if cid: _course(c, int(cid)); c.execute("update nx_courses set title=?,description=?,emoji=?,color=?,status=? where course_id=?", (title, desc, emoji, color, status, int(cid)))
        else: cid = c.execute("insert into nx_courses(code,title,description,emoji,color,status,sort_order) values (?,?,?,?,?,?,(select coalesce(max(sort_order),0)+1 from nx_courses))", ("X" + secrets.token_hex(3), title, desc, emoji, color, status)).lastrowid
        audit(c, "COURSE_SAVE", "curso", f"{cid} {title[:60]}", who); return {"course_id": int(cid)}
    if p == "/api/course/delete":
        cid = _int(d, "course_id"); r = _course(c, cid)
        c.execute("delete from nx_lesson_completions where lesson_key in (select 'L'||lesson_id from nx_lessons where course_id=?)", (cid,))
        for ch in c.execute("select chunk_id from nx_knowledge_chunks where source_type='UNIT' and unit_no=?", (cid,)).fetchall():   # el tutor deja de citar su texto
            c.execute("delete from nx_chunks_fts where rowid=?", (ch[0],)); c.execute("delete from nx_knowledge_chunks where chunk_id=?", (ch[0],))
        for t in ("nx_lessons", "nx_quiz_questions", "nx_unit_sections"): c.execute(f"delete from {t} where course_id=?", (cid,))
        c.execute("delete from nx_courses where course_id=?", (cid,)); audit(c, "COURSE_DELETE", "curso", f"{cid} {r['title'][:60]}", who); return {"ok": True}
    if p == "/api/lesson/save":
        cid = _int(d, "course_id"); _course(c, cid)
        f = (_s(d, "title", 3, 200, "Título"), json.dumps(_list(d, "bullets", 0, 8, 300, "Puntos clave"), ensure_ascii=False), _s(d, "example", 0, 1000, "Ejemplo"), _s(d, "takeaway", 0, 500, "Recuerda"))
        lid = d.get("lesson_id")
        if lid: _owned(c, "nx_lessons", "lesson_id", int(lid), cid); c.execute("update nx_lessons set title=?,bullets=?,example=?,takeaway=? where lesson_id=?", (*f, int(lid)))
        else: lid = c.execute("insert into nx_lessons(course_id,sort_order,title,bullets,example,takeaway) values (?,(select coalesce(max(sort_order),0)+1 from nx_lessons where course_id=?),?,?,?,?)", (cid, cid, *f)).lastrowid
        audit(c, "LESSON_SAVE", "lección", f"{lid} {f[0][:60]}", who); return {"lesson_id": int(lid)}
    if p == "/api/lesson/delete":
        lid = _int(d, "lesson_id"); cid = _owned(c, "nx_lessons", "lesson_id", lid, None)
        c.execute("delete from nx_lesson_completions where lesson_key=?", ("L%d" % lid,)); c.execute("delete from nx_lessons where lesson_id=?", (lid,)); _renumber(c, "nx_lessons", "lesson_id", cid)
        audit(c, "LESSON_DELETE", "lección", str(lid), who); return {"ok": True}
    if p == "/api/lesson/move":
        lid, step = _int(d, "lesson_id"), _int(d, "dir")
        if step not in (-1, 1): raise ValueError("dir debe ser -1 o 1")
        cid = _owned(c, "nx_lessons", "lesson_id", lid, None); ids = [r[0] for r in c.execute("select lesson_id from nx_lessons where course_id=? order by sort_order,lesson_id", (cid,))]
        i = ids.index(lid); j = i + step
        if 0 <= j < len(ids):
            ids[i], ids[j] = ids[j], ids[i]
            for n, x in enumerate(ids, 1): c.execute("update nx_lessons set sort_order=? where lesson_id=?", (n, x))
        audit(c, "LESSON_MOVE", "lección", f"{lid} {step:+d}", who); return {"ok": True}
    if p == "/api/question/save":
        cid = _int(d, "course_id"); _course(c, cid); opts = _list(d, "options", 2, 4, 300, "Opciones"); ans = _int(d, "answer")
        if not 0 <= ans < len(opts): raise ValueError("La opción correcta no existe")
        f = (_s(d, "prompt", 5, 500, "Pregunta"), json.dumps(opts, ensure_ascii=False), ans, _s(d, "explanation", 0, 500, "Explicación"))
        qid = d.get("question_id")
        if qid: _owned(c, "nx_quiz_questions", "question_id", int(qid), cid); c.execute("update nx_quiz_questions set prompt=?,options=?,answer=?,explanation=? where question_id=?", (*f, int(qid)))
        else: qid = c.execute("insert into nx_quiz_questions(course_id,sort_order,prompt,options,answer,explanation) values (?,(select coalesce(max(sort_order),0)+1 from nx_quiz_questions where course_id=?),?,?,?,?)", (cid, cid, *f)).lastrowid
        audit(c, "QUESTION_SAVE", "pregunta", f"{qid} {f[0][:60]}", who); return {"question_id": int(qid)}
    if p == "/api/question/delete":
        qid = _int(d, "question_id"); cid = _owned(c, "nx_quiz_questions", "question_id", qid, None)
        c.execute("delete from nx_quiz_questions where question_id=?", (qid,)); _renumber(c, "nx_quiz_questions", "question_id", cid)
        audit(c, "QUESTION_DELETE", "pregunta", str(qid), who); return {"ok": True}
    raise NotFound("no encontrado")
def audit(c, action, entity="", detail="", actor="sistema"):
    c.execute("insert into nx_audit_log(actor,action,entity,detail) values (?,?,?,?)", (actor, action, entity, detail[:500]))
def add_points(c, uid, pts, reason, ref=""):  # libro inmutable: nunca se sobrescribe un total
    c.execute("insert into nx_points_ledger(user_id,points,reason,ref) values (?,?,?,?)", (uid, pts, reason, ref))
def total(c, uid): return c.execute("select coalesce(sum(points),0) from nx_points_ledger where user_id=?", (uid,)).fetchone()[0]
def state(c, uid):
    t = total(c, uid)
    return {"pts": t, "level": t // 100 + 1,
            "done": {r[0]: 1 for r in c.execute("select lesson_key from nx_lesson_completions where user_id=?", (uid,))},
            "read": {r[0]: 1 for r in c.execute("select section_key from nx_section_reads where user_id=?", (uid,))}}

# ---------- usuarios, roles y sesiones ----------
def hash_pw(pw, salt=None):
    salt = salt or secrets.token_bytes(16)
    return salt.hex() + "$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, 200_000).hex()
def check_pw(pw, stored):
    try:
        salt, h = stored.split("$"); return hmac.compare_digest(hash_pw(pw, bytes.fromhex(salt)).split("$")[1], h)
    except Exception: return False
def check_policy(pw, username=""):
    if len(pw) < 8: raise ValueError("La contraseña necesita al menos 8 caracteres")
    if len(pw) > 128: raise ValueError("La contraseña es demasiado larga (máximo 128 caracteres)")
    if username and pw.lower() == username.lower(): raise ValueError("La contraseña no puede ser igual al usuario")
def roles_of(c, uid): return [r[0] for r in c.execute("select role_code from nx_user_roles where user_id=?", (uid,))]
def create_user(c, username, pw, full_name, email="", role="ALUMNO"):
    if not re.fullmatch(r"[a-z0-9_.-]{3,30}", username): raise ValueError("Usuario: 3-30 caracteres (letras minúsculas, números, . _ -)")
    check_policy(pw, username)
    if not (2 <= len(full_name.strip()) <= 80): raise ValueError("Escribe tu nombre (2-80 caracteres)")
    if email and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email): raise ValueError("Correo no válido")
    try: uid = c.execute("insert into nx_users(username,full_name,email,pw_hash) values (?,?,?,?)", (username, full_name.strip(), email, hash_pw(pw))).lastrowid
    except sqlite3.IntegrityError: raise ValueError("Ese usuario ya existe")
    c.execute("insert into nx_user_roles values (?,?)", (uid, role)); return uid
DEFAULT_ADMIN_PW = "Admin*123"
RESET_TTL = 1800
ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
OUTBOX = os.environ.get("NEXORA_OUTBOX", os.path.join(HERE, "outbox"))
def admin_password(): return os.environ.get("NEXORA_ADMIN_PASSWORD") or DEFAULT_ADMIN_PW
def _flag(pw): return 1 if pw == DEFAULT_ADMIN_PW else 0
def bootstrap_admin(c):
    """Primer arranque: crea 'admin' con la contraseña predeterminada (Admin*123 o NEXORA_ADMIN_PASSWORD). Si es la predeterminada, se avisa de cambiarla."""
    if c.execute("select 1 from nx_user_roles where role_code='ADMIN'").fetchone(): return None
    pw = admin_password()
    try: uid = create_user(c, "admin", pw, "Administración", "", "ADMIN")
    except ValueError: return None
    c.execute("update nx_users set must_change=? where user_id=?", (_flag(pw), uid)); c.commit(); return pw
def reset_admin(c):
    """Restablece (o crea) el administrador 'admin' con la contraseña predeterminada, lo reactiva y cierra sus sesiones."""
    pw = admin_password(); check_policy(pw, "admin"); r = c.execute("select user_id from nx_users where username='admin'").fetchone()
    if r:
        uid = r["user_id"]
        c.execute("update nx_users set pw_hash=?, is_active=1, must_change=? where user_id=?", (hash_pw(pw), _flag(pw), uid))
        for t in ("nx_sessions", "nx_user_roles", "nx_password_resets"): c.execute(f"delete from {t} where user_id=?", (uid,))
        c.execute("insert into nx_user_roles values (?, 'ADMIN')", (uid,))
    else:
        uid = create_user(c, "admin", pw, "Administración", "", "ADMIN"); c.execute("update nx_users set must_change=? where user_id=?", (_flag(pw), uid))
    audit(c, "ADMIN_RESET_PASSWORD", "usuario", str(uid), "consola local"); c.commit(); return pw
def _sha(x): return hashlib.sha256(x.encode()).hexdigest()
def issue_reset(c, uid, by):
    """Código de recuperación de un solo uso (10 caracteres, 30 min). Solo se guarda su hash; un código nuevo anula el anterior."""
    code = "".join(secrets.choice(ALPHA) for _ in range(10))
    c.execute("delete from nx_password_resets where user_id=?", (uid,))
    c.execute("insert into nx_password_resets values (?,?,?,?)", (_sha(code), uid, int(time.time()) + RESET_TTL, by)); return code
def send_mail(to, subject, body):
    """Correo simulado (no hay SMTP): se escribe en server/outbox/correos.log y en la consola."""
    os.makedirs(OUTBOX, exist_ok=True)
    txt = f"[{time.strftime('%Y-%m-%d %H:%M:%S')}] A: {to} · {subject}\n{body}\n" + "-" * 60 + "\n"
    with open(os.path.join(OUTBOX, "correos.log"), "a", encoding="utf-8") as f: f.write(txt)
    if os.environ.get("NEXORA_QUIET") != "1": print("  ✉ " + txt.strip().replace("\n", "\n    "))
def redeem_reset(c, username, code, newpw):
    r = c.execute("select user_id from nx_users where username=? and is_active=1", (username,)).fetchone()
    code = re.sub(r"[^A-Za-z0-9]", "", code).upper()
    if not (r and c.execute("select 1 from nx_password_resets where token_hash=? and user_id=? and expires_at>?", (_sha(code), r["user_id"], int(time.time()))).fetchone()):
        raise ValueError("Código no válido o caducado")
    check_policy(newpw, username); uid = r["user_id"]
    c.execute("update nx_users set pw_hash=?, must_change=0 where user_id=?", (hash_pw(newpw), uid))
    c.execute("delete from nx_password_resets where user_id=?", (uid,)); c.execute("delete from nx_sessions where user_id=?", (uid,))
    audit(c, "PASSWORD_RESET_DONE", "usuario", str(uid), username)
def new_session(c, uid):
    tok = secrets.token_urlsafe(32)
    c.execute("insert into nx_sessions values (?,?,?)", (hashlib.sha256(tok.encode()).hexdigest(), uid, int(time.time()) + SESSION_SECS)); return tok
def reindex_wiki(c, old_term, f):
    """Mantiene el índice de recuperación (RAG) sincronizado con la wiki."""
    if old_term is not None:
        for r in c.execute("select chunk_id from nx_knowledge_chunks where source_type='WIKI' and source_ref=?", (f"Wiki · {old_term}",)).fetchall():
            c.execute("delete from nx_chunks_fts where rowid=?", (r[0],)); c.execute("delete from nx_knowledge_chunks where chunk_id=?", (r[0],))
    if f:
        txt = f"{f['term']}: {f['definition']} {f['example']}"
        cid = c.execute("insert into nx_knowledge_chunks(source_type,source_ref,chunk_text) values ('WIKI',?,?)", (f"Wiki · {f['term']}", txt)).lastrowid
        c.execute("insert into nx_chunks_fts(rowid,chunk_text) values (?,?)", (cid, txt))
def top_role(rs): return "ADMIN" if "ADMIN" in rs else "DOCENTE" if "DOCENTE" in rs else "ALUMNO"
STOP = set("que como cual cuales para por con los las una uno unos unas del este esta esto son hay entre sobre pero mas muy qué cómo cuál diferencia explica explicame dime".split())
def norm(s):
    import unicodedata
    return "".join(ch for ch in unicodedata.normalize("NFD", s.lower()) if unicodedata.category(ch) != "Mn")
def retrieve(c, q, k=4):
    toks = [t for t in re.findall(r"[a-z0-9]{3,}", norm(q)) if t not in STOP and t not in STOP]
    if not toks: return []
    match = " OR ".join(t[:6] + "*" for t in dict.fromkeys(toks))
    try:
        rows = c.execute("select k.source_ref ref, k.source_type typ, k.unit_no, k.section_no, k.chunk_text txt from nx_chunks_fts f join nx_knowledge_chunks k on k.chunk_id=f.rowid where nx_chunks_fts match ? and (k.unit_no is null or exists (select 1 from nx_courses o where o.course_id=k.unit_no and o.status='PUBLISHED')) order by bm25(nx_chunks_fts) limit ?", (match, k)).fetchall()
    except sqlite3.OperationalError: return []
    return [dict(r) for r in rows]

_oll = {"t": 0, "model": None}
def ollama_model():
    if time.time() - _oll["t"] < 10: return _oll["model"]
    _oll["t"] = time.time(); _oll["model"] = None
    try:
        names = [m["name"] for m in json.load(urllib.request.urlopen(OLLAMA + "/api/tags", timeout=1.5)).get("models", [])]
        pref = os.environ.get("NEXORA_MODEL")
        chat = [n for n in names if "embed" not in n]
        _oll["model"] = pref if pref in names else (chat[0] if chat else None)
    except Exception: pass
    return _oll["model"]
def ollama_chat(q, ctx):
    m = ollama_model()
    if not m: return None, None
    body = {"model": m, "stream": False, "messages": [
        {"role": "system", "content": "Eres el Tutor de NEXORA. Responde en español claro y breve usando SOLO el contexto dado. Si la respuesta no está en el contexto, responde exactamente: NO_VERIFICADO.\n\nCONTEXTO:\n" + ctx},
        {"role": "user", "content": q}]}
    try:
        r = urllib.request.Request(OLLAMA + "/api/chat", json.dumps(body).encode(), {"Content-Type": "application/json"})
        return json.load(urllib.request.urlopen(r, timeout=120))["message"]["content"].strip(), m
    except Exception: return None, None
def chat(c, who, q):
    hits = retrieve(c, q)
    if not hits:
        audit(c, "AI_CHAT", "tutor", f"sin contexto ({len(q)} caracteres)", who)
        return {"answer": "No encuentro esto en el temario, así que no puedo verificarlo.", "sources": [], "engine": "sin-contexto", "verified": False}
    ctx = "\n\n".join(f"[{h['ref']}] {h['txt']}" for h in hits)
    ans, model = ollama_chat(q, ctx)
    if ans and "NO_VERIFICADO" not in ans: engine = "ollama:" + model
    elif ans: return {"answer": "No encuentro esto en el temario, así que no puedo verificarlo.", "sources": [], "engine": "ollama:" + model, "verified": False}
    else:
        ans = hits[0]["txt"][:800] + ("…" if len(hits[0]["txt"]) > 800 else ""); engine = "extractivo (Ollama no disponible)"
    audit(c, "AI_CHAT", "tutor", f"pregunta de {len(q)} caracteres", who)   # el texto de la pregunta no se guarda
    return {"answer": ans, "sources": list(dict.fromkeys(h["ref"] for h in hits)), "engine": engine, "verified": True}

ADMIN = """<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>NEXORA · Admin</title>
<style>body{font:15px system-ui;margin:0;background:#0b1030;color:#eef}main{max-width:980px;margin:auto;padding:1rem}h1{margin:.2em 0}table{width:100%;border-collapse:collapse;margin:.5rem 0 1.2rem}td,th{border-bottom:1px solid #2a3170;padding:.3rem .5rem;text-align:left;font-size:.9em}.k{display:inline-block;background:#121744;border:1px solid #2a3170;border-radius:12px;padding:.6rem 1rem;margin:.2rem}button,select{background:#7c3aed;color:#fff;border:0;border-radius:8px;padding:.4rem .8rem;cursor:pointer}a{color:#22d3ee}</style>
<main><h1>NEXORA · Consola del servidor simulado</h1><p><a href="/campus">← Campus</a></p><div id=o>Cargando…</div></main>
<script>
const e=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const t=(rows)=>"<table>"+(rows.length?"<tr>"+Object.keys(rows[0]).map(k=>"<th>"+k+"</th>").join("")+"</tr>"+rows.map(r=>"<tr>"+Object.values(r).map(v=>"<td>"+e(v)+"</td>").join("")+"</tr>").join(""):"<tr><td>Sin datos</td></tr>")+"</table>";
function issue(id){post('/admin/user/reset',{user_id:id}).then(r=>r.json()).then(j=>alert(j.error||('Código de un solo uso para '+j.username+': '+j.code+' — válido '+j.minutes+' minutos. Entrégaselo en persona; no se vuelve a mostrar.')))}
const post=(p,b)=>fetch("/api"+p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b||{})});
async function load(){const r=await fetch("/api/admin/stats");
 if(r.status===401||r.status===403){document.getElementById("o").innerHTML="<p>Necesitas iniciar sesión como <b>administrador</b> en el <a href='/campus'>campus</a>.</p>";return}
 const s=await r.json(),u=await (await fetch("/api/admin/users")).json();
 document.getElementById("o").innerHTML=`<div>${Object.entries(s.counts).map(([k,v])=>`<span class=k>${k}<br><b>${v}</b></span>`).join("")}</div>
<p>Motor IA: <b>${e(s.ai)}</b> · Base de datos: ${e(s.db)}</p>
<h3>Usuarios</h3><table><tr><th>Usuario</th><th>Nombre</th><th>Rol</th><th>Activo</th><th>Contraseña</th></tr>${u.map(x=>`<tr><td>${e(x.username)}</td><td>${e(x.full_name)}</td><td><select onchange="post('/admin/user/role',{user_id:${x.user_id},role:this.value}).then(load)">${["ALUMNO","DOCENTE","ADMIN"].map(r=>`<option ${r===x.role?"selected":""}>${r}</option>`).join("")}</select></td><td><button onclick="post('/admin/user/active',{user_id:${x.user_id},active:${x.is_active?0:1}}).then(load)">${x.is_active?"Desactivar":"Activar"}</button></td><td><button onclick="issue(${x.user_id})">Código de recuperación</button></td></tr>`).join("")}</table>
<h3>Libro de puntos</h3>${t(s.ledger)}<h3>Auditoría</h3>${t(s.audit)}<button onclick="if(confirm('¿Borrar progreso, intentos, puntos y auditoría de TODOS?'))post('/admin/reset').then(load)">Reiniciar datos de aprendizaje</button>`}
load();setInterval(load,8000)</script>"""

class H(BaseHTTPRequestHandler):
    server_version = "NexoraSim/2.0"
    def log_message(self, f, *a):
        if os.environ.get("NEXORA_QUIET") != "1": print("  ·", self.address_string(), f % a)
    def send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
        if not isinstance(body, (bytes, bytearray)): body = (json.dumps(body, ensure_ascii=False) if ctype.startswith("application/json") else body).encode()
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store"); self.send_header("X-Content-Type-Options", "nosniff"); self.send_header("X-Frame-Options", "DENY")
        for k, v in (extra or {}).items(): self.send_header(k, v)
        self.end_headers(); self.wfile.write(body)
    def body(self, limit=100_000):
        n = int(self.headers.get("Content-Length") or 0)
        if n > limit: raise ValueError("cuerpo demasiado grande")
        if n and "application/json" not in (self.headers.get("Content-Type") or ""): raise ValueError("se requiere application/json")
        return json.loads(self.rfile.read(n) or b"{}")
    def me(self, c):
        m = re.search(r"(?:^|;\s*)nx_session=([\w\-]+)", self.headers.get("Cookie") or "")
        if not m: return None
        r = c.execute("select u.user_id,u.username,u.full_name,u.must_change from nx_sessions s join nx_users u on u.user_id=s.user_id where s.token_hash=? and s.expires_at>? and u.is_active=1",
                      (hashlib.sha256(m.group(1).encode()).hexdigest(), int(time.time()))).fetchone()
        if not r: return None
        u = dict(r); u["must_change"] = bool(u["must_change"]); u["roles"] = roles_of(c, u["user_id"]); u["role"] = top_role(u["roles"]); return u
    def need(self, u, *rs):
        if not u: self.send(401, {"error": "Inicia sesión"}); return False
        if rs and not set(rs) & set(u["roles"]): self.send(403, {"error": "Permiso insuficiente"}); return False
        return True
    def do_GET(self):
        u = urlparse(self.path); p = u.path; q = parse_qs(u.query)
        try:
            if p == "/": return self.send(200, open(LANDING if os.path.isfile(LANDING) else FRONT, "rb").read(), "text/html; charset=utf-8")
            if p in ("/campus", "/frontend/nexora.html"): return self.send(200, open(FRONT, "rb").read(), "text/html; charset=utf-8")
            if p == "/admin": return self.send(200, ADMIN, "text/html; charset=utf-8")
            if p.startswith("/content/"): return self.static(p)
            if p.startswith("/doc/"): return self.static(p, "doc")
            if not p.startswith("/api/"): return self.send(404, {"error": "no encontrado"})
            with LOCK:
                c = conn()
                try:
                    me = self.me(c)
                    if p == "/api/health": return self.send(200, {"ok": True, "mode": "simulador", "ollama": ollama_model(), "auth": True})
                    if p == "/api/auth/me": return self.send(200, {"user": me})
                    if p == "/api/wiki":
                        term = "%" + q.get("q", [""])[0] + "%"; cat = q.get("cat", [""])[0]
                        return self.send(200, [dict(r) for r in c.execute("select * from nx_wiki_articles where (term like ? or definition like ?) and (?='' or category=?)", (term, term, cat, cat))])
                    if p == "/api/search": return self.send(200, retrieve(c, q.get("q", [""])[0], 6))
                    if p == "/api/units": return self.send(200, units_payload(c, bool(me and {"DOCENTE", "ADMIN"} & set(me["roles"]))))
                    if p == "/api/courses": return self.send(200, courses_payload(c, bool(me and {"DOCENTE", "ADMIN"} & set(me["roles"]))))
                    if not self.need(me): return
                    if p == "/api/state": return self.send(200, state(c, me["user_id"]))
                    if p == "/api/me/export":
                        uid = me["user_id"]; out = {"usuario": {k: me[k] for k in ("username", "full_name", "roles")}}
                        for t, col in [("nx_lesson_completions", "user_id"), ("nx_section_reads", "user_id"), ("nx_points_ledger", "user_id"), ("nx_attempts", "user_id"), ("nx_learning_events", "user_id")]:
                            out[t] = [dict(r) for r in c.execute(f"select * from {t} where {col}=?", (uid,))]
                        audit(c, "EXPORT_DATA", "usuario", "", me["username"]); c.commit()
                        return self.send(200, out, extra={"Content-Disposition": "attachment; filename=mis-datos-nexora.json"})
                    if p == "/api/course/export":
                        if not self.need(me, "DOCENTE", "ADMIN"): return
                        try: cid = int(q.get("id", [""])[0])
                        except ValueError: return self.send(400, {"error": "id no válido"})
                        data = export_course(c, cid); audit(c, "COURSE_EXPORT", "curso", str(cid), me["username"]); c.commit()
                        return self.send(200, data, extra={"Content-Disposition": f"attachment; filename=curso-{cid}.json"})
                    if p == "/api/teacher/overview":
                        if not self.need(me, "DOCENTE", "ADMIN"): return
                        studs = []
                        for r in c.execute("select u.user_id,u.username,u.full_name from nx_users u join nx_user_roles r on r.user_id=u.user_id and r.role_code='ALUMNO' where u.is_active=1 order by u.full_name"):
                            uid = r["user_id"]; st = state(c, uid)
                            a = c.execute("select count(*), round(avg(score_pct),1) from nx_attempts where user_id=?", (uid,)).fetchone()
                            last = c.execute("select max(created_at) from nx_points_ledger where user_id=?", (uid,)).fetchone()[0]
                            studs.append({"username": r["username"], "name": r["full_name"], "pts": st["pts"], "lessons": len(st["done"]), "sections": len(st["read"]), "quizzes": a[0], "avg": a[1], "last": last})
                        n = max(len(studs), 1); courses = []
                        for cr in c.execute("select course_id,title from nx_courses where status='PUBLISHED' order by sort_order,course_id").fetchall():
                            tot = c.execute("select count(*) from nx_lessons where course_id=?", (cr["course_id"],)).fetchone()[0]
                            done = c.execute("select count(*) from nx_lesson_completions where lesson_key in (select 'L'||lesson_id from nx_lessons where course_id=?)", (cr["course_id"],)).fetchone()[0]
                            courses.append({"course": f"c{cr['course_id']}", "title": cr["title"], "pct": round(100 * done / (n * tot)) if studs and tot else 0})
                        qs = c.execute("select count(*), round(avg(score_pct),1), round(100.0*avg(passed='Y')) from nx_attempts").fetchone()
                        audit(c, "TEACHER_VIEW", "overview", "", me["username"]); c.commit()
                        return self.send(200, {"students": studs, "courses": courses, "quiz": {"attempts": qs[0], "avg": qs[1], "pass_rate": qs[2]}})
                    if p in ("/api/admin/stats", "/api/admin/users"):
                        if not self.need(me, "ADMIN"): return
                        if p == "/api/admin/users":
                            return self.send(200, [{**dict(r), "role": top_role(roles_of(c, r["user_id"]))} for r in c.execute("select user_id,username,full_name,is_active from nx_users order by user_id")])
                        tabs = ["nx_users", "nx_courses", "nx_wiki_articles", "nx_unit_sections", "nx_knowledge_chunks", "nx_lesson_completions", "nx_points_ledger", "nx_attempts", "nx_learning_events", "nx_audit_log"]
                        return self.send(200, {"counts": {t: c.execute(f"select count(*) from {t}").fetchone()[0] for t in tabs},
                            "ledger": [dict(r) for r in c.execute("select entry_id,user_id,points,reason,ref,created_at from nx_points_ledger order by entry_id desc limit 15")],
                            "audit": [dict(r) for r in c.execute("select actor,action,entity,detail,created_at from nx_audit_log order by audit_id desc limit 15")],
                            "ai": ollama_model() or "extractivo (Ollama no detectado en " + OLLAMA + ")", "db": DB})
                finally: c.close()
            return self.send(404, {"error": "no encontrado"})
        except NotFound as e: return self.send(404, {"error": str(e)})
        except Exception as e: return self.send(500, {"error": str(e)})
    def static(self, p, folder="content"):
        rel = unquote(p[len(folder) + 2:]); base = os.path.realpath(os.path.join(ROOT, folder)); full = os.path.realpath(os.path.join(base, rel))
        if not full.startswith(base + os.sep) or not os.path.isfile(full): return self.send(404, {"error": "no encontrado"})
        size = os.path.getsize(full); ctype = "text/plain; charset=utf-8" if full.endswith(".md") else (mimetypes.guess_type(full)[0] or "application/octet-stream")
        start, end, code = 0, size - 1, 200; rg = self.headers.get("Range")
        if rg and (m := re.match(r"bytes=(\d*)-(\d*)", rg)):
            start = int(m.group(1) or 0); end = min(int(m.group(2)) if m.group(2) else size - 1, size - 1); code = 206
        self.send_response(code); self.send_header("Content-Type", ctype); self.send_header("Accept-Ranges", "bytes"); self.send_header("Content-Length", str(end - start + 1))
        if code == 206: self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.end_headers()
        with open(full, "rb") as f:
            f.seek(start); left = end - start + 1
            while left > 0:
                b = f.read(min(65536, left))
                if not b: break
                try: self.wfile.write(b)
                except (BrokenPipeError, ConnectionResetError): break
                left -= len(b)
    def do_POST(self):
        p = urlparse(self.path).path
        try:
            d = self.body(400_000 if p in ("/api/course/import", "/api/section/save") else 100_000)
            with LOCK:
                c = conn()
                try:
                    me = self.me(c); ip = self.client_address[0]
                    if p == "/api/auth/register":
                        uid = create_user(c, str(d.get("username", "")).strip().lower(), str(d.get("password", "")), str(d.get("full_name", "")), str(d.get("email", "")).strip())
                        audit(c, "REGISTER", "usuario", str(uid), str(d.get("username", ""))[:30]); tok = new_session(c, uid); c.commit()
                        return self.send(200, {"user": self._user(c, uid)}, extra={"Set-Cookie": f"nx_session={tok}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_SECS}"})
                    if p == "/api/auth/login":
                        name = str(d.get("username", "")).strip().lower(); key = (ip, name); now = time.time()
                        FAILS[key] = [t for t in FAILS.get(key, []) if now - t < 300]
                        if len(FAILS[key]) >= 5: return self.send(429, {"error": "Demasiados intentos. Espera unos minutos."})
                        r = c.execute("select user_id,pw_hash,is_active from nx_users where username=?", (name,)).fetchone()
                        if not (r and r["is_active"] and r["pw_hash"] and check_pw(str(d.get("password", "")), r["pw_hash"])):
                            FAILS[key].append(now); audit(c, "LOGIN_FAIL", "usuario", "", name[:30]); c.commit(); return self.send(401, {"error": "Usuario o contraseña incorrectos"})
                        FAILS.pop(key, None); tok = new_session(c, r["user_id"]); audit(c, "LOGIN", "usuario", "", name); c.commit()
                        return self.send(200, {"user": self._user(c, r["user_id"])}, extra={"Set-Cookie": f"nx_session={tok}; HttpOnly; SameSite=Strict; Path=/; Max-Age={SESSION_SECS}"})
                    if p == "/api/auth/logout":
                        m = re.search(r"nx_session=([\w\-]+)", self.headers.get("Cookie") or "")
                        if m: c.execute("delete from nx_sessions where token_hash=?", (hashlib.sha256(m.group(1).encode()).hexdigest(),)); c.commit()
                        return self.send(200, {"ok": True}, extra={"Set-Cookie": "nx_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"})
                    if p == "/api/auth/forgot":
                        now = time.time(); key = ("forgot", ip); FAILS[key] = [t for t in FAILS.get(key, []) if now - t < 900]
                        if len(FAILS[key]) >= 5: return self.send(429, {"error": "Demasiadas solicitudes. Espera unos minutos."})
                        FAILS[key].append(now); name = str(d.get("username", "")).strip().lower()
                        r = c.execute("select user_id,email,full_name from nx_users where username=? and is_active=1", (name,)).fetchone()
                        if r:
                            code = issue_reset(c, r["user_id"], "autoservicio"); audit(c, "RESET_REQUEST", "usuario", str(r["user_id"]), name)
                            send_mail(r["email"] or name, "Código de recuperación de NEXORA", f"Hola {r['full_name']}: tu código es {code}. Caduca en {RESET_TTL // 60} minutos y solo sirve una vez. Si no lo has pedido, ignora este mensaje.")
                        c.commit()   # misma respuesta exista o no la cuenta (no se revela qué usuarios existen)
                        return self.send(200, {"ok": True, "message": "Si la cuenta existe, se ha generado un código de un solo uso (válido 30 minutos). En este simulador no se envía correo real: el código aparece en la consola del servidor y en server/outbox/correos.log."})
                    if p == "/api/auth/reset":
                        name = str(d.get("username", "")).strip().lower(); key = ("reset", ip, name); now = time.time()
                        FAILS[key] = [t for t in FAILS.get(key, []) if now - t < 300]
                        if len(FAILS[key]) >= 5: return self.send(429, {"error": "Demasiados intentos. Espera unos minutos."})
                        try: redeem_reset(c, name, str(d.get("code", "")), str(d.get("password", "")))
                        except ValueError as e:
                            FAILS[key].append(now); audit(c, "RESET_FAIL", "usuario", "", name[:30]); c.commit(); return self.send(400, {"error": str(e)})
                        FAILS.pop(key, None); c.commit(); return self.send(200, {"ok": True})
                    if not self.need(me): return
                    uid, who = me["user_id"], me["username"]
                    if p == "/api/lesson/complete":
                        k = str(d.get("key", ""))
                        if not re.fullmatch(r"L\d{1,9}", k) or not c.execute("select 1 from nx_lessons l join nx_courses o on o.course_id=l.course_id where l.lesson_id=? and o.status='PUBLISHED'", (int(k[1:]),)).fetchone(): return self.send(400, {"error": "clave no válida"})
                        if c.execute("insert or ignore into nx_lesson_completions(user_id,lesson_key) values (?,?)", (uid, k)).rowcount:
                            add_points(c, uid, 10, "LESSON", k); c.execute("insert into nx_learning_events(user_id,verb,object_type,object_id) values (?,?,?,?)", (uid, "completed", "lesson", k))
                    elif p == "/api/section/read":
                        k = str(d.get("key", ""))
                        if not re.fullmatch(r"S\d{1,9}", k) or not c.execute("select 1 from nx_unit_sections s join nx_courses o on o.course_id=s.course_id where s.section_id=? and o.status='PUBLISHED'", (int(k[1:]),)).fetchone(): return self.send(400, {"error": "clave no válida"})
                        if c.execute("insert or ignore into nx_section_reads(user_id,section_key) values (?,?)", (uid, k)).rowcount: add_points(c, uid, 2, "READ", k)
                    elif p == "/api/quiz/submit":   # el servidor corrige: el navegador solo envía las opciones elegidas
                        k = str(d.get("course", "")); ans = d.get("answers"); mc = re.fullmatch(r"c(\d{1,9})", k)
                        qs = [{"options": json.loads(r["options"]), "answer": r["answer"]} for r in c.execute("select q.options,q.answer from nx_quiz_questions q join nx_courses o on o.course_id=q.course_id where q.course_id=? and o.status='PUBLISHED' order by q.sort_order,q.question_id", (int(mc.group(1)),))] if mc else []
                        if not qs or not isinstance(ans, list) or len(ans) != len(qs) or not all(isinstance(a, int) and not isinstance(a, bool) and 0 <= a < len(qs[i]["options"]) for i, a in enumerate(ans)):
                            return self.send(400, {"error": "respuestas no válidas"})
                        ok = [a == qs[i]["answer"] for i, a in enumerate(ans)]; sc, tot = sum(ok), len(qs); pct = round(100 * sc / tot, 2); title = "Cuestionario " + k
                        best = c.execute("select coalesce(max(score),0) from nx_attempts where user_id=? and title=?", (uid, title)).fetchone()[0]
                        cur = c.execute("insert into nx_attempts(user_id,title,score,total,score_pct,passed) values (?,?,?,?,?,?)", (uid, title, sc, tot, pct, "Y" if pct >= 60 else "N"))
                        gain = 5 * max(0, sc - best)    # solo se premia mejorar el mejor resultado previo (evita repetir para sumar)
                        if gain: add_points(c, uid, gain, "QUIZ", str(cur.lastrowid))
                        c.execute("insert into nx_learning_events(user_id,verb,object_type,result_json) values (?,?,?,?)", (uid, "answered", "quiz", json.dumps({"score": pct, "course": k})))
                        c.commit(); st = state(c, uid); st["result"] = {"score": sc, "total": tot, "pct": pct, "passed": pct >= 60, "gain": gain, "correct": ok}
                        return self.send(200, st)
                    elif p == "/api/points":
                        if d.get("reason") != "GAME": return self.send(400, {"error": "motivo no permitido"})
                        used = c.execute("select coalesce(sum(points),0) from nx_points_ledger where user_id=? and reason='GAME' and created_at>=datetime('now','-1 day')", (uid,)).fetchone()[0]
                        g = max(0, min(50, int(d.get("points", 0)), 100 - used))   # tope diario de 100 puntos por juegos
                        if g: add_points(c, uid, g, "GAME")
                    elif p == "/api/chat":
                        q = str(d.get("question", "")).strip()[:500]
                        if not q: return self.send(400, {"error": "pregunta vacía"})
                        r = chat(c, who, q); c.commit(); return self.send(200, r)
                    elif p in ("/api/wiki/save", "/api/wiki/delete"):
                        if not self.need(me, "DOCENTE", "ADMIN"): return
                        if p.endswith("delete"):
                            old = c.execute("select term from nx_wiki_articles where article_id=?", (int(d.get("article_id", 0)),)).fetchone()
                            if not old: return self.send(404, {"error": "ficha no encontrada"})
                            reindex_wiki(c, old["term"], None); c.execute("delete from nx_wiki_articles where article_id=?", (int(d["article_id"]),))
                            audit(c, "WIKI_DELETE", "wiki", old["term"], who); c.commit(); return self.send(200, {"ok": True})
                        f = {k: str(d.get(k) or "").strip() for k in ("term", "category", "emoji", "definition", "example", "fun_fact")}
                        for k, lo, hi, nm in [("term", 2, 120, "Término"), ("category", 2, 80, "Categoría"), ("definition", 10, 1000, "Definición"), ("example", 0, 1000, "Ejemplo"), ("fun_fact", 0, 500, "Dato curioso"), ("emoji", 0, 8, "Emoji")]:
                            if not lo <= len(f[k]) <= hi: raise ValueError(f"{nm}: entre {lo} y {hi} caracteres")
                        aid = d.get("article_id")
                        try:
                            if aid:
                                old = c.execute("select term from nx_wiki_articles where article_id=?", (int(aid),)).fetchone()
                                if not old: return self.send(404, {"error": "ficha no encontrada"})
                                c.execute("update nx_wiki_articles set category=?,term=?,emoji=?,definition=?,example=?,fun_fact=? where article_id=?", (f["category"], f["term"], f["emoji"], f["definition"], f["example"], f["fun_fact"], int(aid)))
                                reindex_wiki(c, old["term"], f)
                            else:
                                aid = c.execute("insert into nx_wiki_articles(category,term,emoji,definition,example,fun_fact) values (?,?,?,?,?,?)", (f["category"], f["term"], f["emoji"], f["definition"], f["example"], f["fun_fact"])).lastrowid
                                reindex_wiki(c, None, f)
                        except sqlite3.IntegrityError: raise ValueError("Ya existe una ficha con ese término")
                        audit(c, "WIKI_SAVE", "wiki", f["term"], who); c.commit(); return self.send(200, {"article_id": int(aid)})
                    elif p in CMS_PATHS:
                        if not self.need(me, "DOCENTE", "ADMIN"): return
                        res = cms(c, p, d, who); c.commit(); return self.send(200, res)
                    elif p == "/api/me/password":
                        key = ("pw", uid); now = time.time(); FAILS[key] = [t for t in FAILS.get(key, []) if now - t < 300]
                        if len(FAILS[key]) >= 5: return self.send(429, {"error": "Demasiados intentos. Espera unos minutos."})
                        cur, new = str(d.get("current", "")), str(d.get("new", ""))
                        if not check_pw(cur, c.execute("select pw_hash from nx_users where user_id=?", (uid,)).fetchone()["pw_hash"]):
                            FAILS[key].append(now); audit(c, "PASSWORD_CHANGE_FAIL", "usuario", str(uid), who); c.commit(); return self.send(403, {"error": "La contraseña actual no es correcta"})
                        check_policy(new, who)
                        if new == cur: raise ValueError("La nueva contraseña debe ser distinta de la actual")
                        keep = _sha(re.search(r"nx_session=([\w\-]+)", self.headers.get("Cookie") or "").group(1))
                        c.execute("update nx_users set pw_hash=?, must_change=0 where user_id=?", (hash_pw(new), uid))
                        c.execute("delete from nx_sessions where user_id=? and token_hash<>?", (uid, keep)); FAILS.pop(key, None)
                        audit(c, "PASSWORD_CHANGE", "usuario", str(uid), who); c.commit(); return self.send(200, {"ok": True})
                    elif p == "/api/me/delete":
                        r = c.execute("select pw_hash from nx_users where user_id=?", (uid,)).fetchone()
                        if not check_pw(str(d.get("password", "")), r["pw_hash"]): return self.send(403, {"error": "Contraseña incorrecta"})
                        if "ADMIN" in me["roles"] and c.execute("select count(*) from nx_user_roles where role_code='ADMIN'").fetchone()[0] < 2: return self.send(400, {"error": "No se puede eliminar al único administrador"})
                        for t in ("nx_lesson_completions", "nx_section_reads", "nx_points_ledger", "nx_attempts", "nx_learning_events", "nx_sessions", "nx_user_roles"): c.execute(f"delete from {t} where user_id=?", (uid,))
                        c.execute("delete from nx_users where user_id=?", (uid,)); audit(c, "DELETE_ACCOUNT", "usuario", str(uid), who); c.commit()
                        return self.send(200, {"ok": True}, extra={"Set-Cookie": "nx_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0"})
                    elif p.startswith("/api/admin/"):
                        if not self.need(me, "ADMIN"): return
                        if p == "/api/admin/reset":
                            for t in RESET_TABLES: c.execute(f"delete from {t}")
                            audit(c, "ADMIN_RESET", "aprendizaje", "datos de aprendizaje reiniciados", who)
                        elif p == "/api/admin/user/reset":
                            tid = int(d.get("user_id", 0)); tu = c.execute("select username from nx_users where user_id=? and is_active=1", (tid,)).fetchone()
                            if not tu: return self.send(404, {"error": "usuario no encontrado o inactivo"})
                            code = issue_reset(c, tid, who); audit(c, "ADMIN_ISSUE_RESET", "usuario", str(tid), who); c.commit()
                            return self.send(200, {"code": code, "minutes": RESET_TTL // 60, "username": tu["username"]})
                        elif p == "/api/admin/user/role":
                            tid, role = int(d.get("user_id", 0)), d.get("role")
                            if role not in ("ALUMNO", "DOCENTE", "ADMIN"): return self.send(400, {"error": "rol no válido"})
                            if tid == uid and role != "ADMIN": return self.send(400, {"error": "No puedes quitarte el rol de administrador"})
                            c.execute("delete from nx_user_roles where user_id=?", (tid,)); c.execute("insert into nx_user_roles values (?,?)", (tid, role)); audit(c, "ROLE_CHANGE", "usuario", f"{tid}->{role}", who)
                        elif p == "/api/admin/user/active":
                            tid = int(d.get("user_id", 0))
                            if tid == uid: return self.send(400, {"error": "No puedes desactivarte a ti mismo"})
                            c.execute("update nx_users set is_active=? where user_id=?", (1 if d.get("active") else 0, tid))
                            if not d.get("active"): c.execute("delete from nx_sessions where user_id=?", (tid,))
                            audit(c, "USER_ACTIVE", "usuario", f"{tid}={d.get('active')}", who)
                        else: return self.send(404, {"error": "no encontrado"})
                    else: return self.send(404, {"error": "no encontrado"})
                    c.commit(); return self.send(200, state(c, uid))
                finally: c.close()
        except NotFound as e: return self.send(404, {"error": str(e)})
        except (ValueError, json.JSONDecodeError) as e: return self.send(400, {"error": str(e)})
        except Exception as e: return self.send(500, {"error": str(e)})
    def _user(self, c, uid):
        r = c.execute("select user_id,username,full_name,must_change from nx_users where user_id=?", (uid,)).fetchone(); u = dict(r); u["must_change"] = bool(u["must_change"]); u["roles"] = roles_of(c, uid); u["role"] = top_role(u["roles"]); return u

def make_server(port, host="127.0.0.1"): return ThreadingHTTPServer((host, port), H)
if __name__ == "__main__":
    init_db(); c = conn(); pw = bootstrap_admin(c); c.close()
    if pw: print(f"Usuario admin creado. Contraseña (solo se muestra ahora): {pw}")
    port = int(os.environ.get("PORT", 8080)); print(f"NEXORA simulador en http://127.0.0.1:{port}"); make_server(port).serve_forever()
