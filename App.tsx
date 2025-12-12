
import React, { useMemo, useState, lazy, Suspense, useRef, useEffect, useCallback } from 'react';
import { ProfileModal } from './components/ProfileModal';
import { UpgradeModal } from './components/UpgradeModal';
import { LoginModal } from './components/LoginModal';
import { SignUpModal } from './components/SignUpModal';
import { Icon } from './components/icons';
import { type SlideData, type Presentation, type Version, type Comment, exportPresentationToPPT, isDeck, inferSlideCount, applyLayoutToSlide, INITIAL_SLIDE_DATA, extractTextFromPdf } from './design-service';
import { ManageCategoriesModal } from './components/ManageCategoriesModal';
import { useUIContext } from './context/UIContext';
import { useUserContext } from './context/UserContext';
import { usePresentationContext } from './context/PresentationContext';
import { useLibraryContext } from './context/LibraryContext';
import { LandingPage } from './components/LandingPage';
import AiCreateModal from './components/AiCreateModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { AiSlideComposerModal } from './components/GuidedEditModal';
import { StorylineViewModal } from './components/StorylineViewModal';
import { TemplateIdeasModal } from './components/TemplateIdeasModal';
import { DuplicateFoundModal } from './components/DuplicateFoundModal';
import { TaskStatusIndicator } from './components/TaskStatusIndicator';
import { NeoPanel } from './components/NeoPanel';
import { saveState } from './services/storageService';
import { Modal } from './components/Modal';
import { GenerationProgressPanel } from './components/GenerationProgressPanel';
import { InsertHubModal } from './components/InsertHubModal';
import { AppNavigation } from './components/AppNavigation'; // IMPORTED

const Home = lazy(() => import('./modules/home').then(module => ({ default: module.Home })));
const SlideEditor = lazy(() => import('./modules/editor').then(module => ({ default: module.SlideEditor })));
const BrandHub = lazy(() => import('./modules/design-system').then(module => ({ default: module.BrandHub })));
const TemplateLibrary = lazy(() => import('./modules/templates').then(module => ({ default: module.TemplateLibrary })));
const ToolsHub = lazy(() => import('./modules/tools').then(module => ({ default: module.ToolsHub })));
const KnowledgeBase = lazy(() => import('./modules/knowledge').then(module => ({ default: module.KnowledgeBase })));


const VIEW_TITLES: Record<string, string> = {
    HOME: 'Home',
    MY_PROJECTS: 'Home',
    TEMPLATE_LIBRARY: 'Templates',
    BRAND_HUB: 'Design System',
    EDITOR: 'Slide Editor',
    INTEGRATIONS: 'Integrations',
    TOOLS: 'Tools',
    KNOWLEDGE_BASE: 'Knowledge Base'
};

const readFileAsBase64 = (file: File): Promise<{ base64: string, mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
            const dataUrl = reader.result as string;
            const base64 = dataUrl.split(',')[1];
            resolve({ base64, mimeType: file.type });
        };
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
};

const ToggleSwitch: React.FC<{ checked: boolean; onChange: () => void }> = ({ checked, onChange }) => (
    <button
        onClick={onChange}
        className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${checked ? 'bg-violet-600' : 'bg-gray-200 dark:bg-gray-600'}`}
    >
        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`} />
    </button>
);

const VersionHistoryPanel: React.FC<{
    presentation: Presentation;
    onRestore: (versionId: string) => void;
    onSaveVersion: () => void;
}> = ({ presentation, onRestore, onSaveVersion }) => {
    return (
        <div className="p-4 text-sm text-gray-500 dark:text-gray-400 h-full flex flex-col">
            <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-gray-900 dark:text-white">Version History</h3>
                <button onClick={onSaveVersion} className="px-3 py-1 text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white rounded-md">Save Current</button>
            </div>
            {presentation.history && presentation.history.length > 0 ? (
                 <ul className="space-y-2 overflow-y-auto flex-1">
                    {presentation.history.map(v => (
                        <li key={v.id} className="flex justify-between items-center p-2 bg-gray-200/50 dark:bg-gray-700/50 rounded-md">
                            <div>
                                <p className="font-semibold text-gray-900 dark:text-white">{v.name}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{new Date(v.createdAt).toLocaleString()}</p>
                            </div>
                            <button onClick={() => onRestore(v.id)} className="text-xs font-semibold text-violet-600 dark:text-violet-400 hover:underline">Restore</button>
                        </li>
                    ))}
                </ul>
            ) : <p className="flex-1 flex items-center justify-center">No saved versions yet.</p>}
        </div>
    );
};

