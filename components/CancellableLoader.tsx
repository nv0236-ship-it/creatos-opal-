import React from 'react';

interface CancellableLoaderProps {
  onCancel: () => void;
  text: string;
}

export const CancellableLoader: React.FC<CancellableLoaderProps> = ({ onCancel, text }) => {
  return (
    <div className="absolute inset-0 bg-gray-900/60 dark:bg-black/60 flex flex-col items-center justify-center rounded-lg z-30">
        <div className="relative group cursor-pointer" onClick={onCancel} title="Cancel generation">
            <div className="w-12 h-12 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div>
            <div
                className="absolute inset-0 flex items-center justify-center bg-transparent rounded-full opacity-0 group-hover:opacity-100 group-hover:bg-black/50 transition-opacity"
            >
                <div className="w-5 h-5 bg-white"></div>
            </div>
        </div>
        <p className="mt-4 text-lg font-semibold text-white animate-pulse-fast">{text}</p>
        <p className="text-xs text-gray-300 mt-1">Click spinner to cancel</p>
    </div>
  );
};