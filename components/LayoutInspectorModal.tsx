
import React, { useMemo } from 'react';
import { Modal } from './Modal';
import { type SlideData, explainLayoutRanking, identifySourceLayout } from '../design-service';
import { useLibraryContext } from '../context/LibraryContext';
import { SlideDisplay } from './SlideDisplay';

interface LayoutInspectorModalProps {
    isOpen: boolean;
    onClose: () => void;
    activeSlide: SlideData;
}

export const LayoutInspectorModal: React.FC<LayoutInspectorModalProps> = ({ isOpen, onClose, activeSlide }) => {
    const { masterTemplates } = useLibraryContext();

    const analysis = useMemo(() => {
        if (!activeSlide) return null;
        return explainLayoutRanking(activeSlide, masterTemplates);
    }, [activeSlide, masterTemplates]);
    
    const matchedLayout = useMemo(() => {
        if (!activeSlide) return null;
        return identifySourceLayout(activeSlide, masterTemplates);
    }, [activeSlide, masterTemplates]);

    if (!isOpen || !analysis) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-6xl h-[90vh]">
            <div className="flex h-full flex-col bg-white dark:bg-[#1F2437] text-gray-900 dark:text-white">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <div>
                        <h2 className="text-xl font-bold">Layout Inspector</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Debug layout connectivity and ranking logic</p>
                    </div>
                    <button 
                        onClick={onClose}
                        className="px-4 py-2 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-lg text-sm font-semibold transition-colors"
                    >
                        Close
                    </button>
                </header>
                
                <div className="flex-1 flex overflow-hidden">
                    {/* Left: Source DNA */}
                    <div className="w-1/3 p-6 border-r border-gray-200 dark:border-gray-700 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
                        <h3 className="text-lg font-bold mb-4 border-b pb-2 border-gray-200 dark:border-gray-700">Source Slide DNA</h3>
                        
                        <div className="aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg mb-6 overflow-hidden border border-gray-300 dark:border-gray-600 shadow-sm">
                            <SlideDisplay slideData={activeSlide} />
                        </div>
                        
                        {matchedLayout && (
                             <div className="mb-6 p-4 bg-green-100 dark:bg-green-900/30 rounded-lg border border-green-200 dark:border-green-800">
                                <span className="font-bold block text-green-800 dark:text-green-300 text-xs uppercase mb-2">Detected Base Layout</span>
                                <h4 className="font-bold text-gray-900 dark:text-white mb-2">{matchedLayout.name}</h4>
                                <div className="aspect-video bg-gray-200 dark:bg-gray-800 rounded-md overflow-hidden border border-gray-300 dark:border-gray-600 shadow-sm">
                                    <SlideDisplay slideData={matchedLayout} />
                                </div>
                            </div>
                        )}
                        
                        <div className="space-y-3">
                            <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                <span className="font-bold block text-gray-500 dark:text-gray-400 text-xs uppercase mb-1">Slot Count</span>
                                <span className="text-2xl font-mono">{analysis.sourceDNA.count}</span>
                            </div>
                             <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                <span className="font-bold block text-gray-500 dark:text-gray-400 text-xs uppercase mb-1">Orientation</span>
                                <span className="text-xl font-mono capitalize text-violet-600 dark:text-violet-400">{analysis.sourceDNA.orientation}</span>
                            </div>
                             <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                <span className="font-bold block text-gray-500 dark:text-gray-400 text-xs uppercase mb-1">Proportions</span>
                                <span className="text-sm font-mono break-all">{analysis.sourceDNA.proportions}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                    <span className="font-bold block text-gray-500 dark:text-gray-400 text-xs uppercase mb-1">Header</span>
                                    <span className={`text-sm font-bold ${analysis.sourceDNA.hasHeader ? 'text-green-600' : 'text-red-500'}`}>
                                        {analysis.sourceDNA.hasHeader ? 'YES' : 'NO'}
                                    </span>
                                </div>
                                <div className="p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-sm">
                                    <span className="font-bold block text-gray-500 dark:text-gray-400 text-xs uppercase mb-1">Footer</span>
                                    <span className={`text-sm font-bold ${analysis.sourceDNA.hasFooter ? 'text-green-600' : 'text-red-500'}`}>
                                        {analysis.sourceDNA.hasFooter ? 'YES' : 'NO'}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right: Neighbors */}
                    <div className="flex-1 p-6 overflow-y-auto bg-white dark:bg-[#1F2437]">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-bold border-b pb-2 border-gray-200 dark:border-gray-700">Ranked Neighbors</h3>
                            <span className="text-sm text-gray-500">{analysis.ranked.length} candidates found</span>
                        </div>
                        
                        <div className="space-y-4">
                            {analysis.ranked.map((item, idx) => {
                                let tierColor = 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300';
                                let tierLabel = 'Unknown';
                                
                                switch(item.tier) {
                                    case 1: 
                                        tierColor = 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-300 border-green-200 dark:border-green-800'; 
                                        tierLabel = 'Tier 1: Chrome'; 
                                        break;
                                    case 2: 
                                        tierColor = 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-300 border-blue-200 dark:border-blue-800'; 
                                        tierLabel = 'Tier 2: Proportion'; 
                                        break;
                                    case 3: 
                                        tierColor = 'bg-orange-100 text-orange-800 dark:bg-orange-900/50 dark:text-orange-300 border-orange-200 dark:border-orange-800'; 
                                        tierLabel = 'Tier 3: Orientation'; 
                                        break;
                                    case 4: 
                                        tierColor = 'bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300 border-purple-200 dark:border-purple-800'; 
                                        tierLabel = 'Tier 4: Expansion'; 
                                        break;
                                }

                                return (
                                    <div key={item.layout.id} className="flex gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 hover:border-violet-500 transition-colors">
                                        <div className="flex flex-col items-center justify-center w-12 text-2xl font-bold text-gray-300 font-mono">
                                            #{idx + 1}
                                        </div>
                                        <div className="w-48 flex-shrink-0">
                                            <div className="aspect-video bg-gray-200 dark:bg-gray-700 rounded overflow-hidden border border-gray-300 dark:border-gray-600">
                                                <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                                                    <SlideDisplay slideData={item.layout} />
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex justify-between items-start mb-2">
                                                <h4 className="font-bold text-gray-900 dark:text-white truncate">{item.layout.name}</h4>
                                                <span className={`px-2 py-1 rounded text-xs font-bold border ${tierColor}`}>
                                                    {tierLabel}
                                                </span>
                                            </div>
                                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">{item.reason}</p>
                                            
                                            <div className="flex gap-4 text-xs font-mono text-gray-500 dark:text-gray-400 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                                                <span>Score: {item.score}</span>
                                                <span className="text-gray-300 dark:text-gray-600">|</span>
                                                <span>Props: {item.dna.proportions}</span>
                                                <span className="text-gray-300 dark:text-gray-600">|</span>
                                                <span>Orient: {item.dna.orientation}</span>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>
        </Modal>
    );
};
