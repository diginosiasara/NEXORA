create or replace package nx_pkg_audit as
  procedure log(p_action varchar2, p_entity varchar2 default null, p_id number default null, p_detail clob default null);
end;
/
create or replace package body nx_pkg_audit as
  procedure log(p_action varchar2, p_entity varchar2, p_id number, p_detail clob) is
    pragma autonomous_transaction;
  begin
    insert into nx_audit_log(actor, action, entity, entity_id, detail)
    values (coalesce(sys_context('APEX$SESSION','APP_USER'), user), p_action, p_entity, p_id, p_detail);
    commit;
  end;
end;
/
