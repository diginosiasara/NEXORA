#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
[ -f .env ] || cp .env.example .env
docker compose up -d oracle ollama
echo "Descargando modelos Ollama..."
docker compose exec ollama ollama pull llama3.2
docker compose exec ollama ollama pull nomic-embed-text
echo "Esperando a Oracle..."; until docker compose ps oracle | grep -q healthy; do sleep 10; done
echo "Crea el usuario NEXORA y ejecuta database/000_install.sql (ver README)."
