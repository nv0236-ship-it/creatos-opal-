
import React, { useState, useCallback, useRef, useEffect } from 'react';
import { nanoid } from 'nanoid';
import { 
    isDeck, getSlideTitle, generateStoryline, generateOutline, refineOutline,
    generatePresentationFromPrompt, refineStoryline, getSlideStructuralInfo, determineStructuralArchetype,
    getStructuralHash, adaptSlideContent, findBestTemplateForContent, disambiguateUIPrompt,
    orchestrateAndRespond, removeComponentFromTree, fixSlideLayout, STATIC_COMPONENT_SUGGESTIONS,
    generateSlide, classifyGlobalIntent, findComponentAndParent, generateSvgCode, stringifyTextbox,
    INITIAL_SLIDE_DATA, enforceSlideContrast, generateLayoutProfile, classifySlide, selectLayouts,
    CATEGORY_SYNONYMS // Import Synonyms
} from '../../design-service';
import type { 
    Presentation, SlideData, Outline, StorylineState, StorylineSection, StorylineItem,
    TemplateSuggestion, RankedLayoutSuggestion, AISuggestion, NeoMessage, ToolCall, ToolResult,
    SlideComponent, DiagramComponent, TextBoxComponent, View, UserProfile
} from '../../design-service';

interface UsePresentationAIProps {
    userProfile: UserProfile;
    activePresentation: Presentation | null;
    activePresentationId: string | null;
    presentations: Presentation[];
    setPresentations: React.Dispatch<React.SetStateAction<Presentation[]>>;
    setActivePresentationId: (id: string | null) => void;
    updateCurrentPresentationSlides: (newSlides: SlideData[] | ((prev: SlideData[]) => SlideData[]), skipHistory?: boolean) => void;
    navigateTo: (view: View, subView?: any) => void;
    consumeAiCredit: (feature: string) => boolean;
    userAssets: any[];
    communityAssets: any[];
    masterTemplates: SlideData[];
    userSlideTemplates: SlideData[];
    communitySlideTemplates: SlideData[];
    userDeckTemplates: Presentation[];
    communityDeckTemplates: Presentation[];
    handleSetIsInsertHubOpen: (isOpen: boolean, section?: string, searchTerm?: string) => void;
    setIsAddSlideModalOpen: (isOpen: boolean) => void;
    
    // Edit Actions
    editActions: {
        handleAddComponent: (type: string, subType?: string, targetContainerId?: string, slideIndex?: number) => void;
        handleVaryDiagram: (slideIndex: number, componentId: string, action: any) => void;
        handleVaryTable: (slideIndex: number, componentId: string, action: any) => void;
        handleVaryGraph: (slideIndex: number, componentId: string, action: any) => void;
    };
}

