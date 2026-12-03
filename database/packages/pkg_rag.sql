create or replace package nx_pkg_rag as
  function retrieve(p_question varchar2, p_lesson number default null, p_k number default 4) return clob;
end;
/
create or replace package body nx_pkg_rag as
  -- v1: Oracle Text sobre wiki y secciones de las unidades. v2 (pendiente): fragmentos + VECTOR_DISTANCE con embeddings de Ollama.
  function retrieve(p_question varchar2, p_lesson number, p_k number) return clob is
    v clob; v_q varchar2(1000);
  begin
    v_q := trim(regexp_replace(lower(p_question), '[^[:alnum:] ]', ''));
    if v_q is null then return 'SIN_CONTEXTO'; end if;
    v_q := '{' || regexp_replace(v_q, ' +', '} OR {') || '}';     -- cada palabra escapada: Oracle Text no interpreta operadores
    for r in (select src, txt from (
                select 'WIKI:' || term src, definition txt, score(1) sc from nx_wiki_articles where contains(definition, v_q, 1) > 0
                union all
                select 'UNIDAD:' || s.title, dbms_lob.substr(s.content_md, 1500, 1), score(2) from nx_unit_sections s where contains(s.content_md, v_q, 2) > 0
              ) order by sc desc fetch first p_k rows only) loop
      v := v || '[' || r.src || '] ' || r.txt || chr(10);
    end loop;
    return nvl(v, 'SIN_CONTEXTO');
  end;
end;
/
