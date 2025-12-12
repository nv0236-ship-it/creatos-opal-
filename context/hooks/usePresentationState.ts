
import { useState, useCallback, useMemo, useEffect } from 'react';
import { nanoid } from 'nanoid';
import { 
    INITIAL_SLIDE_DATA, isDeck, getSlideTitle, adaptSlideContent
} from '../../design-service';
import type { 
    Presentation, SlideData, BrandKit, Asset, UserProfile, SvgPreset, AgentRuleSet,
    ConversationMessage, SlideComponent, StorylineItem, StorylineSection,
    View, TextBoxComponent, Palette
} from '../../design-service';
import type { BackgroundTask } from '../UIContext';
import type { SplitOptions } from '../PresentationContext';
import { usePresentationEditActions } from './usePresentationEditActions';
import { usePresentationAI } from './usePresentationAI';
import * as storageService from '../../services/storageService'; 

interface UsePresentationStateProps {
    userProfile: UserProfile;
    consumeAiCredit: (feature: string) => boolean;
    brandKits: BrandKit[];
    userSlideTemplates: SlideData[];
    communitySlideTemplates: SlideData[];
    userDeckTemplates: Presentation[];
    communityDeckTemplates: Presentation[];
    masterTemplates: SlideData[];
    userAssets: Asset[];
    communityAssets: Asset[];
    agentRuleSets: AgentRuleSet[];
    userSvgPresets: SvgPreset[];
    addTask: (name: string, onCancel?: () => void) => string;
    updateTask: (id: string, status: BackgroundTask['status'], message?: string) => void;
    navigateTo: (view: View, subView?: any) => void;
    setUpgradeModalFeatureName: (name: string) => void;
    setIsUpgradeModalOpen: (isOpen: boolean) => void;
    setIsAddSlideModalOpen: (isOpen: boolean) => void;
    handleSetIsInsertHubOpen: (isOpen: boolean, section?: string, searchTerm?: string) => void;
    handleSaveSlideAsTemplate: (slide: SlideData) => void;
}

