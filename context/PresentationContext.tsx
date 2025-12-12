
import React, { createContext, useContext } from 'react';
import type { Presentation, SlideData, ConversationMessage, NeoMessage, SlideComponent, RankedLayoutSuggestion, VaryDiagramAction, VaryTableAction, VaryGraphAction, Outline, AISuggestion, ToolCall, ToolResult, StorylineState, StorylineSection, StorylineItem, TemplateSuggestion } from '../design-service';

interface GenerationStatus {
    isLoading: boolean;
    message: string;
    currentSlide: number;
    totalSlides: number;
}

export interface SingleSlideCreationState {
    isActive: boolean;
    insertAtIndex: number;
    storylineItem: StorylineItem | null;
    stage: 'storyline' | 'templates' | 'done';
}

export interface SplitOptions {
    selectedSlideIds: string[];
    namingPrefix: string;
    namingSuffix: 'title' | 'number';
    outputOptions: {
        saveAsTemplates: boolean;
        saveAsDecks: boolean;
    };
    categories: string[];
}

export interface PresentationContextType {
    presentations: Presentation[];
    userPresentations: Presentation[];
    activePresentation: Presentation | null;
    activePresentationId: string | null;
    setActivePresentationId: (id: string | null) => void;
    isNewBlankPresentation: boolean;
    slideHistory: SlideData[][];
    slideHistoryIndex: number;
    canUndo: boolean;
    canRedo: boolean;
    addSlideContext: { presentationId: string } | null;
    initialNeoPrompt: string | null;
    clearInitialNeoPrompt: () => void;
    initialViewModePrompt: string | null;
    clearInitialViewModePrompt: () => void;
    generationStatus: GenerationStatus;
    handleCancelStreamingGeneration: () => void;
    editorAgentState: 'IDLE' | 'DISAMBIGUATION' | 'OUTLINE_CONFIRMATION' | 'GENERATING' | 'EDITING';

    // Agent 2 Disambiguation
    disambiguationContext: { prompt: string; useDeepResearch?: boolean; } | null;
    handleDisambiguationConfirm: (slideCount: number) => Promise<void>;

    // Agent 3 Outline Confirmation
    outlineForConfirmation: Outline | null;
    setOutlineForConfirmation: React.Dispatch<React.SetStateAction<Outline | null>>;
    isRefiningOutline: boolean;
    handleStartPresentationGeneration: (prompt: string, useDeepResearch?: boolean, slideCount?: number) => void;
    handleRefineOutline: (refinementPrompt: string, currentOutline: Outline) => Promise<void>;
    handleConfirmOutlineAndGenerate: (confirmedOutline: Outline) => void;
    handleCancelOutline: () => void;

    // Deck Storyline Flow
    storylineState: StorylineState;
    setStorylineState: React.Dispatch<React.SetStateAction<StorylineState>>;
    handleStartStorylineGeneration: (prompt: string, slideCount?: number, image?: { base64: string; mimeType: string }) => void;
    handleAdvanceStoryline: () => void;
    handleAutoPopulateStoryline: () => Promise<void>;
    handleCancelAutoPopulateStoryline: () => void;
    handleUpdateStoryline: (newStoryline: StorylineSection[]) => void;
    handleRefineStoryline: (prompt: string, currentStoryline?: StorylineSection[]) => Promise<StorylineSection[] | undefined>;
    handleSetEditingSlide: (index: number | null) => void;
    handleDeleteStorylineItem: (sectionIndex: number, slideIndex: number) => void;
    handleDeleteSection: (sectionIndex: number) => void;
    isRefiningStoryline: boolean;
    handleSyncStoryline: () => void;
    
    // Legacy chat-based command for storyline
    handleStorylineCommand: (prompt: string, slideIndex: number) => void;

    // Single slide creation workflow
    singleSlideCreationState: SingleSlideCreationState | null;
    startSingleSlideCreation: (insertAtIndex: number) => void;
    cancelSingleSlideCreation: () => void;
    submitSingleSlideStoryline: (item: StorylineItem) => void;
    applyTemplateForSingleSlide: (template: SlideData | Presentation) => void;
    addBlankSlideFromStorylineItem: (item: StorylineItem, insertAtIndex: number) => void;
    templateIdeas: TemplateSuggestion[];
    isTemplateIdeasLoading: boolean;
    templateIdeasError: string | null;

