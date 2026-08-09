-- 028_documents_empresa_scope_and_upload.sql
-- A aba "Ficheiros" (SPA) ainda vivia só em localStorage — não consumia a API
-- nem respeitava o âmbito de empresa/cliente. Este passo prepara a tabela
-- `documents` para:
--   1. Upload real de ficheiros (tal como já acontece em `attachments`), com
--      storage_path/mime_type/original_name, em vez de exigir sempre um
--      `url` pré-existente.
--   2. Documentos "gerais da empresa" que não pertencem a nenhum cliente
--      específico (ex: contratos-quadro, certificados da própria empresa
--      prestadora) — passa a existir entity_type = 'empresa', com
--      entity_id = empresa_id, à semelhança do que já acontece com
--      entity_type = 'client' (entity_id = client_id).
--
-- Mirrors supabase/migrations/20260807030000_documents_empresa_scope_and_upload.sql

-- ── 1. Novas colunas para upload real de ficheiros ──────────────────────────
ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS mime_type text,
  ADD COLUMN IF NOT EXISTS original_name text;

-- ── 2. entity_type passa a aceitar 'empresa' ────────────────────────────────
ALTER TABLE documents DROP CONSTRAINT IF EXISTS documents_entity_type_check;
ALTER TABLE documents ADD CONSTRAINT documents_entity_type_check
  CHECK (entity_type IN (
    'equipment', 'client', 'building', 'work_order', 'contract',
    'purchase_order', 'incident', 'quote', 'empresa'
  ));

-- ── 3. Índices em falta para a árvore de pastas/documentos ──────────────────
CREATE INDEX IF NOT EXISTS documents_folder_idx ON documents(folder_id);
CREATE INDEX IF NOT EXISTS folders_parent_idx ON folders(parent_id);
