create or replace package nx_pkg_assessment as
  function  start_attempt(p_user number, p_quiz number) return number;
  procedure answer(p_attempt number, p_question number, p_option number);
  function  finish_attempt(p_attempt number) return number;   -- devuelve score %
end;
/
create or replace package body nx_pkg_assessment as
  function start_attempt(p_user number, p_quiz number) return number is v number;
  begin
    insert into nx_attempts(quiz_id, user_id) values (p_quiz, p_user) returning attempt_id into v;
    return v;
  end;
  procedure answer(p_attempt number, p_question number, p_option number) is
    v_ok char(1);
  begin
    select is_correct into v_ok from nx_answer_options
     where option_id=p_option and question_id=p_question;
    merge into nx_attempt_answers t
    using (select p_attempt a, p_question q from dual) s on (t.attempt_id=s.a and t.question_id=s.q)
    when matched then update set option_id=p_option, is_correct=v_ok
    when not matched then insert (attempt_id, question_id, option_id, is_correct) values (p_attempt, p_question, p_option, v_ok);
  end;
  function finish_attempt(p_attempt number) return number is
    v_quiz number; v_user number; v_total number; v_ok number; v_pct number; v_pass number;
  begin
    select quiz_id, user_id into v_quiz, v_user from nx_attempts where attempt_id=p_attempt;
    select count(*) into v_total from nx_questions where quiz_id=v_quiz;
    select count(*) into v_ok from nx_attempt_answers where attempt_id=p_attempt and is_correct='Y';
    v_pct := round(100*v_ok/greatest(v_total,1),2);
    select pass_pct into v_pass from nx_quizzes where quiz_id=v_quiz;
    update nx_attempts set finished_at=systimestamp, score_pct=v_pct,
           passed=case when v_pct>=v_pass then 'Y' else 'N' end where attempt_id=p_attempt;
    nx_pkg_gamification.add_points(v_user, v_ok*5, 'QUIZ', p_attempt);
    insert into nx_learning_events(user_id, verb, object_type, object_id, result_json)
    values (v_user,'answered','quiz',v_quiz, json_object('score' value v_pct));
    return v_pct;
  end;
end;
/
