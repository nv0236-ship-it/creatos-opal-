
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import type { SlideData, StorylineItem, StorylineSection } from '../../../design-service';
import { usePresentationContext } from '../../../context/PresentationContext';
import { Icon } from '../../../components/icons';
import { SlideDisplay } from '../../../components/SlideDisplay';

interface SlideThumbnailSidebarProps {
    slides: SlideData[];
    selectedSlideIndex: number;
    setSelectedSlideIndex: (index: number) => void;
    onAddSlideClick: () => void;
    onDeleteSlide: (index: number) => void;
    onDuplicateSlide: (index: number) => void;
    onReorderSlides: (newSlides: SlideData[], newIndex: number) => void;
    onUpdateSlideTitle: (index: number, newTitle: string) => void;
    onFindTemplates: (step: StorylineItem) => void;
    onSaveSlideAsTemplate: (slide: SlideData) => void;
    onOpenSaveAsLayoutModal: (slide: SlideData) => void;
    onModifyDesign: (slideIndex: number) => void;
    onViewStoryClick: () => void;
    onDownloadSlide: (index: number) => void;
    storyline?: StorylineSection[] | null;
    width: number;
}

// Extracted and Memoized Thumbnail Item
const SlideThumbnailItem = React.memo(React.forwardRef<HTMLDivElement, {
    slide: SlideData;
    index: number;
    isSelected: boolean;
    storylineItem?: StorylineItem;
    onSelect: (index: number) => void;
    onDragStart: (index: number) => void;
    onDragEnter: (index: number) => void;
    onDragEnd: () => void;
    onViewStoryClick: () => void;
    onModifyDesign: (index: number) => void;
    onDeleteSlide: (index: number) => void;
    onDuplicateSlide: (index: number) => void;
    onDownloadSlide: (index: number) => void;
    isMenuOpen: boolean;
    onToggleMenu: (index: number | null, e: React.MouseEvent) => void;
}>(({ 
    slide, index, isSelected, storylineItem, onSelect, 
    onDragStart, onDragEnter, onDragEnd, 
    onViewStoryClick, onModifyDesign, onDeleteSlide, onDuplicateSlide, onDownloadSlide,
    isMenuOpen, onToggleMenu
}, ref) => {
    const isPlaceholder = slide.components.length === 0 && !!storylineItem;
    const menuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (isMenuOpen && menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onToggleMenu(null, event as any);
            }
        };
        
        if (isMenuOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isMenuOpen, onToggleMenu]);

    return (
        <div
            ref={ref}
            draggable
            onDragStart={() => onDragStart(index)}
            onDragEnter={() => onDragEnter(index)}
            onDragEnd={onDragEnd}
            onDragOver={(e) => e.preventDefault()}
            className="group relative"
        >
            <div
                onClick={() => onSelect(index)}
                className={`p-1 rounded-lg ${isSelected ? 'bg-violet-600/30' : ''} cursor-pointer transition-colors duration-200`}
            >
                <div className="flex items-start gap-2 relative">
                    <span className="text-xs font-mono text-gray-400 pt-1 w-5 text-center flex-shrink-0">{index + 1}</span>
                    <div className="flex flex-col min-w-0 flex-1 relative">
                        <div className={`w-full aspect-video bg-gray-700 rounded-md p-0.5 border-2 flex-shrink-0 relative overflow-hidden ${isSelected ? 'border-violet-500' : 'border-gray-700'}`}>
                            <div className="w-[800%] h-[800%] transform scale-[0.125] origin-top-left pointer-events-none bg-white">
                                <SlideDisplay slideData={slide} />
                            </div>
                            {isPlaceholder && storylineItem && (
                                <div className="absolute inset-0 bg-gray-700/80 flex items-center justify-center p-2 text-center">
                                    <p className="text-xs font-semibold text-white">{storylineItem.topic}</p>
                                </div>
                            )}
                        </div>

                        {/* 3-Dot Menu Button */}
                        <div className={`absolute top-1 right-1 ${isMenuOpen ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} transition-opacity`}>
                            <button
                                onClick={(e) => onToggleMenu(isMenuOpen ? null : index, e)}
                                className="p-1 rounded-full bg-black/50 text-white hover:bg-black/70 backdrop-blur-sm shadow-sm transition-colors"
                            >
                                <Icon name="ellipsis-vertical" className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Dropdown Menu */}
                        {isMenuOpen && (
                            <div 
                                ref={menuRef}
                                className="absolute right-0 top-8 z-50 w-48 bg-[#1F2437] border border-gray-600 rounded-lg shadow-xl p-1 animate-subtle-fade-in"
                                onClick={(e) => e.stopPropagation()}
                            >
                                <button 
                                    onClick={() => { onViewStoryClick(); onToggleMenu(null, {} as any); }} 
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-200 hover:bg-white/10 rounded-md text-left"
                                >
                                    <Icon name="pencil" className="w-3 h-3 text-gray-400" />
                                    Edit Story
                                </button>
                                <button 
                                    onClick={() => { onModifyDesign(index); onToggleMenu(null, {} as any); }} 
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-200 hover:bg-white/10 rounded-md text-left"
                                >
                                    <Icon name="lightbulb" className="w-3 h-3 text-yellow-400" />
                                    Design Ideas
                                </button>
                                <button 
                                    onClick={() => { onDuplicateSlide(index); onToggleMenu(null, {} as any); }} 
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-200 hover:bg-white/10 rounded-md text-left"
                                >
                                    <Icon name="plus-circle" className="w-3 h-3 text-blue-400" />
                                    Duplicate
                                </button>
                                <button 
                                    onClick={() => { onDownloadSlide(index); onToggleMenu(null, {} as any); }} 
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-gray-200 hover:bg-white/10 rounded-md text-left"
                                >
                                    <Icon name="download" className="w-3 h-3 text-green-400" />
                                    Download JSON
                                </button>
                                <div className="h-px bg-gray-600 my-1"></div>
                                <button 
                                    onClick={() => { onDeleteSlide(index); onToggleMenu(null, {} as any); }} 
                                    className="w-full flex items-center gap-2 px-3 py-2 text-xs text-red-400 hover:bg-red-900/30 rounded-md text-left"
                                >
                                    <Icon name="trash" className="w-3 h-3" />
                                    Delete
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}));


