import React from 'react';
import { BrowserRouter, Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { BottomNav } from './components/BottomNav';
import { Home } from './pages/Home';
import { EventDetail } from './pages/EventDetail';
import { Login } from './pages/Login';
import { Bookings } from './pages/Bookings';
import { Map } from './pages/Map';
import { Messages } from './pages/Messages';
import { Profile } from './pages/Profile';

const SWIPE_NAV = ['/', '/bookings', '/map', '/messages', '/profile'];

const PageWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();
  // Map page has its own drag — disable swipe there
  const isMap = location.pathname === '/map';

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (isMap) return;
    const threshold = 80;
    const velocity = 400;
    const idx = SWIPE_NAV.indexOf(location.pathname);
    if (idx === -1) return;

    if (info.offset.x < -threshold || info.velocity.x < -velocity) {
      if (idx < SWIPE_NAV.length - 1) navigate(SWIPE_NAV[idx + 1]);
    } else if (info.offset.x > threshold || info.velocity.x > velocity) {
      if (idx > 0) navigate(SWIPE_NAV[idx - 1]);
    }
  };

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, x: 16 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -16 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        drag={isMap ? false : 'x'}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.15}
        onDragEnd={handleDragEnd}
        className="min-h-screen w-full touch-pan-y"
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

const ConditionalBottomNav: React.FC = () => {
  const location = useLocation();
  const hide = ['/login', '/event/'].some((p) => location.pathname.startsWith(p));
  if (hide) return null;
  return <BottomNav />;
};

function AppRoutes() {
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  return (
    <div className="app-container overflow-hidden">
      <Routes>
        <Route path="/login"          element={<PageWrapper><Login /></PageWrapper>} />
        <Route path="/"               element={<PageWrapper><Home /></PageWrapper>} />
        <Route path="/event/:eventId" element={<PageWrapper><EventDetail /></PageWrapper>} />
        <Route path="/bookings"       element={<PageWrapper><Bookings /></PageWrapper>} />
        <Route path="/map"            element={<PageWrapper><Map /></PageWrapper>} />
        <Route path="/messages"       element={<PageWrapper><Messages /></PageWrapper>} />
        <Route path="/profile"        element={<PageWrapper><Profile /></PageWrapper>} />
      </Routes>
      <ConditionalBottomNav />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
