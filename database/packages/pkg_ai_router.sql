-- Capa AI Provider Manager: Ollama local / cloud / híbrido.
-- Usa APEX_WEB_SERVICE con Web Credentials (no hay claves en tablas).
create or replace package nx_pkg_ai_router as
  function chat(p_agent_code varchar2, p_question varchar2, p_lesson number default null) return clob;
end;
/
create or replace package body nx_pkg_ai_router as
  function chat(p_agent_code varchar2, p_question varchar2, p_lesson number default null) return clob is
    v_url varchar2(300); v_model varchar2(100); v_cred varchar2(100); v_prov varchar2(20);
    v_sys clob; v_ctx clob; v_body clob; v_resp clob; v_uid number := nx_pkg_security.current_user_id;
  begin
    if p_question is null or length(p_question) > 500 then raise_application_error(-20040, 'Pregunta vacía o demasiado larga'); end if;
    select p.code, p.base_url, p.credential_static_id, m.model_name, a.system_prompt
      into v_prov, v_url, v_cred, v_model, v_sys
      from nx_ai_agents a join nx_ai_models m on m.model_id=a.model_id
      join nx_ai_providers p on p.provider_id=m.provider_id
     where a.code=p_agent_code and p.is_active='Y';
    -- RAG: contexto autorizado (ver nx_pkg_rag)
    v_ctx := nx_pkg_rag.retrieve(p_question, p_lesson, 4);
    v_body := json_object('model' value v_model, 'stream' value false,
      'messages' value json_array(
        json_object('role' value 'system','content' value v_sys ||
          ' Responde SOLO con el contexto. Si no está, di: NO_VERIFICADO. Contexto: ' || v_ctx),
        json_object('role' value 'user','content' value p_question) returning clob) returning clob);
    apex_web_service.g_request_headers(1).name := 'Content-Type';
    apex_web_service.g_request_headers(1).value := 'application/json';
    v_resp := apex_web_service.make_rest_request(
      p_url => v_url || case when v_prov='OLLAMA' then '/api/chat' else '/v1/chat/completions' end,
      p_http_method => 'POST', p_body => v_body,
      p_credential_static_id => v_cred);
    nx_pkg_audit.log('AI_CHAT', 'AGENT', v_uid, 'pregunta de ' || length(p_question) || ' caracteres');   -- el texto no se guarda
    return v_resp;
  end;
end;
/
