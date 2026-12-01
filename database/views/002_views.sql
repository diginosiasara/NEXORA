create or replace view nx_v_user_progress as
select u.user_id, c.course_id, c.title course_title,
       count(distinct l.lesson_id) total_lessons,
       count(distinct lc.lesson_id) done_lessons,
       round(100*count(distinct lc.lesson_id)/nullif(count(distinct l.lesson_id),0)) pct
from nx_users u
join nx_enrollments e on e.user_id=u.user_id
join nx_courses c on c.course_id=e.course_id
join nx_lessons l on l.course_id=c.course_id
left join nx_lesson_completions lc on lc.lesson_id=l.lesson_id and lc.user_id=u.user_id
group by u.user_id, c.course_id, c.title;

create or replace view nx_v_user_points as
select user_id, nvl(sum(points),0) total_points, trunc(nvl(sum(points),0)/100)+1 lvl
from nx_points_ledger group by user_id;

create or replace view nx_v_quiz_stats as
select q.quiz_id, q.title, count(a.attempt_id) attempts,
       round(avg(a.score_pct),1) avg_score,
       round(100*avg(case when a.passed='Y' then 1 else 0 end)) pass_rate
from nx_quizzes q left join nx_attempts a on a.quiz_id=q.quiz_id
group by q.quiz_id, q.title;
