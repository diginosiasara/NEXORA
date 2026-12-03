create or replace package nx_pkg_gamification as
  -- USO INTERNO de otros paquetes: no conceder EXECUTE de add_points a roles de aplicación ni a ORDS.
  procedure add_points(p_user number, p_points number, p_reason varchar2, p_ref number default null);
  function  total_points return number;      -- de la persona autenticada
  function  level_of return number;
end;
/
create or replace package body nx_pkg_gamification as
  procedure add_points(p_user number, p_points number, p_reason varchar2, p_ref number) is
  begin
    if p_points <= 0 then return; end if;
    insert into nx_points_ledger(user_id, points, reason, ref_id) values (p_user, p_points, p_reason, p_ref);   -- solo se añaden movimientos
  end;
  function total_points return number is v number;
  begin select nvl(sum(points),0) into v from nx_points_ledger where user_id = nx_pkg_security.current_user_id; return v; end;
  function level_of return number is begin return trunc(total_points/100)+1; end;
end;
/
