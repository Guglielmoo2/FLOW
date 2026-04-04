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
import { ThinkingAssistant } from './components/ThinkingAssistant';
import { VenueProvider, useVenue } from './context/VenueContext';
import { ThemeProvider } from './context/ThemeContext';
import { SidebarProvider, useSidebar } from './context/SidebarContext';
import { cn } from './lib/utils';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { selectedVenue } = useVenue();
  const location = useLocation();

  if (!selectedVenue) {
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

function AppContent() {
  const { selectedVenue } = useVenue();
  const location = useLocation();
  const isVenueSelection = location.pathname === '/';
  const isEventEditor = location.pathname === '/event-editor';
  const shouldShowSidebar = !isVenueSelection && !isEventEditor;
  const { sidebarWidth, setSidebarWidth, isCollapsed, setIsCollapsed } = useSidebar();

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
          <Route path="/" element={<VenueSelection />} />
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
      <VenueProvider>
        <SidebarProvider>
          <Router>
            <AppContent />
          </Router>
        </SidebarProvider>
      </VenueProvider>
    </ThemeProvider>
  );
}

export default App;
