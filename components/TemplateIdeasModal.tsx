
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';
import { SlideDisplay } from './SlideDisplay';
import type { TemplateSuggestion, SlideData, Presentation } from '../design-service';
import { isDeck } from '../design-service';
import { useLibraryContext } from '../context/LibraryContext';

interface TemplateIdeasModalProps {
    isOpen: boolean;
    onClose: () => void;
    suggestions: TemplateSuggestion[]; // These are the AI "Recommended" ones
    onApply: (template: SlideData | Presentation) => void;
    onRefresh: () => void;
    isLoading: boolean;
    isApplying?: boolean;
    error: string | null;
    slide?: SlideData; // Context for matching
}

type Tab = 'matched' | 'all' | 'recommended';

export const TemplateIdeasModal: React.FC<TemplateIdeasModalProps> = ({
    isOpen, onClose, suggestions, onApply, onRefresh, isLoading, isApplying = false, error, slide
}) => {
    const { 
        userSlideTemplates, userDeckTemplates, 
        communitySlideTemplates, communityDeckTemplates,
        // masterTemplates are excluded as per requirement to draw from "templates" not "layouts"
    } = useLibraryContext();

    const [activeTab, setActiveTab] = useState<Tab>('matched');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [hasTriggeredRecommendation, setHasTriggeredRecommendation] = useState(false);
    
    // Sidebar Resize State
    const [sidebarWidth, setSidebarWidth] = useState(320);
    const [isResizing, setIsResizing] = useState(false);
    const sidebarRef = useRef<HTMLDivElement>(null);

    // Combine all available CONTENT templates (excluding structural layouts)
    const allTemplates = useMemo(() => {
        return [
            ...userSlideTemplates,
            ...communitySlideTemplates,
            ...userDeckTemplates, 
            ...communityDeckTemplates
        ];
    }, [userSlideTemplates, communitySlideTemplates, userDeckTemplates, communityDeckTemplates]);

    // Filter for "Matched" tab
    const matchedTemplates = useMemo(() => {
        let categoriesToMatch: string[] = [];

        if (slide && slide.categories && slide.categories.length > 0) {
            categoriesToMatch = slide.categories;
        } else if (slide && slide.sourceTemplateId) {
            // Fallback to source template categories if direct categories are missing
            const sourceTemplate = allTemplates.find(t => t.id === slide.sourceTemplateId);
            if (sourceTemplate && sourceTemplate.categories) {
                categoriesToMatch = sourceTemplate.categories;
            }
        }

        if (categoriesToMatch.length === 0) return [];

        const categorySet = new Set(categoriesToMatch.map(c => c.toLowerCase()));
        
        return allTemplates.filter(t => 
            t.categories?.some(cat => categorySet.has(cat.toLowerCase()))
        );
    }, [allTemplates, slide]);

    // Determine which list to show
    const currentList = useMemo(() => {
        switch (activeTab) {
            case 'recommended':
                return suggestions.map(s => s.template);
            case 'matched':
                return matchedTemplates;
            case 'all':
            default:
                return allTemplates;
        }
    }, [activeTab, suggestions, matchedTemplates, allTemplates]);

    // Reset state when modal opens
    useEffect(() => {
        if (isOpen) {
            setHasTriggeredRecommendation(false);
            setActiveTab('matched');
            setSelectedId(null);
        }
    }, [isOpen]);

    // Handle "Recommended" tab activation
    useEffect(() => {
        if (activeTab === 'recommended' && !hasTriggeredRecommendation && suggestions.length === 0 && !isLoading) {
            onRefresh();
            setHasTriggeredRecommendation(true);
        }
    }, [activeTab, hasTriggeredRecommendation, suggestions.length, isLoading, onRefresh]);

    // Select first item when list changes if nothing selected
    useEffect(() => {
        if (currentList.length > 0 && !selectedId) {
            setSelectedId(currentList[0].id || null);
        }
    }, [currentList, selectedId]);

    // Resize Handlers
    const startResizing = useCallback((mouseDownEvent: React.MouseEvent) => {
        mouseDownEvent.preventDefault();
        setIsResizing(true);
    }, []);

    const stopResizing = useCallback(() => {
        setIsResizing(false);
    }, []);

    const resize = useCallback((mouseMoveEvent: MouseEvent) => {
        if (isResizing && sidebarRef.current) {
            const newWidth = mouseMoveEvent.clientX - sidebarRef.current.getBoundingClientRect().left;
            if (newWidth > 200 && newWidth < 800) { // Constraint width between 200px and 800px
                setSidebarWidth(newWidth);
            }
        }
    }, [isResizing]);

    useEffect(() => {
        window.addEventListener("mousemove", resize);
        window.addEventListener("mouseup", stopResizing);
        return () => {
            window.removeEventListener("mousemove", resize);
            window.removeEventListener("mouseup", stopResizing);
        };
    }, [resize, stopResizing]);

    const currentTemplate = useMemo(() => {
        if (activeTab === 'recommended') {
            return suggestions.find(s => s.templateId === selectedId)?.template;
        }
        return allTemplates.find(t => t.id === selectedId);
    }, [activeTab, suggestions, allTemplates, selectedId]);

    const handleApplyClick = () => {
        if (currentTemplate) {
            onApply(currentTemplate);
        }
    };

    const getRationale = (templateId: string) => {
        if (activeTab === 'recommended') {
            return suggestions.find(s => s.templateId === templateId)?.rationale;
        }
        return null;
    };

    return (
        <Modal isOpen={isOpen} onClose={isApplying ? () => {} : onClose} containerClassName="w-[95vw] max-w-[1600px] h-[90vh]">
             <div className="flex h-full flex-col">
                {/* Header / Tabs */}
                <div className="flex-shrink-0 px-6 pt-6 pb-2 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1F2437] rounded-t-xl flex justify-between items-center">
                     <h2 className="text-xl font-bold text-gray-900 dark:text-white">Design Ideas</h2>
                     <div className="flex bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
                        <button 
                            onClick={() => setActiveTab('matched')} 
                            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'matched' ? 'bg-white dark:bg-gray-600 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                        >
                            Matched
                        </button>
                         <button 
                            onClick={() => setActiveTab('all')} 
                            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeTab === 'all' ? 'bg-white dark:bg-gray-600 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                        >
                            All Templates
                        </button>
                         <button 
                            onClick={() => setActiveTab('recommended')} 
                            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${activeTab === 'recommended' ? 'bg-white dark:bg-gray-600 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                        >
                            <Icon name="sparkles" className="w-4 h-4" />
                            AI Recommended
                        </button>
                     </div>
                </div>

                <div className="flex flex-1 overflow-hidden" onMouseUp={stopResizing}>
                    {/* Sidebar List */}
                    <aside 
                        ref={sidebarRef}
                        style={{ width: sidebarWidth }}
                        className="flex-shrink-0 border-r border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-[#111827] overflow-y-auto relative"
                    >
                        {error && <div className="p-3 bg-red-100 text-red-700 rounded-md text-sm mb-4">{error}</div>}
                        
                        {activeTab === 'recommended' && isLoading && (
                             <div className="flex flex-col items-center justify-center py-12 space-y-3">
                                <div className="w-8 h-8 border-4 border-t-transparent border-violet-500 rounded-full animate-spin"></div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">Analyzing content...</p>
                            </div>
                        )}

                        <div className="space-y-3">
                            {!isLoading && currentList.length === 0 ? (
                                <div className="text-center py-10 px-4">
                                    <p className="text-gray-500 dark:text-gray-400 text-sm">No templates found for this view.</p>
                                    {activeTab === 'matched' && <button onClick={() => setActiveTab('all')} className="mt-2 text-violet-600 text-xs font-semibold hover:underline">View All Templates</button>}
                                    {activeTab === 'recommended' && <button onClick={onRefresh} className="mt-2 text-violet-600 text-xs font-semibold hover:underline">Try Again</button>}
                                </div>
                            ) : (
                                currentList.map(template => (
                                    <div 
                                        key={template.id}
                                        onClick={() => setSelectedId(template.id!)}
                                        className={`cursor-pointer p-3 rounded-lg border-2 transition-all ${selectedId === template.id ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20' : 'border-transparent hover:bg-gray-200 dark:hover:bg-gray-800'}`}
                                    >
                                        <div className="aspect-video bg-gray-300 dark:bg-gray-700 rounded overflow-hidden mb-2 pointer-events-none border border-gray-200 dark:border-gray-600">
                                             <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left">
                                                <SlideDisplay slideData={isDeck(template) ? template.slides[0] : template} />
                                            </div>
                                        </div>
                                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">{template.name}</p>
                                        {getRationale(template.id!) && (
                                            <p className="text-xs text-green-600 dark:text-green-400 mt-1 line-clamp-2 flex items-start gap-1">
                                                <Icon name="sparkles" className="w-3 h-3 mt-0.5 flex-shrink-0"/>
                                                {getRationale(template.id!)}
                                            </p>
                                        )}
                                        {!getRationale(template.id!) && template.categories && (
                                             <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate">{template.categories.join(', ')}</p>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    </aside>

                    {/* Resizer Handle */}
                    <div
                        className="w-2 cursor-col-resize hover:bg-violet-500/50 active:bg-violet-600 transition-colors flex-shrink-0 z-20 flex items-center justify-center group"
                        onMouseDown={startResizing}
                    >
                         <div className="w-0.5 h-8 bg-gray-300 dark:bg-gray-600 rounded group-hover:bg-white" />
                    </div>

                    {/* Main Preview Area */}
                    <main className="flex-1 flex flex-col bg-gray-100 dark:bg-gray-900 min-w-0 relative">
                        {/* Distinctive background pattern to separate from editor */}
                        <div className="absolute inset-0 opacity-5 pointer-events-none bg-[radial-gradient(#8b5cf6_1px,transparent_1px)] [background-size:16px_16px]"></div>
                        
                        <div className="flex-1 flex items-center justify-center p-8 overflow-hidden min-h-0 relative z-10">
                             {currentTemplate ? (
                                 <div className="w-full h-full rounded-xl overflow-hidden bg-gray-200 dark:bg-gray-800 shadow-[0_0_40px_-5px_rgba(139,92,246,0.3)] border-2 border-violet-500/50 ring-4 ring-violet-500/10">
                                     <SlideDisplay slideData={isDeck(currentTemplate) ? currentTemplate.slides[0] : currentTemplate} />
                                 </div>
                             ) : (
                                 <div className="text-gray-400 flex flex-col items-center">
                                    <Icon name="layout" className="w-12 h-12 opacity-20 mb-2" />
                                    <p>Select a template to preview</p>
                                 </div>
                             )}
                        </div>
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1F2437] flex justify-between items-center flex-shrink-0 relative z-20">
                            <button 
                                onClick={onClose} 
                                disabled={isApplying}
                                className="px-4 py-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg font-semibold transition-colors disabled:opacity-50"
                            >
                                Cancel
                            </button>
                            <div className="flex items-center gap-4">
                                {currentTemplate && activeTab !== 'recommended' && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                        Applying "{currentTemplate.name}"
                                    </span>
                                )}
                                <button 
                                    onClick={handleApplyClick} 
                                    disabled={!currentTemplate || isApplying}
                                    className="px-6 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg font-bold shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                                >
                                    {isApplying ? (
                                        <Icon name="arrow-path" className="w-5 h-5 animate-spin"/>
                                    ) : (
                                        <Icon name="sparkles" className="w-5 h-5"/>
                                    )}
                                    {isApplying ? 'Applying...' : 'Apply Design'}
                                </button>
                            </div>
                        </div>
                    </main>
                 </div>
             </div>
        </Modal>
    );
};
