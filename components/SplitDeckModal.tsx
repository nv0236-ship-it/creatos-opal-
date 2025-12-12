
import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';
import { SlideDisplay } from './SlideDisplay';
import { type Presentation, type SlideData, getSlideTitle } from '../design-service';
import { useLibraryContext } from '../context/LibraryContext';

export interface SplitOptions {
    selectedSlideIds: string[];
    namingPrefix: string;
    namingSuffix: 'title' | 'number';
    outputOptions: {
        saveAsTemplates: boolean;
        saveAsDecks: boolean;
    };
    categories: string[];
}

interface SplitDeckModalProps {
    isOpen: boolean;
    onClose: () => void;
    deck: Presentation;
    onConfirm: (options: SplitOptions) => void;
}

const SlideThumbnail: React.FC<{
    slide: SlideData;
    isSelected: boolean;
    onToggle: () => void;
}> = ({ slide, isSelected, onToggle }) => {
    return (
        <div className="relative group cursor-pointer" onClick={onToggle}>
            <div className={`aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg overflow-hidden border-2 transition-all duration-200 ${isSelected ? 'border-violet-500' : 'border-gray-300 dark:border-gray-700'}`}>
                <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                    <SlideDisplay slideData={slide} />
                </div>
            </div>
            <div className={`absolute inset-0 rounded-lg transition-colors ${isSelected ? 'bg-violet-500/30' : 'bg-black/50 opacity-0 group-hover:opacity-100'}`}>
                <div className={`absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white transition-colors ${isSelected ? 'bg-violet-600' : 'bg-black/30'}`}>
                    {isSelected && <Icon name="check" className="w-4 h-4 text-white" />}
                </div>
            </div>
        </div>
    );
};

