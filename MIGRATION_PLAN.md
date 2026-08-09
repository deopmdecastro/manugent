# ManuGent — Plano e Registo de Migração para React

> Ficheiro de continuidade. Antes de continuar o trabalho, ler este ficheiro em vez de reanalisar o projeto todo.

## Arquitetura (estado real, não teórico)

- **Marketing / Login / Docs / Blog** → já em React (`src/frontend/src`), servido via `serveReactShell` em `/`, `/landing`, `/login`, `/documentacao`, `/blog`, etc.
- **Dashboard operacional completo (CMMS)** → ainda vanilla JS/HTML monolítico em `public/app/index.html` (19.7k linhas, ~777KB de JS inline num único `<script>`), servido via `serveLegacyShell` em `/dashboard`, `/app/*`, `/settings`, `/superadmin` (redireciona).
- **Backend** → Hono, `src/server.ts` (4.2k linhas, 160 endpoints REST), inalterado a não ser por adições estritamente necessárias.
- **BD** → Postgres/Supabase, 39 migrations. Não tocado.

## Branches

- `migration/react-safe` — snapshot de rollback (não tocar).
- `migration/react` — branch de trabalho ativa.
- Fluxo: `migration/react` → testes → commit → push → (aprovação) → `dev` → `main`.

## Decisões arquiteturais registadas

1. **`/superadmin` (React) vs SuperAdmin legado**: `SuperAdminPage.tsx` existente é um protótipo órfão (nunca é servido em produção — a rota real redireciona para o legado) e cobre apenas 4 de 10 secções, com estilos inline fora do Design System. Decisão: será **substituído** por uma migração fiel das 10 secções do legado quando chegarmos a esse módulo. Não é uma "duplicação a preservar".
2. **`EmpresaAdminPage.tsx` (rota `/admin-empresa`)**: mesmo padrão de protótipo (cobre só empresas/clients/collaborators/folders, estilos inline). A confirmar decisão quando chegarmos ao módulo de Empresas/Admin — possivelmente o mesmo tratamento.
3. **CSS do dashboard**: em vez de recriar/curar estilos manualmente (alto risco de quebrar o design), o bloco `<style>` completo do legado foi copiado verbatim para `src/frontend/src/styles/dashboard-legacy.css` e é importado **apenas** pelo `DashboardLayout` (não afeta landing/marketing). Otimização/deduplicação do CSS fica para uma fase de performance posterior, comunicada separadamente — prioridade agora é fidelidade visual 100%.
4. **Permissões da sidebar**: portada 1:1 a partir de `PAGE_PERMISSIONS` do legado para `src/frontend/src/config/dashboardNav.ts` (`canAccessPage`). Nota: isto é uma matriz de visibilidade de **páginas**, distinta do `ROLE_PERMISSIONS` (ações) já existente em `useAuth.ts` — mantidos separados por agora para não alterar comportamento existente.
5. **Rota de preview**: `/react-preview/dashboard` foi criada exclusivamente para validação visual incremental. Não substitui `/dashboard` (que continua a servir o legado). Alteração ao `server.ts` foi puramente aditiva (uma linha `app.get`).

## Migrations criadas durante a migração React (aplicar manualmente)

- `20260809000000_clients_contract_address_notes_image.sql` — adiciona `address`,
  `contract`, `notes`, `image_url` a `clients` (aditivo, `ADD COLUMN IF NOT EXISTS`).
  **⚠️ Ainda não aplicada na tua base de dados** — este ambiente não tem ligação/
  credenciais para a tua instância Supabase real. Aplica com `supabase db push` (se
  usares a CLI ligada ao projeto) ou colando o SQL diretamente no SQL Editor do
  Supabase Dashboard, antes de testar a criação/edição de clientes com estes campos.

## Módulos — estado

