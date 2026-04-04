import React, { useState, useRef, useEffect } from 'react';
import { Bell, Search, Command, X, CheckCircle2, AlertCircle, Clock, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from '../lib/utils';
import { useTheme } from '../context/ThemeContext';

interface TopBarProps {
  title: string;
  subtitle?: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  time: string;
  type: 'info' | 'success' | 'warning';
  read: boolean;
}

const MOCK_NOTIFICATIONS: Notification[] = [
  {
    id: '1',
    title: 'Staffing Alert',
    message: 'Shift starting in 15 mins for Main Bar. 2 staff members haven\'t checked in.',
    time: '5m ago',
    type: 'warning',
    read: false
  },
  {
    id: '2',
    title: 'Revenue Goal Reached',
    message: 'Congratulations! "Neon Nights" event has surpassed the target revenue by 12%.',
    time: '1h ago',
    type: 'success',
    read: false
  },
  {
    id: '3',
    title: 'System Update',
    message: 'New analytics features are now available in your dashboard.',
    time: '3h ago',
    type: 'info',
    read: true
  }
];

export const TopBar: React.FC<TopBarProps> = ({ title, subtitle }) => {
  const { theme, toggleTheme } = useTheme();
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>(MOCK_NOTIFICATIONS);
  const notificationRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  return (
    <header className="h-20 glass-dark flex items-center justify-between px-8 sticky top-0 z-40">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-text-main">{title}</h1>
        {subtitle && <p className="text-sm text-text-muted">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-6">
        <div className="relative group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <Search className="w-4 h-4 text-text-muted group-focus-within:text-primary transition-colors" />
          </div>
          <input 
            type="text" 
            placeholder="Search venue, staff, or event..." 
            className="w-80 bg-white/5 border border-white/10 rounded-xl py-2.5 pl-11 pr-12 text-sm text-text-main focus:outline-none focus:ring-2 focus:ring-primary/50 transition-all"
          />
          <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none">
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded border border-white/10 bg-white/5 text-[10px] font-bold text-text-muted">
              <Command className="w-2.5 h-2.5" />
              K
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={toggleTheme}
            className="p-2.5 rounded-xl bg-surface-soft border border-surface-accent text-text-muted hover:text-text-main hover:bg-surface-accent transition-all relative group"
            title={theme === 'light' ? 'Switch to Night Mode' : 'Switch to Sun Mode'}
          >
            {theme === 'light' ? (
              <Moon className="w-5 h-5 group-hover:rotate-12 transition-transform" />
            ) : (
              <Sun className="w-5 h-5 group-hover:rotate-90 transition-transform" />
            )}
          </button>

          <div className="relative" ref={notificationRef}>
            <button 
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className={cn(
                "p-2.5 rounded-xl border transition-all relative",
                isNotificationsOpen 
                  ? "bg-primary/10 border-primary text-primary" 
                  : "bg-surface-soft border-surface-accent text-text-muted hover:text-text-main hover:bg-surface-accent"
              )}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 w-2 h-2 bg-secondary rounded-full border-2 border-surface animate-pulse"></span>
              )}
            </button>

          <AnimatePresence>
            {isNotificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute top-full right-0 mt-4 w-96 glass border border-surface-accent rounded-2xl shadow-2xl overflow-hidden z-50"
              >
                <div className="p-4 border-b border-surface-accent flex items-center justify-between bg-surface-soft">
                  <h3 className="text-sm font-bold text-text-main">Notifications</h3>
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={markAllAsRead}
                      className="text-[10px] font-bold text-primary uppercase tracking-widest hover:text-primary/80 transition-colors"
                    >
                      Mark all read
                    </button>
                    <button 
                      onClick={() => setIsNotificationsOpen(false)}
                      className="p-1 rounded-lg hover:bg-surface-accent text-text-muted transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                  {notifications.length > 0 ? (
                    <div className="divide-y divide-surface-accent">
                      {notifications.map((notification) => (
                        <div 
                          key={notification.id} 
                          className={cn(
                            "p-4 hover:bg-surface-soft transition-colors cursor-pointer relative group",
                            !notification.read && "bg-primary/5"
                          )}
                        >
                          {!notification.read && (
                            <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary"></div>
                          )}
                          <div className="flex gap-3">
                            <div className={cn(
                              "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                              notification.type === 'warning' ? "bg-amber-500/20 text-amber-500" :
                              notification.type === 'success' ? "bg-green-500/20 text-green-500" :
                              "bg-primary/20 text-primary"
                            )}>
                              {notification.type === 'warning' ? <AlertCircle className="w-4 h-4" /> :
                               notification.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> :
                               <Bell className="w-4 h-4" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <h4 className="text-xs font-bold text-text-main truncate">{notification.title}</h4>
                                <div className="flex items-center gap-1 text-[10px] text-text-muted whitespace-nowrap">
                                  <Clock className="w-2.5 h-2.5" />
                                  {notification.time}
                                </div>
                              </div>
                              <p className="text-[11px] text-text-muted leading-relaxed line-clamp-2">
                                {notification.message}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-12 flex flex-col items-center justify-center text-center">
                      <div className="w-12 h-12 rounded-2xl bg-surface-soft flex items-center justify-center text-text-muted mb-4">
                        <Bell className="w-6 h-6" />
                      </div>
                      <h4 className="text-sm font-bold text-text-main mb-1">All caught up!</h4>
                      <p className="text-xs text-text-muted">No new notifications at the moment.</p>
                    </div>
                  )}
                </div>

                {notifications.length > 0 && (
                  <div className="p-3 bg-surface-soft border-t border-surface-accent text-center">
                    <button 
                      onClick={clearNotifications}
                      className="text-[10px] font-bold text-text-muted uppercase tracking-widest hover:text-text-main transition-colors"
                    >
                      Clear all notifications
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  );
};
