-- 030_fix_duplicate_root_folders.sql
-- create_empresa_folder_structure / create_client_folder_structure (migração
-- 010) inserem a pasta-raiz com `ON CONFLICT DO NOTHING`, mas a tabela
-- `folders` nunca teve uma constraint única correspondente — logo o
-- "ON CONFLICT" nunca detetava nada e cada nova chamada (ex: criar um
-- cliente, o que invoca create_empresa_folder_structure para obter a raiz)
-- criava uma pasta-raiz duplicada. O backfill da migração 024 tornou isto
-- visível de imediato.
--
-- Este passo:
--   1. Junta duplicados existentes (mantém a mais antiga, reatribui
--      subpastas/documentos das restantes e apaga-as).
--   2. Cria os índices únicos em falta para que ON CONFLICT DO NOTHING
--      passe a funcionar como sempre foi suposto.
--
-- Mirrors supabase/migrations/20260807050000_fix_duplicate_root_folders.sql

DO $$
DECLARE
  grp RECORD;
  keep_id uuid;
  dup_id uuid;
BEGIN
  -- ── Pastas-raiz de empresa duplicadas ──
  FOR grp IN
    SELECT empresa_id FROM folders
    WHERE folder_type = 'empresa_root' AND empresa_id IS NOT NULL
    GROUP BY empresa_id HAVING count(*) > 1
  LOOP
    SELECT id INTO keep_id FROM folders
      WHERE empresa_id = grp.empresa_id AND folder_type = 'empresa_root'
      ORDER BY created_at ASC, id ASC LIMIT 1;

    FOR dup_id IN
      SELECT id FROM folders
        WHERE empresa_id = grp.empresa_id AND folder_type = 'empresa_root' AND id <> keep_id
    LOOP
      UPDATE folders SET parent_id = keep_id WHERE parent_id = dup_id;
      UPDATE documents SET folder_id = keep_id WHERE folder_id = dup_id;
      DELETE FROM folders WHERE id = dup_id;
    END LOOP;
  END LOOP;

  -- ── Pastas-raiz de cliente duplicadas ──
  FOR grp IN
    SELECT client_id FROM folders
    WHERE folder_type = 'cliente_root' AND client_id IS NOT NULL
    GROUP BY client_id HAVING count(*) > 1
  LOOP
    SELECT id INTO keep_id FROM folders
      WHERE client_id = grp.client_id AND folder_type = 'cliente_root'
      ORDER BY created_at ASC, id ASC LIMIT 1;

    FOR dup_id IN
      SELECT id FROM folders
        WHERE client_id = grp.client_id AND folder_type = 'cliente_root' AND id <> keep_id
    LOOP
      UPDATE folders SET parent_id = keep_id WHERE parent_id = dup_id;
      UPDATE documents SET folder_id = keep_id WHERE folder_id = dup_id;
      DELETE FROM folders WHERE id = dup_id;
    END LOOP;
  END LOOP;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS folders_unique_empresa_root
  ON folders(empresa_id) WHERE folder_type = 'empresa_root';

CREATE UNIQUE INDEX IF NOT EXISTS folders_unique_cliente_root
  ON folders(client_id) WHERE folder_type = 'cliente_root';
