import React, { useState, useEffect, useMemo } from 'react';
// FIX: Corrected import for types
import type { SlideData, Presentation } from '../design-service';
import { Icon } from './icons';

interface CategorizeAndCopyModalProps {
    itemToCopy: SlideData | Presentation;
    itemSource?: 'internal' | 'external';
    userCategories: string[];
    onClose: () => void;
    onConfirm: (item: SlideData | Presentation, categories: string[]) => void;
    title: string;
    confirmButtonText: string;
}

export const CategorizeAndCopyModal: React.FC<CategorizeAndCopyModalProps> = ({ itemToCopy, itemSource, userCategories, onClose, onConfirm, title, confirmButtonText }) => {
    
    const getDefaultCategories = () => {
        if (itemSource === 'internal') return ['From My Org'];
        if (itemSource === 'external') return ['From 3rd Party'];
        const originalCategories = ('categories' in itemToCopy ? itemToCopy.categories : []) || [];
        return originalCategories.length > 0 ? originalCategories : [];
    };

    const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set(getDefaultCategories()));
    const [newCategoryInput, setNewCategoryInput] = useState('');
    
    useEffect(() => {
        setSelectedCategories(new Set(getDefaultCategories()));
    }, [itemToCopy]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [onClose]);

    const handleSave = () => {
        onConfirm(itemToCopy, Array.from(selectedCategories));
    };

    const handleToggleCategory = (category: string) => {
        const newSet = new Set(selectedCategories);
        if (newSet.has(category)) {
            newSet.delete(category);
        } else {
            newSet.add(category);
        }
        setSelectedCategories(newSet);
    };
    
    const handleAddNewCategory = () => {
        const cat = newCategoryInput.trim();
        if (cat && !userCategories.includes(cat) && !selectedCategories.has(cat)) {
            const newSet = new Set(selectedCategories);
            newSet.add(cat);
            setSelectedCategories(newSet);
            setNewCategoryInput('');
        }
    };
    
    const combinedCategories = useMemo(() => {
        return [...new Set([...userCategories, ...Array.from(selectedCategories)])].sort();
    }, [userCategories, selectedCategories]);

    
    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
            <div className="bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 w-full max-w-md rounded-xl shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                     <h2 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h2>
                </header>
                <main className="p-6 space-y-4">
                     <p className="text-sm text-gray-500 dark:text-gray-400">Add "{itemToCopy.name}" to one or more categories.</p>
                     
                     <div className="max-h-48 overflow-y-auto space-y-2 pr-2 border-y border-gray-200 dark:border-gray-700 py-2">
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

                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={newCategoryInput}
                            onChange={e => setNewCategoryInput(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && handleAddNewCategory()}
                            placeholder="Create new category..."
                            className="w-full bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-1 focus:ring-violet-500 text-sm"
                         />
                         <button onClick={handleAddNewCategory} className="px-3 py-1 rounded-lg bg-gray-200 hover:bg-gray-300 font-semibold text-sm text-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white">Add</button>
                    </div>

                </main>
                 <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm">Cancel</button>
                    <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">{confirmButtonText}</button>
                </footer>
            </div>
        </div>
    )
};