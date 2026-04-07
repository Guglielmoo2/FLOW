import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Calendar,
  Settings,
  Users,
  User,
  BarChart3,
  PlusCircle,
  Building2,
  LogOut
} from 'lucide-react';
import { useVenue } from '../context/VenueContext';
import { useAuth } from '../context/AuthContext';
import { cn } from '../lib/utils';
import { useNavigate } from 'react-router-dom';

const navItems = [
  { icon: Building2, label: 'Venues', path: '/' },
  { icon: LayoutDashboard, label: 'Executive Overview', path: '/dashboard' },
  { icon: Calendar, label: 'Agenda', path: '/agenda' },
  { icon: PlusCircle, label: 'Event Editor', path: '/event-editor' },
  { icon: Users, label: 'Staffing', path: '/staff' },
  { icon: BarChart3, label: 'Analytics', path: '/analytics' },
  { icon: User, label: 'Profile', path: '/profile' },
];

interface SidebarProps {
  width: number;
  setWidth: (width: number) => void;
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ width, setWidth, isCollapsed, setIsCollapsed }) => {
  const { selectedVenue, setSelectedVenue } = useVenue();
  const { signOut, user } = useAuth();
  const navigate = useNavigate();
  const isResizing = React.useRef(false);

  const handleSwitchVenue = () => {
    setSelectedVenue(null);
    navigate('/');
  };

  const handleSignOut = async () => {
    setSelectedVenue(null);
    await signOut();
    navigate('/login');
  };

  const startResizing = React.useCallback((e: React.MouseEvent) => {
    isResizing.current = true;
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', stopResizing);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  const stopResizing = React.useCallback(() => {
    isResizing.current = false;
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', stopResizing);
    document.body.style.cursor = 'default';
    document.body.style.userSelect = 'auto';
  }, []);

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isResizing.current) return;
    const newWidth = Math.min(Math.max(200, e.clientX), 400);
    setWidth(newWidth);
  }, [setWidth]);

  return (
    <>
      <aside 
        className={cn(
          "h-screen glass flex flex-col fixed left-0 top-0 z-50 border-r border-surface-accent transition-all duration-300 ease-in-out overflow-hidden",
          isCollapsed ? "-translate-x-full" : "translate-x-0"
        )}
        style={{ width: `${width}px` }}
      >
        {/* Resize Handle */}
        {!isCollapsed && (
          <div 
            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/30 transition-colors z-50 group"
            onMouseDown={startResizing}
          >
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-1 h-8 bg-surface-accent rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        )}

        <div className="p-6 pb-4">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center shadow-lg shadow-primary/20">
                <LayoutDashboard className="text-white w-5 h-5" />
              </div>
              <span className="text-base font-bold tracking-tight text-text-main whitespace-nowrap">Flow Manager</span>
            </div>
            <button 
              onClick={() => setIsCollapsed(true)}
              className="p-1.5 rounded-lg hover:bg-surface-accent text-text-muted hover:text-text-main transition-colors"
              title="Collapse Sidebar"
            >
              <LogOut className="w-4 h-4 rotate-180" />
            </button>
          </div>

        {selectedVenue && (
          <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 mb-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center shrink-0">
                <Building2 className="w-3 h-3 text-primary" />
              </div>
              <div className="flex-1 overflow-hidden">
                <p className="text-[8px] font-black text-primary uppercase tracking-widest leading-none">Active Venue</p>
                <p className="text-xs font-bold text-text-main truncate leading-tight mt-0.5">{selectedVenue.name}</p>
              </div>
            </div>
            <button 
              onClick={handleSwitchVenue}
              className="w-full py-1.5 rounded-xl bg-surface-soft hover:bg-surface-accent text-[8px] font-black text-text-muted uppercase tracking-widest transition-all"
            >
              Switch Venue
            </button>
          </div>
        )}
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-300 group whitespace-nowrap",
              isActive 
                ? "bg-surface-accent text-primary shadow-inner shadow-white/5" 
                : "text-text-muted hover:text-text-main hover:bg-surface-soft"
            )}
          >
            <item.icon className={cn(
              "w-4 h-4 transition-transform group-hover:scale-110 shrink-0",
              "group-hover:text-primary"
            )} />
            <span className="text-xs font-semibold tracking-tight">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-3 mt-auto">
        <div className="p-3 rounded-xl bg-surface-soft border border-surface-accent mb-3 overflow-hidden">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-r from-primary/20 to-secondary/20 border border-surface-accent flex items-center justify-center shrink-0">
              <span className="text-[10px] font-bold text-primary">
                {user?.email?.[0]?.toUpperCase() ?? '?'}
              </span>
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-xs font-semibold text-text-main truncate leading-none">{user?.email ?? '—'}</p>
            </div>
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg text-[10px] font-bold text-text-muted hover:text-text-main hover:bg-surface-accent transition-colors uppercase tracking-widest"
          >
            <LogOut className="w-3 h-3" />
            Sign Out
          </button>
        </div>
        
        <div className="px-3 py-1 flex items-center gap-2 text-[8px] text-text-muted opacity-50 uppercase tracking-widest font-black whitespace-nowrap">
          <Settings className="w-3 h-3" />
          System: Online
        </div>
      </div>
    </aside>

    {isCollapsed && (
      <button
        onClick={() => setIsCollapsed(false)}
        className="fixed left-4 top-4 z-[60] w-10 h-10 rounded-xl bg-surface-accent border border-surface-accent flex items-center justify-center text-text-muted hover:text-primary hover:border-primary/30 transition-all shadow-xl hover:scale-110 active:scale-95 group"
        title="Expand Sidebar"
      >
        <LayoutDashboard className="w-5 h-5 group-hover:rotate-12 transition-transform" />
      </button>
    )}
    </>
  );
};
