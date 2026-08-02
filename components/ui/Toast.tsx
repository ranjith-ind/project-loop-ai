'use client';
import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  type: ToastType;
  message: string;
  description?: string;
}

interface ToastContextValue {
  toast: {
    success: (message: string, description?: string) => void;
    error: (message: string, description?: string) => void;
    info: (message: string, description?: string) => void;
    warning: (message: string, description?: string) => void;
  };
}

const ToastContext = createContext<ToastContextValue | null>(null);

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};

export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((type: ToastType, message: string, description?: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev.slice(-2), { id, type, message, description }]);
    
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (message: string, description?: string) => addToast('success', message, description),
    error: (message: string, description?: string) => addToast('error', message, description),
    info: (message: string, description?: string) => addToast('info', message, description),
    warning: (message: string, description?: string) => addToast('warning', message, description),
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto bg-[#181818] border rounded-[12px] p-4 w-[360px] flex items-start gap-3 shadow-[0_4px_24px_rgba(0,0,0,0.6)] animate-[toastIn_0.3s_cubic-bezier(0.16,1,0.3,1)]
              ${t.type === 'success' ? 'border-[#16A34A]/30' : ''}
              ${t.type === 'error' ? 'border-[#DC2626]/30' : ''}
              ${t.type === 'warning' ? 'border-[#D97706]/30' : ''}
              ${t.type === 'info' ? 'border-[#2A2A2A]' : ''}
            `}
          >
            <div className="mt-0.5">
              {t.type === 'success' && <CheckCircle2 className="w-5 h-5 text-[#16A34A]" />}
              {t.type === 'error' && <XCircle className="w-5 h-5 text-[#DC2626]" />}
              {t.type === 'warning' && <AlertCircle className="w-5 h-5 text-[#D97706]" />}
              {t.type === 'info' && <Info className="w-5 h-5 text-[#A1A1AA]" />}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-[#FAFAFA] font-medium">{t.message}</p>
              {t.description && (
                <p className="text-xs text-[#71717A] mt-0.5">{t.description}</p>
              )}
            </div>
            <button
              onClick={() => removeToast(t.id)}
              className="ml-auto text-[#71717A] hover:text-[#FAFAFA]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
