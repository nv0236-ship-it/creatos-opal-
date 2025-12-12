
import React, { useState, useEffect, useRef } from 'react';
import type { Presentation } from '../design-service';
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';

interface DeckPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    deck: Presentation;
    onUseDeck: (deck: Presentation) => void;
    activeTab: 'my-library' | 'community' | 'prior-projects';
    onCopyDeck?: (deck: Presentation) => void;
    onDeleteDeck?: (deckId: string) => void;
    onEditWithAI: (deck: Presentation) => void;
    onEditTemplate?: (deck: Presentation) => void;
}

export const DeckPreviewModal: React.FC<DeckPreviewModalProps> = (props) => {
    const { isOpen, onClose, deck, onUseDeck, activeTab, onCopyDeck, onDeleteDeck, onEditWithAI, onEditTemplate } = props;
    
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const filmstripRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(0);
        }
    }, [isOpen]);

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

    // Scroll filmstrip to active
    useEffect(() => {
        if (filmstripRef.current) {
            const activeButton = filmstripRef.current.children[currentIndex] as HTMLElement;
            if (activeButton) {
                activeButton.scrollIntoView({
                    behavior: 'smooth',
                    block: 'nearest',
                    inline: 'center',
                });
            }
        }
    }, [currentIndex]);

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleNext = () => setCurrentIndex((prev) => (prev + 1) % deck.slides.length);
    const handlePrev = () => setCurrentIndex((prev) => (prev - 1 + deck.slides.length) % deck.slides.length);
    const handleUseClick = () => { onUseDeck(deck); onClose(); };

    if (!isOpen) return null;

    const isCommunity = activeTab === 'community';
    const isMyLibrary = activeTab === 'my-library';
    const currentSlide = deck.slides[currentIndex];

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4" onClick={onClose}>
            <div className="bg-gray-900 dark:bg-[#1F2437] border border-gray-700 w-full max-w-6xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
                 <header className="flex items-center justify-between p-4 text-white border-b border-white/10 flex-shrink-0">
                    <h2 className="text-xl font-bold truncate pr-4">{deck.name || 'Deck Preview'}</h2>
                    <div className="flex items-center gap-2">
                        <button 
                            onClick={() => { onEditWithAI(deck); onClose(); }}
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
                            Use This Deck
                        </button>
                         <div className="relative" ref={menuRef}>
                            <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="p-2 bg-gray-700/80 rounded-lg hover:bg-gray-700 transition-colors">
                                <Icon name="ellipsis-vertical" className="w-5 h-5"/>
                            </button>
                            {isMenuOpen && (
                                <div className="absolute right-0 mt-2 w-56 bg-gray-800 dark:bg-[#1F2437] border border-white/10 rounded-md shadow-lg z-10 p-1">
                                    {isCommunity ? (
                                        <>
                                            <button onClick={() => { onUseDeck(deck); setIsMenuOpen(false); }} className="text-gray-200 w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="play" className="w-4 h-4" /> Use Deck
                                            </button>
                                            <button onClick={() => { onCopyDeck?.(deck); setIsMenuOpen(false); }} className="text-gray-200 w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="plus-circle" className="w-4 h-4" /> Copy to My Templates
                                            </button>
                                        </>
                                    ) : isMyLibrary ? (
                                        <>
                                            <button onClick={() => { onEditTemplate?.(deck); setIsMenuOpen(false); onClose(); }} className="text-gray-200 w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-white/10 text-sm">
                                                <Icon name="pencil" className="w-4 h-4" /> Edit Template
                                            </button>
                                            <div className="my-1 h-px bg-gray-600/50"></div>
                                            <button onClick={() => { if (deck.id) onDeleteDeck?.(deck.id); setIsMenuOpen(false); }} className="text-red-400 hover:text-red-300 w-full text-left flex items-center gap-3 px-3 py-2 rounded-md hover:bg-red-500/20 text-sm">
                                                <Icon name="trash" className="w-4 h-4" /> Delete Deck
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
                     <div className="w-full h-full aspect-video">
                        <SlideDisplay slideData={currentSlide} />
                    </div>
                </main>
                <footer className="flex-shrink-0 p-4 border-t border-white/10 flex items-center gap-4 justify-between">
                     <button onClick={handlePrev} className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50" disabled={deck.slides.length <= 1}>
                        <Icon name="chevron-left" className="w-5 h-5 text-gray-300"/>
                    </button>
                    <div ref={filmstripRef} className="flex-1 flex items-center gap-3 overflow-x-auto horizontal-scrollbar">
                        {deck.slides.map((slide, index) => (
                             <button 
                                key={slide.id || index}
                                onClick={() => setCurrentIndex(index)}
                                className={`flex-shrink-0 w-28 h-16 bg-gray-800 rounded-md p-1 border-2 group ${currentIndex === index ? 'border-violet-500' : 'border-transparent hover:border-gray-600'}`}
                            >
                                <div className="w-[800%] h-[800%] transform scale-[0.125] origin-top-left pointer-events-none">
                                    <SlideDisplay slideData={slide} />
                                </div>
                            </button>
                        ))}
                    </div>
                    <button onClick={handleNext} className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50" disabled={deck.slides.length <= 1}>
                        <Icon name="chevron-right" className="w-5 h-5 text-gray-300"/>
                    </button>
                </footer>
            </div>
        </div>
    );
};