| # | Módulo | Estado | Notas |
|---|--------|--------|-------|
| 1 | Layout base (Sidebar + Topbar + shell) | ✅ Implementado e validado visualmente pelo utilizador | `src/frontend/src/layouts/DashboardLayout.tsx`, `components/dashboard/{Sidebar,Topbar}.tsx`. |
| 2 | Autenticação ligada ao dashboard novo | ✅ Implementado (preview) | `components/dashboard/RequireAuth.tsx` (guard de rota, reutiliza `useAuth` existente, sem novo sistema de auth). `LoginPage.tsx` ganhou suporte aditivo a `?redirect=` (sanitizado, só paths internos) — o comportamento por omissão (`/app/`) e os redirecionamentos fixos de superadmin/admin/demo continuam exatamente iguais. `DashboardPreviewPage` replica o fallback `applyPermissions()` do legado (se a página atual não é permitida para o role, salta para a primeira página permitida). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3a | Dashboard/KPIs — Hero + 4 métricas principais | ✅ Implementado (preview) | `pages/dashboard/DashboardHome.tsx`, dados reais via `/api/stats` (mapeamento confirmado com `get_dashboard_stats()` na migration `20260801140908`: `open_total`≈"OTs Abertas", `completed`≈"OTs Concluídas", `urgent`≈"Críticas", `equip_total`≈"Equipamentos" — mesma semântica do legado). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3b | Dashboard — 7 KPIs compactos (MTTR/MTBF/disponibilidade/SLA/custos/horas) + histórico | ✅ Implementado (preview), com limitação documentada | `pages/dashboard/DashboardHome.tsx`. Fórmulas portadas 1:1 de `renderExecutiveDashboard`/`getOTHours`/`getOTCost` do legado, usando `GET /api/work-orders` (sem alterações no backend). **⚠️ Limitação conhecida**: `GET /api/work-orders` (lista) não devolve `materials`/`timeLogs` por OT (só disponíveis via endpoints de detalhe, `/api/work-orders/:id` e `/:id/time`) — tal como o legado faz quando esses campos não estão carregados, aplicamos o mesmo fallback (2.5h para OT concluída, 1.25h para as restantes, sem custo de materiais). Isto é uma aproximação idêntica à que o legado já usa nesses casos, não uma simplificação nova; para precisão total seria necessário ir buscar tempo/materiais OT a OT (custo de N+1 chamadas) — deixado para um pedido explícito futuro se for necessário. Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3c | Dashboard — widgets secundários (equip. críticos, rentabilidade, aprovação, notificações, stock, compras, contratos, faturação) | ✅ Implementado (preview) | `pages/dashboard/DashboardSecondaryWidgets.tsx`. Todos usam endpoints já existentes (`/api/equipment`, `/api/clients`, `/api/notifications`, `/api/purchase-orders`, `/api/suppliers`, `/api/contracts`, `/api/quotes` — nenhum novo). Fórmulas/mapeamentos portados 1:1 de `renderCriticalEquipmentRanking`, `renderClientProfitability`, `renderAutomationWidgets`, `renderCommercialWidgets`, `mapBackendPurchaseOrder`, `mapBackendQuote` do legado. **Notas de fidelidade**: (1) Stock Premium e Workflow de Aprovação usam os mesmos dados fixos/demo do legado (não ligados à BD) — preservados tal como estão; (2) Faturação usa `/api/quotes` (mesma fonte real que o legado usa para `APP.invoices`), com fallback para os 3 documentos demo apenas se não houver quotes, igual ao legado; (3) Contratos: quando há contratos reais na BD, o legado mostra "undefined preventivas" (não existe esse campo na tabela real) — preservei esse comportamento tal como está, documentado no código, em vez de "corrigir" silenciosamente; (4) botões "Pedido" e "Gerar" ficam desativados com tooltip explicativo, pois abrem modais de OT/faturação ainda não migrados — não é uma remoção de funcionalidade, é um estado transitório do preview. Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3d | Dashboard — atividade recente, conhecimento, OTs recentes, ações rápidas | ✅ Implementado (preview), com limitação documentada | Adicionado a `DashboardHome.tsx` (badges) + `KnowledgePreview` em `DashboardSecondaryWidgets.tsx`. Base de conhecimento via `/api/knowledge` (endpoint já existente). **⚠️ Limitação conhecida**: no legado, clicar numa linha de "Atividade recente"/"OTs Recentes" abre o *modal* de detalhe da OT (`openOTDetail`), e "Nova OT"/"Novo Equipamento"/"Novo Artigo" abrem modais de criação — nenhum desses modais foi migrado ainda. Em vez de simular uma funcionalidade que não existe, estes elementos apontam para a página equivalente no dashboard legado (`/app/?page=ots`, etc.) com tooltip explicativo, e "Ver todas" fica desativado com tooltip. Isto será substituído por navegação/modais React reais quando o módulo de OTs for migrado. **Dashboard/KPIs (Módulo 3) fica assim concluído na íntegra** (3a+3b+3c+3d). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 4 | Clientes | ✅ Implementado (preview) | `pages/dashboard/ClientsPage.tsx` + `components/dashboard/{ClientFormModal,DecommissionModal}.tsx`. **Descoberta importante (registada e aprovada pelo utilizador)**: no legado, criar/editar/apagar clientes é **local-only** (nunca chama a API — só grava em `localStorage`), apesar de `POST/PUT/DELETE /api/clients` já existirem e funcionarem no backend. Decisão aprovada: usar os endpoints reais (persistência de verdade), o que é uma melhoria funcional deliberada em relação ao legado, não uma fidelidade 1:1 — documentado aqui para transparência. Consequências: (1) "Dar baixa" já era uma funcionalidade real no legado (`confirmDecommission()` já chama `PUT /api/clients/:id`) — replicado 1:1, sem alterações; (2) "Apagar" passa a usar `DELETE /api/clients/:id` real (com confirmação nativa do browser em vez do modal customizado do legado — diferença apenas visual, mesma função). Os campos Contrato/Endereço/Notas/Imagem, que o formulário legado tinha mas nunca persistia (ver migration acima), foram reintroduzidos no formulário React e no backend (`POST`/`PUT /api/clients` atualizados de forma aditiva) assim que a migration for aplicada — falta apenas o upload real da imagem (ainda sem endpoint de upload migrado; o campo `image_url` fica pronto a usar assim que essa camada existir). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok, `npm run build:api` ok. |
| 5a | Edifícios — listagem + criar/editar (campos nucleares) + dar baixa + apagar | ✅ Implementado (preview) | `pages/dashboard/BuildingsPage.tsx` + `components/dashboard/BuildingFormModal.tsx`. Ao contrário de Clientes, o módulo de Edifícios **já persistia de verdade** no legado (`createBuilding()`/`deleteBuilding()` já chamavam `POST/PUT/DELETE /api/buildings`) — sem descobertas de comportamento local-only aqui, migração direta. **Gap de permissões encontrado e corrigido**: não existiam permissões `buildings:*` em `useAuth.ts` (só existiam para clients/equipment). Adicionadas de forma aditiva (`buildings:view/create/edit/delete`), seguindo o mesmo padrão já usado para clients/equipment por role (superadmin/admin: tudo; gestor/supervisor: view+edit; tecnico/engenheiro/financeiro: view; cliente: nenhuma) — mantém consistência interna do ficheiro em vez de introduzir uma assimetria nova. Campos migrados: nome, cliente, tipo, área, morada, descrição. **Pendente para 5b**: fotos/plantas (upload), zonas técnicas (lista dinâmica com esquadra/localidade), atribuição de squad — funcionalidades reais que existem no legado mas que dependem da camada de upload (mesma pendência já assinalada em Clientes). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 6 | Equipamentos | ⏳ Pendente | |
| 7 | Colaboradores/Técnicos | ⏳ Pendente | |
| 8 | Empresas | ⏳ Pendente | Decisão sobre `EmpresaAdminPage.tsx` pendente. |
| 9 | OTs (Ordens de Trabalho) + Kanban | ⏳ Pendente | Módulo grande — provavelmente split em sub-passos. |
| 10 | Materiais / Compras / Orçamentos | ⏳ Pendente | |
| 11 | Ficheiros | ⏳ Pendente | |
| 12 | Calendário | ⏳ Pendente | |
| 13 | Incidentes / Checklists | ⏳ Pendente | |
| 14 | Chat / Copilot IA | ⏳ Pendente | |
| 15 | SuperAdmin (10 secções) | ⏳ Pendente | Substitui protótipo atual — ver decisão #1. |
| 16 | Configurações | ⏳ Pendente | |
| 17 | Corte final: apontar `/dashboard` para o novo shell React, remover legado | ⏳ Pendente | Só depois de TODOS os módulos migrados e validados. |

## Próximo passo

Validação do Módulo 5a pelo utilizador (criar/editar/dar baixa/apagar um edifício em
`/react-preview/dashboard`) antes de decidir: avançar para o Módulo 5b (fotos/plantas/zonas técnicas) ou
saltar para o Módulo 6 (Equipamentos) e voltar a 5b mais tarde.
