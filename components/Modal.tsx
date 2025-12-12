
import React, { useEffect } from 'react';
import { Icon } from './icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  containerClassName?: string;
  showCloseButton?: boolean;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, children, containerClassName, showCloseButton = true }) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4"
      onClick={onClose}
      aria-modal="true"
      role="dialog"
    >
      <div
        className={`relative bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 w-full rounded-xl shadow-2xl flex flex-col max-h-[95vh] ${containerClassName}`}
        onClick={e => e.stopPropagation()}
      >
        {showCloseButton && (
            <button
                onClick={onClose}
                className="absolute top-3 right-3 p-2 rounded-full bg-gray-200 hover:bg-red-500 hover:text-white dark:bg-gray-700 dark:hover:bg-red-500 text-gray-600 dark:text-gray-300 z-50 shadow-md transition-all duration-200 transform hover:scale-110 hover:rotate-90"
                aria-label="Close modal"
            >
                <Icon name="x" className="w-5 h-5" />
            </button>
        )}
        {children}
      </div>
    </div>
  );
};
