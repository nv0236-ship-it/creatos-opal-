
import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import type { NeoMessage, ToolResult, AISuggestion, SlideData, SlideComponent } from '../design-service';
import { findComponentAndParent } from '../design-service';
import { Icon } from './icons';
import { PromptInput } from './PromptInput';
import { usePresentationContext } from '../context/PresentationContext';
import { useLibraryContext } from '../context/LibraryContext';
import { SlideDisplay } from './SlideDisplay';

interface NeoPanelProps {
    selectedSlideIndex: number;
    selectedComponentIds: string[];
    onResetLayout?: () => void;
}

export const NeoPanel: React.FC<NeoPanelProps> = ({
    selectedSlideIndex,
    selectedComponentIds,
    onResetLayout
}) => {
    const {
        handleNeoCommand,
        isNeoLoading,
        activePresentation,
        slideSuggestions,
        isGeneratingSuggestions,
        handleGenerateSlideSuggestions,
        handleApplyBrandKitToPresentation
    } = usePresentationContext();

    const { brandKits } = useLibraryContext();

    const conversation = activePresentation?.neoConversation || [];
    const activeSlide = activePresentation?.slides[selectedSlideIndex];

    const [chatPrompt, setChatPrompt] = useState('');
    const conversationEndRef = useRef<HTMLDivElement>(null);
    const lastAnalyzedHash = useRef<string>("");

    const handleChatSubmit = useCallback((data: { prompt: string; image?: { base64: string; mimeType: string; } }) => {
        if (data.prompt.trim() === '') return;
        handleNeoCommand(data.prompt, selectedSlideIndex, selectedComponentIds, data.image);
        setChatPrompt('');
    }, [handleNeoCommand, selectedSlideIndex, selectedComponentIds]);

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isNeoLoading]);

    // Fix for Error #185: Prevent infinite loop by checking if state actually changed
    useEffect(() => {
        if (activeSlide) {
            const selectionHash = selectedComponentIds.slice().sort().join(',');
            const currentHash = `${activeSlide.id}:${selectionHash}`;

            if (currentHash !== lastAnalyzedHash.current) {
                lastAnalyzedHash.current = currentHash;
                const components = selectedComponentIds
                    .map(id => findComponentAndParent(activeSlide.components, id).component)
                    .filter((c): c is SlideComponent => !!c);
                handleGenerateSlideSuggestions(activeSlide, components);
            }
        }
    }, [activeSlide, selectedComponentIds, handleGenerateSlideSuggestions]);
    
    const handleSuggestionClick = (suggestion: AISuggestion) => {
        handleNeoCommand(suggestion.prompt, selectedSlideIndex, selectedComponentIds);
    };

    const handleThemeClick = (kitId: string) => {
        if (activePresentation) {
            handleApplyBrandKitToPresentation(activePresentation.id, kitId, 'light');
        }
    };

    const renderToolResults = (results: ToolResult[]) => {
        const successful = results.filter(r => r.output.success);
        return (
            <div className="mt-2 text-xs text-gray-700 dark:text-gray-300 bg-black/5 dark:bg-black/20 p-2 rounded-lg">
                <div className="flex items-start gap-2">
                    <Icon name="check-circle" className="w-4 h-4 text-green-500 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="font-semibold">Actions Taken:</p>
                        <ul className="list-disc list-inside">
                            {successful.map((res, i) => <li key={i}>{res.output.message}</li>)}
                        </ul>
                    </div>
                </div>
            </div>
        );
    }

    const renderMessageContent = (message: NeoMessage) => {
        const { text, toolResults, ui } = message.content;

        if (ui?.type === 'layoutSuggestions' && ui.layouts && ui.layouts.length > 0) {
            return (
                <>
                    {text && <p className="text-sm whitespace-pre-wrap mb-2">{text}</p>}
                    <div className="flex gap-2 overflow-x-auto pb-2 -mx-2 px-2">
                        {ui.layouts.map(layout => (
                            <button
                                key={layout.id}
                                onClick={() => handleNeoCommand(`SYSTEM_APPLY_LAYOUT:${layout.id}`, selectedSlideIndex, [])}
                                className="flex-shrink-0 w-32 group"
                            >
                                <div className="aspect-video bg-gray-100 dark:bg-gray-700 rounded-md overflow-hidden ring-2 ring-transparent group-hover:ring-violet-500 transition-all">
                                     <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                                        <SlideDisplay slideData={layout} />
                                    </div>
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate group-hover:text-violet-400">{layout.name}</p>
                            </button>
                        ))}
                    </div>
                </>
            );
        }

        return (
            <>
                {text && <p className="text-sm whitespace-pre-wrap">{text}</p>}
                {toolResults && toolResults.length > 0 && renderToolResults(toolResults)}
            </>
        )
    };

    const placeholder = useMemo(() => {
        if (selectedComponentIds.length === 0) return "Describe a change, or click an element to edit...";
        if (selectedComponentIds.length === 1) {
            const slide = activePresentation?.slides[selectedSlideIndex];
            if (slide) {
                const { component } = findComponentAndParent(slide.components, selectedComponentIds[0]);
                if (component) return `Editing selected ${component.type}...`;
            }
            return "Editing selected item...";
        }
        return `Editing ${selectedComponentIds.length} selected items...`;
    }, [selectedComponentIds, activePresentation, selectedSlideIndex]);

    return (
        <div className="flex flex-col h-full text-gray-900 dark:text-white bg-transparent">
            <main className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50 dark:bg-gray-900/50">
                {conversation.map((msg: NeoMessage) => (
                    <div key={msg.id} className={`w-full flex items-start gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-message-fade-in`}>
                        {msg.role === 'model' && (
                            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center">
                                <Icon name="sparkles" className="w-5 h-5 text-violet-500" />
                            </div>
                        )}
                        <div className={`px-3 py-2 rounded-xl max-w-sm ${msg.role === 'user' ? 'bg-violet-600 text-white rounded-br-none' : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-none shadow-sm'}`}>
                            {renderMessageContent(msg)}
                        </div>
                         {msg.role === 'user' && (
                            <div className="w-8 h-8 flex-shrink-0 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                                <Icon name="user" className="w-5 h-5 text-gray-500 dark:text-gray-300" />
                            </div>
                        )}
                    </div>
                ))}
                {isNeoLoading && (
                    <div className="flex items-start gap-3 animate-message-fade-in">
                         <div className="w-8 h-8 flex-shrink-0 rounded-full bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center">
                            <Icon name="sparkles" className="w-5 h-5 text-violet-500" />
                        </div>
                        <div className="px-3 py-2 rounded-xl bg-white dark:bg-gray-800 shadow-sm">
                           <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.3s]"></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse [animation-delay:-0.15s]"></div>
                                <div className="w-2 h-2 bg-gray-400 rounded-full animate-pulse"></div>
                           </div>
                        </div>
                    </div>
                )}
                <div ref={conversationEndRef} />
            </main>
            
            <footer className="px-4 pb-4 pt-2 flex flex-col gap-3 flex-shrink-0 bg-white dark:bg-[#1f2437] border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4 horizontal-scrollbar">
                    {/* Reset Layout Button - First Item */}
                    {onResetLayout && activeSlide?.sourceTemplateId && (
                        <button 
                            onClick={onResetLayout}
                            disabled={isNeoLoading}
                            className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-gray-600 dark:text-gray-300 bg-black/5 dark:bg-gray-800/60 rounded-full hover:bg-violet-100 dark:hover:bg-violet-900/30 hover:text-violet-700 dark:hover:text-violet-300 transition-colors whitespace-nowrap disabled:opacity-50 border border-transparent hover:border-violet-200 dark:hover:border-violet-700"
                            title="Re-apply original layout"
                        >
                            <Icon name="undo" className="w-3 h-3" />
                            <span>Reset Design</span>
                        </button>
                    )}

                    <div className="w-px h-4 bg-gray-300 dark:bg-gray-600 mx-1 flex-shrink-0"></div>

                    <button
                        onClick={() => handleNeoCommand('SYSTEM_MAGIC_FIX', selectedSlideIndex, selectedComponentIds)}
                        disabled={isNeoLoading}
                        className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 rounded-full hover:shadow-md transition-all disabled:opacity-50 whitespace-nowrap"
                        title="Automatically repair layout overlaps and text truncation"
                    >
                        <Icon name="sparkles" className="w-4 h-4 text-white" />
                        <span>Magic Fix</span>
                    </button>
                    
                    {/* Theme Suggestions */}
                    {brandKits.slice(0, 4).map(kit => (
                         <button
                            key={kit.id}
                            onClick={() => handleThemeClick(kit.id)}
                            disabled={isNeoLoading}
                            className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 bg-black/5 dark:bg-gray-800/60 rounded-full hover:bg-violet-100 dark:hover:bg-violet-900/30 hover:text-violet-700 dark:hover:text-violet-300 transition-colors whitespace-nowrap disabled:opacity-50 border border-transparent hover:border-violet-200 dark:hover:border-violet-700"
                            title={`Apply ${kit.name} Theme`}
                        >
                            <div className="w-3 h-3 rounded-full border border-black/10" style={{backgroundColor: kit.colors[0]}}></div>
                            <span>{kit.name}</span>
                        </button>
                    ))}
                    
                    {slideSuggestions.map(suggestion => (
                        <button
                            key={suggestion.id}
                            onClick={() => handleSuggestionClick(suggestion)}
                            disabled={isNeoLoading}
                            className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300 bg-black/5 dark:bg-gray-800/60 rounded-full hover:bg-black/10 dark:hover:bg-gray-700 hover:text-black dark:hover:text-white transition-colors whitespace-nowrap disabled:opacity-50"
                        >
                            <Icon name={suggestion.icon} className="w-4 h-4 text-violet-500 dark:text-violet-400" />
                            <span>{suggestion.text}</span>
                        </button>
                    ))}
                </div>
                <PromptInput
                    prompt={chatPrompt}
                    onPromptChange={setChatPrompt}
                    onSubmit={handleChatSubmit}
                    isLoading={isNeoLoading}
                    placeholder={placeholder}
                    disabled={isNeoLoading}
                    showAttachButton={true}
                />
            </footer>
        </div>
    );
};
