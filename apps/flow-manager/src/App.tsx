import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { VenueSelection } from './pages/VenueSelection';
import { Dashboard } from './pages/Dashboard';
import { Operations } from './pages/Operations';
import { EventsAgenda } from './pages/EventsAgenda';
import { EventEditor } from './pages/EventEditor';
import { Analytics } from './pages/Analytics';
import { AIInsights } from './pages/AIInsights';
import { Staffing } from './pages/Staffing';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';
import { ThinkingAssistant } from './components/ThinkingAssistant';
import { VenueProvider, useVenue } from './context/VenueContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SidebarProvider, useSidebar } from './context/SidebarContext';
import { cn } from './lib/utils';

// Requires auth only (used for venue selection screen)
const AuthRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return null;
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;
  return <>{children}</>;
};

// Requires auth + a selected venue (used for all inner pages)
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { session, loading } = useAuth();
  const { selectedVenue } = useVenue();
  const location = useLocation();

  if (loading) return null;
  if (!session) return <Navigate to="/login" state={{ from: location }} replace />;
  if (!selectedVenue) return <Navigate to="/" state={{ from: location }} replace />;

  return <>{children}</>;
};

function AppContent() {
  const { selectedVenue } = useVenue();
  const location = useLocation();
  const { session, loading: authLoading } = useAuth();
  const { sidebarWidth, setSidebarWidth, isCollapsed, setIsCollapsed } = useSidebar();
  const isVenueSelection = location.pathname === '/';
  const isEventEditor = location.pathname === '/event-editor';
  const isLogin = location.pathname === '/login';
  const shouldShowSidebar = !isVenueSelection && !isEventEditor && !isLogin && !!session;

  if (authLoading) return null;

  const effectiveWidth = isCollapsed ? 0 : sidebarWidth;

  return (
    <div className="flex min-h-screen bg-surface text-white selection:bg-primary/30 selection:text-primary">
      {shouldShowSidebar && (
        <Sidebar 
          width={sidebarWidth} 
          setWidth={setSidebarWidth} 
          isCollapsed={isCollapsed}
          setIsCollapsed={setIsCollapsed}
        />
      )}
      
      <div 
        className={cn("flex-1 flex flex-col relative transition-all duration-300 ease-in-out")}
        style={{ marginLeft: shouldShowSidebar ? `${effectiveWidth}px` : '0px' }}
      >
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<AuthRoute><VenueSelection /></AuthRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/operations" element={<ProtectedRoute><Operations /></ProtectedRoute>} />
          <Route path="/agenda" element={<ProtectedRoute><EventsAgenda /></ProtectedRoute>} />
          <Route path="/event-editor" element={<ProtectedRoute><EventEditor /></ProtectedRoute>} />
          <Route path="/analytics" element={<ProtectedRoute><Analytics /></ProtectedRoute>} />
          <Route path="/ai-insights" element={<ProtectedRoute><AIInsights /></ProtectedRoute>} />
          <Route path="/staff" element={<ProtectedRoute><Staffing /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        
        <ThinkingAssistant />
      </div>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <VenueProvider>
          <SidebarProvider>
            <Router>
              <AppContent />
            </Router>
          </SidebarProvider>
        </VenueProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
