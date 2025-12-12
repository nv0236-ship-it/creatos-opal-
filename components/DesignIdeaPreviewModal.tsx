import React, { useState, useEffect, useCallback } from 'react';
// FIX: Corrected import for SlideData
import type { SlideData } from '../design-service';
// FIX: Corrected import for SlideDisplay
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';

interface DesignIdeaPreviewModalProps {
    isOpen: boolean;
    onClose: () => void;
    ideas: SlideData[];
    startIndex: number;
    onApply: (idea: SlideData) => void;
}

export const DesignIdeaPreviewModal: React.FC<DesignIdeaPreviewModalProps> = ({ isOpen, onClose, ideas, startIndex, onApply }) => {
    const [currentIndex, setCurrentIndex] = useState(startIndex);

    const handleNext = useCallback(() => {
        if (ideas.length > 0) {
            setCurrentIndex((prev) => (prev + 1) % ideas.length);
        }
    }, [ideas.length]);

    const handlePrev = useCallback(() => {
        if (ideas.length > 0) {
            setCurrentIndex((prev) => (prev - 1 + ideas.length) % ideas.length);
        }
    }, [ideas.length]);

    useEffect(() => {
        if (isOpen) {
            setCurrentIndex(startIndex);
        }
    }, [isOpen, startIndex]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            } else if (event.key === 'ArrowRight') {
                handleNext();
            } else if (event.key === 'ArrowLeft') {
                handlePrev();
            }
        };
        if (isOpen) {
            window.addEventListener('keydown', handleKeyDown);
        }
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [isOpen, onClose, handleNext, handlePrev]);

    const handleApplyClick = () => {
        onApply(ideas[currentIndex]);
        onClose();
    };

    if (!isOpen || ideas.length === 0) return null;

    return (
        <div className="fixed inset-0 bg-black/80 z-50 flex flex-col items-center justify-center p-4" onClick={onClose}>
            <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-white/10 z-20">
                <Icon name="x" className="w-6 h-6 text-gray-300" />
            </button>
            
            <div 
                className="w-full max-w-7xl h-[70vh] relative flex items-center justify-center [perspective:1500px]"
                onClick={e => e.stopPropagation()}
            >
                {ideas.map((idea, index) => {
                    const offset = index - currentIndex;
                    const isCurrent = offset === 0;

                    const style: React.CSSProperties = {
                        transform: `translateX(${offset * 55}%) scale(${isCurrent ? 1 : 0.7}) rotateY(${-offset * 15}deg)`,
                        opacity: isCurrent ? 1 : 0.3,
                        zIndex: ideas.length - Math.abs(offset),
                        transition: 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                        position: 'absolute',
                        width: '65%',
                        height: '90%',
                    };
                    
                    return (
                        <div key={idea.id || index}
                            style={style}
                            onClick={() => setCurrentIndex(index)}
                            className="cursor-pointer"
                        >
                            <SlideDisplay slideData={idea} />
                        </div>
                    );
                })}
            </div>

            <div 
                className="absolute bottom-6 flex flex-col items-center gap-4 z-10"
                onClick={e => e.stopPropagation()}
            >
                 <button 
                    onClick={handleApplyClick}
                    className="bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 px-8 rounded-lg flex items-center gap-2 transition-colors text-base"
                >
                    Apply This Design
                </button>
                {ideas.length > 1 && (
                    <div className="flex items-center gap-6">
                        <button onClick={(e) => { e.stopPropagation(); handlePrev(); }} className="p-2 rounded-full bg-white/10 hover:bg-white/20">
                            <Icon name="chevron-left" className="w-6 h-6 text-white" />
                        </button>
                        <p className="text-white text-sm font-semibold">
                            {currentIndex + 1} / {ideas.length}
                        </p>
                        <button onClick={(e) => { e.stopPropagation(); handleNext(); }} className="p-2 rounded-full bg-white/10 hover:bg-white/20">
                            <Icon name="chevron-right" className="w-6 h-6 text-white" />
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
};
