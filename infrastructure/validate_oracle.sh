#!/usr/bin/env bash
# Valida el esquema, compila los paquetes y ejecuta la prueba de humo contra Oracle Free en Docker.
# Requisitos: Docker y `docker compose`. Uso: infrastructure/validate_oracle.sh   (contraseña de .env: ORACLE_PWD)
set -euo pipefail
cd "$(dirname "$0")"; [ -f .env ] || cp .env.example .env; set -a; . ./.env; set +a
docker compose up -d oracle
echo "Esperando a Oracle (puede tardar varios minutos)..."; until docker compose ps oracle | grep -q healthy; do sleep 10; done
SQL() { docker compose exec -T oracle sqlplus -s "$1" ; }
docker compose cp ../database oracle:/tmp/nexora-db >/dev/null
docker compose exec -T oracle bash -c "cd /tmp/nexora-db && sed 's/CambiaEstaClave_123/${ORACLE_PWD}/' seed-data/000_create_user.sql > /tmp/cu.sql"
SQL "system/${ORACLE_PWD}@//localhost:1521/FREEPDB1" <<< "@/tmp/cu.sql" || true
echo "== Instalación"; docker compose exec -T oracle bash -c "cd /tmp/nexora-db && sqlplus -s nexora/${ORACLE_PWD}@//localhost:1521/FREEPDB1 @000_install.sql" | tee /tmp/nexora-install.log | tail -n 20
echo "== Objetos con errores de compilación"
SQL "nexora/${ORACLE_PWD}@//localhost:1521/FREEPDB1" <<< "set pagesize 200 linesize 200
select name, type, line, substr(text,1,120) text from user_errors order by name, sequence;
select object_type, count(*) from user_objects group by object_type;"
echo "== Prueba de humo PL/SQL"
docker compose cp ../tests/database/smoke_test.sql oracle:/tmp/smoke_test.sql >/dev/null
SQL "nexora/${ORACLE_PWD}@//localhost:1521/FREEPDB1" <<< "@/tmp/smoke_test.sql"
echo "Revisa /tmp/nexora-install.log: cualquier ORA- o PLS- es un error a corregir."
