import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';

interface ClipPathModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialValue: string;
    onSave: (clipPath: string) => void;
}

const PRESETS = {
    'Circle': 'circle(50% at 50% 50%)',
    'Star': 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
    'Rhombus': 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
    'Bevel': 'polygon(20% 0%, 80% 0%, 100% 20%, 100% 80%, 80% 100%, 20% 100%, 0% 80%, 0% 20%)',
    'Left Arrow': 'polygon(40% 0%, 40% 20%, 100% 20%, 100% 80%, 40% 80%, 40% 100%, 0% 50%)',
};

export const ClipPathModal: React.FC<ClipPathModalProps> = ({ isOpen, onClose, initialValue, onSave }) => {
    const [clipPath, setClipPath] = useState(initialValue);
    useEffect(() => { setClipPath(initialValue); }, [initialValue, isOpen]);

    const handleSave = () => { onSave(clipPath); onClose(); };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-xl">
             <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Apply Clip Path</h2>
            </header>
            <main className="p-6 space-y-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Paste a CSS `clip-path` value from a tool like <a href="https://bennettfeely.com/clippy/" target="_blank" rel="noopener noreferrer" className="text-violet-500 hover:underline">Clippy</a>, or use a preset.
                </p>
                <textarea
                    value={clipPath}
                    onChange={e => setClipPath(e.target.value)}
                    className="w-full h-24 font-mono text-sm bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2"
                    placeholder="e.g., circle(50% at 50% 50%)"
                />
                <div className="flex flex-wrap gap-2">
                    {Object.entries(PRESETS).map(([name, value]) => (
                        <button key={name} onClick={() => setClipPath(value)} className="px-3 py-1.5 text-xs rounded-md bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 font-semibold">{name}</button>
                    ))}
                    <button onClick={() => setClipPath('')} className="px-3 py-1.5 text-xs rounded-md bg-red-500/20 text-red-500 hover:bg-red-500/30 font-semibold">Clear</button>
                </div>
            </main>
             <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700/80 font-semibold text-sm">Cancel</button>
                <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Apply & Close</button>
            </footer>
        </Modal>
    );
};