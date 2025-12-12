
import React, { useState, useEffect, useCallback } from 'react';
import { usePresentationContext, PresentationContext, type PresentationContextType } from '../context/PresentationContext';
import { useUIContext, UIContext, type UIContextType } from '../context/UIContext';
import { useLibraryContext } from '../context/LibraryContext';
import type { Presentation, SlideData, AgentRuleSet, SlideComponent, NeoMessage, RankedLayoutSuggestion, Asset, BrandKit } from '../design-service';
import { filterLayoutsByRule, classifySlide, selectLayouts } from '../design-service';

interface LocalPresentationProviderProps {
    presentation: Presentation;
    onPresentationUpdate: (p: Presentation) => void;
    children: React.ReactNode;
    activeRule?: AgentRuleSet | null;
}

export const LocalPresentationProvider: React.FC<LocalPresentationProviderProps> = ({ 
    presentation, onPresentationUpdate, children, activeRule
}) => {
    const globalPresentationContext = usePresentationContext();
    const globalUIContext = useUIContext();
    const { masterTemplates, brandKits } = useLibraryContext();

    const [localPresentation, setLocalPresentation] = useState(presentation);
    const [history, setHistory] = useState<SlideData[][]>([presentation.slides]);
    const [historyIndex, setHistoryIndex] = useState(0);
    const [neoConversation, setNeoConversation] = useState<NeoMessage[]>([]);
    const [isNeoLoading, setIsLoading] = useState(false);
    const [designIdeas, setDesignIdeas] = useState<RankedLayoutSuggestion[]>([]);
    const [isGeneratingIdeas, setIsGeneratingIdeas] = useState(false);

    useEffect(() => {
        setLocalPresentation(presentation);
        setHistory([presentation.slides]);
        setHistoryIndex(0);
        setNeoConversation(presentation.neoConversation || []);
    }, [presentation]);

    useEffect(() => {
        onPresentationUpdate(localPresentation);
    }, [localPresentation, onPresentationUpdate]);

    const updateCurrentPresentationSlides = useCallback((
        newSlidesOrFn: SlideData[] | ((prevSlides: SlideData[]) => SlideData[]),
        skipHistory = false
    ) => {
        // Calculate new slides immediately based on current state
        // Use functional state update to ensure we have the latest slides if updates are batched
        setLocalPresentation(prevPres => {
            const currentSlides = prevPres.slides;
            const newSlides = typeof newSlidesOrFn === 'function' ? newSlidesOrFn(currentSlides) : newSlidesOrFn;
            
            if (!skipHistory) {
                 setHistory(prevHist => {
                     const newHist = prevHist.slice(0, historyIndex + 1);
                     newHist.push(newSlides);
                     // Side effect in render is bad, but for local mock this simulates the external history state update
                     // ideally use useEffect for history index, but keeping it simple here
                     return newHist;
                 });
                 setHistoryIndex(prevIdx => prevIdx + 1);
            } else {
                 setHistory(prevHist => {
                     const newHist = [...prevHist];
                     newHist[historyIndex] = newSlides;
                     return newHist;
                 });
            }
            
            return { ...prevPres, slides: newSlides, lastModified: new Date().toISOString() };
        });
    }, [historyIndex]);

    const handleUndo = useCallback(() => {
        if (historyIndex > 0) {
            const newIndex = historyIndex - 1;
            setLocalPresentation(p => ({ ...p, slides: history[newIndex] }));
            setHistoryIndex(newIndex);
        }
    }, [history, historyIndex]);

    const handleRedo = useCallback(() => {
        if (historyIndex < history.length - 1) {
            const newIndex = historyIndex + 1;
            setLocalPresentation(p => ({ ...p, slides: history[newIndex] }));
            setHistoryIndex(newIndex);
        }
    }, [history, historyIndex]);

    const handleDuplicateSlide = useCallback((slideIndex: number) => {
        updateCurrentPresentationSlides(prevSlides => {
            const slideToCopy = JSON.parse(JSON.stringify(prevSlides[slideIndex]));
            slideToCopy.id = `slide-dup-${Date.now()}`;
            
            const assignNewIds = (c: SlideComponent): SlideComponent => {
                c.id = `${c.type.slice(0, 4)}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
                if (c.type === 'container' && c.children) {
                    c.children = c.children.map(assignNewIds);
                }
                return c;
            };
            slideToCopy.components.forEach(assignNewIds);

            const newSlides = [...prevSlides];
            newSlides.splice(slideIndex + 1, 0, slideToCopy);
            return newSlides;
        });
    }, [updateCurrentPresentationSlides]);
    
    const handleGenerateDesignSuggestions = useCallback(async (slide: SlideData) => {
        if (!slide || slide.components.length === 0) return;
        setIsGeneratingIdeas(true);
        
        const classification = classifySlide(slide);
        let allowedLayouts = masterTemplates;
        if (activeRule) {
            allowedLayouts = filterLayoutsByRule(masterTemplates, activeRule);
        }
        
        const suggestions = selectLayouts(classification, allowedLayouts, undefined, slide.id);
        
        setDesignIdeas(suggestions);
        setIsGeneratingIdeas(false);
    }, [masterTemplates, activeRule]);

    // Mock local PresentationContext
    const localPresentationContext: PresentationContextType = {
        ...globalPresentationContext,
        activePresentation: localPresentation,
        activePresentationId: localPresentation.id,
        setActivePresentationId: () => {}, // No-op
        presentations: [localPresentation],
        userPresentations: [localPresentation],
        updateCurrentPresentationSlides,
        handleUpdateActivePresentation: (p) => setLocalPresentation(p),
        handleUndo,
        handleRedo,
        canUndo: historyIndex > 0,
        canRedo: historyIndex < history.length - 1,
        handleDuplicateSlide,
        neoConversation,
        isNeoLoading,
        designIdeas,
        isGeneratingIdeas,
        handleGenerateDesignSuggestions,
        handleApplyBrandKitToPresentation: (presentationId, kitId, mode) => {
             const kit = brandKits.find(k => k.id === kitId);
             if (!kit) return;
             const newPalette = {
                 background: mode === 'light' ? kit.backgrounds[0] : kit.backgrounds[1],
                 text: mode === 'light' ? kit.colors[4] : kit.colors[5],
                 primary: kit.colors[0],
                 secondary: kit.colors[1],
             };
             
             // Update everything in one go to ensure consistency and correct history entry
             setLocalPresentation(prevPres => {
                 const newSlides = prevPres.slides.map(s => ({ ...s, palette: newPalette }));
                 
                 // Update history
                 setHistory(prevHist => {
                     const newHist = prevHist.slice(0, historyIndex + 1);
                     newHist.push(newSlides);
                     return newHist;
                 });
                 setHistoryIndex(prev => prev + 1);
                 
                 return {
                     ...prevPres,
                     slides: newSlides,
                     brandKitId: kitId,
                     lastModified: new Date().toISOString()
                 };
             });
        },
        // Ensure Neo commands work locally
        handleNeoCommand: async (prompt, slideIndex, selectedIds, image) => {
             // Re-implement basic Neo logic for local context
             const userMessage: NeoMessage = { id: `neo-${Date.now()}`, role: 'user', content: { text: prompt } };
             const updatedPres = { ...localPresentation, neoConversation: [...(localPresentation.neoConversation || []), userMessage] };
             setLocalPresentation(updatedPres);
             setIsLoading(true);
             
             try {
                  const { orchestrateAndRespond } = await import('../design-service');
                  const context = { selectedComponentIds: selectedIds, slideComponentCount: localPresentation.slides[slideIndex].components.length, activeSlideIndex: slideIndex, componentTypesOnSlide: [] };
                  const { toolCalls, fallbackText } = await orchestrateAndRespond(prompt, context, updatedPres.neoConversation || []);
                  
                  if (fallbackText) {
                      const reply: NeoMessage = { id: `neo-reply-${Date.now()}`, role: 'model', content: { text: fallbackText } };
                       setLocalPresentation(p => ({...p, neoConversation: [...(p.neoConversation||[]), reply]}));
                  }
                  
                  if (toolCalls && toolCalls.length > 0) {
                       for (const call of toolCalls) {
                           // We need a local executeToolCall that calls updateCurrentPresentationSlides
                           const result = await globalPresentationContext.executeToolCall(call, { 
                               activePresentationId: localPresentation.id, 
                               activeSlideIndex: slideIndex, 
                               selectedComponentIds: selectedIds 
                           });
                           // Note: real implementation of local tool execution would go here
                       }
                  }
             } catch (e) {
                 console.error(e);
             } finally {
                 setIsLoading(false);
             }
        }
    };

    // Mock local UIContext to force EDITOR view
    const localUIContext: UIContextType = {
        ...globalUIContext,
        view: 'EDITOR', // Crucial: Forces SlideEditor to render panels
    };

    return (
        <UIContext.Provider value={localUIContext}>
            <PresentationContext.Provider value={localPresentationContext}>
                {children}
            </PresentationContext.Provider>
        </UIContext.Provider>
    );
};