export const SlideThumbnailSidebar: React.FC<SlideThumbnailSidebarProps> = React.memo((props) => {
    const {
        slides, selectedSlideIndex, setSelectedSlideIndex, onAddSlideClick, onDeleteSlide,
        onDuplicateSlide, onReorderSlides, onModifyDesign, onViewStoryClick, onDownloadSlide, storyline, width
    } = props;
    
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);
    const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
    const itemsRef = useRef<(HTMLDivElement | null)[]>([]);

    useEffect(() => {
        // Automatically scroll to the selected slide when index changes
        if (selectedSlideIndex >= 0 && selectedSlideIndex < slides.length) {
            const el = itemsRef.current[selectedSlideIndex];
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }
    }, [selectedSlideIndex, slides.length]);

    const flatStorylineItems = useMemo(() => {
        if (!storyline) return [];
        return storyline.flatMap(section => section.slides);
    }, [storyline]);

    const handleDragStart = useCallback((index: number) => {
        dragItem.current = index;
    }, []);

    const handleDragEnter = useCallback((index: number) => {
        dragOverItem.current = index;
    }, []);

    const handleDrop = useCallback(() => {
        const dragItemIndex = dragItem.current;
        const dragOverItemIndex = dragOverItem.current;

        if (dragItemIndex === null || dragOverItemIndex === null || dragItemIndex === dragOverItemIndex) {
            dragItem.current = null;
            dragOverItem.current = null;
            return;
        }

        const newSlides = [...slides];
        const dragItemContent = newSlides.splice(dragItemIndex, 1)[0];
        newSlides.splice(dragOverItemIndex, 0, dragItemContent);
        
        dragItem.current = null;
        dragOverItem.current = null;
        
        onReorderSlides(newSlides, dragOverItemIndex);
    }, [slides, onReorderSlides]);

    const handleToggleMenu = useCallback((index: number | null, e: React.MouseEvent) => {
        if (e) e.stopPropagation();
        setOpenMenuIndex(index);
    }, []);
    
    return (
        <aside 
            className="bg-gray-800 flex flex-col p-4 border-r border-black/10 dark:border-white/10 flex-shrink-0"
            style={{ width: width }}
        >
            <div className="flex-1 flex flex-col min-h-0">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="font-bold text-white text-lg truncate">Slides</h2>
                    <div className="flex items-center gap-1 flex-shrink-0">
                        <button onClick={onViewStoryClick} className="p-1.5 text-gray-300 rounded-md hover:bg-white/10" title="Open Story Editor">
                            <Icon name="book-open" className="w-5 h-5"/>
                        </button>
                        <button onClick={onAddSlideClick} className="p-1.5 text-gray-300 rounded-md hover:bg-white/10" title="Add new slide">
                            <Icon name="plus" className="w-5 h-5"/>
                        </button>
                    </div>
                </div>
                <div className="flex-1 overflow-y-auto pr-2 -mr-4 space-y-3 pb-20">
                    {slides.map((slide, index) => (
                        <SlideThumbnailItem
                            key={slide.id || index}
                            ref={(el) => { itemsRef.current[index] = el; }}
                            slide={slide}
                            index={index}
                            isSelected={selectedSlideIndex === index}
                            storylineItem={flatStorylineItems[index]}
                            onSelect={setSelectedSlideIndex}
                            onDragStart={handleDragStart}
                            onDragEnter={handleDragEnter}
                            onDragEnd={handleDrop}
                            onViewStoryClick={onViewStoryClick}
                            onModifyDesign={onModifyDesign}
                            onDeleteSlide={onDeleteSlide}
                            onDuplicateSlide={onDuplicateSlide}
                            onDownloadSlide={onDownloadSlide}
                            isMenuOpen={openMenuIndex === index}
                            onToggleMenu={handleToggleMenu}
                        />
                    ))}
                    
                    <button 
                        onClick={onAddSlideClick}
                        className="w-full py-3 border-2 border-dashed border-gray-600 rounded-lg text-gray-400 hover:border-gray-500 hover:text-gray-300 hover:bg-white/5 transition-colors flex items-center justify-center gap-2 text-sm font-medium"
                    >
                        <Icon name="plus" className="w-4 h-4" />
                        New Slide
                    </button>
                </div>
            </div>
        </aside>
    );
});