    handleUpdateActivePresentation: (presentation: Presentation) => void;
    updateCurrentPresentationSlides: (newSlides: SlideData[] | ((prev: SlideData[]) => SlideData[]), skipHistory?: boolean) => void;
    handleUndo: () => void;
    handleRedo: () => void;
    handleDeletePresentation: (presentationId: string) => void;
    onUseDeck: (deck: Presentation) => void;
    handleCreatePresentation: (presentation: Partial<Presentation> & { name: string; slides: SlideData[] }, conversation?: ConversationMessage[]) => void;
    handleCreateStreamingPresentation: (prompt: string, useDeepResearch?: boolean, slideCount?: number, targetPresentationId?: string | null, confirmedOutline?: Outline) => void;
    handleCreateBlankPresentation: (options?: { conversation?: ConversationMessage[], initialNeoPrompt?: string, initialViewModePrompt?: string, startInViewMode?: boolean }) => void;
    handleOpenItem: (item: Presentation) => void;
    handleEditTemplate: (template: SlideData | Presentation) => void;
    handleTogglePresentationFavorite: (presentationId: string) => void;
    handleDuplicatePresentation: (presentationId: string) => void;
    handleSavePresentationAsTemplate: (presentationToSave: Presentation) => void;
    handleToggleCollaboration: (presentationId: string) => void;
    handleApplyBrandKitToPresentation: (presentationId: string, kitId: string, mode: 'light' | 'dark') => void;
    handleEnterAddSlideMode: (presentationId: string) => void;
    handleConfirmAddSlidesToPresentation: (slidesToAdd: SlideData[]) => void;
    handleSplitDeck: (deck: Presentation, options: SplitOptions) => void;
    
    neoConversation: NeoMessage[];
    isNeoLoading: boolean;
    
    handleDuplicateSlide: (slideIndex: number) => void;
    handleDuplicateComponent: (slideIndex: number, componentId: string) => void;
    handleLayerComponent: (slideIndex: number, componentId: string, action: 'forward' | 'backward' | 'front' | 'back') => void;
    clipboard: SlideComponent[] | null;
    handleCopy: (components: SlideComponent[]) => void;
    handlePaste: (slideIndex: number) => string[];
    
    designIdeas: RankedLayoutSuggestion[];
    isGeneratingIdeas: boolean;
    setDesignIdeas: React.Dispatch<React.SetStateAction<RankedLayoutSuggestion[]>>;
    setIsGeneratingIdeas: React.Dispatch<React.SetStateAction<boolean>>;
    handleGenerateDesignSuggestions: (slide: SlideData) => void;
    clearDesignIdeas: () => void;

    slideSuggestions: AISuggestion[];
    isGeneratingSuggestions: boolean;
    handleGenerateSlideSuggestions: (slide: SlideData, selectedComponents: SlideComponent[]) => void;
    
    handleVaryDiagram: (slideIndex: number, componentId: string, action: VaryDiagramAction) => void;
    handleVaryTable: (slideIndex: number, componentId: string, action: VaryTableAction) => void;
    handleVaryGraph: (slideIndex: number, componentId: string, action: VaryGraphAction) => void;

    // Unified Agentic Command Framework
    handleNeoCommand: (prompt: string, slideIndex: number, selectedComponentIds: string[], image?: { base64: string; mimeType: string; }) => void;
    executeToolCall: (toolCall: ToolCall, context: { activePresentationId: string | null; activeSlideIndex: number; selectedComponentIds: string[]; }) => Promise<ToolResult>;
    handleMagicCreate: (storyline: StorylineSection[]) => Promise<void>;
    handleAddComponent: (
        type: 'textbox' | 'shape' | 'image' | 'graph' | 'gantt' | 'diagram' | 'table' | 'mermaid' | 'layout' | 'container',
        subType?: string,
        targetContainerId?: string,
        slideIndex?: number
    ) => void;
}

const PresentationContext = createContext<PresentationContextType | undefined>(undefined);

export { PresentationContext };

export const PresentationProvider: React.FC<{ value: PresentationContextType, children: React.ReactNode }> = ({ value, children }) => (
    <PresentationContext.Provider value={value}>{children}</PresentationContext.Provider>
);

export const usePresentationContext = () => {
    const context = useContext(PresentationContext);
    if (context === undefined) {
        throw new Error('usePresentationContext must be used within a PresentationProvider');
    }
    return context;
};
