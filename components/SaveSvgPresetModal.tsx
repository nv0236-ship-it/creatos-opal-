import React, { useState } from 'react';
import { Modal } from './Modal';

interface SaveSvgPresetModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (name: string) => void;
}

export const SaveSvgPresetModal: React.FC<SaveSvgPresetModalProps> = ({ isOpen, onClose, onSave }) => {
    const [name, setName] = useState('');

    const handleSave = () => {
        if (name.trim()) {
            onSave(name.trim());
            setName('');
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-md">
            <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Save SVG Preset</h2>
            </header>
            <main className="p-6 space-y-4">
                <p className="text-sm text-gray-500 dark:text-gray-400">Give your new preset a name so you can find it later in the 'Add Shape' menu.</p>
                <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., 'Company Logo'"
                    className="w-full bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-3 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500"
                    onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                    autoFocus
                />
            </main>
            <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700/80 font-semibold text-sm">Cancel</button>
                <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Save Preset</button>
            </footer>
        </Modal>
    );
};