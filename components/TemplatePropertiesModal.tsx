
import React, { useMemo } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';
import type { SlideData, Presentation, SlideComponent, DiagramComponent, TextBoxComponent } from '../design-service/types';
import { isDeck, calculateTextCapacity } from '../design-service/utils';
import { SlideArchetype } from '../design-service/types';

interface TemplatePropertiesModalProps {
    isOpen: boolean;
    onClose: () => void;
    item: SlideData | Presentation;
}

interface AnalysisItem {
    id: string;
    label: string;
    type: string;
    fontSize: number;
    maxChars: number;
    safeChars: number;
    currentChars: number;
}

export const TemplatePropertiesModal: React.FC<TemplatePropertiesModalProps> = ({ isOpen, onClose, item }) => {
    const isDeckItem = isDeck(item);
    const slide = !isDeckItem ? item as SlideData : null;

    const slideAnalysis = useMemo(() => {
        if (!slide) return null;
        
        const analysisItems: AnalysisItem[] = [];

        const analyzeComponent = (comp: SlideComponent, containerLabel?: string) => {
            if (comp.type === 'container' && comp.children) {
                comp.children.forEach(child => analyzeComponent(child, `Container ${comp.cellId || ''}`));
                return;
            }

            if (comp.type === 'textbox') {
                const tb = comp as TextBoxComponent;
                const contentLabel = tb.header || (tb.paragraph ? tb.paragraph.substring(0, 30) + '...' : 'Text Box');
                
                // Calculate full text length for "Current" count
                const fullText = [tb.header, tb.paragraph, ...(tb.bulletPoints || [])].filter(Boolean).join('');
                const currentLen = fullText.length;
                
                const isHeader = !!tb.header || (tb.fontSize || 16) > 24;
                const capacity = calculateTextCapacity(
                     comp.size.width, 
                     comp.size.height, 
                     tb.fontSize, 
                     isHeader, 
                     tb.fontWeight
                 );

                // KEY CHANGE: Safe Limit defaults to the Current Content Length (Design Intent).
                // Physical capacity is ignored for this specific "Safe" metric per request.
                // If a stored recommendedLimit exists and is stricter (lower) than current length, we respect it.
                let safeChars = currentLen;
                const storedLimit = comp.constraints?.recommendedLimit;
                
                if (storedLimit !== undefined) {
                    safeChars = Math.min(storedLimit, currentLen);
                }
                
                analysisItems.push({
                    id: comp.id,
                    label: containerLabel ? `${containerLabel} > ${contentLabel}` : contentLabel,
                    type: 'Textbox',
                    fontSize: tb.fontSize || 16,
                    maxChars: capacity,
                    safeChars: safeChars, 
                    currentChars: currentLen
                });
            } else if (comp.type === 'diagram') {
                const diag = comp as DiagramComponent;
                const baseSize = diag.fontSize || 16;
                const labelPrefix = containerLabel ? `${containerLabel} > ${diag.archetype}` : diag.archetype;

                // Helper to add diagram fields
                const addDiagramItem = (subId: string, label: string, limit: number, textValue: string = '') => {
                    const currentLen = textValue ? textValue.length : 0;
                    // For diagrams, Safe Limit also tracks current length, capped by the diagram's structural limit if that's smaller
                    const safeChars = Math.min(limit, currentLen);

                    analysisItems.push({
                        id: `${comp.id}-${subId}`,
                        label: `${labelPrefix}: ${label}`,
                        type: 'Diagram Field',
                        fontSize: baseSize,
                        maxChars: Math.floor(limit * 1.5), // Arbitrary physical max for diagram fields
                        safeChars: safeChars,
                        currentChars: currentLen
                    });
                };
                
                 if (diag.archetype === SlideArchetype.TIMELINE && diag.content.timeline) {
                    diag.content.timeline.forEach((t: any, i: number) => {
                        addDiagramItem(`t-${i}-date`, `Event ${i+1} Date`, 20, t.date);
                        addDiagramItem(`t-${i}-title`, `Event ${i+1} Title`, 50, t.title);
                        addDiagramItem(`t-${i}-desc`, `Event ${i+1} Desc`, 150, t.description);
                    });
                } else if ((diag.archetype === SlideArchetype.SEQUENTIAL_FLOW && diag.content.sequentialFlow) || 
                           (diag.archetype === SlideArchetype.GROUPING && diag.content.grouping)) {
                    const list = diag.content.sequentialFlow || diag.content.grouping;
                    list.forEach((item: any, i: number) => {
                        const title = item.title || item.header || '';
                        addDiagramItem(`s-${i}-title`, `Item ${i+1} Title`, 60, title);
                        addDiagramItem(`s-${i}-desc`, `Item ${i+1} Desc`, 120, item.description);
                    });
                }
            }
        };
        
        slide.components.forEach(c => analyzeComponent(c));
        return analysisItems;
    }, [slide]);

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-xl">
            <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Template Properties</h2>
                <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
                    <Icon name="x" className="w-5 h-5" />
                </button>
            </header>
            <main className="p-6 space-y-6">
                <div>
                    <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">General Info</h3>
                    <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 space-y-2 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Name</span>
                            <span className="font-semibold text-gray-900 dark:text-white truncate max-w-[200px]">{item.name || 'Untitled'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Type</span>
                            <span className="font-semibold text-gray-900 dark:text-white">{isDeckItem ? 'Deck' : 'Slide'}</span>
                        </div>
                         <div className="flex justify-between">
                            <span className="text-gray-500">Source</span>
                            <span className="font-semibold text-gray-900 dark:text-white capitalize">{item.source || 'Unknown'}</span>
                        </div>
                        {item.categories && item.categories.length > 0 && (
                             <div className="flex justify-between">
                                <span className="text-gray-500">Category</span>
                                <span className="font-semibold text-gray-900 dark:text-white">{item.categories[0]}</span>
                            </div>
                        )}
                         <div className="flex justify-between">
                            <span className="text-gray-500">ID</span>
                            <span className="font-mono text-xs text-gray-400 truncate max-w-[150px]">{item.id}</span>
                        </div>
                    </div>
                </div>

                {slide && (
                    <div>
                        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Structure & Layout</h3>
                        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 space-y-2 text-sm">
                             <div className="flex justify-between items-center">
                                <span className="text-gray-500">Matched Layout ID</span>
                                <span className={`font-mono text-xs ${slide.matchedLayoutId ? 'text-green-600 dark:text-green-400' : 'text-gray-400 italic'}`}>
                                    {slide.matchedLayoutId || 'None'}
                                </span>
                            </div>
                            {slide.layoutProfile && (
                                <>
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-500">Slot Count</span>
                                        <span className="font-semibold text-gray-900 dark:text-white">{slide.layoutProfile.slotCount}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-500">Orientation</span>
                                        <span className="font-semibold text-gray-900 dark:text-white capitalize">{slide.layoutProfile.orientation}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                        <span className="text-gray-500">Chrome</span>
                                        <div className="flex gap-2">
                                            {slide.layoutProfile.hasHeader && <span className="text-xs bg-blue-100 text-blue-800 px-2 rounded">Header</span>}
                                            {slide.layoutProfile.hasFooter && <span className="text-xs bg-blue-100 text-blue-800 px-2 rounded">Footer</span>}
                                            {!slide.layoutProfile.hasHeader && !slide.layoutProfile.hasFooter && <span className="text-xs text-gray-400">None</span>}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {slideAnalysis && slideAnalysis.length > 0 ? (
                    <div>
                        <div className="flex justify-between items-end mb-2">
                             <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Content Analysis</h3>
                        </div>
                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                            {slideAnalysis.map((box) => {
                                // If safeChars is 0 (empty text), we consider it valid (0% used) unless there are chars, which is impossible if safeChars=current=0
                                const usagePercent = box.safeChars > 0 ? (box.currentChars / box.safeChars) * 100 : 0;
                                const isOverflow = box.currentChars > box.safeChars;
                                const isDense = usagePercent > 90 && !isOverflow;
                                
                                let statusColor = 'bg-green-500';
                                let statusText = 'Fit';
                                let statusBg = 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300';
                                
                                if (isOverflow) {
                                    statusColor = 'bg-red-500';
                                    statusText = 'Overflow';
                                    statusBg = 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300';
                                } else if (isDense) {
                                    statusColor = 'bg-yellow-500';
                                    statusText = 'Dense';
                                    statusBg = 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
                                }

                                return (
                                    <div key={box.id} className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
                                        <div className="flex justify-between items-center mb-2">
                                            <div className="flex items-center gap-2 overflow-hidden">
                                                <Icon name={box.type === 'Textbox' ? 'text-size' : 'share'} className="w-3 h-3 text-gray-400 flex-shrink-0" />
                                                <span className="font-semibold text-gray-900 dark:text-white text-sm truncate max-w-[200px]" title={box.label}>{box.label}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                 <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${statusBg}`}>{statusText}</span>
                                                 <span className="text-[10px] bg-gray-200 dark:bg-gray-700 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-300">{box.fontSize}px</span>
                                            </div>
                                        </div>
                                        
                                        <div className="relative h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-1">
                                            <div 
                                                className={`absolute top-0 left-0 h-full rounded-full transition-all duration-300 ${statusColor}`} 
                                                style={{ width: `${Math.min(usagePercent, 100)}%` }}
                                            />
                                        </div>
                                        
                                        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 font-mono">
                                            <span>Current: {box.currentChars}</span>
                                            <span title="Safe limit based on current content (or stricter stored limit)">Safe: {box.safeChars}</span>
                                            <span title="Physical Capacity">Cap: {box.maxChars}</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : !isDeckItem && (
                    <div className="p-4 text-center text-gray-500 text-sm italic">
                        No text-based components found.
                    </div>
                )}
            </main>
        </Modal>
    );
};
