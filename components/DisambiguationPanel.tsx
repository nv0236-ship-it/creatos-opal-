import React, { useState } from 'react';
import { usePresentationContext } from '../context/PresentationContext';
import { Icon } from './icons';

export const DisambiguationPanel: React.FC = () => {
    const {
        disambiguationContext,
        handleDisambiguationConfirm,
        handleCancelOutline,
    } = usePresentationContext();

    const [slideCount, setSlideCount] = useState(7); // Default to 7

    if (!disambiguationContext) return null;

    const handleSubmit = () => {
        if (slideCount > 0) {
            handleDisambiguationConfirm(slideCount);
        }
    };

    return (
        <div className="flex flex-col h-full">
            <header className="p-4 border-b border-white/10 flex-shrink-0">
                <h2 className="text-lg font-bold text-white">One Quick Question...</h2>
                <p className="text-sm text-gray-400">Help the AI focus your presentation.</p>
            </header>
            
            <main className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                    <label className="text-sm font-semibold text-gray-400">Your Prompt</label>
                    <p className="mt-1 p-3 bg-gray-800/50 rounded-lg text-gray-300 text-sm">
                        "{disambiguationContext.prompt}"
                    </p>
                </div>
                 <div>
                    <label htmlFor="slideCountInput" className="text-sm font-semibold text-gray-400">
                        How many slides should I create?
                    </label>
                    <input
                        id="slideCountInput"
                        type="number"
                        value={slideCount}
                        onChange={(e) => setSlideCount(parseInt(e.target.value, 10) || 1)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                        min="1"
                        max="20"
                        className="w-full bg-gray-800/50 border border-gray-600 rounded-lg p-2 mt-1 text-white font-semibold text-base"
                    />
                </div>
            </main>
            
            <footer className="p-4 border-t border-white/10 flex justify-end gap-3 flex-shrink-0">
                <button onClick={handleCancelOutline} className="px-4 py-2 rounded-lg bg-gray-700/80 hover:bg-gray-700 font-semibold text-sm text-white">
                    Cancel
                </button>
                <button 
                    onClick={handleSubmit}
                    className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white flex items-center gap-2"
                >
                    <Icon name="arrow-right" className="w-5 h-5"/>
                    Continue
                </button>
            </footer>
        </div>
    );
};