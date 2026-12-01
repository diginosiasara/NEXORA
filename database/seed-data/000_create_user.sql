-- Como SYSTEM en FREEPDB1
create user nexora identified by "CambiaEstaClave_123" default tablespace users quota unlimited on users;
grant create session, create table, create view, create sequence, create procedure, create trigger, create job, ctxapp to nexora;
grant execute on ctx_ddl to nexora;
