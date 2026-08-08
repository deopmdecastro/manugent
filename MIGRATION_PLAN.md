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

## Módulos — estado

| # | Módulo | Estado | Notas |
|---|--------|--------|-------|
| 1 | Layout base (Sidebar + Topbar + shell) | ✅ Implementado e validado visualmente pelo utilizador | `src/frontend/src/layouts/DashboardLayout.tsx`, `components/dashboard/{Sidebar,Topbar}.tsx`. |
| 2 | Autenticação ligada ao dashboard novo | ✅ Implementado (preview) | `components/dashboard/RequireAuth.tsx` (guard de rota, reutiliza `useAuth` existente, sem novo sistema de auth). `LoginPage.tsx` ganhou suporte aditivo a `?redirect=` (sanitizado, só paths internos) — o comportamento por omissão (`/app/`) e os redirecionamentos fixos de superadmin/admin/demo continuam exatamente iguais. `DashboardPreviewPage` replica o fallback `applyPermissions()` do legado (se a página atual não é permitida para o role, salta para a primeira página permitida). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3a | Dashboard/KPIs — Hero + 4 métricas principais | ✅ Implementado (preview) | `pages/dashboard/DashboardHome.tsx`, dados reais via `/api/stats` (mapeamento confirmado com `get_dashboard_stats()` na migration `20260801140908`: `open_total`≈"OTs Abertas", `completed`≈"OTs Concluídas", `urgent`≈"Críticas", `equip_total`≈"Equipamentos" — mesma semântica do legado). Validado: `tsc --noEmit` ok, `npm run build:frontend` ok. |
| 3b | Dashboard — 7 KPIs compactos (MTTR/MTBF/disponibilidade/SLA/custos/horas) + histórico | ⏳ Pendente | Requer lista completa de OTs (`/api/work-orders`) para replicar as fórmulas client-side do legado (`getOTHours`, `getOTCost`, etc. em `renderExecutiveDashboard`). |
| 3c | Dashboard — widgets secundários (equip. críticos, rentabilidade, automação, stock, compras, contratos, faturação) | ⏳ Pendente | Nota: no legado, vários destes widgets (stock, automação, parte da rentabilidade) usam **dados fixos/demo**, não ligados à BD real — replicar fielmente inclui manter esses valores fixos, não "corrigir". |
| 3d | Dashboard — atividade recente, conhecimento, OTs recentes, ações rápidas | ⏳ Pendente | Depende de módulos de OTs/Conhecimento ainda não migrados (navegação para detalhe de OT, modais de criação). |
| 4 | Clientes | ⏳ Pendente | |
| 5 | Edifícios | ⏳ Pendente | |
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

Validação do Módulo 3a pelo utilizador (comparar os 4 cartões de métricas em `/react-preview/dashboard`
com os mesmos em `/dashboard`, idealmente com dados reais na BD) antes de avançar para o Módulo 3b (KPIs
compactos) ou saltar para outro módulo (ex: Clientes) se preferires intercalar.
