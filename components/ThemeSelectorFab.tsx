
import React, { useState, useRef, useEffect } from 'react';
import type { BrandKit } from '../design-service';
import { Icon } from './icons';

interface ThemeSelectorFabProps {
    brandKits: BrandKit[];
    onSelect: (kit: BrandKit) => void;
    currentKitId?: string;
}

export const ThemeSelectorFab: React.FC<ThemeSelectorFabProps> = ({ brandKits, onSelect, currentKitId }) => {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="absolute bottom-6 left-6 z-50 flex flex-col items-start gap-2" ref={menuRef}>
            {isOpen && (
                <div className="mb-2 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-2 w-64 max-h-96 overflow-y-auto animate-subtle-fade-in origin-bottom-left">
                    <h3 className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase px-2 py-1 mb-1">Select Theme</h3>
                    <div className="space-y-1">
                        {brandKits.map(kit => (
                            <button
                                key={kit.id}
                                onClick={() => { onSelect(kit); setIsOpen(false); }}
                                className={`w-full flex items-center gap-3 p-2 rounded-md transition-colors ${currentKitId === kit.id ? 'bg-violet-100 dark:bg-violet-900/30' : 'hover:bg-gray-100 dark:hover:bg-gray-700'}`}
                            >
                                <div className="flex gap-0.5 shadow-sm rounded-sm overflow-hidden flex-shrink-0">
                                    {kit.colors.slice(0, 3).map((c, i) => (
                                        <div key={i} className="w-3 h-3" style={{ backgroundColor: c }} />
                                    ))}
                                </div>
                                <span className={`text-sm font-medium truncate ${currentKitId === kit.id ? 'text-violet-700 dark:text-violet-300' : 'text-gray-700 dark:text-gray-200'}`}>
                                    {kit.name}
                                </span>
                                {currentKitId === kit.id && <Icon name="check" className="w-3 h-3 text-violet-600 dark:text-violet-400 ml-auto" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-800 dark:text-white px-4 py-2 rounded-full shadow-lg border border-gray-200 dark:border-gray-700 transition-all active:scale-95 group"
                title="Change Theme"
            >
                <Icon name="paint-brush" className="w-4 h-4 text-violet-500 group-hover:rotate-12 transition-transform" />
                <span className="text-sm font-bold">Theme</span>
            </button>
        </div>
    );
};
