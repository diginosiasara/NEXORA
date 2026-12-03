-- Identidad y permisos de la petición. Los paquetes NO se fían de un p_user recibido por parámetro.
-- Identidad: sesión de APEX (APP_USER) o, fuera de APEX (ORDS, pruebas), dbms_session.set_identifier('usuario').
create or replace package nx_pkg_security as
  g_erasing boolean := false;                       -- solo el borrado de cuenta puede eliminar movimientos del libro de puntos
  function  current_username return varchar2;
  function  current_user_id return number;          -- -20001 si no hay sesión válida
  function  has_role(p_role varchar2) return boolean;
  procedure require_role(p_role varchar2);          -- -20002 si falta el rol
end;
/
create or replace package body nx_pkg_security as
  function current_username return varchar2 is
  begin return lower(coalesce(sys_context('APEX$SESSION','APP_USER'), sys_context('USERENV','CLIENT_IDENTIFIER'))); end;
  function current_user_id return number is v number;
  begin
    select user_id into v from nx_users where username = current_username and is_active = 'Y';
    return v;
  exception when no_data_found then raise_application_error(-20001, 'Sesión no válida');
  end;
  function has_role(p_role varchar2) return boolean is v number;
  begin
    select count(*) into v from nx_user_roles ur join nx_roles r on r.role_id = ur.role_id
     where ur.user_id = current_user_id and r.role_code = p_role;
    return v > 0;
  end;
  procedure require_role(p_role varchar2) is
  begin if not has_role(p_role) then raise_application_error(-20002, 'Permiso insuficiente'); end if; end;
end;
/
