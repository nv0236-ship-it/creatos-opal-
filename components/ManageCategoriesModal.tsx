
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Icon } from './icons';
import { Modal } from './Modal';
import { SYSTEM_CATEGORIES } from '../design-service/constants';

interface ManageCategoriesModalProps {
    isOpen: boolean;
    onClose: () => void;
    itemName: string;
    itemCategories: string[];
    allUserCategories: string[];
    onSave: (categories: string[]) => void;
}

const CategoryChip: React.FC<{ label: string, onRemove: () => void, isSystem?: boolean }> = ({ label, onRemove, isSystem }) => (
    <div className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all animate-subtle-fade-in ${isSystem ? 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800' : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'}`}>
        <span>{label}</span>
        <button onClick={onRemove} className="hover:text-red-500 focus:outline-none ml-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 p-0.5">
            <Icon name="x" className="w-3 h-3" />
        </button>
    </div>
);

export const ManageCategoriesModal: React.FC<ManageCategoriesModalProps> = ({ isOpen, onClose, itemName, itemCategories, allUserCategories, onSave }) => {
    const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set<string>());
    const [inputValue, setInputValue] = useState('');
    const [isDropdownOpen, setIsDropdownOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            setSelectedCategories(new Set(itemCategories));
            setInputValue('');
            setIsDropdownOpen(false);
        }
    }, [isOpen, itemCategories]);

    // Combine system and user categories for the dropdown, removing duplicates and selected ones
    const availableCategories = useMemo<string[]>(() => {
        const query = inputValue.toLowerCase().trim();
        const all: string[] = Array.from(new Set([...SYSTEM_CATEGORIES, ...allUserCategories]));
        
        return all.filter((cat: string) => 
            !selectedCategories.has(cat) && 
            cat.toLowerCase().includes(query)
        ).sort();
    }, [allUserCategories, selectedCategories, inputValue]);

    const handleAddCategory = (category: string) => {
        // Case-insensitive check to prevent duplicates
        const normalized = category.trim();
        if (!normalized) return;
        
        const existing = Array.from(selectedCategories).find((c: string) => c.toLowerCase() === normalized.toLowerCase());
        
        if (!existing) {
            const newSet = new Set(selectedCategories);
            // Capitalize first letter for new entries if not in system list
            const formatted = SYSTEM_CATEGORIES.includes(normalized) ? normalized : (normalized.charAt(0).toUpperCase() + normalized.slice(1));
            newSet.add(formatted);
            setSelectedCategories(newSet);
        }
        setInputValue('');
        inputRef.current?.focus();
    };

    const handleRemoveCategory = (category: string) => {
        const newSet = new Set(selectedCategories);
        newSet.delete(category);
        setSelectedCategories(newSet);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            if (inputValue.trim()) {
                handleAddCategory(inputValue);
            }
        } else if (e.key === 'Backspace' && !inputValue && selectedCategories.size > 0) {
            // Remove last tag on backspace if input empty
            const last = Array.from(selectedCategories).pop();
            if (last) handleRemoveCategory(last as string);
        }
    };

    // Close dropdown on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node) && !inputRef.current?.contains(event.target as Node)) {
                setIsDropdownOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleConfirmSave = () => {
        onSave(Array.from(selectedCategories));
        onClose();
    };

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-lg">
             <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white truncate pr-4">Manage Categories</h2>
                <button onClick={onClose} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
                    <Icon name="x" className="w-5 h-5" />
                </button>
            </header>
            
            <main className="p-6">
                 <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                     Categorize "<span className="font-semibold text-gray-700 dark:text-gray-300">{itemName}</span>" to help the AI find it later.
                 </p>
                 
                 <div className="flex flex-col gap-3 relative">
                     {/* Tags Area - Now styled to look like a modern tag input */}
                     <div 
                        className="flex flex-wrap gap-2 p-3 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg min-h-[50px] focus-within:ring-2 focus-within:ring-violet-500 focus-within:border-transparent transition-all cursor-text"
                        onClick={() => inputRef.current?.focus()}
                     >
                         {Array.from(selectedCategories).map((cat: string) => (
                             <CategoryChip 
                                key={cat} 
                                label={cat} 
                                onRemove={() => handleRemoveCategory(cat)} 
                                isSystem={SYSTEM_CATEGORIES.includes(cat)}
                             />
                         ))}
                         <input
                            ref={inputRef}
                            type="text"
                            value={inputValue}
                            onChange={e => { setInputValue(e.target.value); setIsDropdownOpen(true); }}
                            onFocus={() => setIsDropdownOpen(true)}
                            onKeyDown={handleKeyDown}
                            placeholder={selectedCategories.size === 0 ? "Search or create category..." : ""}
                            className="flex-1 min-w-[120px] bg-transparent outline-none text-sm text-gray-900 dark:text-white placeholder:text-gray-400"
                         />
                     </div>

                    {/* Dropdown Suggestions */}
                    {isDropdownOpen && (
                        <div ref={dropdownRef} className="absolute top-full left-0 right-0 mt-1 max-h-60 overflow-y-auto border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-[#1F2437] shadow-lg z-50 animate-subtle-fade-in">
                            {availableCategories.length === 0 && inputValue.trim() && (
                                <button 
                                    onClick={() => handleAddCategory(inputValue)}
                                    className="w-full text-left px-4 py-3 text-sm text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-900/20 font-bold flex items-center gap-2"
                                >
                                    <Icon name="plus" className="w-4 h-4"/>
                                    Create new "{inputValue}"
                                </button>
                            )}
                            
                            {availableCategories.length > 0 && (
                                <>
                                    <div className="px-4 py-1.5 text-[10px] font-bold text-gray-500 uppercase bg-gray-50 dark:bg-gray-800/50 sticky top-0 tracking-wider">Suggestions</div>
                                    {availableCategories.map((cat: string) => (
                                        <button
                                            key={cat}
                                            onClick={() => handleAddCategory(cat)}
                                            className="w-full text-left px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-between group transition-colors"
                                        >
                                            <span>{cat}</span>
                                            {SYSTEM_CATEGORIES.includes(cat) && <span className="text-[10px] bg-gray-200 dark:bg-gray-600 px-1.5 py-0.5 rounded text-gray-500 dark:text-gray-300 font-medium">System</span>}
                                        </button>
                                    ))}
                                </>
                            )}
                            
                            {availableCategories.length === 0 && !inputValue.trim() && (
                                <div className="p-4 text-center text-sm text-gray-500">Type to search or create...</div>
                            )}
                        </div>
                    )}
                 </div>
            </main>
            
             <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 bg-gray-50 dark:bg-gray-800/30 rounded-b-xl">
                <button onClick={onClose} className="px-4 py-2 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 font-semibold text-sm transition-colors">Cancel</button>
                <button onClick={handleConfirmSave} className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white shadow-md transition-colors">Save Changes</button>
            </footer>
        </Modal>
    );
};
