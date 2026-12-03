create or replace package nx_pkg_assessment as
  function  start_attempt(p_quiz number) return number;
  procedure answer(p_attempt number, p_question number, p_option number);
  function  finish_attempt(p_attempt number) return number;   -- devuelve el % de acierto
end;
/
create or replace package body nx_pkg_assessment as
  procedure check_attempt(p_attempt number, p_quiz out number, p_user out number, p_open boolean) is
    v_fin timestamp;
  begin
    select quiz_id, user_id, finished_at into p_quiz, p_user, v_fin from nx_attempts where attempt_id = p_attempt for update;
    if p_user <> nx_pkg_security.current_user_id then raise_application_error(-20031, 'El intento no te pertenece'); end if;
    if p_open and v_fin is not null then raise_application_error(-20032, 'El intento ya está cerrado'); end if;
  exception when no_data_found then raise_application_error(-20030, 'Intento inexistente');
  end;

  function start_attempt(p_quiz number) return number is v number; n number;
  begin
    select count(*) into n from nx_quizzes where quiz_id = p_quiz;
    if n = 0 then raise_application_error(-20034, 'Cuestionario inexistente'); end if;
    insert into nx_attempts(quiz_id, user_id) values (p_quiz, nx_pkg_security.current_user_id) returning attempt_id into v;
    return v;
  end;

  procedure answer(p_attempt number, p_question number, p_option number) is
    v_quiz number; v_user number; v_ok char(1);
  begin
    check_attempt(p_attempt, v_quiz, v_user, true);
    begin   -- la pregunta debe ser de este cuestionario y la opción de esa pregunta
      select o.is_correct into v_ok from nx_answer_options o join nx_questions q on q.question_id = o.question_id
       where o.option_id = p_option and o.question_id = p_question and q.quiz_id = v_quiz;
    exception when no_data_found then raise_application_error(-20033, 'Pregunta u opción no válidas para este cuestionario');
    end;
    merge into nx_attempt_answers t using (select p_attempt a, p_question q from dual) s on (t.attempt_id = s.a and t.question_id = s.q)
    when matched then update set option_id = p_option, is_correct = v_ok
    when not matched then insert (attempt_id, question_id, option_id, is_correct) values (p_attempt, p_question, p_option, v_ok);
  end;

  function finish_attempt(p_attempt number) return number is
    v_quiz number; v_user number; v_total number; v_ok number; v_pct number; v_pass number; v_best number; v_gain number;
  begin
    check_attempt(p_attempt, v_quiz, v_user, true);   -- un intento cerrado no se puede cerrar otra vez: no hay puntos duplicados
    select count(*) into v_total from nx_questions where quiz_id = v_quiz;
    select count(*) into v_ok from nx_attempt_answers where attempt_id = p_attempt and is_correct = 'Y';
    v_pct := round(100 * v_ok / greatest(v_total, 1), 2);
    select pass_pct into v_pass from nx_quizzes where quiz_id = v_quiz;
    select nvl(max(score_pct), 0) into v_best from nx_attempts where user_id = v_user and quiz_id = v_quiz and finished_at is not null;
    update nx_attempts set finished_at = systimestamp, score_pct = v_pct, passed = case when v_pct >= v_pass then 'Y' else 'N' end where attempt_id = p_attempt;
    v_gain := 5 * greatest(0, v_ok - round(v_best * v_total / 100));   -- solo se premia mejorar el mejor resultado previo
    nx_pkg_gamification.add_points(v_user, v_gain, 'QUIZ', p_attempt);
    insert into nx_learning_events(user_id, verb, object_type, object_id, result_json)
    values (v_user, 'answered', 'quiz', v_quiz, json_object('score' value v_pct));
    return v_pct;
  end;
end;
/