const CommentsPanel: React.FC<{ comments: Comment[] }> = ({ comments }) => {
    return (
        <div className="p-4 text-sm text-gray-500 dark:text-gray-400 h-full flex flex-col">
            <h3 className="font-bold text-gray-900 dark:text-white mb-2">Comments</h3>
             {comments.length > 0 ? (
                 <ul className="space-y-2 overflow-y-auto flex-1">
                    {comments.map(c => (
                        <li key={c.id} className={`p-2 rounded-md ${c.isResolved ? 'bg-green-100 dark:bg-green-900/30' : 'bg-gray-200/50 dark:bg-gray-700/50'}`}>
                            <div className="flex items-start gap-2">
                                <img src={c.avatarUrl} alt={c.author} className="w-6 h-6 rounded-full mt-0.5" />
                                <div className="flex-1">
                                    <p className="font-semibold text-gray-800 dark:text-white text-xs">{c.author}</p>
                                    <p className={`mt-1 ${c.isResolved ? 'italic line-through text-gray-500' : 'text-gray-700 dark:text-gray-300'}`}>{c.text}</p>
                                </div>
                            </div>
                        </li>
                    ))}
                 </ul>
             ) : <p className="flex-1 flex items-center justify-center">No comments on this slide.</p>}
        </div>
    );
};

