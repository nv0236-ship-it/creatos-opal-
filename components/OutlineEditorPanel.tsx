import React, { useState, useEffect } from 'react';
import { usePresentationContext } from '../context/PresentationContext';
import { Icon } from './icons';
import { PromptInput } from './PromptInput';
// FIX: Imported the missing Outline type.
import type { Outline } from '../design-service/types';

export const OutlineEditorPanel: React.FC = () => {
    const {
        outlineForConfirmation,
        handleCancelOutline,
        handleRefineOutline,
        handleConfirmOutlineAndGenerate,
        isRefiningOutline,
        setOutlineForConfirmation,
    } = usePresentationContext();

    const [refinementPrompt, setRefinementPrompt] = useState('');

    if (!outlineForConfirmation) {
        return null;
    }

    const isLoadingOutline = outlineForConfirmation.slides.length === 0;

    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setOutlineForConfirmation(prev => prev ? { ...prev, title: e.target.value } : null);
    };

    const handleSlideTitleChange = (index: number, newTitle: string) => {
        setOutlineForConfirmation(prev => {
            if (!prev) return null;
            const newSlides = [...prev.slides];
            newSlides[index] = { ...newSlides[index], title: newTitle };
            return { ...prev, slides: newSlides };
        });
    };
    
    const handleRefine = async () => {
        if (outlineForConfirmation && refinementPrompt.trim()) {
            await handleRefineOutline(refinementPrompt, outlineForConfirmation);
            setRefinementPrompt('');
        }
    }
    
    const handleGenerate = () => {
        if (outlineForConfirmation) {
            handleConfirmOutlineAndGenerate(outlineForConfirmation);
        }
    }

    return (
        <div className="flex flex-col h-full">
            <header className="p-4 border-b border-white/10 flex-shrink-0">
                <h2 className="text-lg font-bold text-white">Step 1: Confirm Outline</h2>
                <p className="text-sm text-gray-400">Review and refine the AI's plan.</p>
            </header>
            
            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                {isLoadingOutline ? (
                    <div className="flex flex-col items-center justify-center h-64">
                        <div className="w-8 h-8 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div>
                        <p className="mt-4 text-white">Generating outline...</p>
                    </div>
                ) : (
                    <>
                        <div>
                            <label className="text-sm font-semibold text-gray-400">Presentation Title</label>
                            <input
                                type="text"
                                value={outlineForConfirmation.title}
                                onChange={handleTitleChange}
                                className="w-full bg-gray-800/50 border border-gray-600 rounded-lg p-2 mt-1 text-white font-semibold text-base"
                            />
                        </div>
                         <div>
                            <label className="text-sm font-semibold text-gray-400">Slides</label>
                            <div className="space-y-2 mt-1 max-h-60 overflow-y-auto pr-2">
                                {outlineForConfirmation.slides.map((slide, index) => (
                                    <div key={index} className="flex items-center gap-2 bg-gray-800/50 p-2 rounded-lg">
                                        <span className="text-gray-500 font-mono text-sm">{index + 1}.</span>
                                        <input
                                            type="text"
                                            value={slide.title}
                                            onChange={(e) => handleSlideTitleChange(index, e.target.value)}
                                            className="w-full bg-transparent text-gray-300 focus:text-white outline-none text-sm"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                         <div>
                            <label className="text-sm font-semibold text-gray-400">Refine the Outline</label>
                             <PromptInput
                                prompt={refinementPrompt}
                                onPromptChange={setRefinementPrompt}
                                onSubmit={handleRefine}
                                isLoading={isRefiningOutline}
                                placeholder="e.g., 'Combine slides 2 and 3'"
                            />
                        </div>
                    </>
                )}
            </main>
            
            <footer className="p-4 border-t border-white/10 flex justify-end gap-3 flex-shrink-0">
                <button onClick={handleCancelOutline} className="px-4 py-2 rounded-lg bg-gray-700/80 hover:bg-gray-700 font-semibold text-sm text-white">
                    Cancel
                </button>
                <button 
                    onClick={handleGenerate} 
                    disabled={isLoadingOutline}
                    className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white disabled:bg-gray-500 flex items-center gap-2"
                >
                    <Icon name="play" className="w-5 h-5"/>
                    Generate Slides
                </button>
            </footer>
        </div>
    );
};