
import React, { useState, useEffect } from 'react';
import type { SlideData, AgentRuleSet } from '../../design-service/types';
import { AssetLibrary } from '../../components/AssetLibrary';
import { BrandKitEditor } from '../../components/BrandKitEditor';
import { LayoutsManager } from '../../components/MasterLayoutsManager';
import { SlidePreviewModal } from '../../components/SlidePreviewModal';
import { useUIContext } from '../../context/UIContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { usePresentationContext } from '../../context/PresentationContext';
import { useUserContext } from '../../context/UserContext';
import { Icon } from '../../components/icons';

type BrandHubTab = 'THEMES' | 'MASTER_LAYOUTS' | 'ASSETS';

export const BrandHub: React.FC = () => {
    const { activeSubView } = useUIContext();
    const { 
        userAssets, communityAssets, brandKits, communityBrandKits, masterTemplates,
        handleAssetUpload, handleGenerateAsset, handleDeleteAsset, handleCopyAssetToLibrary, 
        handleSaveBrandKit, handleDeleteBrandKit, handleUpdateTemplate, handleDeleteTemplate,
        handleToggleAssetFavorite, handleAddTemplate, handleIncrementAssetViewCount,
        handleImportLayouts
    } = useLibraryContext();
    const { userProfile, handleUpdateProfile } = useUserContext();

    const { handleCreateBlankPresentation } = usePresentationContext();

    const [activeTab, setActiveTab] = useState<BrandHubTab>('THEMES');
    const [itemToPreview, setItemToPreview] = useState<SlideData | null>(null);

    useEffect(() => {
        if (activeSubView && activeSubView !== 'SVG_PRESETS' && activeSubView !== 'TEMPLATE_STUDIO') {
            setActiveTab(activeSubView as BrandHubTab);
        }
    }, [activeSubView]);

    const handleCreateNewLayout = () => {
        handleCreateBlankPresentation();
    };

    return (
        <div className="w-full h-full flex flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
             {itemToPreview && (
                <SlidePreviewModal
                    isOpen={!!itemToPreview}
                    onClose={() => setItemToPreview(null)}
                    slide={itemToPreview}
                    onUseTemplate={() => {}}
                    activeTab={'my-library'}
                    onDeleteTemplate={(id) => { handleDeleteTemplate(id); setItemToPreview(null); }}
                    onUpdateTemplate={handleUpdateTemplate}
                    onEditWithAI={(slide) => {
                        console.warn("Guided Edit is not available from this screen yet.");
                        setItemToPreview(null);
                    }}
                />
            )}
            
            {/* Header with Integrated Navigation */}
            <header className="flex-shrink-0 flex items-center justify-between px-8 py-5 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111827]">
                <div className="text-left">
                    <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-3">
                        <div className="p-2 bg-violet-600 rounded-lg">
                            <Icon name="puzzle-piece" className="w-5 h-5 text-white" />
                        </div>
                        Design System
                    </h1>
                </div>
                
                <nav className="flex items-center p-1 bg-gray-100 dark:bg-gray-800 rounded-full border border-gray-200 dark:border-gray-700">
                    <button
                        onClick={() => setActiveTab('THEMES')}
                        className={`px-6 py-2 text-sm font-bold rounded-full transition-all duration-200 ${activeTab === 'THEMES' ? 'bg-white dark:bg-gray-700 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                    >
                        Themes
                    </button>
                    <button
                        onClick={() => setActiveTab('MASTER_LAYOUTS')}
                        className={`px-6 py-2 text-sm font-bold rounded-full transition-all duration-200 ${activeTab === 'MASTER_LAYOUTS' ? 'bg-white dark:bg-gray-700 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                    >
                        Layouts
                    </button>
                    <button
                        onClick={() => setActiveTab('ASSETS')}
                        className={`px-6 py-2 text-sm font-bold rounded-full transition-all duration-200 ${activeTab === 'ASSETS' ? 'bg-white dark:bg-gray-700 text-violet-600 dark:text-white shadow-sm' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'}`}
                    >
                        Assets
                    </button>
                </nav>
            </header>

            <main className="flex-1 overflow-hidden relative">
                {activeTab === 'ASSETS' && (
                    <div className="h-full p-8 overflow-y-auto">
                        <AssetLibrary 
                            userAssets={userAssets} 
                            communityAssets={communityAssets}
                            onUpload={handleAssetUpload} 
                            onGenerate={handleGenerateAsset} 
                            onDelete={handleDeleteAsset} 
                            onCopy={handleCopyAssetToLibrary}
                            onToggleFavorite={handleToggleAssetFavorite}
                            onIncrementViewCount={handleIncrementAssetViewCount}
                        />
                    </div>
                )}
                {activeTab === 'THEMES' && (
                     <BrandKitEditor 
                        brandKits={brandKits}
                        communityBrandKits={communityBrandKits} 
                        onSave={handleSaveBrandKit} 
                        onDelete={handleDeleteBrandKit} 
                        masterTemplates={masterTemplates}
                        onAddTemplate={handleAddTemplate}
                        onUpdateTemplate={handleUpdateTemplate} 
                    />
                )}
                {activeTab === 'MASTER_LAYOUTS' && (
                    <div className="h-full p-8 overflow-y-auto">
                        <LayoutsManager 
                            layoutTemplates={masterTemplates} 
                            onCreateNewLayout={handleCreateNewLayout}
                            onDeleteItem={handleDeleteTemplate} 
                            onPreviewItem={setItemToPreview}
                            userProfile={userProfile}
                            onUpdateProfile={handleUpdateProfile}
                            onImportLayouts={handleImportLayouts}
                        />
                    </div>
                )}
            </main>
        </div>
    );
};
