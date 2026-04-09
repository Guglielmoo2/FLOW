import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface HeaderProps {
  title: string;
  showBack?: boolean;
  onBack?: () => void;
  right?: React.ReactNode;
  /** Alias for right — matches the design reference prop name */
  rightAction?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({ title, showBack, onBack, right, rightAction }) => {
  const actions = right ?? rightAction;
  const navigate = useNavigate();

  return (
    <header className="fixed top-0 w-full max-w-[500px] z-50 bg-background/80 backdrop-blur-xl flex items-center justify-between px-5 h-[calc(4rem+env(safe-area-inset-top,0px))] pt-[env(safe-area-inset-top,0px)] border-b border-white/5">
      <div className="flex items-center gap-3 min-w-0">
        {showBack && (
          <button
            onClick={onBack ?? (() => navigate(-1))}
            className="p-2 -ml-2 rounded-full text-on-surface-variant active:scale-90 transition-transform"
          >
            <ArrowLeft size={22} />
          </button>
        )}
        <h1 className="font-headline font-bold text-lg text-on-surface truncate">{title}</h1>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
};