export const usePresentationState = ({
    userProfile,
    consumeAiCredit,
    brandKits,
    userSlideTemplates,
    communitySlideTemplates,
    userDeckTemplates,
    communityDeckTemplates,
    masterTemplates,
    userAssets,
    communityAssets,
    agentRuleSets,
    userSvgPresets,
    addTask,
    updateTask,
    navigateTo,
    setUpgradeModalFeatureName,
    setIsUpgradeModalOpen,
    setIsAddSlideModalOpen,
    handleSetIsInsertHubOpen,
    handleSaveSlideAsTemplate,
}: UsePresentationStateProps) => {
    // --- Core Presentation State ---
    const [presentations, setPresentations] = useState<Presentation[]>([]);
    const [activePresentationId, setActivePresentationId] = useState<string | null>(null);
    const [slideHistory, setSlideHistory] = useState<SlideData[][]>([[]]);
    const [slideHistoryIndex, setSlideHistoryIndex] = useState(0);
    const [addSlideContext, setAddSlideContext] = useState<{ presentationId: string } | null>(null);

    const activePresentation = useMemo(() => presentations.find(p => p.id === activePresentationId) || null, [presentations, activePresentationId]);
    
    // Helper to force immediate save of the active presentation
    const saveActivePresentation = useCallback(async (pres: Presentation) => {
        try {
            await storageService.savePresentation(pres);
        } catch (e) {
            console.error("[PresentationState] Save failed:", e);
        }
    }, []);

    useEffect(() => {
        if (activePresentation) {
            // Check if we need to initialize history for this presentation
            const isInitialEmpty = slideHistory.length === 1 && slideHistory[0].length === 0;
            
            // Check if the history tracking doesn't match current deck (using first slide ID as proxy)
            const currentHistoryRootId = slideHistory[0]?.[0]?.id;
            const currentActiveRootId = activePresentation.slides[0]?.id;
            const isMismatch = currentHistoryRootId !== currentActiveRootId;

            // Only reset history if we are at the initial state or switched presentations
            if (isInitialEmpty || (isMismatch && slideHistoryIndex === 0)) {
                 setSlideHistory([activePresentation.slides]);
                 setSlideHistoryIndex(0);
            }
        }
    }, [activePresentationId]); // Depend on ID change to trigger re-init logic

    const updateCurrentPresentationSlides = useCallback((
        updater: SlideData[] | ((prevSlides: SlideData[]) => SlideData[]),
        skipHistory = false
    ) => {
        if (!activePresentationId) return;

        // 1. Calculate new slides based on the current presentations state.
        const currentPres = presentations.find(p => p.id === activePresentationId);
        if (!currentPres) return;

        const newSlides = typeof updater === 'function' ? updater(currentPres.slides) : updater;

        // 2. Update History
        if (!skipHistory) {
            const newHistory = slideHistory.slice(0, slideHistoryIndex + 1);
            newHistory.push(newSlides);
            setSlideHistory(newHistory);
            setSlideHistoryIndex(newHistory.length - 1);
        } else {
             // For drag operations, update the current history tip in place
             const newHistory = [...slideHistory];
             newHistory[slideHistoryIndex] = newSlides;
             setSlideHistory(newHistory);
        }
    
        // 3. Update Presentations State
        setPresentations(prevPresentations => {
            return prevPresentations.map(p => {
                if (p.id === activePresentationId) {
                    return { ...p, slides: newSlides, lastModified: new Date().toISOString() };
                }
                return p;
            });
        });
    }, [activePresentationId, presentations, slideHistory, slideHistoryIndex]);

    // --- Composed Hooks ---

    const editActions = usePresentationEditActions({
        activePresentation,
        brandKits,
        userSvgPresets,
        updateCurrentPresentationSlides
    });

    const aiState = usePresentationAI({
        userProfile, // Pass userProfile explicitly to AI hook
        activePresentation,
        activePresentationId,
        presentations,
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
        editActions: {
            handleAddComponent: editActions.handleAddComponent,
            handleVaryDiagram: editActions.handleVaryDiagram,
            handleVaryTable: editActions.handleVaryTable,
            handleVaryGraph: editActions.handleVaryGraph,
        }
    });

    // ... [Single slide creation helpers omitted for brevity, they just update state] ...
     const startSingleSlideCreation = useCallback((insertAtIndex: number) => aiState.setSingleSlideCreationState({ isActive: true, insertAtIndex, storylineItem: { topic: '', details: [''], category: 'Content' }, stage: 'storyline' }), [aiState]);
    const cancelSingleSlideCreation = useCallback(() => aiState.setSingleSlideCreationState(null), [aiState]);
    const submitSingleSlideStoryline = useCallback((item: StorylineItem) => aiState.setSingleSlideCreationState(prev => prev ? { ...prev, storylineItem: item, stage: 'templates' } : null), [aiState]);

    const addBlankSlideFromStorylineItem = useCallback((item: StorylineItem, insertAtIndex: number) => {
         const newSlide: SlideData = {
             ...JSON.parse(JSON.stringify(INITIAL_SLIDE_DATA)),
             id: `slide-${nanoid()}`,
             name: item.topic || 'New Slide',
         };
         const headerComponent = newSlide.components.find((c: any) => c.type === 'textbox' && c.header);
         if (headerComponent) {
             (headerComponent as TextBoxComponent).header = item.topic;
         }
         const contentComponent = newSlide.components.find((c: any) => c.type === 'textbox' && c.paragraph);
         if (contentComponent) {
             if (item.details && item.details.length > 0 && item.details[0]) {
                  (contentComponent as TextBoxComponent).paragraph = item.details.join('\n');
             } else {
                  (contentComponent as TextBoxComponent).paragraph = 'Add your content here.';
             }
         }
         updateCurrentPresentationSlides(prev => {
            const newSlides = [...prev];
            const index = Math.min(Math.max(0, insertAtIndex), newSlides.length);
            newSlides.splice(index, 0, newSlide);
            return newSlides;
        });
         aiState.setSingleSlideCreationState(null);
    }, [updateCurrentPresentationSlides, aiState]);

    const applyTemplateForSingleSlide = useCallback(async (template: SlideData | Presentation) => {
        const state = aiState.singleSlideCreationState;
        if (!state || !state.storylineItem || !activePresentationId) return;
        
        const templateToUse = isDeck(template) ? template.slides[0] : template;
        const item = state.storylineItem;

        aiState.setSingleSlideCreationState(null);
        aiState.setGenerationStatus({ isLoading: true, message: 'Creating slide from template...', currentSlide: 1, totalSlides: 1 });

        try {
            let contentPrompt = `Topic: "${item.topic}"\nDetails:\n${item.details.join('\n')}`;
            const hasMeaningfulDetails = item.details.some(d => d.trim().length > 5);
            if (!hasMeaningfulDetails) {
                 contentPrompt = `Topic: "${item.topic}"
                 INSTRUCTION: The user has provided a topic but no specific details. You MUST use your world knowledge to GENERATE realistic, professional, and specific content relevant to this topic to populate the slide template. Do not use placeholders.
                 Fill in charts, timelines, or text boxes with plausible data/events/text for "${item.topic}".`;
            }

            const adaptedSlide = await adaptSlideContent(templateToUse, contentPrompt, {
                contentType: item.contentType,
                layout: item.layout,
                diagramArchetype: item.diagramArchetype
            });
            
            adaptedSlide.id = `slide-${nanoid()}`;
            // CRITICAL FIX: Preserve sourceTemplateId for reset functionality
            if (!adaptedSlide.sourceTemplateId && template.id) {
                adaptedSlide.sourceTemplateId = template.id;
            }

            updateCurrentPresentationSlides(prev => {
                const newSlides = [...prev];
                const safeIndex = Math.min(state.insertAtIndex, newSlides.length);
                newSlides.splice(safeIndex, 0, adaptedSlide);
                return newSlides;
            });

        } catch (e) {
            console.error("Failed to apply template for single slide:", e);
            alert("Failed to create slide from template.");
        } finally {
            aiState.setGenerationStatus({ isLoading: false, message: '', currentSlide: 0, totalSlides: 0 });
        }
    }, [aiState, activePresentationId, updateCurrentPresentationSlides]);


    // --- Basic CRUD Handlers ---
    const handleEnterAddSlideMode = useCallback((presentationId: string) => {
        setAddSlideContext({ presentationId });
        navigateTo('TEMPLATE_LIBRARY');
    }, [navigateTo]);

    const handleConfirmAddSlidesToPresentation = useCallback((slidesToAdd: SlideData[]) => {
        if (!addSlideContext) return;
        setPresentations(prev => prev.map(p => {
            if (p.id === addSlideContext.presentationId) {
                const processedSlides = slidesToAdd.map(s => {
                    const newSlide = JSON.parse(JSON.stringify(s));
                    newSlide.id = `slide-${nanoid()}`;
                    // Preserve source template ID if available on the source slide
                    if (s.id && !s.id.startsWith('slide-') && !s.id.startsWith('gen-')) {
                        newSlide.sourceTemplateId = s.id;
                    } else if (s.sourceTemplateId) {
                        newSlide.sourceTemplateId = s.sourceTemplateId;
                    }
                    return newSlide;
                });
                const newSlides = [...p.slides, ...processedSlides];
                return { ...p, slides: newSlides, lastModified: new Date().toISOString() };
            }
            return p;
        }));
        setActivePresentationId(addSlideContext.presentationId);
        navigateTo('EDITOR');
        setAddSlideContext(null);
    }, [addSlideContext, navigateTo]);
    
    const handleUpdateActivePresentation = useCallback((presentation: Presentation) => {
        setPresentations(prev => prev.map(p => p.id === presentation.id ? presentation : p));
    }, []);

    const handleUndo = useCallback(() => {
        if (slideHistoryIndex > 0) {
            const newIndex = slideHistoryIndex - 1;
            setSlideHistoryIndex(newIndex);
            // Access history directly
            const slides = slideHistory[newIndex];
            setPresentations(prev => prev.map(p => p.id === activePresentationId ? { ...p, slides } : p));
        }
    }, [slideHistory, slideHistoryIndex, activePresentationId]);

    const handleRedo = useCallback(() => {
        if (slideHistoryIndex < slideHistory.length - 1) {
            const newIndex = slideHistoryIndex + 1;
            setSlideHistoryIndex(newIndex);
            const slides = slideHistory[newIndex];
            setPresentations(prev => prev.map(p => p.id === activePresentationId ? { ...p, slides } : p));
        }
    }, [slideHistory, slideHistoryIndex, activePresentationId]);

    const handleCreatePresentation = useCallback((presentationData: Partial<Presentation> & { name: string; slides: SlideData[] }) => {
        // Generate a default storyline based on the slides if one isn't provided.
        // This ensures the "Story" tab works for presentations created from templates/docs.
        let inferredStoryline: StorylineSection[] | undefined = presentationData.storyline;
        
        if (!inferredStoryline && presentationData.slides.length > 0) {
            const slidesAsItems: StorylineItem[] = presentationData.slides.map(s => ({
                id: s.id || `story-item-${nanoid()}`,
                category: 'Content',
                topic: getSlideTitle(s),
                details: s.components
                    .filter(c => c.type === 'textbox' && (c as TextBoxComponent).bulletPoints)
                    .flatMap(c => (c as TextBoxComponent).bulletPoints || [])
            }));
            
            inferredStoryline = [{
                id: `section-${nanoid()}`,
                sectionTitle: 'Imported Slides',
                slides: slidesAsItems
            }];
        }

        const newPresentation: Presentation = {
            id: `pres-${nanoid()}`,
            name: presentationData.name,
            slides: presentationData.slides.map(slide => {
                const newSlide = JSON.parse(JSON.stringify(slide));
                // CRITICAL FIX: Capture template ID
                if (!newSlide.sourceTemplateId && slide.id && !slide.id.startsWith('slide-')) {
                    newSlide.sourceTemplateId = slide.id;
                }
                newSlide.id = `slide-${nanoid()}`;
                return newSlide;
            }),
            lastModified: new Date().toISOString(),
            type: 'presentation',
            isCollaborative: false,
            storyline: inferredStoryline, // Ensure storyline is attached
            ...presentationData
        };
        setPresentations(prev => [...prev, newPresentation]);
        saveActivePresentation(newPresentation);
        setActivePresentationId(newPresentation.id);
        navigateTo('EDITOR');
    }, [navigateTo, saveActivePresentation]);

    const handleCreateBlankPresentation = useCallback(() => {
        const newSlide = JSON.parse(JSON.stringify(INITIAL_SLIDE_DATA));
        newSlide.id = `slide-${nanoid()}`;
        const newPresentation: Presentation = {
            id: `pres-${nanoid()}`, name: 'Untitled Presentation', slides: [newSlide],
            lastModified: new Date().toISOString(), type: 'presentation', isCollaborative: false,
            storyline: [{ sectionTitle: 'Introduction', slides: [{ topic: 'Title Slide', details: [], category: 'Title slide' }] }]
        };
        setPresentations(prev => [...prev, newPresentation]);
        saveActivePresentation(newPresentation);
        setActivePresentationId(newPresentation.id);
        navigateTo('EDITOR');
    }, [navigateTo, saveActivePresentation]);

    const handleDeletePresentation = useCallback(async (presentationId: string) => {
        setPresentations(prev => prev.filter(p => p.id !== presentationId));
        if (activePresentationId === presentationId) {
            setActivePresentationId(null);
            navigateTo('HOME');
        }
        await storageService.deletePresentation(presentationId);
    }, [activePresentationId, navigateTo]);

    const onUseDeck = useCallback((deckTemplate: Presentation) => {
        const newPresentation: Presentation = JSON.parse(JSON.stringify(deckTemplate));
        newPresentation.id = `pres-${nanoid()}`;
        newPresentation.name = `${deckTemplate.name || 'Untitled Deck'}`;
        newPresentation.lastModified = new Date().toISOString();
        newPresentation.type = 'presentation';
        newPresentation.sourceTemplateId = deckTemplate.id;
        
        const assignNewIds = (components: SlideComponent[]): SlideComponent[] => components.map(comp => {
            const newComp = { ...comp, id: `${comp.type.slice(0, 4)}-${nanoid()}` };
            if (newComp.type === 'container' && newComp.children) newComp.children = assignNewIds(newComp.children);
            return newComp;
        });
        
        // Propagate slide IDs or preserve original mapping for reset
        newPresentation.slides = newPresentation.slides.map(slide => ({ 
            ...slide, 
            id: `slide-${nanoid()}`, 
            sourceTemplateId: slide.id, // Keep original slide ID from template for reset
            components: assignNewIds(slide.components) 
        }));
        
        setPresentations(prev => [...prev, newPresentation]);
        saveActivePresentation(newPresentation);
        setActivePresentationId(newPresentation.id);
        navigateTo('EDITOR');
    }, [navigateTo, saveActivePresentation]);

    const handleOpenItem = useCallback((item: Presentation) => {
        if (!item) return;
        setActivePresentationId(item.id);
        navigateTo('EDITOR');
    }, [navigateTo]);

    const handleEditTemplate = useCallback((template: SlideData | Presentation) => {
        let presentationToEdit: Presentation;
        const editId = `pres-edit-${template.id}`;
        if (isDeck(template)) {
            presentationToEdit = JSON.parse(JSON.stringify(template));
            presentationToEdit.type = 'presentation';
        } else {
            presentationToEdit = {
                id: editId, name: template.name || 'Editing Template', slides: [JSON.parse(JSON.stringify(template))],
                lastModified: new Date().toISOString(), type: 'presentation', isCollaborative: false, sourceTemplateId: template.id,
            };
        }
        presentationToEdit.id = editId;
        presentationToEdit.lastModified = new Date().toISOString();
        setPresentations(prev => {
            const existingIndex = prev.findIndex(p => p.id === editId);
            if (existingIndex > -1) {
                const newState = [...prev];
                newState[existingIndex] = presentationToEdit;
                return newState;
            }
            return [...prev, presentationToEdit];
        });
        setActivePresentationId(editId);
        navigateTo('EDITOR');
    }, [navigateTo]);

    const handleTogglePresentationFavorite = useCallback((presentationId: string) => {
        setPresentations(prev => prev.map(p => {
            if (p.id === presentationId) {
                const updated = { ...p, isFavorite: !p.isFavorite };
                saveActivePresentation(updated); // Save change
                return updated;
            }
            return p;
        }));
    }, [saveActivePresentation]);

    const handleDuplicatePresentation = useCallback((presentationId: string) => {
        const presentationToCopy = presentations.find(p => p.id === presentationId);
        if (!presentationToCopy) return;
        const newPresentation = JSON.parse(JSON.stringify(presentationToCopy));
        newPresentation.id = `pres-dup-${nanoid()}`;
        newPresentation.name = `Copy of ${newPresentation.name}`;
        newPresentation.lastModified = new Date().toISOString();
        setPresentations(prev => [...prev, newPresentation]);
        saveActivePresentation(newPresentation);
    }, [presentations, saveActivePresentation]);

    const handleToggleCollaboration = useCallback((presentationId: string) => {
        setPresentations(prev => prev.map(p => p.id === presentationId ? { ...p, isCollaborative: !p.isCollaborative } : p));
    }, []);

    const handleApplyBrandKitToPresentation = useCallback((presentationId: string, kitId: string, mode: 'light' | 'dark') => {
        const kit = brandKits.find(k => k.id === kitId);
        if (!kit) return;
        const newPalette: Palette = {
            background: mode === 'light' ? kit.backgrounds[0] : kit.backgrounds[1],
            text: mode === 'light' ? kit.colors[4] : kit.colors[5],
            primary: kit.colors[0],
            secondary: kit.colors[1],
        };

        // Recursive function to update specific color props on components
        const rethemeComponent = (
            component: SlideComponent, 
            colorMap: Record<string, string>, 
            newPalette: Palette
        ): SlideComponent => {
            const newComp = JSON.parse(JSON.stringify(component)); // Deep copy

            const normalize = (c: string) => c ? c.toLowerCase().trim() : '';
            
            // Create a normalized map for easier lookup (could be hoisted but ok here)
            const normalizedMap: Record<string, string> = {};
            Object.entries(colorMap).forEach(([k, v]) => normalizedMap[normalize(k)] = v);

            const swap = (color?: string, fallback?: string) => {
                if (!color) return fallback;
                if (color === 'transparent') return 'transparent';
                
                const norm = normalize(color);
                if (normalizedMap[norm]) return normalizedMap[norm];
                
                // If exact match failed, return fallback to force theming
                return fallback || color;
            };

            // Specific handling per type
            if (newComp.type === 'textbox') {
                 // For textboxes, if it looks like a header, try to map to primary if appropriate, 
                 // otherwise default to text color.
                 // We prioritize the map, but fallback to text color to ensure readability on new background.
                 newComp.color = swap(newComp.color, newPalette.text);
                 
                 if (newComp.backgroundColor && newComp.backgroundColor !== 'transparent') {
                     newComp.backgroundColor = swap(newComp.backgroundColor, newPalette.secondary + '20'); // Low opacity secondary as default bg fallback
                 }
            }
            if (newComp.type === 'shape') {
                newComp.color = swap(newComp.color, newPalette.primary);
                if (newComp.border?.color) newComp.border.color = swap(newComp.border.color, newPalette.secondary);
                if (newComp.iconColor) newComp.iconColor = swap(newComp.iconColor, newPalette.text);
            }
            if (newComp.type === 'graph') {
                // Reset graph colors to the new theme's sequence
                const themeColors = [...kit.colors];
                newComp.colors = themeColors;
                
                if (newComp.data?.datasets) {
                    newComp.data.datasets.forEach((ds: any, idx: number) => {
                        // Force update dataset colors to match new theme sequence
                        ds.color = themeColors[idx % themeColors.length];
                    });
                }
            }
            if (newComp.type === 'diagram') {
                newComp.primaryColor = swap(newComp.primaryColor, newPalette.primary);
                newComp.secondaryColor = swap(newComp.secondaryColor, newPalette.secondary);
                newComp.textColor = swap(newComp.textColor, newPalette.text);
            }
            if (newComp.type === 'table') {
                 if (newComp.border?.color) newComp.border.color = swap(newComp.border.color, newPalette.secondary);
            }
            if (newComp.type === 'container') {
                 if (newComp.backgroundColor && newComp.backgroundColor !== 'transparent') {
                    newComp.backgroundColor = swap(newComp.backgroundColor, newPalette.background);
                 }
                 if (newComp.border?.color) newComp.border.color = swap(newComp.border.color, newPalette.secondary);
                 if (newComp.children) {
                     newComp.children = newComp.children.map((child: any) => rethemeComponent(child, colorMap, newPalette));
                 }
            }

            return newComp;
        };

        if (presentationId === activePresentationId) {
             const currentPres = presentations.find(p => p.id === activePresentationId);
             if (!currentPres) return;
             
             const newSlides = currentPres.slides.map(slide => {
                 const slideCopy = JSON.parse(JSON.stringify(slide));
                 const oldPalette = slideCopy.palette;
                 
                 // Map old palette values to new palette values
                 const colorMap: Record<string, string> = {
                     [oldPalette.primary]: newPalette.primary,
                     [oldPalette.secondary]: newPalette.secondary,
                     [oldPalette.text]: newPalette.text,
                     [oldPalette.background]: newPalette.background,
                 };
 
                 slideCopy.palette = newPalette; 
                 slideCopy.components = slideCopy.components.map((comp: SlideComponent) => rethemeComponent(comp, colorMap, newPalette));
 
                 return slideCopy;
             });
             
             // Update history
             const newHistory = slideHistory.slice(0, slideHistoryIndex + 1);
             newHistory.push(newSlides);
             setSlideHistory(newHistory);
             setSlideHistoryIndex(newHistory.length - 1);
             
             // Update main state
             setPresentations(prev => prev.map(p => 
                p.id === presentationId 
                    ? { ...p, slides: newSlides, brandKitId: kitId, lastModified: new Date().toISOString() } 
                    : p
             ));
        } else {
            // If inactive, update state directly without history
            setPresentations(prev => prev.map(p => {
                if (p.id === presentationId) {
                    const updatedSlides = p.slides.map(slide => {
                         const slideCopy = JSON.parse(JSON.stringify(slide));
                         const oldPalette = slideCopy.palette;
                         
                         const colorMap: Record<string, string> = {
                             [oldPalette.primary]: newPalette.primary,
                             [oldPalette.secondary]: newPalette.secondary,
                             [oldPalette.text]: newPalette.text,
                             [oldPalette.background]: newPalette.background,
                         };
         
                         slideCopy.palette = newPalette; 
                         slideCopy.components = slideCopy.components.map((comp: SlideComponent) => rethemeComponent(comp, colorMap, newPalette));
                         return slideCopy;
                    });
                    return { ...p, brandKitId: kitId, slides: updatedSlides, lastModified: new Date().toISOString() };
                }
                return p;
            }));
        }
    }, [brandKits, activePresentationId, presentations, slideHistory, slideHistoryIndex]);

    const handleSplitDeck = useCallback((deck: Presentation, options: SplitOptions) => {
        const { selectedSlideIds, namingPrefix, namingSuffix, outputOptions, categories } = options;
        const slidesToProcess = deck.slides.filter(s => selectedSlideIds.includes(s.id!));
        
        const newDecks: Presentation[] = [];

        slidesToProcess.forEach((slide, index) => {
            const suffix = namingSuffix === 'title' ? (getSlideTitle(slide) || `Slide ${index + 1}`) : `${index + 1}`;
            const newName = `${namingPrefix} - ${suffix}`;
            const newSlide = { ...JSON.parse(JSON.stringify(slide)), name: newName, categories };

            if (outputOptions.saveAsDecks) {
                 const newDeck: Presentation = {
                    id: `pres-split-${nanoid()}`,
                    name: newName,
                    slides: [newSlide],
                    lastModified: new Date().toISOString(),
                    type: 'presentation',
                    isCollaborative: false,
                    categories
                };
                newDecks.push(newDeck);
                saveActivePresentation(newDeck);
            }
            
            if (outputOptions.saveAsTemplates) {
                 handleSaveSlideAsTemplate(newSlide);
            }
        });
        
        if (newDecks.length > 0) {
             setPresentations(prev => [...prev, ...newDecks]);
        }

        alert(`Successfully split into ${slidesToProcess.length} items.`);
    }, [handleSaveSlideAsTemplate, saveActivePresentation]);

    return {
        presentations,
        setPresentations,
        activePresentation, activePresentationId, setActivePresentationId,
        slideHistory, slideHistoryIndex, setSlideHistoryIndex,
        addSlideContext, setAddSlideContext,
        userPresentations: presentations,

        // Expose AI State
        generationStatus: aiState.generationStatus,
        setGenerationStatus: aiState.setGenerationStatus,
        editorAgentState: aiState.editorAgentState,
        setEditorAgentState: aiState.setEditorAgentState,
        outlineForConfirmation: aiState.outlineForConfirmation,
        setOutlineForConfirmation: aiState.setOutlineForConfirmation,
        isRefiningOutline: aiState.isRefiningOutline,
        setIsRefiningOutline: aiState.setIsRefiningOutline,
        storylineState: aiState.storylineState,
        setStorylineState: aiState.setStorylineState,
        isRefiningStoryline: aiState.isRefiningStoryline,
        setIsRefiningStoryline: aiState.setIsRefiningStoryline,
        singleSlideCreationState: aiState.singleSlideCreationState,
        setSingleSlideCreationState: aiState.setSingleSlideCreationState,
        designIdeas: aiState.designIdeas,
        setDesignIdeas: aiState.setDesignIdeas,
        isGeneratingIdeas: aiState.isGeneratingIdeas,
        setIsGeneratingIdeas: aiState.setIsGeneratingIdeas,
        slideSuggestions: aiState.slideSuggestions,
        setSlideSuggestions: aiState.setSlideSuggestions,
        isGeneratingSuggestions: aiState.isGeneratingSuggestions,
        setIsGeneratingSuggestions: aiState.setIsGeneratingSuggestions,
        isNeoLoading: aiState.isNeoLoading,
        setIsNeoLoading: aiState.setIsNeoLoading,
        templateIdeas: aiState.templateIdeas,
        isTemplateIdeasLoading: aiState.isTemplateIdeasLoading,
        templateIdeasError: aiState.templateIdeasError,
        disambiguationContext: aiState.disambiguationContext,
        
        // AI Handlers
        handleDisambiguationConfirm: aiState.handleDisambiguationConfirm,
        handleStartPresentationGeneration: aiState.handleStartPresentationGeneration,
        handleRefineOutline: aiState.handleRefineOutline,
        handleConfirmOutlineAndGenerate: aiState.handleConfirmOutlineAndGenerate,
        handleCancelOutline: aiState.handleCancelOutline,
        handleStartStorylineGeneration: aiState.handleStartStorylineGeneration,
        handleMagicCreate: aiState.handleMagicCreate,
        handleRefineStoryline: aiState.handleRefineStoryline,
        handleSyncStoryline: aiState.handleSyncStoryline,
        handleNeoCommand: aiState.handleNeoCommand,
        executeToolCall: aiState.executeToolCall,
        handleGenerateSlideSuggestions: aiState.handleGenerateSlideSuggestions,
        handleGenerateDesignSuggestions: aiState.handleGenerateDesignSuggestions,
        clearDesignIdeas: aiState.clearDesignIdeas,
        handleCreateStreamingPresentation: aiState.handleCreateStreamingPresentation,
        handleCancelStreamingGeneration: aiState.handleCancelStreamingGeneration,

        // Single Slide Helpers
        startSingleSlideCreation,
        cancelSingleSlideCreation,
        submitSingleSlideStoryline,
        applyTemplateForSingleSlide,
        addBlankSlideFromStorylineItem,
        
        // Core Handlers
        handleEnterAddSlideMode, handleConfirmAddSlidesToPresentation, handleUpdateActivePresentation,
        updateCurrentPresentationSlides, handleUndo, handleRedo, handleCreatePresentation,
        handleCreateBlankPresentation, handleDeletePresentation, onUseDeck, handleOpenItem,
        handleEditTemplate, handleTogglePresentationFavorite, handleDuplicatePresentation,
        handleSavePresentationAsTemplate: () => {}, handleToggleCollaboration, handleApplyBrandKitToPresentation,
        handleSplitDeck,
        
        // Edit Actions
        clipboard: editActions.clipboard,
        handleDuplicateSlide: editActions.handleDuplicateSlide,
        handleDuplicateComponent: editActions.handleDuplicateComponent,
        handleLayerComponent: editActions.handleLayerComponent,
        handleCopy: editActions.handleCopy,
        handlePaste: editActions.handlePaste,
        handleAddComponent: editActions.handleAddComponent,
        handleVaryDiagram: editActions.handleVaryDiagram,
        handleVaryTable: editActions.handleVaryTable,
        handleVaryGraph: editActions.handleVaryGraph,

        // Stubs for missing interface props to prevent regressions
        handleDeleteStorylineItem: () => {}, 
        handleDeleteSection: () => {}, 
        handleSetEditingSlide: () => {},
        handleAdvanceStoryline: () => {}, 
        handleStorylineCommand: () => {}, 
        handleAutoPopulateStoryline: async () => {}, 
        handleCancelAutoPopulateStoryline: () => {}, 
        handleUpdateStoryline: () => {},
        initialNeoPrompt: null, clearInitialNeoPrompt: () => {}, initialViewModePrompt: null, clearInitialViewModePrompt: () => {},
        // canUndo/canRedo are now dynamic based on index
        canUndo: slideHistoryIndex > 0, 
        canRedo: slideHistoryIndex < slideHistory.length - 1,
        neoConversation: activePresentation?.neoConversation || [],
        isNewBlankPresentation: false,
    };
};
