/* Main App Component - Handles routing (using react-router-dom), query client and other providers */
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import Layout from './components/Layout'
import Index from './pages/Index'
import DashboardPage from './pages/DashboardPage'
import Login from './pages/Login'
import NewStrategy from './pages/NewStrategy'
import StrategiesList from './pages/StrategiesList'
import StrategyDetail from './pages/StrategyDetail'
import SchedulePage from './pages/SchedulePage'
import PlansPage from './pages/PlansPage'
import ChatPage from './pages/ChatPage'
import ReportsPage from './pages/ReportsPage'
import CompanyPage from './pages/CompanyPage'
import GrowthSystemPage from './pages/GrowthSystemPage'
import PostIdeasPage from './pages/PostIdeasPage'
import NotFound from './pages/NotFound'

// Protected Route wrapper
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] text-slate-400 text-sm">
        Carregando sessão...
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner position="top-right" richColors />
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Index />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<Login />} />
            <Route
              path="/nova-estrategia"
              element={
                <ProtectedRoute>
                  <NewStrategy />
                </ProtectedRoute>
              }
            />
            <Route
              path="/estrategias"
              element={
                <ProtectedRoute>
                  <StrategiesList />
                </ProtectedRoute>
              }
            />
            <Route
              path="/estrategias/:id"
              element={
                <ProtectedRoute>
                  <StrategyDetail />
                </ProtectedRoute>
              }
            />
            <Route
              path="/agenda"
              element={
                <ProtectedRoute>
                  <SchedulePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/ideias-de-post"
              element={
                <ProtectedRoute>
                  <PostIdeasPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chat"
              element={
                <ProtectedRoute>
                  <ChatPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/relatorios"
              element={
                <ProtectedRoute>
                  <ReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/minha-empresa"
              element={
                <ProtectedRoute>
                  <CompanyPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/minha-empresa/growth-system"
              element={
                <ProtectedRoute>
                  <GrowthSystemPage />
                </ProtectedRoute>
              }
            />
            <Route path="/planos" element={<PlansPage />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
