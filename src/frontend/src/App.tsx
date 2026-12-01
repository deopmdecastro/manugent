import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ContactAdminPage } from './pages/ContactAdminPage'
import { DocumentationPage } from './pages/static/DocumentationPage'
import { DocGuidePage } from './pages/static/DocGuidePage'
import { ApiPage } from './pages/static/ApiPage'
import { ChangelogPage } from './pages/static/ChangelogPage'
import { AboutPage } from './pages/static/AboutPage'
import { FeaturesPage } from './pages/static/FeaturesPage'
import { AiDemoPage } from './pages/AiDemoPage'
import { PricingPage } from './pages/PricingPage'
import { SuperAdminPage } from './pages/SuperAdminPage'
import { EmpresaAdminPage } from './pages/EmpresaAdminPage'
import { BlogPage } from './pages/static/BlogPage'
import { BlogPostPage } from './pages/static/BlogPostPage'
import { CareersPage } from './pages/static/CareersPage'
import { ContactPage } from './pages/static/ContactPage'
import { PartnersPage } from './pages/static/PartnersPage'
import { SuccessStoriesPage } from './pages/static/SuccessStoriesPage'
import { HelpCenterPage } from './pages/static/HelpCenterPage'
import { PrivacyPage } from './pages/static/PrivacyPage'
import { TermsPage } from './pages/static/TermsPage'
import { GdprPage } from './pages/static/GdprPage'
import { CookiesPage } from './pages/static/CookiesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { WorkspaceDashboardPage } from './pages/WorkspaceDashboardPage'
import { WorkspaceOrdersPage } from './pages/WorkspaceOrdersPage'
import { WorkspaceEquipmentPage } from './pages/WorkspaceEquipmentPage'
import { WorkspaceKanbanPage } from './pages/WorkspaceKanbanPage'
import { WorkspaceClientsPage } from './pages/WorkspaceClientsPage'
import { WorkspaceReportsPage } from './pages/WorkspaceReportsPage'
import { WorkspaceCalendarPage } from './pages/WorkspaceCalendarPage'
import { WorkspaceMaterialsPage } from './pages/WorkspaceMaterialsPage'
import { WorkspaceSettingsPage } from './pages/WorkspaceSettingsPage'
import { RequireAuth } from './components/RequireAuth'
import { ErrorBoundary } from './components/ErrorBoundary'
import { ScrollToTop } from './components/ScrollToTop'
import { ThemeProvider } from './contexts/ThemeContext'
import { LanguageProvider } from './contexts/LanguageContext'
import { CookieConsent } from './components/landing/CookieConsent'

export function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <BrowserRouter>
          <ScrollToTop />
          <ErrorBoundary>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/landing" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/esqueci-password" element={<ForgotPasswordPage />} />
            <Route path="/contactar-administrador" element={<ContactAdminPage />} />
            <Route path="/documentacao" element={<DocumentationPage />} />
            <Route path="/documentacao/:slug" element={<DocGuidePage />} />
            <Route path="/api-docs" element={<ApiPage />} />
            <Route path="/changelog" element={<ChangelogPage />} />
            <Route path="/sobre" element={<AboutPage />} />
            <Route path="/funcionalidades" element={<FeaturesPage />} />
            <Route path="/ia" element={<AiDemoPage />} />
            <Route path="/precos" element={<PricingPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogPostPage />} />
            <Route path="/carreiras" element={<CareersPage />} />
            <Route path="/contacto" element={<ContactPage />} />
            <Route path="/parceiros" element={<PartnersPage />} />
            <Route path="/casos-de-sucesso" element={<SuccessStoriesPage />} />
            <Route path="/central-de-ajuda" element={<HelpCenterPage />} />
            <Route path="/privacidade" element={<PrivacyPage />} />
            <Route path="/termos" element={<TermsPage />} />
            <Route path="/gdpr" element={<GdprPage />} />
            <Route path="/cookies" element={<CookiesPage />} />
            <Route
              path="/workspace"
              element={<RequireAuth><WorkspaceDashboardPage /></RequireAuth>}
            />
            <Route
              path="/workspace/ots"
              element={<RequireAuth><WorkspaceOrdersPage /></RequireAuth>}
            />
            <Route
              path="/workspace/equipment"
              element={<RequireAuth><WorkspaceEquipmentPage /></RequireAuth>}
            />
            <Route
              path="/workspace/kanban"
              element={<RequireAuth><WorkspaceKanbanPage /></RequireAuth>}
            />
            <Route
              path="/workspace/clients"
              element={<RequireAuth><WorkspaceClientsPage /></RequireAuth>}
            />
            <Route
              path="/workspace/calendar"
              element={<RequireAuth><WorkspaceCalendarPage /></RequireAuth>}
            />
            <Route
              path="/workspace/materials"
              element={<RequireAuth><WorkspaceMaterialsPage /></RequireAuth>}
            />
            <Route
              path="/workspace/settings"
              element={<RequireAuth><WorkspaceSettingsPage /></RequireAuth>}
            />
            <Route
              path="/workspace/relatorios"
              element={<RequireAuth><WorkspaceReportsPage /></RequireAuth>}
            />
            <Route path="/superadmin" element={<SuperAdminPage />} />
            <Route path="/admin-empresa" element={<EmpresaAdminPage />} />
            <Route path="/react/index.html" element={<Navigate to="/landing" replace />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          </ErrorBoundary>
          <CookieConsent />
        </BrowserRouter>
      </LanguageProvider>
    </ThemeProvider>
  )
}
