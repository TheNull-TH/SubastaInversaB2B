import React, { useEffect } from 'react';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showCloseButton?: boolean;
}

const sizes: Record<string, string> = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl' };

export function Modal({ isOpen, onClose, title, children, size = 'md', showCloseButton = true }: ModalProps): React.ReactElement | null {
  const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
  useEffect(() => {
    if (isOpen) { document.addEventListener('keydown', handleKeyDown); document.body.style.overflow = 'hidden'; }
    return () => { document.removeEventListener('keydown', handleKeyDown); document.body.style.overflow = ''; };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className={`relative bg-white rounded-xl shadow-lg w-full ${sizes[size]} animate-in`}>
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between p-4 border-b border-slate-200">
            {title && <h2 className="text-lg font-semibold text-slate-900">{title}</h2>}
            {showCloseButton && <button onClick={onClose} className="p-1 rounded-md hover:bg-slate-100 transition-colors"><svg className="w-5 h-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>}
          </div>
        )}
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}