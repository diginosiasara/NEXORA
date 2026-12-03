-- Prueba de humo de PL/SQL (ejecutar como NEXORA tras 000_install.sql). Debe terminar con "TODO OK".
set serveroutput on
declare
  v_u number; v_a number; v_s number; v_q number; v_pts number; v_err number;
  procedure expect_error(p_code number, p_what varchar2, p_sql varchar2) is
  begin execute immediate p_sql; raise_application_error(-20999, 'Se esperaba error en: ' || p_what);
  exception when others then if sqlcode <> p_code then raise; end if; dbms_output.put_line('OK  ' || p_what);
  end;
begin
  insert into nx_users(username,email,full_name) values ('smoke','smoke@nexora.test','Smoke') returning user_id into v_u;
  insert into nx_user_roles select v_u, role_id from nx_roles where role_code = 'ALUMNO';
  dbms_session.set_identifier('smoke');
  nx_pkg_progress.complete_lesson((select min(lesson_id) from nx_lessons));
  nx_pkg_progress.complete_lesson((select min(lesson_id) from nx_lessons));          -- idempotente
  select sum(points) into v_pts from nx_points_ledger where user_id = v_u;
  if v_pts <> 10 then raise_application_error(-20999, 'Puntos de lección: ' || v_pts); end if; dbms_output.put_line('OK  lección idempotente');
  select min(quiz_id) into v_q from nx_quizzes; v_a := nx_pkg_assessment.start_attempt(v_q);
  for r in (select q.question_id, o.option_id from nx_questions q join nx_answer_options o on o.question_id = q.question_id and o.is_correct = 'Y' where q.quiz_id = v_q)
  loop nx_pkg_assessment.answer(v_a, r.question_id, r.option_id); end loop;
  v_s := nx_pkg_assessment.finish_attempt(v_a);
  if v_s <> 100 then raise_application_error(-20999, 'Nota esperada 100, obtenida ' || v_s); end if; dbms_output.put_line('OK  intento corregido: ' || v_s);
  select sum(points) into v_pts from nx_points_ledger where user_id = v_u;
  expect_error(-20032, 'no se puede cerrar dos veces un intento', 'begin nx_pkg_assessment.finish_attempt(' || v_a || '); end;');
  select sum(points) into v_pts from nx_points_ledger where user_id = v_u; dbms_output.put_line('OK  puntos tras reintento: ' || v_pts);
  expect_error(-20010, 'el libro de puntos no admite UPDATE', 'update nx_points_ledger set points = 999 where user_id = ' || v_u);
  expect_error(-20010, 'el libro de puntos no admite DELETE', 'delete from nx_points_ledger where user_id = ' || v_u);
  dbms_session.set_identifier('otra_persona');
  expect_error(-20001, 'sin sesión válida no se opera', 'begin nx_pkg_progress.complete_lesson(1); end;');
  dbms_output.put_line('TODO OK'); rollback;
end;
/
