create or replace package nx_pkg_progress as
  procedure complete_lesson(p_user number, p_lesson number);
  function  course_pct(p_user number, p_course number) return number;
end;
/
create or replace package body nx_pkg_progress as
  procedure complete_lesson(p_user number, p_lesson number) is
    v_new number := 0;
  begin
    begin
      insert into nx_lesson_completions(user_id, lesson_id) values (p_user, p_lesson);
      v_new := 1;
    exception when dup_val_on_index then null;   -- idempotente
    end;
    if v_new = 1 then
      nx_pkg_gamification.add_points(p_user, 10, 'LESSON', p_lesson);
      insert into nx_learning_events(user_id, verb, object_type, object_id)
      values (p_user, 'completed', 'lesson', p_lesson);
    end if;
  end;
  function course_pct(p_user number, p_course number) return number is v number;
  begin
    select nvl(max(pct),0) into v from nx_v_user_progress where user_id=p_user and course_id=p_course;
    return v;
  end;
end;
/
