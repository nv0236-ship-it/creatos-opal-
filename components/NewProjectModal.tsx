import React from 'react';
import { Icon } from './icons';

interface NewProjectModalProps {
    isOpen: boolean;
    onClose: () => void;
    onChooseType: (type: 'presentation' | 'deck') => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({ isOpen, onClose, onChooseType }) => {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 w-full max-w-lg rounded-xl shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create a new project</h2>
                        <button onClick={onClose} className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                            <Icon name="x" className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                        </button>
                    </div>
                </header>
                <main className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button onClick={() => onChooseType('presentation')} className="p-6 bg-gray-100 dark:bg-gray-800/50 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10 text-left transition-colors">
                        <Icon name="play" className="w-8 h-8 text-violet-500 dark:text-violet-400 mb-2"/>
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">Presentation</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Create a standard slide deck for a presentation.</p>
                    </button>
                    <button onClick={() => onChooseType('deck')} className="p-6 bg-gray-100 dark:bg-gray-800/50 rounded-lg border-2 border-gray-200 dark:border-gray-700 hover:border-sky-500 hover:bg-sky-50 dark:hover:bg-sky-500/10 text-left transition-colors">
                        <Icon name="collection" className="w-8 h-8 text-sky-500 dark:text-sky-400 mb-2"/>
                        <h3 className="font-bold text-lg text-gray-900 dark:text-white">Deck Template</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Build a reusable template for future presentations.</p>
                    </button>
                </main>
            </div>
        </div>
    );
};