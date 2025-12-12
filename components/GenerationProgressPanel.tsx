
import React from 'react';
import { Icon } from './icons';
import { usePresentationContext } from '../context/PresentationContext';

export const GenerationProgressPanel: React.FC = () => {
  const { generationStatus, handleCancelStreamingGeneration } = usePresentationContext();
  
  if (!generationStatus.isLoading) {
    return null;
  }

  const progressPercentage = generationStatus.totalSlides > 0 
    ? (generationStatus.currentSlide / generationStatus.totalSlides) * 100 
    : 0;

  return (
    <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-md bg-gray-900/95 dark:bg-gray-800/95 backdrop-blur-md border border-violet-500/30 rounded-xl shadow-2xl p-4 animate-subtle-fade-in">
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3 overflow-hidden">
                 <div className="p-2 bg-violet-500/20 rounded-lg flex-shrink-0">
                    <Icon name="sparkles" className="w-5 h-5 text-violet-400 animate-pulse" />
                 </div>
                 <div className="min-w-0">
                     <p className="text-sm font-bold text-white truncate">
                        Creating Presentation
                     </p>
                     <p className="text-xs text-gray-300 truncate">
                        {generationStatus.message || 'Initializing...'}
                     </p>
                 </div>
            </div>
            <button 
                onClick={handleCancelStreamingGeneration} 
                className="ml-3 px-3 py-1.5 text-xs font-semibold text-gray-300 hover:text-white bg-gray-800 hover:bg-gray-700 rounded-md transition-colors border border-gray-700"
            >
                Cancel
            </button>
        </div>
        
        <div className="relative h-2 w-full bg-gray-700 rounded-full overflow-hidden">
            <div 
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-violet-600 to-fuchsia-500 transition-all duration-500 ease-out"
                style={{ width: `${progressPercentage}%` }}
            />
        </div>
        
        <div className="flex justify-between mt-1.5 px-0.5">
            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                {Math.round(progressPercentage)}%
            </span>
            <span className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                {generationStatus.currentSlide} / {generationStatus.totalSlides}
            </span>
        </div>
    </div>
  );
};
