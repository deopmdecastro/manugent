import type { Role } from '../hooks/useAuth'

export interface NavItem {
  page: string
  label: string
  icon: string
  /** Optional trailing badge (e.g. OT count) rendered on the right of the item. */
  badgeId?: string
  /** Roles that should render this item with the "privileged" accent color, matching legacy nav-empresas/nav-superadmin styling. */
  accent?: boolean
}

export interface NavGroup {
  heading?: string
  items: NavItem[]
}

// Ported 1:1 from public/app/index.html (#app-sidebar nav) — same order, icons and grouping.
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [
      { page: 'dashboard', label: 'Visão geral', icon: 'fa-th-large' },
      { page: 'ots', label: 'Ordens de Trabalho', icon: 'fa-wrench', badgeId: 'ot-count-badge' },
      { page: 'equipment', label: 'Equipamentos', icon: 'fa-microchip' },
      { page: 'clients', label: 'Clientes', icon: 'fa-briefcase' },
      { page: 'buildings', label: 'Edifícios', icon: 'fa-building' },
      { page: 'technicians', label: 'Colaboradores', icon: 'fa-hard-hat' },
      { page: 'empresas', label: 'Empresas', icon: 'fa-building-circle-check', accent: true },
      { page: 'users', label: 'Utilizadores', icon: 'fa-users-gear' },
      { page: 'knowledge', label: 'Conhecimento', icon: 'fa-book' },
      { page: 'files', label: 'Ficheiros', icon: 'fa-folder-open' },
      { page: 'ai-assistant', label: 'Assistente IA ManuGent', icon: 'fa-robot' },
    ],
  },
  {
    heading: 'Planeamento',
    items: [
      { page: 'calendar', label: 'Calendário', icon: 'fa-calendar-alt' },
      { page: 'checklists', label: 'Checklists', icon: 'fa-check-square' },
      { page: 'incidents', label: 'Incidentes', icon: 'fa-exclamation-triangle' },
      { page: 'requests', label: 'Pedidos/Obras', icon: 'fa-clipboard-list' },
      { page: 'chat', label: 'Chat', icon: 'fa-comments' },
    ],
  },
  {
    heading: 'Comercial',
    items: [
      { page: 'materials', label: 'Material', icon: 'fa-boxes-stacked' },
      { page: 'purchases', label: 'Compras', icon: 'fa-cart-shopping' },
      { page: 'quotes', label: 'Orçamentos', icon: 'fa-file-invoice-dollar' },
    ],
  },
]

// Footer items (settings / superadmin / logout) — rendered separately below the border in the legacy sidebar.
export const NAV_FOOTER: NavItem[] = [
  { page: 'settings', label: 'Definições', icon: 'fa-cog' },
  { page: 'superadmin', label: 'SuperAdmin', icon: 'fa-crown', accent: true },
]

// Ported 1:1 from PAGE_PERMISSIONS in public/app/index.html's inline script.
// Determines which sidebar pages are visible for each role.
export const PAGE_PERMISSIONS: Record<Role, string[]> = {
  superadmin: ['dashboard', 'notifications', 'ots', 'equipment', 'clients', 'buildings', 'technicians', 'users', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'purchases', 'quotes', 'settings', 'superadmin', 'empresas'],
  admin: ['dashboard', 'notifications', 'ots', 'equipment', 'clients', 'buildings', 'technicians', 'users', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'purchases', 'quotes', 'settings'],
  gestor: ['dashboard', 'notifications', 'ots', 'equipment', 'clients', 'buildings', 'technicians', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'purchases', 'quotes', 'settings'],
  tecnico: ['dashboard', 'notifications', 'ots', 'equipment', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'settings'],
  engenheiro: ['dashboard', 'notifications', 'ots', 'equipment', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'settings'],
  financeiro: ['dashboard', 'notifications', 'ots', 'equipment', 'clients', 'buildings', 'materials', 'purchases', 'quotes', 'files', 'ai-assistant', 'calendar', 'settings'],
  // "supervisor" does not exist as a distinct page-permission role in the legacy app (it is normalized to "gestor"
  // there); we keep the same page set here for consistency with useAuth's ROLE_PERMISSIONS.
  supervisor: ['dashboard', 'notifications', 'ots', 'equipment', 'clients', 'buildings', 'technicians', 'knowledge', 'files', 'ai-assistant', 'calendar', 'checklists', 'incidents', 'requests', 'chat', 'materials', 'purchases', 'quotes', 'settings'],
  cliente: ['dashboard', 'notifications', 'ots', 'equipment', 'files', 'ai-assistant', 'calendar', 'quotes', 'requests', 'chat', 'settings'],
}

export function canAccessPage(role: Role | undefined, page: string): boolean {
  if (!role) return false
  if (role === 'superadmin') return true
  const pages = PAGE_PERMISSIONS[role] || PAGE_PERMISSIONS.cliente
  return pages.includes(page)
}

export const SIDEBAR_STORAGE_KEY = 'mg_sidebar_collapsed'
