-- 029_backfill_folder_structures.sql
-- create_empresa_folder_structure/create_client_folder_structure (migração 010)
-- só passaram a ser chamadas a partir de agora quando se cria uma nova
-- empresa/cliente pela API. Empresas e clientes já existentes na base de
-- dados ficaram sem a árvore de pastas correspondente. Este passo é um
-- backfill idempotente (as funções fazem ON CONFLICT DO NOTHING / verificam
-- antes de inserir), por isso é seguro correr sempre que a app arranca.
--
-- Mirrors supabase/migrations/20260807040000_backfill_folder_structures.sql

DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN SELECT id FROM empresas LOOP
    PERFORM create_empresa_folder_structure(r.id);
  END LOOP;

  FOR r IN SELECT id, empresa_id FROM clients WHERE empresa_id IS NOT NULL LOOP
    PERFORM create_client_folder_structure(r.id, r.empresa_id);
  END LOOP;
END $$;
