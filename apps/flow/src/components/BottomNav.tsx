import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, Ticket, Map, MessageSquare, User } from 'lucide-react';
import { cn } from '../lib/utils';

const navItems = [
  { icon: Home,          path: '/',          label: 'Feed' },
  { icon: Ticket,        path: '/bookings',  label: 'Events' },
  { icon: Map,           path: '/map',       label: 'Map' },
  { icon: MessageSquare, path: '/messages',  label: 'Social' },
  { icon: User,          path: '/profile',   label: 'Profile' },
];

export const BottomNav: React.FC = () => {
  const location = useLocation();

  return (
    <nav className="fixed bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 w-[90%] max-w-[450px] rounded-full px-4 py-3 bg-slate-950/80 backdrop-blur-2xl z-50 flex justify-between items-center shadow-[0_10px_40px_rgba(0,0,0,0.6)] border border-white/10">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path;
        return (
          <NavLink
            key={item.path}
            to={item.path}
            className={cn(
              'flex flex-col items-center justify-center gap-1 px-3 py-2 rounded-full transition-all duration-300 active:scale-90',
              isActive
                ? 'bg-primary/20 text-primary shadow-[0_0_20px_rgba(204,151,255,0.3)]'
                : 'text-on-surface-variant hover:text-primary'
            )}
          >
            <item.icon size={22} fill={isActive ? 'currentColor' : 'none'} />
            <span className="text-[9px] font-bold uppercase tracking-widest">{item.label}</span>
          </NavLink>
        );
      })}
    </nav>
  );
};
