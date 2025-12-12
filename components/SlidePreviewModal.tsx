
import React, { useState, useRef, useEffect } from 'react';
import type { SlideData } from '../design-service';
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';

interface SlidePreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    slide: SlideData;
    onUseTemplate: (slide: SlideData) => void;
    activeTab: 'my-library' | 'community' | 'prior-projects';
    onCopyTemplate?: (slide: SlideData) => void;
    onDeleteTemplate?: (slideId: string) => void;
    onUpdateTemplate?: (slideId: string, updates: Partial<SlideData>) => void;
    onMakeLayout?: (slide: SlideData) => void;
    onEditWithAI: (slide: SlideData) => void;
    onEditTemplate?: (slide: SlideData) => void;
}

export const SlidePreviewModal: React.FC<SlidePreviewModalProps> = (props) => {
    const { 
        isOpen, onClose, slide, onUseTemplate, activeTab, 
        onCopyTemplate, onDeleteTemplate, onUpdateTemplate, onMakeLayout, onEditWithAI, onEditTemplate
    } = props;

    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleUseClick = () => {
        onUseTemplate(slide);
        onClose();
    };

    const isCommunity = activeTab === 'community';
    const isMyLibrary = activeTab === 'my-library';

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4" onClick={onClose}>
            <div className="bg-[#1F2437] border border-gray-700 w-full max-w-6xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-4 text-white border-b border-white/10 flex-shrink-0">
                    <h2 className="text-xl font-bold truncate pr-4">{slide.name || 'Slide Preview'}</h2>
                    <div className="flex items-center gap-2">
                         <button 
                            onClick={() => { onEditWithAI(slide); onClose(); }}
                            className="bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors text-sm border border-gray-600"
                        >
                            <Icon name="sparkles" className="w-4 h-4 text-violet-400" />
                            Edit with AI
                        </button>
                        <button 
                            onClick={handleUseClick}
                            className="bg-violet-600 hover:bg-violet-500 text-white font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors text-sm"
                        >
                            <Icon name="play" className="w-4 h-4" />
                            Use Template
                        </button>
                        <div className="relative" ref={menuRef}>
                            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 bg-gray-700/80 rounded-lg hover:bg-gray-700 transition-colors">
                                <Icon name="ellipsis-vertical" className="w-5 h-5"/>
                            </button>
                            {isMenuOpen && (
                                <div className="template-menu-dropdown absolute right-0 mt-2 w-56 bg-[#1F2437] border border-white/10 rounded-md shadow-lg z-10 p-1">
                                    {isCommunity ? (
                                        <>
                                            <button onClick={() => { onUseTemplate(slide); setIsMenuOpen(false); }} className="template-menu-item w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="play" className="w-4 h-4" /> Use Template
                                            </button>
                                            <button onClick={() => { onCopyTemplate?.(slide); setIsMenuOpen(false); }} className="template-menu-item w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="plus-circle" className="w-4 h-4" /> Copy to My Templates
                                            </button>
                                            <button onClick={() => { onMakeLayout?.(slide); setIsMenuOpen(false); }} className="template-menu-item w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="star" className="w-4 h-4" /> Make Layout
                                            </button>
                                        </>
                                    ) : isMyLibrary ? (
                                        <>
                                            <button onClick={() => { onEditTemplate?.(slide); setIsMenuOpen(false); onClose(); }} className="template-menu-item w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="pencil" className="w-4 h-4" /> Edit Template
                                            </button>
                                            <button onClick={() => { const newCat = window.prompt("Enter new category:", slide.categories?.[0] || ''); if (newCat && slide.id) { onUpdateTemplate?.(slide.id, { categories: [newCat] }); } setIsMenuOpen(false); }} className="template-menu-item w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="arrow-right" className="w-4 h-4" /> Move Category
                                            </button>
                                            <div className="my-1 h-px bg-gray-600/50"></div>
                                            <button onClick={() => { if (slide.id) onDeleteTemplate?.(slide.id); setIsMenuOpen(false); }} className="template-menu-item-delete w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-red-500/20 text-sm">
                                                <Icon name="trash" className="w-4 h-4" /> Delete Template
                                            </button>
                                        </>
                                    ) : null}
                                </div>
                            )}
                        </div>
                        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 transition-colors">
                            <Icon name="x" className="w-6 h-6 text-gray-400" />
                        </button>
                    </div>
                </header>
                <main className="flex-1 p-8 flex items-center justify-center overflow-hidden">
                    <div className="w-full aspect-video">
                        <SlideDisplay slideData={slide} />
                    </div>
                </main>
            </div>
        </div>
    );
};
