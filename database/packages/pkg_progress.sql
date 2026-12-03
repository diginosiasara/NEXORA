create or replace package nx_pkg_progress as
  procedure complete_lesson(p_lesson number);
  function  course_pct(p_course number) return number;
end;
/
create or replace package body nx_pkg_progress as
  procedure complete_lesson(p_lesson number) is
    v_uid number := nx_pkg_security.current_user_id; v_n number; v_new number := 0;
  begin
    select count(*) into v_n from nx_lessons l join nx_courses c on c.course_id = l.course_id
     where l.lesson_id = p_lesson and c.status = 'PUBLISHED';
    if v_n = 0 then raise_application_error(-20020, 'Lección inexistente o no publicada'); end if;
    begin
      insert into nx_lesson_completions(user_id, lesson_id) values (v_uid, p_lesson); v_new := 1;
    exception when dup_val_on_index then null;   -- idempotente: no vuelve a dar puntos
    end;
    if v_new = 1 then
      nx_pkg_gamification.add_points(v_uid, 10, 'LESSON', p_lesson);
      insert into nx_learning_events(user_id, verb, object_type, object_id) values (v_uid, 'completed', 'lesson', p_lesson);
    end if;
  end;
  function course_pct(p_course number) return number is v number;
  begin
    select nvl(max(pct),0) into v from nx_v_user_progress where user_id = nx_pkg_security.current_user_id and course_id = p_course;
    return v;
  end;
end;
/
