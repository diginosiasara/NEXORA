-- Instalación NEXORA (SQLcl/SQL*Plus):  sql nexora/<pwd>@//localhost:1521/FREEPDB1 @000_install.sql
@tables/001_core.sql
@views/002_views.sql
@packages/pkg_audit.sql
@packages/pkg_security.sql
@packages/pkg_gamification.sql
@packages/pkg_progress.sql
@packages/pkg_assessment.sql
@packages/pkg_rag.sql
@packages/pkg_ai_router.sql
@triggers/003_ledger.sql
@seed-data/010_seed.sql
@seed-data/020_content_full.sql
@seed-data/030_media.sql