export const App: React.FC = () => {
    const [showLandingPage, setShowLandingPage] = useState(false);
    const [isExitModalOpen, setIsExitModalOpen] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [pendingNavigation, setPendingNavigation] = useState<{ view: string, subView?: any } | null>(null);
    const [authError, setAuthError] = useState<string | null>(null);
    const hasCheckedDeepLinkRef = useRef(false);
    const lastSavedTimeRef = useRef<number>(Date.now());
    
    const uiContext = useUIContext();
    const userContext = useUserContext();
    const presentationContext = usePresentationContext();
    const libraryContext = useLibraryContext();

    const [itemToManageCategories, setItemToManageCategories] = useState<SlideData | Presentation | null>(null);
    const [aiComposerItem, setAiComposerItem] = useState<Presentation | SlideData | null>(null);
    
    const [isExporting, setIsExporting] = useState(false);
    const [activeHeaderMenu, setActiveHeaderMenu] = useState<'history' | 'comments' | 'share' | null>(null);
    const headerMenuRef = useRef<HTMLDivElement>(null);
    const [editorSlideIndex, setEditorSlideIndex] = useState(0);
    const [isAiPanelOpen, setIsAiPanelOpen] = useState(true);
    
    // AI Panel Resizing State
    const [aiPanelWidth, setAiPanelWidth] = useState(384);
    const [isResizingAiPanel, setIsResizingAiPanel] = useState(false);
    const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);
    
    const { 
        view, navigateTo, isPresenting, setIsPresenting, 
        isInsertHubOpen, setIsInsertHubOpen, insertHubInitialSection, insertHubInitialSearchTerm,
        isProfileModalOpen, isUpgradeModalOpen, isAiCreateModalOpen, isLoginModalOpen, isSignUpModalOpen
    } = uiContext;
    
    const { userProfile } = userContext;
    const {
        activePresentation, handleUpdateActivePresentation, setActivePresentationId,
        handleStartStorylineGeneration, handleCreateBlankPresentation,
        storylineState, setStorylineState,
        handleDeletePresentation, handleUpdateStoryline,
        handleUndo, canUndo, handleRedo, canRedo, handleToggleCollaboration,
        templateIdeas, isTemplateIdeasLoading, templateIdeasError,
        handleAddComponent, onUseDeck, singleSlideCreationState,
        cancelSingleSlideCreation, submitSingleSlideStoryline,
        addBlankSlideFromStorylineItem, applyTemplateForSingleSlide,
        handleCreatePresentation
    } = presentationContext;
    
    const { 
        userCategories, handleUpdateItemCategories, duplicateCheck,
        userDeckTemplates, communityDeckTemplates, userSlideTemplates, communitySlideTemplates
    } = libraryContext;

    const activePresentationForHeader = useMemo(() => {
        if (view === 'EDITOR') return activePresentation;
        return null;
    }, [view, activePresentation]);

    // --- UNIVERSAL RECEIVER: Handle Deep Links & Chrome Extension Messages ---
    useEffect(() => {
        const handleIncomingData = (prompt: string) => {
            console.log("Receiving external creation request:", prompt.substring(0, 50));
            setShowLandingPage(false);
            handleStartStorylineGeneration(prompt);
        };

        if (!hasCheckedDeepLinkRef.current) {
            hasCheckedDeepLinkRef.current = true;
            const params = new URLSearchParams(window.location.search);
            const action = params.get('action');
            const prompt = params.get('prompt');
            
            if (action === 'create' && prompt) {
                handleIncomingData(prompt);
                window.history.replaceState({}, '', window.location.pathname);
            } else {
                const hasSeenLanding = localStorage.getItem('creatos-opal-has-seen-landing');
                if (!hasSeenLanding) setShowLandingPage(true);
            }
        }

        const messageHandler = (event: MessageEvent) => {
            if (event.data && event.data.type === 'CREATOS_GENERATE' && event.data.payload?.prompt) {
                handleIncomingData(event.data.payload.prompt);
            }
        };

        window.addEventListener('message', messageHandler);
        return () => window.removeEventListener('message', messageHandler);
    }, [handleStartStorylineGeneration]);


    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const errorDesc = params.get('error_description');
        if (errorDesc) {
            setAuthError(errorDesc.replace(/\+/g, ' '));
            window.history.replaceState({}, '', window.location.pathname);
        }
    }, []);

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
                setActiveHeaderMenu(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);
    
    useEffect(() => {
        const handleSlideChange = (e: Event) => {
            setEditorSlideIndex((e as CustomEvent).detail.index);
        };
        window.addEventListener('slideChanged', handleSlideChange);
        return () => window.removeEventListener('slideChanged', handleSlideChange);
    }, []);

    useEffect(() => {
        if (activePresentation) {
            lastSavedTimeRef.current = new Date(activePresentation.lastModified).getTime();
        }
    }, [activePresentation?.id]);

    const startResizingAiPanel = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        setIsResizingAiPanel(true);
    }, []);

    const stopResizingAiPanel = useCallback(() => {
        setIsResizingAiPanel(false);
    }, []);

    const handleResizeAiPanel = useCallback((e: MouseEvent) => {
        if (isResizingAiPanel) {
            const sidebarWidth = 80; 
            const newWidth = Math.max(250, Math.min(600, e.clientX - sidebarWidth));
            setAiPanelWidth(newWidth);
        }
    }, [isResizingAiPanel]);

    useEffect(() => {
        if (isResizingAiPanel) {
            window.addEventListener('mousemove', handleResizeAiPanel);
            window.addEventListener('mouseup', stopResizingAiPanel);
        }
        return () => {
            window.removeEventListener('mousemove', handleResizeAiPanel);
            window.removeEventListener('mouseup', stopResizingAiPanel);
        };
    }, [isResizingAiPanel, handleResizeAiPanel, stopResizingAiPanel]);


    const handleEnterApp = async (data: { prompt: string; file?: File; image?: { base64: string; mimeType: string } }, slideCountOption: 'auto' | number = 'auto') => {
        localStorage.setItem('creatos-opal-has-seen-landing', 'true');
        setShowLandingPage(false);
        
        let prompt = data.prompt.trim();
        let image = data.image;

        if (!prompt && !data.file && !image) return;

        if (data.file) {
            const file = data.file;
            if (file.type.startsWith('image/')) {
                try {
                    const { base64, mimeType } = await readFileAsBase64(file);
                    image = { base64, mimeType };
                } catch (e) {
                    console.error("Error reading image file:", e);
                    alert(`Sorry, I couldn't read the image file ${file.name}.`);
                    return;
                }
            } else if (file.type === 'application/pdf') {
                 try {
                     const text = await extractTextFromPdf(file);
                     prompt += `\n\n--- SOURCE MATERIAL FROM PDF (${file.name}) ---\n${text.substring(0, 25000)}`;
                 } catch(e) {
                     console.error("PDF text extraction failed", e);
                     alert("Could not read PDF. Please ensure it has selectable text.");
                     return;
                 }
            } else if (file.type.includes('word') || file.type.includes('excel') || file.type.includes('powerpoint')) {
                alert(`Content extraction from .${file.name.split('.').pop()} files is not supported here yet. Please use text, PDF, or image files, or copy/paste the content into the prompt.`);
                return;
            } else {
                try {
                    const fileContent = await file.text();
                    const truncatedContent = fileContent.substring(0, 20000);
                    prompt += `\n\n--- CONTENT FROM ATTACHED FILE (${file.name}) ---\n\n${truncatedContent}`;
                } catch (e) {
                    console.error("Error reading file:", e);
                    alert(`Sorry, I couldn't read the text from ${file.name}. It might not be a plain text file.`);
                    return;
                }
            }
        }
    
        let finalSlideCount: number | undefined;
        if (typeof slideCountOption === 'number') {
            finalSlideCount = slideCountOption;
        } else {
            finalSlideCount = inferSlideCount(prompt);
        }
    
        handleStartStorylineGeneration(prompt, finalSlideCount, image);
    };

    const handleExportToPPT = async () => {
        if (!activePresentation) return;
        setIsExporting(true);
        try {
            await exportPresentationToPPT(activePresentation);
        } catch (error) {
            console.error('Failed to export presentation:', error);
            alert(`An error occurred during export: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsExporting(false);
        }
    };

    const handleSaveToTemplate = () => {
        if (!activePresentation || !activePresentation.sourceTemplateId) return;
        const templateId = activePresentation.sourceTemplateId;
        const isDeckTemplate = libraryContext.userDeckTemplates.some(t => t.id === templateId);
        const isSlideTemplate = libraryContext.userSlideTemplates.some(t => t.id === templateId);
        if (!isDeckTemplate && !isSlideTemplate) {
             alert("Original template not found in your library. It might have been deleted.");
             return;
        }
        if (isDeckTemplate) {
             const updates: Partial<Presentation> = {
                 slides: activePresentation.slides,
                 name: activePresentation.name,
                 lastModified: new Date().toISOString()
             };
             libraryContext.handleUpdateTemplate(templateId, updates);
        } else {
             const slideContent = activePresentation.slides[0];
             const updates: Partial<SlideData> = {
                 components: slideContent.components,
                 palette: slideContent.palette,
                 backgroundImage: slideContent.backgroundImage,
                 name: activePresentation.name,
             };
             libraryContext.handleUpdateTemplate(templateId, updates);
        }
        alert("Template saved successfully.");
    };

    const handleSaveVersion = () => {
        if (!activePresentation) return;
        const newVersion: Version = {
            id: `v-${Date.now()}`,
            name: `Version ${(activePresentation.history?.length || 0) + 1} - ${new Date().toLocaleTimeString()}`,
            createdAt: Date.now(),
            slides: JSON.parse(JSON.stringify(activePresentation.slides))
        };
        const updatedHistory = [newVersion, ...(activePresentation.history || [])];
        handleUpdateActivePresentation({ ...activePresentation, history: updatedHistory });
    };

    const handleRestoreVersion = (versionId: string) => {
        if (!activePresentation) return;
        const version = activePresentation.history?.find(v => v.id === versionId);
        if (version) {
            if (window.confirm(`Restore "${version.name}"? Current unsaved changes will be overwritten.`)) {
                handleUpdateActivePresentation({ 
                    ...activePresentation, 
                    slides: JSON.parse(JSON.stringify(version.slides)),
                    lastModified: new Date().toISOString()
                });
                setActiveHeaderMenu(null);
            }
        }
    };

    const handleNavigationAttempt = (targetView: string, subView?: any) => {
        if (view === 'EDITOR' && activePresentation) {
            const lastModTime = new Date(activePresentation.lastModified).getTime();
            const isDirty = lastModTime > (lastSavedTimeRef.current + 1000);
            if (isDirty) {
                setPendingNavigation({ view: targetView, subView });
                setIsExitModalOpen(true);
            } else {
                navigateTo(targetView as any, subView);
                setActivePresentationId(null);
            }
        } else {
            navigateTo(targetView as any, subView);
        }
    };

    const handleExitClick = () => {
        handleNavigationAttempt('HOME');
    };

    const handleConfirmExit = async (shouldSave: boolean) => {
        setIsSaving(true);
        try {
            if (shouldSave && activePresentation) {
                 const updatedPresentation = { ...activePresentation, lastModified: new Date().toISOString() };
                 handleUpdateActivePresentation(updatedPresentation);
                 const currentPresentations = presentationContext.presentations.map(p => 
                    p.id === updatedPresentation.id ? updatedPresentation : p
                 );
                 const appState = {
                    presentations: currentPresentations,
                    userSlideTemplates: libraryContext.userSlideTemplates,
                    masterTemplates: libraryContext.masterTemplates,
                    userDeckTemplates: libraryContext.userDeckTemplates,
                    communitySlideTemplates: libraryContext.communitySlideTemplates,
                    communityDeckTemplates: libraryContext.communityDeckTemplates,
                    brandKits: libraryContext.brandKits,
                    userAssets: libraryContext.userAssets,
                    userProfile: userContext.userProfile,
                    userCategories: libraryContext.userCategories,
                    userSvgPresets: libraryContext.userSvgPresets,
                    agentRuleSets: libraryContext.agentRuleSets,
                };
                await saveState(appState);
            }
        } catch (e) {
            console.error("Save failed during exit:", e);
        } finally {
            setIsSaving(false);
            setIsExitModalOpen(false);
            setActivePresentationId(null);
            if (pendingNavigation) {
                navigateTo(pendingNavigation.view as any, pendingNavigation.subView);
                setPendingNavigation(null);
            } else {
                navigateTo('HOME');
            }
        }
    };
    
    const handleCancelExit = () => {
        setIsExitModalOpen(false);
        setPendingNavigation(null);
    };

    const handleManualSave = async () => {
        if (!activePresentation) return;
        setIsSaving(true);
        try {
            const updatedPresentation = { ...activePresentation, lastModified: new Date().toISOString() };
            handleUpdateActivePresentation(updatedPresentation);
            const currentPresentations = presentationContext.presentations.map(p => 
                p.id === updatedPresentation.id ? updatedPresentation : p
            );
            const appState = {
                presentations: currentPresentations,
                userSlideTemplates: libraryContext.userSlideTemplates,
                masterTemplates: libraryContext.masterTemplates,
                userDeckTemplates: libraryContext.userDeckTemplates,
                communitySlideTemplates: libraryContext.communitySlideTemplates,
                communityDeckTemplates: libraryContext.communityDeckTemplates,
                brandKits: libraryContext.brandKits,
                userAssets: libraryContext.userAssets,
                userProfile: userContext.userProfile,
                userCategories: libraryContext.userCategories,
                userSvgPresets: libraryContext.userSvgPresets,
                agentRuleSets: libraryContext.agentRuleSets,
            };
            await saveState(appState);
            lastSavedTimeRef.current = Date.now(); 
            alert("Presentation saved successfully!");
        } catch (e) {
            console.error("Manual save failed:", e);
            alert(`Save failed: ${e instanceof Error ? e.message : "Unknown error"}`);
        } finally {
            setIsSaving(false);
        }
    };
    
    const handleResetLayout = () => {
        if (!activePresentation) return;
        const slide = activePresentation.slides[editorSlideIndex];
        if (!slide || !slide.sourceTemplateId) {
             console.warn("Cannot reset layout: No sourceTemplateId found on slide.");
             return;
        }
        const allTemplates = [
            ...libraryContext.masterTemplates,
            ...libraryContext.userSlideTemplates,
            ...libraryContext.communitySlideTemplates,
            ...libraryContext.userDeckTemplates.flatMap(d => d.slides),
            ...libraryContext.communityDeckTemplates.flatMap(d => d.slides)
        ];
        const originalLayout = allTemplates.find(t => t.id === slide.sourceTemplateId);
        if (!originalLayout) {
             console.warn(`Cannot reset layout: Template ${slide.sourceTemplateId} not found in library.`);
             return;
        }
        presentationContext.updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            newSlides[editorSlideIndex] = applyLayoutToSlide(prevSlides[editorSlideIndex], originalLayout, [...libraryContext.userAssets, ...libraryContext.communityAssets]);
            return newSlides;
        });
    };

    const renderView = () => {
        switch (view) {
            case 'HOME': case 'MY_PROJECTS':
                return <Home setItemToManageCategories={setItemToManageCategories} setAiComposerItem={setAiComposerItem} />;
            case 'EDITOR':
                if (activePresentation) {
                    return <SlideEditor 
                                presentation={activePresentation} 
                                onViewStoryClick={() => setStorylineState(prev => ({ ...prev, status: 'editing' }))}
                                selectedComponentIds={selectedComponentIds}
                                setSelectedComponentIds={setSelectedComponentIds}
                            />;
                }
                return <div>Error: Presentation not found. <button onClick={() => navigateTo('HOME')}>Go to Home</button></div>;
            case 'BRAND_HUB': return <BrandHub />;
            case 'TEMPLATE_LIBRARY': return <TemplateLibrary viewMode="library" setItemToManageCategories={setItemToManageCategories} setAiComposerItem={setAiComposerItem} />;
            case 'TOOLS': return <ToolsHub />;
            case 'KNOWLEDGE_BASE': return <KnowledgeBase />;
            default: return <Home setItemToManageCategories={setItemToManageCategories} setAiComposerItem={setAiComposerItem} />;
        }
    };

    if (showLandingPage) {
        return (
            <LandingPage
                onEnter={handleEnterApp}
                templates={[...userDeckTemplates, ...communityDeckTemplates, ...userSlideTemplates, ...communitySlideTemplates].filter(t => isDeck(t)) as Presentation[]}
                onUseTemplate={onUseDeck}
            />
        );
    }

    if (isPresenting) {
        if (!activePresentation) return null;
         return (
             <div className={`font-sans bg-white text-gray-900 w-screen h-screen overflow-hidden ${userProfile.theme === 'dark' ? 'theme-dark' : ''}`}>
                 <Suspense fallback={<div className="w-screen h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900"><div className="w-10 h-10 border-4 border-t-transparent border-violet-500 rounded-full animate-spin"></div></div>}>
                     <SlideEditor 
                        presentation={activePresentation}
                        selectedComponentIds={selectedComponentIds}
                        setSelectedComponentIds={setSelectedComponentIds}
                    />
                 </Suspense>
                 {isProfileModalOpen && <ProfileModal />}
                 {isUpgradeModalOpen && <UpgradeModal />}
                 {isAiCreateModalOpen && <AiCreateModal />}
                 <ConfirmationModal />
             </div>
         );
    }
    
    return (
        <div className={`font-sans bg-white text-gray-900 w-screen h-screen flex overflow-hidden ${userProfile.theme === 'dark' ? 'theme-dark' : ''}`}>
            {/* Extracted Navigation */}
            <AppNavigation 
                isAiPanelOpen={isAiPanelOpen} 
                setIsAiPanelOpen={setIsAiPanelOpen} 
                onShowLandingPage={() => setShowLandingPage(true)}
            />
            
            {isAiPanelOpen && view === 'EDITOR' && (
                <>
                    <div 
                        className="flex-shrink-0 bg-white dark:bg-[#1F2437] border-r border-black/10 dark:border-white/10 flex flex-col relative"
                        style={{ width: aiPanelWidth }}
                    >
                        <NeoPanel 
                            selectedSlideIndex={editorSlideIndex}
                            selectedComponentIds={selectedComponentIds}
                            onResetLayout={handleResetLayout}
                        />
                         <div 
                            className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-violet-500 transition-colors z-50"
                            onMouseDown={startResizingAiPanel}
                        ></div>
                    </div>
                </>
            )}

            <main className="flex-1 flex flex-col overflow-hidden bg-white dark:bg-gray-900">
                <header className="flex-shrink-0 flex items-center justify-between p-6 border-b border-black/10 dark:border-white/10">
                    <div className="flex-1 flex items-center gap-4 min-w-0">
                        {view === 'EDITOR' && activePresentationForHeader ? (
                            <>
                                <button
                                    onClick={handleExitClick}
                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 mr-2 transition-colors font-medium text-sm"
                                    title="Exit Editor"
                                >
                                    <Icon name="chevron-left" className="w-4 h-4" />
                                    Exit
                                </button>
                                <input
                                    type="text"
                                    value={activePresentationForHeader.name}
                                    onChange={(e) => handleUpdateActivePresentation({ ...activePresentationForHeader, name: e.target.value })}
                                    className="text-xl sm:text-2xl font-bold bg-transparent border-none focus:ring-0 p-0 text-gray-900 dark:text-white truncate"
                                />
                            </>
                        ) : (
                            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white truncate">{VIEW_TITLES[view] || 'Creatos Opal'}</h1>
                        )}
                    </div>
                    <div className="flex items-center gap-4">
                        {view === 'EDITOR' && activePresentation && (
                            <div className="flex items-center gap-1" ref={headerMenuRef}>
                                {/* Save button removed as per request - auto-save is enabled */}
                                
                                {activePresentation.sourceTemplateId && (
                                    <button 
                                        onClick={handleSaveToTemplate}
                                        className="px-3 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold rounded-md mr-2 transition-colors"
                                        title="Save changes back to the original template"
                                    >
                                        Save Template
                                    </button>
                                )}
                                <button title="Undo" onClick={handleUndo} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 disabled:opacity-50" disabled={!canUndo}>
                                    <Icon name="undo" className="w-5 h-5" />
                                </button>
                                <button title="Redo" onClick={handleRedo} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 disabled:opacity-50" disabled={!canRedo}>
                                    <Icon name="redo" className="w-5 h-5" />
                                </button>
                                <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>
                                <div className="relative">
                                    <button title="Version History" onClick={() => setActiveHeaderMenu(m => m === 'history' ? null : 'history')} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
                                        <Icon name="history" className="w-5 h-5" />
                                    </button>
                                    {activeHeaderMenu === 'history' && (
                                        <div className="absolute top-full right-0 mt-2 w-96 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-white/10 rounded-lg shadow-2xl z-50 animate-subtle-fade-in max-h-96 overflow-y-auto">
                                            <VersionHistoryPanel presentation={activePresentation} onRestore={handleRestoreVersion} onSaveVersion={handleSaveVersion} />
                                        </div>
                                    )}
                                </div>
                                <div className="relative">
                                    <button title="Comments" onClick={() => setActiveHeaderMenu(m => m === 'comments' ? null : 'comments')} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
                                        <Icon name="chat-bubble-left-right" className="w-5 h-5" />
                                    </button>
                                     {activeHeaderMenu === 'comments' && (
                                        <div className="absolute top-full right-0 mt-2 w-96 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-white/10 rounded-lg shadow-2xl z-50 animate-subtle-fade-in max-h-96 overflow-y-auto">
                                            <CommentsPanel comments={activePresentation.slides[editorSlideIndex]?.comments || []} />
                                        </div>
                                    )}
                                </div>
                                <div className="h-5 w-px bg-gray-300 dark:bg-gray-600 mx-1"></div>
                                <div className="relative">
                                    <button title="Share" onClick={() => setActiveHeaderMenu(m => m === 'share' ? null : 'share')} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
                                        <Icon name="share" className="w-5 h-5" />
                                    </button>
                                     {activeHeaderMenu === 'share' && (
                                        <div className="absolute top-full right-0 mt-2 w-80 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-white/10 rounded-lg shadow-2xl p-4 animate-subtle-fade-in z-50">
                                            <p className="font-bold text-lg text-gray-900 dark:text-white">Share Project</p>
                                            <div className="mt-4 p-2 border border-gray-300 dark:border-gray-600 rounded-lg flex items-center">
                                                <input type="email" placeholder="Email or name" className="flex-1 bg-transparent text-gray-900 dark:text-white placeholder:text-gray-500 dark:placeholder:text-gray-400 text-sm focus:outline-none"/>
                                                <button className="bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 text-sm font-semibold px-3 py-1 rounded">Invite</button>
                                            </div>
                                            <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                                                <label className="flex items-center justify-between cursor-pointer">
                                                    <div className="text-left">
                                                        <p className="font-semibold text-gray-900 dark:text-white">Enable Comments</p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">Allow others to leave feedback on slides.</p>
                                                    </div>
                                                    <ToggleSwitch checked={activePresentation.isCollaborative} onChange={() => handleToggleCollaboration(activePresentation.id)} />
                                                </label>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <button title="Export" onClick={handleExportToPPT} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400">
                                    <Icon name="download" className="w-5 h-5" />
                                </button>
                                <button title="Present" onClick={() => setIsPresenting(true)} className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400 ml-2">
                                    <Icon name="rocket" className="w-5 h-5" />
                                </button>
                            </div>
                        )}
                    </div>
                </header>
                <div className="flex-1 overflow-y-auto text-gray-900 dark:text-gray-200 rounded-tl-xl">
                    <Suspense fallback={<div className="w-full h-full flex items-center justify-center"><div className="w-10 h-10 border-4 border-t-transparent border-violet-500 rounded-full animate-spin"></div></div>}>
                        {renderView()}
                    </Suspense>
                </div>
            </main>

            {/* Global Modals */}
            {isProfileModalOpen && <ProfileModal />}
            {isUpgradeModalOpen && <UpgradeModal />}
            {isAiCreateModalOpen && <AiCreateModal />}
            {isLoginModalOpen && <LoginModal />}
            {isSignUpModalOpen && <SignUpModal />}
            <ConfirmationModal />
            <TaskStatusIndicator />
            <GenerationProgressPanel />
            
            {isInsertHubOpen && activePresentation && (
                <InsertHubModal
                    isOpen={isInsertHubOpen}
                    onClose={() => setIsInsertHubOpen(false)}
                    onAddComponent={(type, subType) => handleAddComponent(type, subType, undefined, editorSlideIndex)}
                    onAddSlides={(slides) => {
                         presentationContext.updateCurrentPresentationSlides(prev => {
                             const newSlides = [...prev];
                             const insertIndex = editorSlideIndex + 1;
                             newSlides.splice(insertIndex, 0, ...slides);
                             return newSlides;
                         });
                         setIsInsertHubOpen(false);
                    }}
                    onAddBlankSlide={() => {
                         const newSlide = { ...INITIAL_SLIDE_DATA, id: `slide-${Date.now()}`, palette: activePresentation.slides[0]?.palette || INITIAL_SLIDE_DATA.palette, components: [] };
                         presentationContext.updateCurrentPresentationSlides(prev => {
                             const newSlides = [...prev];
                             const insertIndex = editorSlideIndex + 1;
                             newSlides.splice(insertIndex, 0, newSlide);
                             return newSlides;
                         });
                         setIsInsertHubOpen(false);
                    }}
                    presentation={activePresentation}
                    initialSection={insertHubInitialSection}
                    initialSearchTerm={insertHubInitialSearchTerm}
                />
            )}

            <Modal isOpen={isExitModalOpen} onClose={handleCancelExit} containerClassName="max-w-sm" showCloseButton={true}>
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                    <h3 className="font-bold text-gray-900 dark:text-white">Unsaved Changes</h3>
                </header>
                <div className="p-6">
                    <p className="text-gray-600 dark:text-gray-300 text-sm">Do you want to save your changes before exiting?</p>
                </div>
                <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-2">
                     <button onClick={() => handleConfirmExit(false)} disabled={isSaving} className="px-4 py-2 rounded-lg text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 text-sm font-semibold disabled:opacity-50">
                        Discard
                    </button>
                    <button onClick={() => handleConfirmExit(true)} disabled={isSaving} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-2">
                        {isSaving && <Icon name="arrow-path" className="w-4 h-4 animate-spin"/>}
                        Save & Exit
                    </button>
                </footer>
            </Modal>
            
            {authError && (
                <Modal isOpen={true} onClose={() => setAuthError(null)} containerClassName="max-w-md">
                    <div className="p-6">
                        <div className="flex items-center gap-3 mb-4 text-red-600">
                            <Icon name="x" className="w-8 h-8" />
                            <h3 className="text-xl font-bold">Login Failed</h3>
                        </div>
                        <p className="text-gray-700 dark:text-gray-300 mb-4">{authError}</p>
                        <div className="mt-6 flex justify-end">
                            <button onClick={() => setAuthError(null)} className="px-4 py-2 bg-gray-200 dark:bg-gray-700 rounded hover:bg-gray-300 dark:hover:bg-gray-600 font-semibold text-gray-800 dark:text-white">Close</button>
                        </div>
                    </div>
                </Modal>
            )}

            {itemToManageCategories && (
                <ManageCategoriesModal
                    isOpen={!!itemToManageCategories}
                    onClose={() => setItemToManageCategories(null)}
                    itemName={itemToManageCategories.name || 'Untitled'}
                    itemCategories={itemToManageCategories.categories || []}
                    allUserCategories={userCategories}
                    onSave={(newCategories) => {
                        if (itemToManageCategories) { handleUpdateItemCategories(itemToManageCategories.id!, newCategories); }
                        setItemToManageCategories(null);
                    }}
                />
            )}
             {aiComposerItem && (
                <Suspense fallback={<div />}>
                    <AiSlideComposerModal 
                        item={aiComposerItem}
                        onClose={() => setAiComposerItem(null)}
                        onFinish={(newItem) => {
                            const newName = `Copy of ${newItem.name || (isDeck(newItem) ? 'Untitled Deck' : 'Untitled Slide')}`;
                            const finalItem = { ...newItem, name: newName };
                            if (isDeck(finalItem)) { onUseDeck(finalItem as Presentation); } 
                            else { handleCreatePresentation({ name: finalItem.name, slides: [finalItem as SlideData] }); }
                            setAiComposerItem(null);
                        }}
                    />
                </Suspense>
            )}
            {(storylineState.status === 'proposing' || storylineState.status === 'confirming' || storylineState.status === 'editing' || storylineState.status === 'error') && (
                <StorylineViewModal
                    isOpen={true}
                    mode="full"
                    onClose={() => {
                        if (storylineState.status === 'editing') { 
                            setStorylineState(prev => ({ ...prev, status: 'idle' })); 
                        } else {
                            setStorylineState({ status: 'idle', prompt: null, storyline: null, currentIndex: 0, editingItemIndex: null });
                            if (activePresentation && activePresentation.slides.length <= 1 && activePresentation.name.startsWith('Story for:')) {
                                handleDeletePresentation(activePresentation.id);
                            }
                        }
                    }}
                    onApplyAndClose={(newStoryline) => {
                        handleUpdateStoryline(newStoryline);
                        
                        if (storylineState.status === 'editing' && activePresentation) {
                            handleUpdateActivePresentation({
                                ...activePresentation,
                                storyline: newStoryline
                            });
                        } else {
                            const flatNewStoryline = newStoryline.flatMap(section => section.slides);
                            const blankSlides = Array.from({ length: flatNewStoryline.length }, (_, i) => ({
                                id: `slide-placeholder-${Date.now()}-${i}`,
                                name: flatNewStoryline[i].topic || `Slide ${i + 1}`,
                                palette: activePresentation?.slides[0]?.palette || { background: "#ffffff", text: "#111827", primary: "#8b5cf6", secondary: "#9ca3af" },
                                components: [],
                            }));
                            
                            if (activePresentation) {
                                const newName = activePresentation.name.startsWith('Story for:') 
                                    ? (newStoryline[0]?.slides[0]?.topic || activePresentation.name.replace('Story for: ', ''))
                                    : activePresentation.name;

                                handleUpdateActivePresentation({ 
                                    ...activePresentation, 
                                    name: newName, 
                                    slides: blankSlides,
                                    storyline: newStoryline 
                                });
                            } else {
                                const newName = newStoryline[0]?.slides[0]?.topic || "New Presentation";
                                handleCreatePresentation({
                                    name: newName,
                                    slides: blankSlides,
                                    storyline: newStoryline
                                });
                            }
                        }

                        setStorylineState(prev => ({ ...prev, status: 'idle', storyline: newStoryline }));
                        navigateTo('EDITOR');
                    }}
                />
            )}
             {singleSlideCreationState?.stage === 'storyline' && (
                <StorylineViewModal
                    isOpen={true}
                    mode="single"
                    onClose={cancelSingleSlideCreation}
                    onApply={submitSingleSlideStoryline}
                    initialStorylineItem={singleSlideCreationState.storylineItem}
                    onAddAndClose={(item) => {
                        if (singleSlideCreationState) { addBlankSlideFromStorylineItem(item, singleSlideCreationState.insertAtIndex); }
                    }}
                />
            )}
            {singleSlideCreationState?.stage === 'templates' && (
                <TemplateIdeasModal
                    isOpen={true}
                    onClose={cancelSingleSlideCreation}
                    suggestions={templateIdeas}
                    onApply={applyTemplateForSingleSlide}
                    onRefresh={() => {}}
                    isLoading={isTemplateIdeasLoading}
                    error={templateIdeasError}
                    slide={singleSlideCreationState.storylineItem ? { ...INITIAL_SLIDE_DATA, categories: [singleSlideCreationState.storylineItem.category] } : undefined}
                />
            )}
            {duplicateCheck && <DuplicateFoundModal state={duplicateCheck} />}
        </div>
    );
};
