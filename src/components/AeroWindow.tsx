import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface AeroWindowProps {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  onClose?: () => void;
  onMinimize?: () => void;
  width?: string;
  maxWidth?: string;
  className?: string;
  darkGlass?: boolean;
}

export const AeroWindow: React.FC<AeroWindowProps> = ({
  title,
  icon,
  children,
  onClose,
  width = 'w-full',
  maxWidth = 'max-w-2xl',
  className = '',
}) => {
  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className={`relative z-30 ${width} ${maxWidth} term-window text-sm ${className}`}
    >
      {/* Clean Modal Titlebar */}
      <div className="term-titlebar flex items-center justify-between px-4 py-3 select-none">
        <div className="flex items-center gap-2.5 min-w-0 pr-3">
          {icon && <span className="cb-accent-text shrink-0">{icon}</span>}
          <h2 className="font-semibold text-slate-100 truncate text-sm tracking-tight">
            {title}
          </h2>
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Modal Content */}
      <div className="p-4 sm:p-6 text-slate-200">{children}</div>
    </div>
  );
};
