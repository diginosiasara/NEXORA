create or replace package nx_pkg_rag as
  function retrieve(p_question varchar2, p_lesson number default null, p_k number default 4) return clob;
end;
/
create or replace package body nx_pkg_rag as
  -- v1: búsqueda de texto Oracle Text. v2: sustituir por VECTOR_DISTANCE con embeddings (Ollama nomic-embed-text).
  function retrieve(p_question varchar2, p_lesson number, p_k number) return clob is
    v clob;
  begin
    for r in (select '[WIKI:'||term||'] '||definition t
                from nx_wiki_articles
               where contains(definition, replace(regexp_replace(p_question,'[^[:alnum:] ]',''),' ',' OR '), 1) > 0
               order by score(1) desc fetch first p_k rows only) loop
      v := v || r.t || chr(10);
    end loop;
    return nvl(v, 'SIN_CONTEXTO');
  end;
end;
/
