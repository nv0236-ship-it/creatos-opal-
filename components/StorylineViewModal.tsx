


import React, { useState, useEffect, useRef } from 'react';
import { usePresentationContext } from '../context/PresentationContext';
import { Modal } from './Modal';
import { Icon } from './icons';
import { PromptInput } from './PromptInput';
import type { StorylineSection, StorylineItem } from '../design-service';
import { generateImage, getStorylineItemRecommendations } from '../design-service';
import { SlideArchetype, DIAGRAM_ARCHETYPE_NAMES, ORDERED_DIAGRAM_ARCHETYPES } from '../design-service/types';
import { CancellableLoader } from './CancellableLoader';


interface StorylineViewModalProps {
    isOpen: boolean;
    onClose: () => void;
    onApplyAndClose?: (storyline: StorylineSection[]) => void;
    mode?: 'full' | 'single';
    onApply?: (item: StorylineItem) => void;
    onAddAndClose?: (item: StorylineItem) => void;
    initialStorylineItem?: StorylineItem | null;
}

const EditableField: React.FC<{
    value: string;
    onSave: (newValue: string) => void;
    className: string;
    multiline?: boolean;
    placeholder?: string;
}> = ({ value, onSave, className, multiline = false, placeholder }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [currentValue, setCurrentValue] = useState(value);
    const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

    useEffect(() => {
        setCurrentValue(value);
    }, [value]);

    useEffect(() => {
        if (isEditing) {
            inputRef.current?.focus();
            inputRef.current?.select();
        }
    }, [isEditing]);

    const handleSave = () => {
        if (currentValue.trim() !== value.trim()) {
            onSave(currentValue.trim());
        }
        setIsEditing(false);
    };

    if (isEditing) {
        if (multiline) {
            return (
                <textarea
                    ref={inputRef as React.RefObject<HTMLTextAreaElement>}
                    value={currentValue}
                    onChange={(e) => setCurrentValue(e.target.value)}
                    onBlur={handleSave}
                    className={`${className} bg-white dark:bg-gray-700 ring-2 ring-violet-500 rounded-md p-1 -m-1 resize-none text-gray-900 dark:text-white`}
                    rows={currentValue.split('\n').length || 1}
                    placeholder={placeholder}
                />
            );
        }
        return (
            <input
                ref={inputRef as React.RefObject<HTMLInputElement>}
                type="text"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                onBlur={handleSave}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
                className={`${className} bg-white dark:bg-gray-700 ring-2 ring-violet-500 rounded-md p-1 -m-1 text-gray-900 dark:text-white`}
                placeholder={placeholder}
            />
        );
    }

    return (
        <div onClick={() => setIsEditing(true)} className={`${className} cursor-text rounded-md p-1 -m-1 hover:bg-black/5 dark:hover:bg-white/10 transition-colors min-h-[1.5em]`}>
            {value || <span className="text-gray-400 italic">{placeholder}</span>}
        </div>
    );
};

const IntentButton: React.FC<{
    onClick: () => void;
    isSelected: boolean;
    children: React.ReactNode;
}> = ({ onClick, isSelected, children }) => {
    return (
        <button 
            onClick={onClick}
            className={`py-1 text-sm text-left font-semibold transition-colors ${
                isSelected 
                ? 'font-bold text-violet-500 dark:text-violet-400' 
                : 'text-gray-500 dark:text-gray-400 hover:text-violet-500 dark:hover:text-violet-400'
            }`}
        >
            {children}
        </button>
    );
};


const DesignIntentModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    slide: StorylineItem;
    onSave: (updatedSlide: StorylineItem) => void;
}> = ({ isOpen, onClose, slide, onSave }) => {
    const [contentType, setContentType] = useState(slide.contentType);
    const [layout, setLayout] = useState(slide.layout);
    const [diagramArchetype, setDiagramArchetype] = useState(slide.diagramArchetype);

    useEffect(() => {
        setContentType(slide.contentType);
        setLayout(slide.layout);
        setDiagramArchetype(slide.diagramArchetype);
    }, [slide]);

    const handleSave = () => {
        onSave({
            ...slide,
            contentType,
            layout,
            diagramArchetype: contentType === 'Diagram' ? diagramArchetype : undefined,
        });
        onClose();
    };

    const contentTypes: StorylineItem['contentType'][] = ['Text', 'Image', 'Chart', 'Diagram'];
    const layoutTypes: Array<NonNullable<StorylineItem['layout']>> = ['Standard', 'Full Bleed', 'Two Column', 'Three Column', 'Featured Left', 'Featured Right', 'Headline'];

    return (
        <Modal isOpen={isOpen} onClose={handleSave} containerClassName="max-w-3xl" showCloseButton={true}>
            <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Set Design Intent</h2>
            </header>
            <main className="p-6 space-y-8">
                <div>
                    <h3 className="text-base font-semibold text-gray-500 dark:text-gray-400 mb-3">Content Type</h3>
                    <div className="grid grid-cols-4 gap-x-4 gap-y-2">
                        {contentTypes.map(type => (
                           <IntentButton key={type} onClick={() => setContentType(type)} isSelected={contentType === type}>{type}</IntentButton>
                        ))}
                    </div>
                </div>

                {contentType === 'Diagram' && (
                     <div>
                        <h3 className="text-base font-semibold text-gray-500 dark:text-gray-400 mb-3">Diagram Type</h3>
                        <div className="grid grid-cols-4 gap-x-4 gap-y-2">
                            {ORDERED_DIAGRAM_ARCHETYPES.map(key => {
                                const name = DIAGRAM_ARCHETYPE_NAMES[key];
                                if (!name) return null;
                                return (
                                    <IntentButton key={key} onClick={() => setDiagramArchetype(key)} isSelected={diagramArchetype === key}>{name}</IntentButton>
                                )
                            })}
                        </div>
                    </div>
                )}

                <div>
                    <h3 className="text-base font-semibold text-gray-500 dark:text-gray-400 mb-3">Layout Type</h3>
                    <div className="grid grid-cols-4 gap-x-4 gap-y-2">
                        {layoutTypes.map(type => (
                           <IntentButton key={type} onClick={() => setLayout(type)} isSelected={layout === type}>{type}</IntentButton>
                        ))}
                    </div>
                </div>
            </main>
             <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end">
                <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Done</button>
            </footer>
        </Modal>
    );
};


