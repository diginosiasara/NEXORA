create or replace package nx_pkg_gamification as
  procedure add_points(p_user number, p_points number, p_reason varchar2, p_ref number default null);
  function  total_points(p_user number) return number;
  function  level_of(p_user number) return number;
end;
/
create or replace package body nx_pkg_gamification as
  procedure add_points(p_user number, p_points number, p_reason varchar2, p_ref number) is
  begin
    -- ledger inmutable: nunca se sobrescribe un total
    insert into nx_points_ledger(user_id, points, reason, ref_id) values (p_user, p_points, p_reason, p_ref);
  end;
  function total_points(p_user number) return number is v number;
  begin select nvl(sum(points),0) into v from nx_points_ledger where user_id=p_user; return v; end;
  function level_of(p_user number) return number is
  begin return trunc(total_points(p_user)/100)+1; end;
end;
/
