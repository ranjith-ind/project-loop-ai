'use client';
import { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  footer?: React.ReactNode;
}

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
};

export const Modal = ({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
}: ModalProps) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (open && e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div 
      className="fixed inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div 
        className={`bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full shadow-[0_24px_80px_rgba(0,0,0,0.8)] animate-[scaleIn_0.2s_ease-out] ${sizes[size]}`}
        onClick={e => e.stopPropagation()}
      >
        {(title || description) && (
          <div className="flex justify-between items-start p-6 border-b border-[#222222]">
            <div>
              {title && <h2 className="text-base font-semibold text-[#FAFAFA] font-display">{title}</h2>}
              {description && <p className="text-sm text-[#71717A] mt-0.5">{description}</p>}
            </div>
            <button onClick={onClose} className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">
              <X className="w-5 h-5" />
            </button>
          </div>
        )}
        <div className="p-6">
          {children}
        </div>
        {footer && (
          <div className="p-6 border-t border-[#222222]">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