export const SplitDeckModal: React.FC<SplitDeckModalProps> = ({ isOpen, onClose, deck, onConfirm }) => {
    const { userCategories } = useLibraryContext();
    const [selectedSlideIds, setSelectedSlideIds] = useState<Set<string>>(new Set());
    const [namingPrefix, setNamingPrefix] = useState(deck.name || 'Split Slide');
    const [namingSuffix, setNamingSuffix] = useState<'title' | 'number'>('title');
    const [outputOptions, setOutputOptions] = useState({ saveAsTemplates: true, saveAsDecks: false });
    const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set(deck.categories || []));
    const [newCategoryInput, setNewCategoryInput] = useState('');

    useEffect(() => {
        if (isOpen) {
            setSelectedSlideIds(new Set(deck.slides.map(s => s.id!)));
            setNamingPrefix(deck.name || 'Split Slide');
            setOutputOptions({ saveAsTemplates: true, saveAsDecks: false });
            setSelectedCategories(new Set(deck.categories || []));
        }
    }, [isOpen, deck]);

    const handleToggleSlide = (slideId: string) => {
        setSelectedSlideIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(slideId)) newSet.delete(slideId);
            else newSet.add(slideId);
            return newSet;
        });
    };

    const handleToggleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            setSelectedSlideIds(new Set(deck.slides.map(s => s.id!)));
        } else {
            setSelectedSlideIds(new Set());
        }
    };
    
    const handleToggleCategory = (category: string) => {
        const newSet = new Set(selectedCategories);
        if (newSet.has(category)) newSet.delete(category);
        else newSet.add(category);
        setSelectedCategories(newSet);
    };

    const handleAddNewCategory = () => {
        const cat = newCategoryInput.trim();
        if (cat) {
            const newSet = new Set(selectedCategories);
            newSet.add(cat);
            setSelectedCategories(newSet);
            setNewCategoryInput('');
        }
    };
    
    const combinedCategories = useMemo(() => {
        return [...new Set([...userCategories, ...Array.from(selectedCategories)])].sort();
    }, [userCategories, selectedCategories]);

    const isValid = selectedSlideIds.size > 0 && (outputOptions.saveAsTemplates || outputOptions.saveAsDecks);

    const handleConfirmClick = () => {
        if (!isValid) return;
        onConfirm({
            selectedSlideIds: Array.from(selectedSlideIds),
            namingPrefix,
            namingSuffix,
            outputOptions,
            categories: Array.from(selectedCategories)
        });
        onClose();
    };

    const exampleName = useMemo(() => {
        const firstSelectedSlide = deck.slides.find(s => selectedSlideIds.has(s.id!));
        if (!firstSelectedSlide) return `${namingPrefix}...`;
        const suffix = namingSuffix === 'title' ? (getSlideTitle(firstSelectedSlide) || 'Slide') : '1';
        return `${namingPrefix} - ${suffix}`;
    }, [namingPrefix, namingSuffix, selectedSlideIds, deck.slides]);

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-5xl h-[90vh]">
            <div className="flex flex-col h-full">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white">Split "{deck.name}" into Individual Items</h2>
                </header>

                <main className="flex-1 flex overflow-hidden">
                    <div className="w-2/3 p-6 border-r border-gray-200 dark:border-gray-700 flex flex-col">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200">Select slides to split</h3>
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                                <input
                                    type="checkbox"
                                    checked={selectedSlideIds.size === deck.slides.length}
                                    onChange={handleToggleSelectAll}
                                    className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700 border-gray-400 dark:border-gray-500 text-violet-600 focus:ring-violet-500"
                                />
                                Select All
                            </label>
                        </div>
                        <div className="flex-1 overflow-y-auto pr-2 -mr-4">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                                {deck.slides.map(slide => (
                                    <SlideThumbnail key={slide.id} slide={slide} isSelected={selectedSlideIds.has(slide.id!)} onToggle={() => handleToggleSlide(slide.id!)} />
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="w-1/3 p-6 flex flex-col space-y-6 overflow-y-auto">
                        <div>
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Naming Options</h3>
                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Prefix</label>
                                    <input type="text" value={namingPrefix} onChange={e => setNamingPrefix(e.target.value)} className="w-full mt-1 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm"/>
                                </div>
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400">Suffix</label>
                                    <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg mt-1">
                                        <button onClick={() => setNamingSuffix('title')} className={`flex-1 text-center py-1 rounded-md text-xs font-semibold ${namingSuffix === 'title' ? 'bg-white dark:bg-gray-700 shadow' : ''}`}>Slide Title</button>
                                        <button onClick={() => setNamingSuffix('number')} className={`flex-1 text-center py-1 rounded-md text-xs font-semibold ${namingSuffix === 'number' ? 'bg-white dark:bg-gray-700 shadow' : ''}`}>Slide Number</button>
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">Example: <span className="font-mono bg-gray-100 dark:bg-gray-800 p-1 rounded">{exampleName}</span></p>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Save As</h3>
                             <div className="space-y-2">
                                <label className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer">
                                    <input type="checkbox" checked={outputOptions.saveAsTemplates} onChange={e => setOutputOptions(o => ({...o, saveAsTemplates: e.target.checked}))} className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700 border-gray-400 dark:border-gray-500 text-violet-600 focus:ring-violet-500"/>
                                    <div>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">Slide Templates</span>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Save to your 'Templates' library.</p>
                                    </div>
                                </label>
                                <label className="flex items-center gap-3 p-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer">
                                    <input type="checkbox" checked={outputOptions.saveAsDecks} onChange={e => setOutputOptions(o => ({...o, saveAsDecks: e.target.checked}))} className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700 border-gray-400 dark:border-gray-500 text-violet-600 focus:ring-violet-500"/>
                                    <div>
                                        <span className="font-medium text-gray-800 dark:text-gray-200">Single-Slide Decks</span>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Save to your 'Home' / 'Projects' list.</p>
                                    </div>
                                </label>
                            </div>
                        </div>
                        
                         <div>
                            <h3 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Categorization</h3>
                            <div className="max-h-32 overflow-y-auto space-y-1 pr-2 border-y border-gray-200 dark:border-gray-700 py-2">
                                {combinedCategories.map(cat => (
                                    <label key={cat} className="flex items-center gap-2 p-1 rounded-md hover:bg-gray-100 dark:hover:bg-white/5 cursor-pointer">
                                        <input type="checkbox" checked={selectedCategories.has(cat)} onChange={() => handleToggleCategory(cat)} className="h-4 w-4 rounded bg-gray-200 dark:bg-gray-700 text-violet-600 focus:ring-violet-500"/>
                                        <span className="text-sm text-gray-700 dark:text-gray-300">{cat}</span>
                                    </label>
                                ))}
                            </div>
                            <div className="flex gap-2 mt-2">
                                <input type="text" value={newCategoryInput} onChange={e => setNewCategoryInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddNewCategory()} placeholder="New category..." className="w-full bg-gray-100 dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded-lg p-2 text-sm"/>
                                <button onClick={handleAddNewCategory} className="px-3 py-1 text-sm font-semibold rounded-lg bg-gray-200 dark:bg-gray-600 hover:bg-gray-300 dark:hover:bg-gray-500">Add</button>
                            </div>
                        </div>
                    </div>
                </main>
                
                <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3 flex-shrink-0">
                    <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm">Cancel</button>
                    <button onClick={handleConfirmClick} disabled={!isValid} className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white disabled:bg-gray-400 dark:disabled:bg-gray-600">
                        Split & Save {selectedSlideIds.size} Slide{selectedSlideIds.size !== 1 ? 's' : ''}
                    </button>
                </footer>
            </div>
        </Modal>
    );
};