export const StorylineViewModal: React.FC<StorylineViewModalProps> = (props) => {
    const { isOpen, onClose, mode = 'full', onApply, onAddAndClose, initialStorylineItem, onApplyAndClose } = props;

    const { 
        storylineState, 
        handleUpdateStoryline, 
        handleRefineStoryline, 
        isRefiningStoryline,
        generationStatus,
        handleMagicCreate,
        handleSyncStoryline
    } = usePresentationContext();
    const { storyline, prompt, status, error } = storylineState;

    const [editableStoryline, setEditableStoryline] = useState<StorylineSection[] | null>([]);
    const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
    const [refinePrompt, setRefinePrompt] = useState('');
    const [headerImageUrl, setHeaderImageUrl] = useState<string | null>(null);
    const [isRecommendingAll, setIsRecommendingAll] = useState(false);
    const [loadingRecommendations, setLoadingRecommendations] = useState<Record<string, boolean>>({});
    const [designIntentModalState, setDesignIntentModalState] = useState<{ isOpen: boolean, sectionIndex: number, slideIndex: number } | null>(null);
    
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    
    const [slideMenuOpenId, setSlideMenuOpenId] = useState<string | null>(null);
    const slideMenuRef = useRef<HTMLDivElement>(null);

    const [singleSlideItem, setSingleSlideItem] = useState<StorylineItem>({
        topic: 'New Slide Topic',
        details: [''],
        category: 'Content',
        id: `slide-single-${Date.now()}`
    });

    useEffect(() => {
        if (isOpen && mode === 'full') {
            const initialStoryline = storyline ? JSON.parse(JSON.stringify(storyline)) : [];
            setEditableStoryline(initialStoryline);
            if (initialStoryline.length > 0) {
                setActiveSectionId(initialStoryline[0].id || `section-0`);
            } else {
                setActiveSectionId(null);
            }
        } else if (isOpen && mode === 'single') {
            const item = initialStorylineItem ? JSON.parse(JSON.stringify(initialStorylineItem)) : {
                topic: '',
                details: [''],
                category: 'Content',
                id: `slide-single-${Date.now()}`
            };
            if (!item.details || item.details.length === 0) {
                item.details = [''];
            }
            setSingleSlideItem(item);
        }
    }, [isOpen, storyline, mode, initialStorylineItem]);

    useEffect(() => {
        const activeSection = editableStoryline?.find(s => s.id === activeSectionId);
        if (!headerImageUrl && activeSection && activeSection.slides.length > 0) {
            const firstTopic = activeSection.slides[0].topic;
            const timer = setTimeout(async () => {
                try {
                    const asset = await generateImage(`cinematic photo for a presentation about ${firstTopic}`);
                    setHeaderImageUrl(asset.url);
                } catch (e) {
                    console.error("Failed to generate header image", e);
                }
            }, 500);
            return () => clearTimeout(timer);
        }
    }, [activeSectionId, editableStoryline, headerImageUrl]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
            if (slideMenuRef.current && !slideMenuRef.current.contains(event.target as Node)) {
                setSlideMenuOpenId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    const handleSync = () => {
        handleSyncStoryline();
        // The context update will trigger the useEffect above, populating editableStoryline
    };

    const handleUpdateStorylineItem = (sectionIndex: number, slideIndex: number, updates: Partial<StorylineItem>) => {
        setEditableStoryline(prev => {
            if (!prev) return null;
            const newStoryline = JSON.parse(JSON.stringify(prev));
            const slide = newStoryline[sectionIndex].slides[slideIndex];
            if (slide) {
                Object.assign(slide, updates);
            }
            return newStoryline;
        });
    };
    
    const handleAddSlide = (sectionIndex: number) => {
        setEditableStoryline(prev => {
            if (!prev) return null;
            const newStoryline = JSON.parse(JSON.stringify(prev));
            newStoryline[sectionIndex].slides.push({
                id: `slide-new-${Date.now()}`,
                category: 'Content',
                topic: 'New Slide',
                details: ['New detail']
            });
            return newStoryline;
        });
    };
    
    const handleDeleteSlide = (sectionIndex: number, slideIndex: number) => {
        setEditableStoryline(prev => {
            if (!prev) return null;
            const newStoryline = JSON.parse(JSON.stringify(prev));
            newStoryline[sectionIndex].slides.splice(slideIndex, 1);
            if (newStoryline[sectionIndex].slides.length === 0) {
                newStoryline.splice(sectionIndex, 1);
                 if (newStoryline.length > 0) {
                    setActiveSectionId(newStoryline[0].id!);
                } else {
                    setActiveSectionId(null);
                }
            }
            return newStoryline;
        });
    };
    
    const handleAddSection = () => {
        setEditableStoryline(prev => {
            const newStoryline = prev ? [...prev] : [];
            const newSection: StorylineSection = {
                id: `section-new-${Date.now()}`,
                sectionTitle: 'New Section',
                slides: [{
                    id: `slide-new-${Date.now()}`,
                    category: 'Content',
                    topic: 'New Slide',
                    details: ['New detail']
                }]
            };
            newStoryline.push(newSection);
            if (newStoryline.length === 1) {
                setActiveSectionId(newSection.id!);
            }
            return newStoryline;
        });
    };
    
    const handleDeleteSection = (sectionIndex: number) => {
        setEditableStoryline(prev => {
            if (!prev) return null;
            let newStoryline = prev.filter((_, i) => i !== sectionIndex);
            if (activeSectionId === prev[sectionIndex].id) {
                if (newStoryline.length > 0) {
                    setActiveSectionId(newStoryline[0].id!);
                } else {
                    setActiveSectionId(null);
                }
            }
            return newStoryline;
        });
    };

    const handleRefine = async (data: { prompt: string }) => {
        if (!editableStoryline || !data.prompt.trim()) return;
        const refined = await handleRefineStoryline(data.prompt, editableStoryline);
        if (refined) {
            setEditableStoryline(refined);
            if (refined.length > 0 && (!activeSectionId || !refined.find(s => s.id === activeSectionId))) {
                setActiveSectionId(refined[0].id!);
            }
        }
    };
    
    const handleRecommend = async (sectionIndex: number, slideIndex: number) => {
        if (!editableStoryline) return;
        const item = editableStoryline[sectionIndex].slides[slideIndex];
        const itemId = item.id || `${sectionIndex}-${slideIndex}`;
        
        setLoadingRecommendations(prev => ({ ...prev, [itemId]: true }));
        try {
            const recommendations = await getStorylineItemRecommendations(item);
            handleUpdateStorylineItem(sectionIndex, slideIndex, recommendations);
        } catch (e) {
            console.error("Failed to get recommendations", e);
        } finally {
             setLoadingRecommendations(prev => ({ ...prev, [itemId]: false }));
        }
    };

    const handleRecommendAll = async () => {
        if (!editableStoryline) return;
        setIsRecommendingAll(true);
        try {
            // Flatten all items to process
            const tasks: {sIdx: number, slIdx: number, item: StorylineItem}[] = [];
            editableStoryline.forEach((section, sIdx) => {
                section.slides.forEach((slide, slIdx) => {
                    tasks.push({ sIdx, slIdx, item: slide });
                });
            });

            const BATCH_SIZE = 3; // Reduced to avoid rate limits
            const DELAY = 800;

            for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
                const batch = tasks.slice(i, i + BATCH_SIZE);
                await Promise.all(batch.map(async ({ sIdx, slIdx, item }) => {
                    const itemId = item.id || `${sIdx}-${slIdx}`;
                    setLoadingRecommendations(prev => ({ ...prev, [itemId]: true }));
                    try {
                        const recs = await getStorylineItemRecommendations(item);
                        handleUpdateStorylineItem(sIdx, slIdx, recs);
                    } catch (e) {
                        console.error("Failed item recommendation", e);
                    } finally {
                        setLoadingRecommendations(prev => ({ ...prev, [itemId]: false }));
                    }
                }));
                if (i + BATCH_SIZE < tasks.length) {
                    await new Promise(resolve => setTimeout(resolve, DELAY));
                }
            }
        } catch (e) {
            console.error("Failed to recommend all", e);
        } finally {
            setIsRecommendingAll(false);
        }
    };

    if (status === 'error') {
        return (
            <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-md p-6 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 rounded-xl shadow-xl">
                 <div className="flex flex-col items-center text-center">
                    <div className="w-12 h-12 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
                        <Icon name="x" className="w-6 h-6 text-red-600 dark:text-red-400" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Generation Failed</h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">{error || "An unexpected error occurred."}</p>
                    <button 
                        onClick={onClose} 
                        className="px-6 py-2 bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg transition-colors"
                    >
                        Close
                    </button>
                </div>
            </Modal>
        );
    }
    
    const isProposing = storylineState.status === 'proposing';

    if (isProposing) {
        return (
            <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-md h-64 !p-0 bg-transparent shadow-none border-none">
                <CancellableLoader text="Developing your storyline..." onCancel={onClose} />
            </Modal>
        );
    }

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-7xl h-[90vh]" showCloseButton={false}>
            {designIntentModalState && editableStoryline && (
                <DesignIntentModal
                    isOpen={designIntentModalState.isOpen}
                    onClose={() => setDesignIntentModalState(null)}
                    slide={editableStoryline[designIntentModalState.sectionIndex].slides[designIntentModalState.slideIndex]}
                    onSave={(updatedSlide) => handleUpdateStorylineItem(designIntentModalState.sectionIndex, designIntentModalState.slideIndex, updatedSlide)}
                />
            )}
            
            <div className="flex flex-col h-full">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0 bg-white dark:bg-[#1F2437]">
                    <div>
                        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                            {mode === 'full' ? 'Storyline Editor' : 'Edit Slide Content'}
                        </h2>
                        {mode === 'full' && <p className="text-sm text-gray-500 dark:text-gray-400">Plan your presentation structure.</p>}
                    </div>
                    <div className="relative" ref={menuRef}>
                        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400 transition-colors">
                            <Icon name="ellipsis-vertical" className="w-6 h-6" />
                        </button>
                        {isMenuOpen && (
                            <div className="absolute right-0 top-full mt-2 w-56 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50 p-1 animate-subtle-fade-in">
                                {mode === 'full' && (
                                    <>
                                        <button
                                            onClick={() => { handleRecommendAll(); setIsMenuOpen(false); }}
                                            disabled={isRecommendingAll}
                                            className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-gray-700 dark:text-gray-200 disabled:opacity-50 transition-colors"
                                        >
                                            {isRecommendingAll ? <Icon name="arrow-path" className="w-4 h-4 animate-spin" /> : <Icon name="sparkles" className="w-4 h-4 text-violet-500" />}
                                            Auto-Design All
                                        </button>
                                        <button 
                                            onClick={() => { handleSync(); setIsMenuOpen(false); }} 
                                            className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-gray-700 dark:text-gray-200 transition-colors"
                                        >
                                            <Icon name="arrow-path" className="w-4 h-4" />
                                            Sync from Deck
                                        </button>
                                         <div className="my-1 h-px bg-gray-200 dark:bg-gray-700 mx-1"></div>
                                    </>
                                )}
                                <button onClick={onClose} className="w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-sm text-red-600 dark:text-red-400 transition-colors">
                                    <Icon name="x" className="w-4 h-4" />
                                    Close
                                </button>
                            </div>
                        )}
                    </div>
                </header>

                <main className="flex-1 flex overflow-hidden">
                    {mode === 'full' && (
                        <aside className="w-72 border-r border-gray-200 dark:border-gray-700 flex flex-col bg-gray-50 dark:bg-gray-900/50">
                            <div className="flex-1 overflow-y-auto p-2 space-y-4">
                                {editableStoryline && editableStoryline.length > 0 ? (
                                    editableStoryline.map((section, sIdx) => (
                                    <div key={section.id} className="space-y-1">
                                        <div 
                                            className={`flex items-center justify-between p-2 rounded-md cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 ${activeSectionId === section.id ? 'bg-violet-100 dark:bg-violet-900/30 text-violet-900 dark:text-white' : 'text-gray-700 dark:text-gray-300'}`}
                                            onClick={() => setActiveSectionId(section.id!)}
                                        >
                                            <EditableField
                                                value={section.sectionTitle}
                                                onSave={(val) => {
                                                    setEditableStoryline(prev => {
                                                        if(!prev) return null;
                                                        const next = [...prev];
                                                        next[sIdx].sectionTitle = val;
                                                        return next;
                                                    })
                                                }}
                                                className="font-bold text-sm flex-1 truncate"
                                                placeholder="Section Title"
                                            />
                                            <button onClick={(e) => { e.stopPropagation(); handleDeleteSection(sIdx); }} className="p-1 text-gray-400 hover:text-red-500 flex-shrink-0"><Icon name="trash" className="w-3 h-3" /></button>
                                        </div>
                                        <div className="pl-4 space-y-1">
                                            {section.slides.map((slide, slIdx) => (
                                                <div 
                                                    key={slide.id} 
                                                    className="flex items-center justify-between text-xs p-1.5 rounded hover:bg-gray-200 dark:hover:bg-gray-700 group text-gray-700 dark:text-gray-300"
                                                >
                                                     <span className="truncate flex-1">{slide.topic || <span className="text-gray-400 italic">Untitled Slide</span>}</span>
                                                     <button onClick={() => handleDeleteSlide(sIdx, slIdx)} className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 flex-shrink-0"><Icon name="x" className="w-3 h-3"/></button>
                                                </div>
                                            ))}
                                            <button onClick={() => handleAddSlide(sIdx)} className="w-full text-left text-xs text-violet-500 hover:text-violet-600 py-1 pl-1.5 flex items-center gap-1">
                                                <Icon name="plus" className="w-3 h-3" /> Add Slide
                                            </button>
                                        </div>
                                    </div>
                                ))) : (
                                    <div className="p-4 text-center flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400 space-y-3">
                                        <Icon name="collection" className="w-12 h-12 opacity-20" />
                                        <p className="text-sm">Select or create a section to edit.</p>
                                    </div>
                                )}
                            </div>
                             <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2">
                                <button onClick={handleAddSection} className="w-full py-2 flex items-center justify-center gap-2 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-500 hover:border-violet-500 hover:text-violet-500 transition-colors text-sm font-semibold">
                                    <Icon name="plus" className="w-4 h-4" /> Add Section
                                </button>
                            </div>
                        </aside>
                    )}

                    <div className="flex-1 overflow-y-auto p-8 bg-gray-100 dark:bg-gray-800">
                        {mode === 'full' && activeSectionId && editableStoryline && editableStoryline.length > 0 ? (
                            (() => {
                                const activeSectionIndex = editableStoryline.findIndex(s => s.id === activeSectionId);
                                if (activeSectionIndex === -1) return <div className="flex items-center justify-center h-full text-gray-400">Select a section</div>;
                                const section = editableStoryline[activeSectionIndex];
                                
                                return (
                                    <div className="space-y-6 max-w-3xl mx-auto">
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">{section.sectionTitle || 'Untitled Section'}</h3>
                                        </div>
                                        
                                        <div className="space-y-6">
                                            {section.slides.map((slide, slIdx) => {
                                                const isItemLoading = loadingRecommendations[slide.id || ''] || false;
                                                return (
                                                <div key={slide.id} className="bg-white dark:bg-gray-700 rounded-xl shadow-sm p-6 border border-gray-200 dark:border-gray-600 transition-all hover:shadow-md relative">
                                                    <div className="flex justify-between items-start mb-4">
                                                        <div className="flex-1 mr-8">
                                                            <label className="text-xs font-bold text-gray-400 uppercase tracking-wider">Topic</label>
                                                            <EditableField
                                                                value={slide.topic}
                                                                onSave={(val) => handleUpdateStorylineItem(activeSectionIndex, slIdx, { topic: val })}
                                                                className="text-lg font-semibold text-gray-900 dark:text-white block w-full"
                                                                placeholder="Enter slide topic..."
                                                            />
                                                        </div>
                                                        <div className="absolute top-4 right-4">
                                                            <button 
                                                                onClick={(e) => { 
                                                                    e.stopPropagation(); 
                                                                    setSlideMenuOpenId(slideMenuOpenId === slide.id ? null : slide.id); 
                                                                }}
                                                                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
                                                            >
                                                                <Icon name="ellipsis-vertical" className="w-5 h-5" />
                                                            </button>

                                                            {slideMenuOpenId === slide.id && (
                                                                <div 
                                                                    ref={slideMenuRef}
                                                                    className="absolute right-0 top-10 w-72 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-600 rounded-lg shadow-xl z-50 p-2 animate-subtle-fade-in"
                                                                >
                                                                    <div className="grid grid-cols-2 gap-2 mb-3 pb-3 border-b border-gray-200 dark:border-gray-700">
                                                                        <div className="bg-gray-100 dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-600">
                                                                            <span className="text-[10px] uppercase text-gray-500 block">Content</span>
                                                                            <span className="text-xs font-bold text-gray-900 dark:text-white truncate block">{slide.contentType || 'Auto'}</span>
                                                                        </div>
                                                                        <div className="bg-gray-100 dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-600">
                                                                            <span className="text-[10px] uppercase text-gray-500 block">Layout</span>
                                                                            <span className="text-xs font-bold text-gray-900 dark:text-white truncate block">{slide.layout || 'Auto'}</span>
                                                                        </div>
                                                                        {slide.contentType === 'Diagram' && (
                                                                            <div className="col-span-2 bg-gray-100 dark:bg-gray-800 p-2 rounded border border-gray-200 dark:border-gray-600">
                                                                                <span className="text-[10px] uppercase text-gray-500 block">Diagram Type</span>
                                                                                <span className="text-xs font-bold text-gray-900 dark:text-white truncate block">
                                                                                    {slide.diagramArchetype ? DIAGRAM_ARCHETYPE_NAMES[slide.diagramArchetype] : 'Auto'}
                                                                                </span>
                                                                            </div>
                                                                        )}
                                                                    </div>

                                                                    <button 
                                                                        onClick={() => { handleRecommend(activeSectionIndex, slIdx); setSlideMenuOpenId(null); }}
                                                                        className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-gray-700 dark:text-gray-200 transition-colors"
                                                                        disabled={isItemLoading}
                                                                    >
                                                                        {isItemLoading ? <Icon name="arrow-path" className="w-4 h-4 animate-spin text-violet-500" /> : <Icon name="sparkles" className="w-4 h-4 text-violet-500" />}
                                                                        <span>AI Suggest Design</span>
                                                                    </button>
                                                                    
                                                                    <button 
                                                                        onClick={() => { setDesignIntentModalState({ isOpen: true, sectionIndex: activeSectionIndex, slideIndex: slIdx }); setSlideMenuOpenId(null); }}
                                                                        className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-gray-700 dark:text-gray-200 transition-colors"
                                                                    >
                                                                        <Icon name="sliders" className="w-4 h-4 text-gray-500" />
                                                                        <span>Design Settings</span>
                                                                    </button>
                                                                    
                                                                    <div className="my-1 h-px bg-gray-200 dark:bg-gray-700"></div>
                                                                    
                                                                    <button 
                                                                        onClick={() => { handleDeleteSlide(activeSectionIndex, slIdx); setSlideMenuOpenId(null); }}
                                                                        className="w-full text-left flex items-center gap-2 px-3 py-2 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-sm text-red-600 dark:text-red-400 transition-colors"
                                                                    >
                                                                        <Icon name="trash" className="w-4 h-4" />
                                                                        <span>Delete Slide</span>
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Key Details</label>
                                                        <div className="space-y-2">
                                                            {slide.details.map((detail, dIdx) => (
                                                                <div key={dIdx} className="flex gap-2">
                                                                    <span className="text-gray-400 mt-1.5">•</span>
                                                                    <EditableField
                                                                        value={detail}
                                                                        onSave={(val) => {
                                                                            const newDetails = [...slide.details];
                                                                            newDetails[dIdx] = val;
                                                                            handleUpdateStorylineItem(activeSectionIndex, slIdx, { details: newDetails });
                                                                        }}
                                                                        className="text-sm text-gray-700 dark:text-gray-300 flex-1"
                                                                        multiline
                                                                        placeholder="Add a detail..."
                                                                    />
                                                                    <button 
                                                                        onClick={() => {
                                                                             const newDetails = slide.details.filter((_, i) => i !== dIdx);
                                                                             handleUpdateStorylineItem(activeSectionIndex, slIdx, { details: newDetails });
                                                                        }}
                                                                        className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                                                    >
                                                                        <Icon name="x" className="w-3 h-3" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                            <button 
                                                                onClick={() => {
                                                                    const newDetails = [...slide.details, ''];
                                                                    handleUpdateStorylineItem(activeSectionIndex, slIdx, { details: newDetails });
                                                                }}
                                                                className="text-xs font-semibold text-violet-500 hover:text-violet-600 flex items-center gap-1 mt-2"
                                                            >
                                                                <Icon name="plus" className="w-3 h-3" /> Add Detail
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            )})}
                                            <button onClick={() => handleAddSlide(activeSectionIndex)} className="w-full py-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl text-gray-500 hover:border-violet-500 hover:text-violet-500 transition-colors flex items-center justify-center gap-2 font-semibold">
                                                <Icon name="plus" className="w-5 h-5" /> Add Slide to "{section.sectionTitle}"
                                            </button>
                                        </div>
                                    </div>
                                )
                            })()
                        ) : mode === 'single' ? (
                             <div className="max-w-2xl mx-auto bg-white dark:bg-gray-700 rounded-xl shadow-sm p-8 border border-gray-200 dark:border-gray-600">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Slide Content</h3>
                                
                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Topic</label>
                                    <input 
                                        type="text" 
                                        value={singleSlideItem.topic}
                                        onChange={e => setSingleSlideItem(prev => ({ ...prev, topic: e.target.value }))}
                                        className="w-full p-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white"
                                        placeholder="e.g., Quarterly Revenue"
                                    />
                                </div>

                                <div className="mb-6">
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Key Details</label>
                                    <div className="space-y-2">
                                        {singleSlideItem.details.map((detail, i) => (
                                            <div key={i} className="flex gap-2">
                                                 <input 
                                                    type="text" 
                                                    value={detail}
                                                    onChange={e => {
                                                        const newDetails = [...singleSlideItem.details];
                                                        newDetails[i] = e.target.value;
                                                        setSingleSlideItem(prev => ({ ...prev, details: newDetails }));
                                                    }}
                                                    className="flex-1 p-2 bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm"
                                                    placeholder="Enter a key point..."
                                                />
                                                {singleSlideItem.details.length > 1 && (
                                                    <button 
                                                        onClick={() => setSingleSlideItem(prev => ({ ...prev, details: prev.details.filter((_, idx) => idx !== i) }))}
                                                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                                                    >
                                                        <Icon name="trash" className="w-4 h-4" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                        <button 
                                            onClick={() => setSingleSlideItem(prev => ({ ...prev, details: [...prev.details, ''] }))}
                                            className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1"
                                        >
                                            <Icon name="plus" className="w-3 h-3" /> Add Point
                                        </button>
                                    </div>
                                </div>
                                
                                <div>
                                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Visual Type</label>
                                    <div className="grid grid-cols-4 gap-2">
                                        {['Text', 'Image', 'Chart', 'Diagram'].map(type => (
                                            <button 
                                                key={type}
                                                onClick={() => setSingleSlideItem(prev => ({ ...prev, contentType: type as any }))}
                                                className={`py-2 text-sm rounded-lg font-medium transition-colors ${singleSlideItem.contentType === type ? 'bg-violet-600 text-white' : 'bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-500'}`}
                                            >
                                                {type}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                             </div>
                        ) : (
                             <div className="flex flex-col items-center justify-center h-full text-gray-400">
                                <Icon name="collection" className="w-12 h-12 opacity-20 mb-2" />
                                <p>Select or create a section to edit.</p>
                            </div>
                        )}
                    </div>
                </main>
                
                <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0 bg-white dark:bg-[#1F2437]">
                    <div className="flex items-center gap-2">
                        {mode === 'full' && (
                            <PromptInput
                                prompt={refinePrompt}
                                onPromptChange={setRefinePrompt}
                                onSubmit={handleRefine}
                                isLoading={isRefiningStoryline}
                                placeholder="Ask AI to refine the story..."
                            />
                        )}
                    </div>
                    <div className="flex items-center gap-3">
                        {mode === 'full' ? (
                            <>
                                <button 
                                    onClick={() => {
                                        if (editableStoryline && onApplyAndClose) {
                                            onApplyAndClose(editableStoryline);
                                        } else {
                                            // Fallback
                                            handleUpdateStoryline(editableStoryline || []);
                                            onClose();
                                        }
                                    }}
                                    className="px-4 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 font-semibold text-sm text-gray-800 dark:text-white transition-colors"
                                >
                                    Save & Close
                                </button>
                                <button 
                                    onClick={() => {
                                        if (editableStoryline) {
                                            handleMagicCreate(editableStoryline);
                                        }
                                    }}
                                    className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white flex items-center gap-2 transition-colors shadow-md"
                                >
                                    <Icon name="sparkles" className="w-4 h-4"/> 
                                    {storylineState.status === 'editing' ? 'Regenerate Presentation' : 'Create Presentation'}
                                </button>
                            </>
                        ) : (
                            <>
                                <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm text-gray-800 dark:text-white">
                                    Cancel
                                </button>
                                <button
                                    onClick={() => {
                                        if (onAddAndClose && singleSlideItem) onAddAndClose(singleSlideItem);
                                        else if (onApply && singleSlideItem) onApply(singleSlideItem);
                                        onClose();
                                    }}
                                    className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white"
                                >
                                    {onAddAndClose ? 'Add Slide' : 'Continue'}
                                </button>
                            </>
                        )}
                    </div>
                </footer>
            </div>
        </Modal>
    );
};