export const usePresentationAI = ({
    userProfile,
    activePresentation,
    activePresentationId,
    setPresentations,
    setActivePresentationId,
    updateCurrentPresentationSlides,
    navigateTo,
    consumeAiCredit,
    userAssets,
    communityAssets,
    masterTemplates,
    userSlideTemplates,
    communitySlideTemplates,
    userDeckTemplates,
    communityDeckTemplates,
    handleSetIsInsertHubOpen,
    setIsAddSlideModalOpen,
    editActions
}: UsePresentationAIProps) => {
    const [generationStatus, setGenerationStatus] = useState<{ isLoading: boolean; message: string; currentSlide: number; totalSlides: number }>({ isLoading: false, message: '', currentSlide: 0, totalSlides: 0 });
    const [editorAgentState, setEditorAgentState] = useState<'IDLE' | 'DISAMBIGUATION' | 'OUTLINE_CONFIRMATION' | 'GENERATING' | 'EDITING'>('IDLE');
    const [outlineForConfirmation, setOutlineForConfirmation] = useState<Outline | null>(null);
    const [isRefiningOutline, setIsRefiningOutline] = useState(false);
    const [storylineState, setStorylineState] = useState<StorylineState>({ status: 'idle', prompt: null, storyline: null, currentIndex: 0, editingItemIndex: null });
    const [isRefiningStoryline, setIsRefiningStoryline] = useState(false);
    const [singleSlideCreationState, setSingleSlideCreationState] = useState<{ isActive: boolean; insertAtIndex: number; storylineItem: StorylineItem | null; stage: 'storyline' | 'templates' | 'done'; } | null>(null);
    const [designIdeas, setDesignIdeas] = useState<RankedLayoutSuggestion[]>([]);
    const [isGeneratingIdeas, setIsGeneratingIdeas] = useState(false);
    const [slideSuggestions, setSlideSuggestions] = useState<AISuggestion[]>([]);
    const [isGeneratingSuggestions, setIsGeneratingSuggestions] = useState(false);
    const [isNeoLoading, setIsNeoLoading] = useState(false);
    const generationAbortController = useRef<AbortController | null>(null);
    
    const [templateIdeas, setTemplateIdeas] = useState<TemplateSuggestion[]>([]);
    const [isTemplateIdeasLoading, setIsTemplateIdeasLoading] = useState(false);
    const [templateIdeasError, setTemplateIdeasError] = useState<string | null>(null);
    const [disambiguationContext, setDisambiguationContext] = useState<{ prompt: string; useDeepResearch?: boolean; } | null>(null);

    // --- Template Suggestions ---
    const handleGenerateDesignSuggestions = useCallback(async (slide: SlideData) => {
        if (!slide) return;
        setIsTemplateIdeasLoading(true);
        setTemplateIdeasError(null);
        setTemplateIdeas([]);
        
        try {
            // Combine and flatten all available templates (STRICTLY EXCLUDING MASTERS)
            const safeUserSlideTemplates = userSlideTemplates || [];
            const safeCommunitySlideTemplates = communitySlideTemplates || [];
            const safeUserDeckTemplates = userDeckTemplates || [];
            const safeCommunityDeckTemplates = communityDeckTemplates || [];

            const allTemplates = [
                ...safeUserSlideTemplates,
                ...safeCommunitySlideTemplates,
                ...safeUserDeckTemplates.flatMap(d => (d.slides || []).map(s => ({...s, name: `${s.name} (from ${d.name})`, categories: [...(s.categories||[]), ...(d.categories||[])], id: s.id || nanoid() }))),
                ...safeCommunityDeckTemplates.flatMap(d => (d.slides || []).map(s => ({...s, name: `${s.name} (from ${d.name})`, categories: [...(s.categories||[]), ...(d.categories||[])], id: s.id || nanoid() })))
            ]
            .filter(t => t && !isDeck(t) && !t.isMaster);

            const uniqueTemplates: SlideData[] = [];
            const seenHashes = new Set<string>();
            
            // Add current slide's hash to prevent self-recommendation if it exists in library
            seenHashes.add(getStructuralHash(slide));

            allTemplates.forEach(template => {
                const hash = getStructuralHash(template);
                if (seenHashes.has(hash)) return;
                uniqueTemplates.push(template);
                seenHashes.add(hash);
            });

            // Use layout agent to rank
            const classification = classifySlide(slide);
            const suggestions = selectLayouts(classification, uniqueTemplates, undefined, slide.id);
            
            setDesignIdeas(suggestions);

        } catch (e: any) {
            console.error("Error generating design ideas:", e);
            setTemplateIdeasError(e.message || "Failed to find ideas");
        } finally {
            setIsTemplateIdeasLoading(false);
        }
    }, [userSlideTemplates, communitySlideTemplates, userDeckTemplates, communityDeckTemplates]);

    const clearDesignIdeas = useCallback(() => {
        setDesignIdeas([]);
    }, []);

    const handleGenerateSlideSuggestions = useCallback((slide: SlideData, selectedComponents: SlideComponent[]) => {
        if (!slide) return;
        setIsGeneratingSuggestions(true);
        
        // Generate static suggestions based on component type
        let suggestions: AISuggestion[] = [];
        
        if (selectedComponents.length === 1) {
            const comp = selectedComponents[0];
            if (comp.type === 'diagram') {
                const diagram = comp as DiagramComponent;
                suggestions = STATIC_COMPONENT_SUGGESTIONS[`diagram:${diagram.archetype}`] || [];
            } else {
                suggestions = STATIC_COMPONENT_SUGGESTIONS[comp.type] || [];
            }
        } else if (selectedComponents.length > 1) {
            suggestions = STATIC_COMPONENT_SUGGESTIONS['multiple'] || [];
        } else {
            suggestions = STATIC_COMPONENT_SUGGESTIONS['slide'] || [];
        }

        // Add IDs if missing (static ones have IDs)
        suggestions = suggestions.map(s => ({ ...s, id: s.id || nanoid() }));
        
        setSlideSuggestions(suggestions);
        setIsGeneratingSuggestions(false);
    }, []);

    // --- Storyline & Deck Generation ---
    
    const handleStartPresentationGeneration = useCallback(async (prompt: string, useDeepResearch: boolean = false, slideCount?: number) => {
        if (!prompt.trim()) return;

        // 1. Classify Intent
        const classification = await classifyGlobalIntent(prompt);
        
        if (classification.intent === 'ADD_SLIDE') {
            // Start single slide flow
            const insertIndex = activePresentation ? activePresentation.slides.length : 0;
            setSingleSlideCreationState({
                isActive: true,
                insertAtIndex: insertIndex,
                storylineItem: { topic: classification.topic || prompt, details: [''], category: 'Content' },
                stage: 'storyline'
            });
            return;
        }

        // 2. Disambiguation Check for Deck Creation
        if (!slideCount && !prompt.match(/(\d+)\s*slides?/i)) {
            setDisambiguationContext({ prompt, useDeepResearch });
            setEditorAgentState('DISAMBIGUATION');
            return;
        }

        // 3. Direct Generation (with inferred or provided count)
        const count = slideCount || 7; // Default
        setGenerationStatus({ isLoading: true, message: 'Generating outline...', currentSlide: 0, totalSlides: count });
        setEditorAgentState('OUTLINE_CONFIRMATION');
        
        try {
            const outline = await generateOutline(prompt, count);
            setOutlineForConfirmation(outline);
        } catch (e) {
            console.error("Outline generation failed:", e);
            setEditorAgentState('IDLE');
        } finally {
             setGenerationStatus(prev => ({ ...prev, isLoading: false }));
        }
    }, [activePresentation]);

    const handleDisambiguationConfirm = useCallback(async (slideCount: number) => {
        if (!disambiguationContext) return;
        setEditorAgentState('OUTLINE_CONFIRMATION');
        setGenerationStatus({ isLoading: true, message: 'Generating outline...', currentSlide: 0, totalSlides: slideCount });
        
        try {
            const outline = await generateOutline(disambiguationContext.prompt, slideCount);
            setOutlineForConfirmation(outline);
            setDisambiguationContext(null);
        } catch (e) {
            console.error("Outline generation failed:", e);
            setEditorAgentState('IDLE');
        } finally {
             setGenerationStatus(prev => ({ ...prev, isLoading: false }));
        }
    }, [disambiguationContext]);

    const handleRefineOutline = useCallback(async (refinementPrompt: string, currentOutline: Outline) => {
        setIsRefiningOutline(true);
        try {
            const refined = await refineOutline(refinementPrompt, currentOutline);
            setOutlineForConfirmation(refined);
        } catch (e) {
            console.error("Refine outline failed:", e);
        } finally {
            setIsRefiningOutline(false);
        }
    }, []);

    const handleConfirmOutlineAndGenerate = useCallback(async (confirmedOutline: Outline) => {
        if (!confirmedOutline) return;
        setOutlineForConfirmation(null);
        setEditorAgentState('GENERATING');
        setGenerationStatus({ isLoading: true, message: 'Initializing generation...', currentSlide: 0, totalSlides: confirmedOutline.slides.length });
        
        // Convert strict Outline to StorylineItems for the universal pipeline
        const storylineItems: StorylineItem[] = confirmedOutline.slides.map(s => ({
            topic: s.title,
            details: [s.content], // Initial detail is the summary
            category: 'Content', // Default
            id: `story-item-${nanoid()}`
        }));
        
        const storyline: StorylineSection[] = [{
            sectionTitle: "Outline",
            slides: storylineItems
        }];

        handleCreateStreamingPresentation(
            `Create a presentation about ${confirmedOutline.title}`, 
            false, 
            storylineItems,
            null,
            undefined,
            storyline // Pass storyline for persistence
        );

    }, []);

    const handleCancelOutline = useCallback(() => {
        setOutlineForConfirmation(null);
        setEditorAgentState('IDLE');
        setDisambiguationContext(null);
    }, []);

    // THE UNIVERSAL PIPELINE HANDLER
    const handleCreateStreamingPresentation = useCallback(async (
        prompt: string, 
        useDeepResearch: boolean, 
        storylineItems: StorylineItem[] | number,
        targetPresentationId: string | null = null,
        legacyOutline?: Outline,
        fullStoryline?: StorylineSection[] 
    ) => {
        
        let itemsToProcess: StorylineItem[] = [];
        let finalStoryline: StorylineSection[] | undefined = fullStoryline;

        if (Array.isArray(storylineItems)) {
            itemsToProcess = storylineItems;
        } else if (legacyOutline) {
             itemsToProcess = legacyOutline.slides.map(s => ({
                topic: s.title,
                details: [s.content],
                category: 'Content'
             }));
             if (!finalStoryline) {
                 finalStoryline = [{ sectionTitle: "Generated Outline", slides: itemsToProcess }];
             }
        } else {
            const count = typeof storylineItems === 'number' ? storylineItems : 5;
            const generatedStory = await generateStoryline(prompt, count);
            itemsToProcess = generatedStory.flatMap(section => section.slides);
            finalStoryline = generatedStory;
        }

        const totalSlides = itemsToProcess.length;
        setGenerationStatus({ isLoading: true, message: 'Preparing assets...', currentSlide: 0, totalSlides });
        
        generationAbortController.current = new AbortController();
        const signal = generationAbortController.current.signal;

        try {
            const newPresentationId = targetPresentationId || `pres-${nanoid()}`;
            
            if (!targetPresentationId) {
                const initialPres: Presentation = {
                    id: newPresentationId,
                    name: prompt.length > 50 ? prompt.substring(0, 50) + '...' : prompt,
                    slides: [],
                    lastModified: new Date().toISOString(),
                    type: 'presentation',
                    isCollaborative: false,
                    source: 'user', 
                    storyline: finalStoryline 
                };
                setPresentations(prev => [...prev, initialPres]);
                setActivePresentationId(newPresentationId);
            } else {
                 if (finalStoryline) {
                     setPresentations(prev => prev.map(p => p.id === targetPresentationId ? { ...p, storyline: finalStoryline } : p));
                 }
            }
            
            navigateTo('EDITOR');

            // Prepare Template Pool (Favorites Only)
            const safeUserSlideTemplates = userSlideTemplates || [];
            const safeCommunitySlideTemplates = communitySlideTemplates || [];
            const safeUserDeckTemplates = userDeckTemplates || [];
            const safeCommunityDeckTemplates = communityDeckTemplates || [];
            
            // Only consider Favorite Decks
            const deckTemplates = [...safeUserDeckTemplates, ...safeCommunityDeckTemplates]
                .filter(d => d.isFavorite); 

            const flattenedDeckSlides = deckTemplates.flatMap(d => 
                (d.slides || []).map(s => ({
                    ...s, 
                    name: `${s.name} (from ${d.name})`, 
                    isFavorite: true, // Inherit favorite status for logic check
                    categories: [...(s.categories||[]), ...(d.categories||[])] 
                }))
            );
            
            // Filter everything to be Favorites Only
            const allTemplates = [
                ...safeUserSlideTemplates.filter(t => t.isFavorite), 
                ...safeCommunitySlideTemplates.filter(t => t.isFavorite), 
                ...flattenedDeckSlides
            ].filter(t => t && !isDeck(t));

            const currentPalette = INITIAL_SLIDE_DATA.palette;
            const usedTemplateIds = new Set<string>();

            // --- THE CORE LOOP: Story -> Template -> Adapt ---
            for (let i = 0; i < itemsToProcess.length; i++) {
                if (signal.aborted) break;
                
                // Clone item to avoid side effects on the source array/state
                const item = { ...itemsToProcess[i] };

                // --- APPLY STRUCTURAL RULES ---
                
                // 1. FIRST SLIDE (Title)
                if (i === 0) {
                     item.category = 'Title slide';
                     // Force simple layout intent
                     item.layout = 'Headline'; 
                     item.contentType = 'Text';
                     delete item.diagramArchetype;
                     
                     // Enforce metadata strictly, ignoring AI summary for cleaner look
                     item.details = [
                         `Presenter: ${userProfile.name || 'Presenter'}`,
                         `Date: ${new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}`
                     ];
                }
                
                // 2. AGENDA SLIDE
                else if (item.category === 'Agenda' || item.topic.toLowerCase().includes('agenda')) {
                    item.category = 'Agenda'; // Ensure consistency
                    item.layout = 'Standard'; 
                    if (!item.diagramArchetype) item.diagramArchetype = 'BULLETED_LIST';
                }
                
                // 3. CONCLUSION SLIDE
                else if (i === itemsToProcess.length - 1) {
                    item.category = 'Conclusion';
                    item.layout = 'Headline';
                    item.contentType = 'Text';
                }

                setGenerationStatus(prev => ({ 
                    ...prev, 
                    message: `Designing slide ${i + 1}: ${item.topic}`, 
                    currentSlide: i + 1 
                }));

                let selectedTemplate: SlideData | null = null;
                
                if (allTemplates.length > 0) {
                    
                    let filteredTemplates = allTemplates;
                    
                    // --- NORMALIZE CATEGORY ---
                    // Convert "Cover" -> "Title Slide", etc. using synonyms
                    let targetCategory = item.category;
                    const synonymKey = item.category.toLowerCase().trim();
                    if (CATEGORY_SYNONYMS[synonymKey]) {
                        targetCategory = CATEGORY_SYNONYMS[synonymKey];
                    }

                    // Strict filter by normalized category
                    filteredTemplates = allTemplates.filter(t => 
                        t.categories?.some(cat => {
                            // Check direct match
                            if (cat === targetCategory) return true;
                            // Check normalized match
                            const normalizedCat = CATEGORY_SYNONYMS[cat.toLowerCase().trim()] || cat;
                            return normalizedCat.toLowerCase() === targetCategory.toLowerCase();
                        }) || 
                        // Fallback: Check name match against target category
                        t.name?.toLowerCase().includes(targetCategory.toLowerCase())
                    );
                    
                    // Fallback logic if strict category yielded nothing
                    if (filteredTemplates.length === 0) {
                        if (targetCategory === 'Title Slide' || targetCategory === 'Conclusion') {
                            // Find any slide without a header for cover/end
                             filteredTemplates = allTemplates.filter(t => t.layoutProfile?.hasHeader === false); 
                        } else {
                            // For generic content, exclude structural templates
                             const structuralTags = ['Title', 'Title Slide', 'Cover', 'Agenda', 'Thank You', 'Conclusion'];
                             filteredTemplates = allTemplates.filter(t => 
                                !t.categories?.some(cat => structuralTags.includes(cat)) && 
                                !t.name?.toLowerCase().includes('title')
                            );
                        }
                    }

                    const templateInfo = filteredTemplates.map(t => ({ 
                        id: t.id, 
                        name: t.name, 
                        categories: t.categories 
                    }));

                    // Only call AI matching if we have a pool of templates
                    if (templateInfo.length > 0) {
                         try {
                            let { templateIds } = await findBestTemplateForContent(
                                { topic: item.topic, details: item.details },
                                templateInfo,
                                { contentType: item.contentType, layout: item.layout, diagramArchetype: item.diagramArchetype },
                                Array.from(usedTemplateIds)
                            );
                            
                            // Relax unique constraint if needed
                            if (templateIds.length === 0 && usedTemplateIds.size > 0 && usedTemplateIds.size < filteredTemplates.length) {
                                 const result = await findBestTemplateForContent(
                                    { topic: item.topic, details: item.details },
                                    templateInfo,
                                    { contentType: item.contentType, layout: item.layout, diagramArchetype: item.diagramArchetype },
                                    [] 
                                );
                                templateIds = result.templateIds;
                            }
                            
                            if (templateIds.length > 0) {
                                selectedTemplate = allTemplates.find(t => t.id === templateIds[0]) || null;
                                if (selectedTemplate && selectedTemplate.id) {
                                    usedTemplateIds.add(selectedTemplate.id);
                                }
                            }
                        } catch (err) {
                            console.warn(`Template matching failed for slide ${i}.`, err);
                        }
                    }
                    
                    // Fallback logic for strict categories if AI failed or returned nothing
                    if (!selectedTemplate && filteredTemplates.length > 0) {
                         selectedTemplate = filteredTemplates[0];
                         if (selectedTemplate.id) usedTemplateIds.add(selectedTemplate.id);
                    }
                }
                
                // If STILL no match (e.g. user has no favorites), fallback to default generation logic (handled below)

                let finalSlide: SlideData;
                
                if (selectedTemplate) {
                    // CRITICAL: Format details as a markdown list so the AI understands it's a list and not a paragraph.
                    const formattedDetails = item.details.map(d => `- ${d}`).join('\n');
                    const contentPrompt = `Topic: "${item.topic}"\nContext/Details:\n${formattedDetails}`;
                    
                    finalSlide = await adaptSlideContent(
                        selectedTemplate, 
                        contentPrompt, 
                        { contentType: item.contentType, layout: item.layout, diagramArchetype: item.diagramArchetype }
                    );
                    
                    if (!finalSlide.palette || finalSlide.palette === INITIAL_SLIDE_DATA.palette) {
                         finalSlide.palette = currentPalette;
                    }
                    
                    finalSlide.id = `slide-${nanoid()}`;
                    finalSlide.name = item.topic;
                    finalSlide.sourceTemplateId = selectedTemplate.id;
                    
                } else {
                    // This fallback only runs if NO favorites exist at all or filtering left 0 candidates.
                    const slidePrompt = `Topic: "${item.topic}"\nDetails:\n${item.details.join('\n')}`;
                    finalSlide = await generateSlide(slidePrompt, null, undefined, [...userAssets, ...communityAssets], currentPalette, false, null);
                }

                finalSlide = enforceSlideContrast(finalSlide);
                
                setPresentations(prev => prev.map(p => {
                    if (p.id === newPresentationId) {
                         const newSlides = [...p.slides];
                         if (targetPresentationId && newSlides.length > i) {
                             newSlides[i] = finalSlide;
                         } else {
                             newSlides.push(finalSlide);
                         }
                         return { ...p, slides: newSlides, lastModified: new Date().toISOString() };
                    }
                    return p;
                }));
            }

            setGenerationStatus({ isLoading: false, message: 'Done!', currentSlide: totalSlides, totalSlides: totalSlides });
            setEditorAgentState('IDLE');

        } catch (e) {
            if (signal.aborted) {
                console.log("Generation cancelled by user");
            } else {
                console.error("Presentation generation failed:", e);
                alert("Failed to generate presentation. Please try again.");
            }
            setGenerationStatus(prev => ({ ...prev, isLoading: false }));
            setEditorAgentState('IDLE');
        }
    }, [userAssets, communityAssets, masterTemplates, userSlideTemplates, communitySlideTemplates, userDeckTemplates, communityDeckTemplates, setPresentations, setActivePresentationId, navigateTo, userProfile]);

    const handleCancelStreamingGeneration = useCallback(() => {
        if (generationAbortController.current) {
            generationAbortController.current.abort();
            setGenerationStatus(prev => ({ ...prev, isLoading: false, message: 'Cancelled' }));
            setEditorAgentState('IDLE');
        }
    }, []);

    // --- Storyline Handlers ---

    const handleStartStorylineGeneration = useCallback(async (prompt: string, slideCount?: number, image?: { base64: string; mimeType: string }) => {
         setStorylineState({ status: 'proposing', prompt, storyline: null, currentIndex: 0, editingItemIndex: null });
         try {
             const storyline = await generateStoryline(prompt, slideCount, image);
             setStorylineState(prev => ({ ...prev, status: 'confirming', storyline }));
         } catch (e: any) {
             setStorylineState(prev => ({ ...prev, status: 'error', error: e.message }));
         }
    }, []);

    const handleRefineStoryline = useCallback(async (prompt: string, currentStoryline?: StorylineSection[]) => {
        if (!currentStoryline) return;
        setIsRefiningStoryline(true);
        try {
            const refined = await refineStoryline(prompt, currentStoryline);
            setStorylineState(prev => ({ ...prev, storyline: refined }));
            return refined;
        } catch (e) {
            console.error(e);
        } finally {
            setIsRefiningStoryline(false);
        }
    }, []);

    const handleSyncStoryline = useCallback(() => {
        if (!activePresentation) return;
        const slidesAsItems: StorylineItem[] = activePresentation.slides.map(s => ({
            id: s.id,
            category: 'Content',
            topic: getSlideTitle(s),
            details: s.components
                .filter(c => c.type === 'textbox' && (c as TextBoxComponent).bulletPoints)
                .flatMap(c => (c as TextBoxComponent).bulletPoints || [])
        }));
        
        const newStoryline: StorylineSection[] = [{
            id: 'section-sync',
            sectionTitle: 'Presentation Flow',
            slides: slidesAsItems
        }];
        
        setStorylineState({
            status: 'editing',
            prompt: null,
            storyline: newStoryline,
            currentIndex: 0,
            editingItemIndex: null
        });
    }, [activePresentation]);

    const handleMagicCreate = useCallback(async (storyline: StorylineSection[]) => {
        if (!consumeAiCredit('Magic Create Presentation')) return;
        
        const flatStorylineItems = storyline.flatMap(s => s.slides);
        if (flatStorylineItems.length === 0) return;

        const isUpdate = storylineState.status === 'editing' && activePresentationId;

        setStorylineState(prev => ({ ...prev, status: 'idle' }));
        
        handleCreateStreamingPresentation(
             storyline[0]?.sectionTitle || "Presentation", // Prompt/Name
             false, 
             flatStorylineItems,
             isUpdate ? activePresentationId : null,
             undefined,
             storyline
        );

    }, [activePresentationId, storylineState.status, consumeAiCredit, handleCreateStreamingPresentation]);

    // --- Neo / Editor Agent Handlers ---

    const executeToolCall = useCallback(async (toolCall: ToolCall, context: { activePresentationId: string | null; activeSlideIndex: number; selectedComponentIds: string[]; }) => {
        const { toolName, args } = toolCall;
        const result: ToolResult = { toolName, output: { success: false, message: 'Unknown error' } };

        if (toolName === 'EditorAgentTool') {
            const task = args.task;
            
            try {
                switch (task) {
                    case 'add_component':
                        const typeMap: Record<string, string> = { 'Textbox':'textbox', 'Graph':'graph', 'Diagram':'diagram', 'Shape':'shape', 'Image':'image', 'Table':'table', 'Mermaid':'mermaid' };
                        const type = typeMap[args.component_type] || 'textbox';
                        editActions.handleAddComponent(type, args.sub_type, undefined, context.activeSlideIndex);
                        result.output = { success: true, message: `Added ${args.component_type}` };
                        break;
                    
                    case 'open_ui':
                        if (args.ui_target === 'insert_menu') handleSetIsInsertHubOpen(true, args.menu_section);
                        else if (args.ui_target === 'add_slide_modal') setIsAddSlideModalOpen(true);
                        result.output = { success: true, message: `Opened ${args.ui_target}` };
                        break;
                        
                    case 'magic_fix':
                        updateCurrentPresentationSlides(prev => {
                             // Async fix logic handled elsewhere
                             return prev; 
                        });
                        result.output = { success: true, message: "Magic Fix started" };
                        break;

                    case 'style_component':
                         updateCurrentPresentationSlides(prev => {
                             const newSlides = [...prev];
                             const slide = newSlides[context.activeSlideIndex];
                             const targets = args.targetIds || context.selectedComponentIds;
                             
                             targets.forEach((id: string) => {
                                 const { component } = findComponentAndParent(slide.components, id);
                                 if (component) {
                                     if (args.style_property === 'color') (component as any).color = args.style_value;
                                     if (args.style_property === 'backgroundColor') (component as any).backgroundColor = args.style_value;
                                     if (args.style_property === 'fontSize') (component as any).fontSize = parseInt(args.style_value);
                                     if (args.style_property === 'orientation' && component.type === 'diagram') (component as any).orientation = args.style_value === 'flip' ? ((component as any).orientation === 'vertical' ? 'horizontal' : 'vertical') : args.style_value;
                                 }
                             });
                             return newSlides;
                         });
                         result.output = { success: true, message: `Styled ${args.targetIds?.length || context.selectedComponentIds.length} components` };
                         break;

                    case 'vary_component':
                         const targetId = (args.targetIds && args.targetIds[0]) || context.selectedComponentIds[0];
                         if (targetId) {
                             if (args.vary_action.includes('row') || args.vary_action.includes('col')) {
                                 editActions.handleVaryTable(context.activeSlideIndex, targetId, args.vary_action);
                             } else if (args.vary_action.includes('stage') || args.vary_action.includes('data')) {
                                 editActions.handleVaryGraph(context.activeSlideIndex, targetId, args.vary_action);
                             } else {
                                 editActions.handleVaryDiagram(context.activeSlideIndex, targetId, args.vary_action);
                             }
                             result.output = { success: true, message: `Applied ${args.vary_action}` };
                         }
                         break;
                         
                    case 'apply_specific_layout':
                         const layout = masterTemplates.find(t => t.id === args.layoutId);
                         if (layout) {
                             updateCurrentPresentationSlides(prev => {
                                 // Placeholder for direct layout application logic
                                 return prev; 
                             });
                             result.output = { success: true, message: `Applied layout ${layout.name}` };
                         }
                         break;
                }
            } catch (e: any) {
                result.output = { success: false, message: e.message };
            }
        }
        return result;
    }, [editActions, handleSetIsInsertHubOpen, setIsAddSlideModalOpen, masterTemplates, updateCurrentPresentationSlides]);

    const handleNeoCommand = useCallback(async (prompt: string, slideIndex: number, selectedComponentIds: string[], image?: { base64: string; mimeType: string; }) => {
        if (!activePresentation) return;
        
        setIsNeoLoading(true);
        const userMessage: NeoMessage = { id: `neo-${Date.now()}`, role: 'user', content: { text: prompt } };
        
        const updatedPres = { ...activePresentation, neoConversation: [...(activePresentation.neoConversation || []), userMessage] };
        setPresentations(prev => prev.map(p => p.id === updatedPres.id ? updatedPres : p));

        try {
            const slide = activePresentation.slides[slideIndex];
            const context = {
                activeSlideIndex: slideIndex,
                slideComponentCount: slide.components.length,
                componentTypesOnSlide: slide.components.map(c => c.type),
                selectedComponentIds
            };

            const { toolCalls, fallbackText } = await orchestrateAndRespond(prompt, context, updatedPres.neoConversation || []);

            const toolResults: ToolResult[] = [];
            
            for (const call of toolCalls) {
                if (call.args.task === 'magic_fix') {
                    const fixedSlide = await fixSlideLayout(slide);
                    updateCurrentPresentationSlides(prev => {
                        const next = [...prev];
                        next[slideIndex] = fixedSlide;
                        return next;
                    });
                    toolResults.push({ toolName: 'EditorAgentTool', output: { success: true, message: 'Applied Magic Fix layout optimization.' } });
                } else {
                     const res = await executeToolCall(call, { activePresentationId: activePresentation.id, activeSlideIndex: slideIndex, selectedComponentIds });
                     toolResults.push(res);
                }
            }

            let replyText = fallbackText || '';
            if (toolResults.length > 0) {
                 const successCount = toolResults.filter(r => r.output.success).length;
                 if (!replyText) {
                     replyText = successCount > 0 ? `Done! I've executed ${successCount} actions.` : "I tried, but couldn't complete the action.";
                 }
            }

            const modelMessage: NeoMessage = {
                id: `neo-reply-${Date.now()}`,
                role: 'model',
                content: {
                    text: replyText,
                    toolResults
                }
            };
            
             setPresentations(prev => prev.map(p => {
                 if (p.id === activePresentation.id) {
                     return { ...p, neoConversation: [...(p.neoConversation || []), modelMessage] };
                 }
                 return p;
             }));

        } catch (e: any) {
            console.error("Neo Error:", e);
             const errorMessage: NeoMessage = { id: `neo-err-${Date.now()}`, role: 'model', content: { text: "Sorry, I encountered an error processing that request." } };
              setPresentations(prev => prev.map(p => p.id === activePresentation.id ? { ...p, neoConversation: [...(p.neoConversation||[]), errorMessage] } : p));
        } finally {
            setIsNeoLoading(false);
        }
    }, [activePresentation, executeToolCall, setPresentations, updateCurrentPresentationSlides]);

    return {
        // State
        generationStatus,
        setGenerationStatus,
        editorAgentState,
        setEditorAgentState,
        outlineForConfirmation,
        setOutlineForConfirmation,
        isRefiningOutline,
        setIsRefiningOutline,
        storylineState,
        setStorylineState,
        isRefiningStoryline,
        setIsRefiningStoryline,
        singleSlideCreationState,
        setSingleSlideCreationState,
        designIdeas,
        setDesignIdeas,
        isGeneratingIdeas,
        setIsGeneratingIdeas,
        slideSuggestions,
        setSlideSuggestions,
        isGeneratingSuggestions,
        setIsGeneratingSuggestions,
        isNeoLoading,
        setIsNeoLoading,
        templateIdeas,
        isTemplateIdeasLoading,
        templateIdeasError,
        disambiguationContext,

        // Handlers
        handleDisambiguationConfirm,
        handleStartPresentationGeneration,
        handleRefineOutline,
        handleConfirmOutlineAndGenerate,
        handleCancelOutline,
        handleStartStorylineGeneration,
        handleMagicCreate,
        handleRefineStoryline,
        handleSyncStoryline,
        handleNeoCommand,
        executeToolCall,
        handleGenerateSlideSuggestions,
        handleGenerateDesignSuggestions,
        clearDesignIdeas,
        handleCreateStreamingPresentation,
        handleCancelStreamingGeneration
    };
};
