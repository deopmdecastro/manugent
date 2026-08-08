-- 20260808185731_chat_scope_expansion.sql
-- Expande os escopos de chat: além de "maintenance_request" (Pedido/Obra) e
-- "empresa" (canal geral), passam a existir "work_order" (OT), "equipment"
-- (Equipamento) e "direct" (conversa 1-para-1 entre dois utilizadores).
--
-- Mirrors docker/postgres/init/027_chat_scope_expansion.sql

ALTER TABLE chat_channels DROP CONSTRAINT IF EXISTS chat_channels_scope_type_check;
ALTER TABLE chat_channels ADD CONSTRAINT chat_channels_scope_type_check
  CHECK (scope_type IN ('maintenance_request', 'empresa', 'work_order', 'equipment', 'direct'));
