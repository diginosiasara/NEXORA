set serveroutput on
declare v_u number; v_a number; v_s number;
begin
  insert into nx_users(username,email,full_name) values ('demo','demo@nexora.test','Demo') returning user_id into v_u;
  nx_pkg_progress.complete_lesson(v_u, (select min(lesson_id) from nx_lessons));
  v_a := nx_pkg_assessment.start_attempt(v_u, (select min(quiz_id) from nx_quizzes));
  v_s := nx_pkg_assessment.finish_attempt(v_a);
  dbms_output.put_line('Puntos='||nx_pkg_gamification.total_points(v_u)||' score='||v_s);
  rollback;
end;
/
