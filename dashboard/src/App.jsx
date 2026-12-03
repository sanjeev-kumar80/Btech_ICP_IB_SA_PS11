import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout.jsx'
import ProtectedRoute from './routes/ProtectedRoute.jsx'
import ContactsPage from './pages/ContactsPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import SetupPage from './pages/SetupPage.jsx'
import KhataPage from './pages/KhataPage.jsx'
import VoiceLogsPage from './pages/VoiceLogsPage.jsx'
import WhatsAppPage from './pages/WhatsAppPage.jsx'
import PendingPage from './pages/PendingPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/setup" element={<SetupPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="contacts" element={<ContactsPage />} />
            <Route path="contacts/:id/khata" element={<KhataPage />} />
            <Route path="voice-logs" element={<VoiceLogsPage />} />
            <Route path="whatsapp" element={<WhatsAppPage />} />
            <Route path="pending" element={<PendingPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App