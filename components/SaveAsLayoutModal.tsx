import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';

interface SaveAsLayoutModalProps {
    isOpen: boolean;
    onClose: () => void;
    slideName: string;
    userCategories: string[];
    onSave: (name: string, categories: string[]) => void;
}

export const SaveAsLayoutModal: React.FC<SaveAsLayoutModalProps> = ({ isOpen, onClose, slideName, userCategories, onSave }) => {
    const [name, setName] = useState(slideName);
    const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
    const [newCategoryInput, setNewCategoryInput] = useState('');

    useEffect(() => {
        if (isOpen) {
            setName(slideName);
            setSelectedCategories(new Set());
            setNewCategoryInput('');
        }
    }, [isOpen, slideName]);

    const handleToggleCategory = (category: string) => {
        const newSet = new Set(selectedCategories);
        if (newSet.has(category)) {
            newSet.delete(category);
        } else {
            newSet.add(category);
        }
        setSelectedCategories(newSet);
    };
    
    const combinedCategories = useMemo(() => {
        return [...new Set([...userCategories, ...Array.from(selectedCategories)])].sort();
    }, [userCategories, selectedCategories]);

    const handleAddNewCategory = () => {
        const cat = newCategoryInput.trim();
        if (cat && !combinedCategories.includes(cat)) {
            const newSet = new Set(selectedCategories);
            newSet.add(cat);
            setSelectedCategories(newSet);
            setNewCategoryInput('');
        }
    };

    const handleConfirmSave = () => {
        if (name.trim()) {
            onSave(name.trim(), Array.from(selectedCategories));
            onClose();
        }
    };

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-md">
            <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Save as Layout</h2>
            </header>
            <main className="p-6 space-y-4">
                <div>
                    <label htmlFor="layoutName" className="text-sm font-semibold text-gray-500 dark:text-gray-400">Layout Name</label>
                    <input
                        id="layoutName"
                        type="text"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        className="mt-1 w-full bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-1 focus:ring-violet-500"
                        autoFocus
                    />
                </div>
                <div>
                    <label className="text-sm font-semibold text-gray-500 dark:text-gray-400">Categories</label>
                    <div className="mt-2 max-h-40 overflow-y-auto space-y-2 pr-2 border-y border-gray-200 dark:border-gray-700 py-2">
                        {combinedCategories.map(cat => (
                            <label key={cat} className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={selectedCategories.has(cat)}
                                    onChange={() => handleToggleCategory(cat)}
                                    className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700 border-gray-400 dark:border-gray-500 text-violet-600 focus:ring-violet-500"
                                />
                                <span className="text-gray-800 dark:text-gray-200">{cat}</span>
                            </label>
                        ))}
                    </div>
                </div>
                 <div className="flex gap-2">
                    <input
                        type="text"
                        value={newCategoryInput}
                        onChange={e => setNewCategoryInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddNewCategory()}
                        placeholder="Create new category..."
                        className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-1 focus:ring-violet-500 text-sm"
                     />
                     <button onClick={handleAddNewCategory} disabled={!newCategoryInput.trim()} className="px-3 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 font-semibold text-sm text-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white disabled:opacity-50">Add</button>
                </div>
            </main>
            <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm">Cancel</button>
                <button onClick={handleConfirmSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Save Layout</button>
            </footer>
        </Modal>
    );
};
