import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'

const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const ContactsPage = lazy(() => import('./pages/ContactsPage.jsx'))
const ContactLedgerPage = lazy(() => import('./pages/ContactLedgerPage.jsx'))
const ConnectPage = lazy(() => import('./pages/ConnectPage.jsx'))
const PendingPage = lazy(() => import('./pages/PendingPage.jsx'))
const ReportsPage = lazy(() => import('./pages/ReportsPage.jsx'))
const SettingsPage = lazy(() => import('./pages/SettingsPage.jsx'))
const VoiceLogPage = lazy(() => import('./pages/VoiceLogPage.jsx'))
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'))
const SetupPage = lazy(() => import('./pages/SetupPage.jsx'))
const SetupWizardPage = lazy(() => import('./pages/SetupWizardPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const FeedbackPage = lazy(() => import('./pages/FeedbackPage.jsx'))

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-muted">Loading Munim…</div>}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/setup" element={<SetupPage />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route index element={<DashboardPage />} />
              <Route path="contacts" element={<ContactsPage />} />
              <Route path="contacts/:id" element={<ContactLedgerPage />} />
              <Route path="contacts/:id/khata" element={<ContactLedgerPage />} />
              <Route path="connect" element={<ConnectPage />} />
              <Route path="whatsapp" element={<Navigate to="/connect" replace />} />
              <Route path="pending" element={<PendingPage />} />
              <Route path="voice-log" element={<VoiceLogPage />} />
              <Route path="voice-logs" element={<Navigate to="/voice-log" replace />} />
              <Route path="reports" element={<ReportsPage />} />
              <Route path="settings" element={<SettingsPage />} />
              <Route path="setup-wizard" element={<SetupWizardPage />} />
              <Route path="profile" element={<ProfilePage />} />
              <Route path="feedback" element={<FeedbackPage />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App
