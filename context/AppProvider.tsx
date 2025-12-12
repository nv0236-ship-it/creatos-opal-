
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { UIProvider } from './UIContext';
import { UserProvider } from './UserContext';
import { PresentationProvider } from './PresentationContext';
import { LibraryProvider } from './LibraryContext';
import { useUIState } from './hooks/useUIState';
import { useUserState } from './hooks/useUserState';
import { useLibraryState } from './hooks/useLibraryState';
import { usePresentationState } from './hooks/usePresentationState';
import * as storageService from '../services/storageService';
import { setStorageAdapter, getLocalStorageAdapter } from '../services/storageService';
import { MASTER_LAYOUTS, enrichTemplateWithConstraints, isDeck } from '../design-service';
import { Icon } from '../components/icons';
import { nanoid } from 'nanoid';

// We use a controller approach to orchestrate the loading and context values
const useAppController = () => {
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);
    const isSkippedRef = useRef(false);
    
    // Track the last time we performed an expensive cloud save
    const lastCloudSaveRef = useRef<number>(Date.now());

    // 1. Initialize UI State
    const uiState = useUIState();
    
    // 2. Initialize User State
    const userState = useUserState((feature) => {
        // Callback for insufficient credits triggers UI modal
        uiState.setUpgradeModalFeatureName(feature);
        uiState.setIsUpgradeModalOpen(true);
    });

    // 3. Initialize Library State (needs UI tasks and User Profile)
    const libraryState = useLibraryState({
        addTask: uiState.addTask,
        updateTask: uiState.updateTask,
        userProfile: userState.userProfile // Pass profile to allow checking developerMode
    });

    // 4. Initialize Presentation State (needs everything)
    const presentationState = usePresentationState({
        userProfile: userState.userProfile,
        consumeAiCredit: userState.consumeAiCredit,
        brandKits: libraryState.brandKits,
        userSlideTemplates: libraryState.userSlideTemplates,
        communitySlideTemplates: libraryState.communitySlideTemplates,
        userDeckTemplates: libraryState.userDeckTemplates,
        communityDeckTemplates: libraryState.communityDeckTemplates,
        masterTemplates: libraryState.masterTemplates,
        userAssets: libraryState.userAssets,
        communityAssets: libraryState.communityAssets,
        agentRuleSets: libraryState.agentRuleSets,
        userSvgPresets: libraryState.userSvgPresets,
        addTask: uiState.addTask,
        updateTask: uiState.updateTask,
        navigateTo: uiState.navigateTo,
        setUpgradeModalFeatureName: uiState.setUpgradeModalFeatureName,
        setIsUpgradeModalOpen: uiState.setIsUpgradeModalOpen,
        setIsAddSlideModalOpen: uiState.setIsAddSlideModalOpen,
        handleSetIsInsertHubOpen: uiState.setIsInsertHubOpen,
        handleSaveSlideAsTemplate: libraryState.handleSaveSlideAsTemplate, // Pass library function
    });
    
    const handleSkipConnection = useCallback(() => {
        console.log("[AppProvider] User interrupted connection. Switching to offline mode.");
        isSkippedRef.current = true;
        
        // Force local adapter
        setStorageAdapter(getLocalStorageAdapter());
        userState.setIsCloud(false);
        
        // Manually load local data only
        // We perform a quick local load to ensure the app has something to show
        storageService.loadTemplates().then(({ userSlideTemplates, userDeckTemplates }) => {
             // Basic hydration for offline mode
             libraryState.setUserSlideTemplates(userSlideTemplates.map(t => enrichTemplateWithConstraints(t)));
             libraryState.setUserDeckTemplates(userDeckTemplates.map(d => ({...d, slides: d.slides.map(s => enrichTemplateWithConstraints(s))})));
             libraryState.setMasterTemplates(MASTER_LAYOUTS.map(t => enrichTemplateWithConstraints(t)));
             setIsLoading(false);
        });
    }, [userState, libraryState]);

    // --- Load Initial Data ---
    useEffect(() => {
        const loadInitialData = async () => {
            if (isSkippedRef.current) return;

            if (!userState.isAuthenticated && !userState.isCloud) {
                 setIsLoading(true);
            }
            
            setError(null);
            
            console.log(`[AppProvider] Loading data. Source: ${userState.isCloud ? 'Cloud' : 'Local'}`);

            try {
                // If the user skips during this await, isSkippedRef will flip.
                // We check it after the await to ensure we don't overwrite state if they chose to go offline.
                const [
                    coreData,
                    loadedPresentations,
                    { userSlideTemplates, masterTemplates, userDeckTemplates, communitySlideTemplates, communityDeckTemplates },
                    loadedUserAssets,
                    loadedCommunityAssets,
                    loadedCommunityBrandKits,
                    loadedSourceDocuments
                ] = await Promise.all([
                    storageService.loadCoreData(),
                    storageService.loadPresentations(),
                    storageService.loadTemplates(),
                    storageService.loadUserAssets(),
                    storageService.loadCommunityAssets(),
                    storageService.loadCommunityBrandKits(),
                    storageService.loadSourceDocuments()
                ]);
                
                if (isSkippedRef.current) {
                    console.log("[AppProvider] Load completed but user already skipped. Ignoring results.");
                    return;
                }

                // Batch updates where possible or set individually via setters exposed by hooks
                
                // Library Data
                if (coreData.brandKits && coreData.brandKits.length > 0) {
                    libraryState.setBrandKits(coreData.brandKits);
                } else {
                    // Default fallback kit if none exists
                    libraryState.setBrandKits([{
                         id: `kit-default-${nanoid()}`, name: 'Default Theme',
                         colors: ['#8B5CF6', '#EF4444', '#22C55E', '#F97316', '#1F2937', '#F9FAFB'],
                         backgrounds: ['#FFFFFF', '#111827'],
                         typography: { heading: 'Inter', body: 'Inter' },
                         logoUrl: null, logoLightUrl: null, masterLayouts: [],
                         masterElements: { logo: { visible: false, position: 'bottom-left'}, date: { visible: false, position: 'bottom-center'}, slideNumber: { visible: true, position: 'bottom-right'}},
                         shapeStyle: { borderRadius: '0.5rem', shadow: 'shadow-lg'},
                         iconography: { style: 'outline', color: 'primary'}
                    }]);
                }
                
                if (coreData.userCategories) libraryState.setUserCategories(coreData.userCategories);
                if (coreData.userSvgPresets) libraryState.setUserSvgPresets(coreData.userSvgPresets);
                if (coreData.agentRuleSets) libraryState.setAgentRuleSets(coreData.agentRuleSets);
                
                // ENRICH DATA: Calculate constraints for all loaded templates to fix 'Safe Limit'
                const enrichedUserSlides = userSlideTemplates.map(t => enrichTemplateWithConstraints(t));
                const enrichedCommSlides = communitySlideTemplates.map(t => enrichTemplateWithConstraints(t));
                const enrichedUserDecks = userDeckTemplates.map(d => ({...d, slides: d.slides.map(s => enrichTemplateWithConstraints(s))}));
                const enrichedCommDecks = communityDeckTemplates.map(d => ({...d, slides: d.slides.map(s => enrichTemplateWithConstraints(s))}));

                libraryState.setUserSlideTemplates(enrichedUserSlides);
                libraryState.setCommunitySlideTemplates(enrichedCommSlides);
                
                // Ensure built-in MASTER_LAYOUTS are always available, even if DB is empty
                const loadedMasters = masterTemplates && masterTemplates.length > 0 ? masterTemplates : MASTER_LAYOUTS;
                // Enrich masters as well (though they have no text, this prepares them for when text is added)
                libraryState.setMasterTemplates(loadedMasters.map(t => enrichTemplateWithConstraints(t)));
                
                libraryState.setUserDeckTemplates(enrichedUserDecks);
                libraryState.setCommunityDeckTemplates(enrichedCommDecks);
                
                libraryState.setUserAssets(loadedUserAssets);
                libraryState.setCommunityAssets(loadedCommunityAssets);
                libraryState.setCommunityBrandKits(loadedCommunityBrandKits);
                libraryState.setSourceDocuments(loadedSourceDocuments);

                // User Data
                if (coreData.userProfile) userState.setUserProfile(coreData.userProfile);

                // Presentation Data: Enrich existing presentations to fix limits
                const enrichedPresentations = loadedPresentations.map(p => ({
                    ...p,
                    slides: p.slides.map(s => enrichTemplateWithConstraints(s))
                }));
                presentationState.setPresentations(enrichedPresentations);

            } catch (error: any) {
                if (isSkippedRef.current) return;
                console.error("Failed to load initial application data:", error);
                setError(error);
            } finally {
                if (!isSkippedRef.current) setIsLoading(false);
            }
        };
        loadInitialData();
    }, [userState.isCloud]);

    // --- Focused Auto-Save (ECONOMY MODE) ---
    // Save the active presentation when it changes
    useEffect(() => {
        if (isLoading || !presentationState.activePresentation) return;

        const timeoutId = setTimeout(async () => {
            const pres = presentationState.activePresentation!;
            const now = Date.now();

            if (userState.isCloud) {
                // 1. Economy Save: Always save to LocalStorage (Browser DB) first.
                // This is free IO and happens frequently (every 2s) to prevent data loss.
                await getLocalStorageAdapter().savePresentation(pres);

                // 2. Cloud Sync: Only write to Supabase if 60s have passed since last write.
                // This reduces Disk IO usage by ~30x compared to saving every 2s.
                if (now - lastCloudSaveRef.current > 60000) {
                    console.log("[AutoSave] Syncing to Cloud (Economy Mode)...");
                    await storageService.savePresentation(pres);
                    lastCloudSaveRef.current = now;
                }
            } else {
                // If we are in local mode, storageService is already pointing to LocalStorage.
                // Just save normally.
                await storageService.savePresentation(pres);
            }
        }, 2000); // 2s Debounce for UI responsiveness

        return () => clearTimeout(timeoutId);
    }, [presentationState.activePresentation, isLoading, userState.isCloud]);

    // Save user profile when it changes
    useEffect(() => {
        if (isLoading || !userState.userProfile) return;

        const timeoutId = setTimeout(() => {
             storageService.saveProfile(userState.userProfile);
        }, 2000);

        return () => clearTimeout(timeoutId);
    }, [userState.userProfile, isLoading]);

    return {
        isLoading,
        error,
        handleSkipConnection,
        uiContextValue: uiState,
        userContextValue: userState,
        libraryContextValue: libraryState,
        presentationContextValue: presentationState
    };
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const {
        isLoading,
        error,
        handleSkipConnection,
        uiContextValue,
        userContextValue,
        libraryContextValue,
        presentationContextValue
    } = useAppController();

    if (error) {
        const handleClearData = async () => {
            if (window.confirm("Are you sure you want to clear all local data? This cannot be undone and will refresh the page.")) {
                try {
                    await storageService.clearAllData();
                    window.location.reload();
                } catch (e) {
                    alert("Failed to clear data automatically. Please clear your browser's site data for this page manually.");
                }
            }
        };

        return (
            <div className="theme-dark w-screen h-screen bg-gray-900 text-white flex flex-col items-center justify-center p-8 text-center">
                <Icon name="x" className="w-16 h-16 text-red-500 mb-4" />
                <h1 className="text-2xl font-bold">Application Error</h1>
                <p className="text-gray-400 mt-2 max-w-lg">We ran into a problem loading your data.</p>
                <pre className="mt-4 p-4 bg-gray-800 rounded-md text-left text-xs text-red-300 max-w-full overflow-auto">
                    {error.message}
                </pre>
                <div className="flex gap-4 mt-6">
                    <button onClick={() => window.location.reload()} className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-white">Retry</button>
                    <button onClick={handleSkipConnection} className="px-6 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 font-semibold text-white">Work Offline</button>
                    <button onClick={handleClearData} className="px-6 py-2 rounded-lg bg-red-700 hover:bg-red-600 font-semibold text-white">Clear Data & Reload</button>
                </div>
            </div>
        );
    }

    if (isLoading) {
         return (
            <div className="w-screen h-screen bg-gray-900 text-white flex flex-col items-center justify-center">
                 <div className="w-12 h-12 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div>
                <p className="mt-4 text-lg font-bold">Loading Creatos Opal...</p>
                {userContextValue.isAuthenticated && !userContextValue.isCloud && (
                     <p className="text-xs text-gray-500 mt-2">Connecting to database...</p>
                )}
                
                <div className="mt-8">
                    <button 
                        onClick={handleSkipConnection}
                        className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white rounded-lg text-sm font-semibold transition-colors border border-gray-700"
                    >
                        Skip Connection (Work Offline)
                    </button>
                </div>
            </div>
        )
    }

    return (
        <UIProvider value={uiContextValue}>
            <UserProvider value={userContextValue}>
                <LibraryProvider value={libraryContextValue}>
                    <PresentationProvider value={presentationContextValue}>
                        {children}
                    </PresentationProvider>
                </LibraryProvider>
            </UserProvider>
        </UIProvider>
    );
};
