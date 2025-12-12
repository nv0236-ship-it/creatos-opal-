
import React, { useState, useMemo } from 'react';
import type { SlideData, Presentation } from '../../design-service/types';
import { CategorizeAndCopyModal } from '../../components/CategorizeAndCopyModal';
import { SlidePreviewModal } from '../../components/SlidePreviewModal';
import { DeckPreviewModal } from '../../components/DeckPreviewModal';
import { TemplateBrowser } from './TemplateBrowser';
import { Icon } from '../../components/icons';
import { useUIContext } from '../../context/UIContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { usePresentationContext } from '../../context/PresentationContext';
import { useUserContext } from '../../context/UserContext';
import { SaveAsLayoutModal } from '../../components/SaveAsLayoutModal';
import { getSlideTitle, isDeck } from '../../design-service';
import { SplitDeckModal } from '../../components/SplitDeckModal';
import type { SplitOptions } from '../../components/SplitDeckModal';
import { TemplateEditorModal } from '../../components/TemplateEditorModal';

interface TemplateLibraryProps {
    viewMode: 'library' | 'projects';
    setItemToManageCategories: (item: SlideData | Presentation) => void;
    setAiComposerItem: (item: SlideData | Presentation) => void;
}

export const TemplateLibrary: React.FC<TemplateLibraryProps> = (props) => {
    const { 
        viewMode,
        setItemToManageCategories,
        setAiComposerItem,
    } = props;
    
    const { userProfile } = useUserContext();
    const { libraryInitialTab } = useUIContext();

    const {
        userSlideTemplates, communitySlideTemplates, userDeckTemplates, communityDeckTemplates,
        handleUpdateTemplate, handleDeleteTemplate, handleCopyCommunityItem, handleCopyItemAsMaster,
        highlightedTemplateId, userCategories, handleToggleTemplateFavorite, 
        handleToggleCommunityFavorite, handleCreateCategory, handleDeleteCategory, handleRenameCategory,
        handleDuplicateSlideTemplate, handleSaveSlideAsMaster,
        handleRefreshTemplateMetadata, handleDeleteDeckTemplate, handleImportTemplates,
        syncCommunityTemplates
    } = useLibraryContext();

    const {
        userPresentations, handleDeletePresentation, handleCreatePresentation, onUseDeck,
        handleUpdateActivePresentation, handleDuplicatePresentation, handleSavePresentationAsTemplate,
        handleOpenItem, handleTogglePresentationFavorite, handleCreateBlankPresentation,
        handleConfirmAddSlidesToPresentation, addSlideContext, handleEditTemplate, handleSplitDeck
    } = usePresentationContext();


    const [categorizeState, setCategorizeState] = useState<{ item: SlideData | Presentation; action: 'copy' | 'makeLayout' } | null>(null);
    const [itemToPreview, setItemToPreview] = useState<SlideData | Presentation | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [slideForLayoutSave, setSlideForLayoutSave] = useState<SlideData | null>(null);
    const [deckToSplit, setDeckToSplit] = useState<Presentation | null>(null);
    const [activeTab, setActiveTab] = useState<'my-library' | 'community'>(libraryInitialTab);
    const [isCompactView, setIsCompactView] = useState(false);
    
    // State for the new Template Editor Modal
    const [editingTemplate, setEditingTemplate] = useState<SlideData | Presentation | null>(null);

    const handleToggleSelection = (itemId: string) => {
        setSelectedIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(itemId)) {
                newSet.delete(itemId);
            } else {
                newSet.add(itemId);
            }
            return newSet;
        });
    };

    const allItems = useMemo(() => activeTab === 'my-library' 
        ? [...userSlideTemplates, ...userDeckTemplates]
        : [...communitySlideTemplates, ...communityDeckTemplates],
    [activeTab, userSlideTemplates, userDeckTemplates, communitySlideTemplates, communityDeckTemplates]);

    const { selections, totalSlides } = useMemo(() => {
        const selectionsCount = selectedIds.size;
        let slidesCount = 0;
        selectedIds.forEach(id => {
            const item = allItems.find(i => i.id === id);
            if (item) {
                if ('slides' in item) {
                    slidesCount += item.slides.length;
                } else {
                    slidesCount += 1;
                }
            }
        });
        return { selections: selectionsCount, totalSlides: slidesCount };
    }, [selectedIds, allItems]);

    const handleActionFromSelection = () => {
        const slidesToAdd: SlideData[] = [];
        selectedIds.forEach(id => {
            const item = allItems.find(i => i.id === id);
            if (item) {
                if ('slides' in item) {
                    slidesToAdd.push(...JSON.parse(JSON.stringify((item as Presentation).slides)));
                } else {
                    slidesToAdd.push(JSON.parse(JSON.stringify(item as SlideData)));
                }
            }
        });

        if (slidesToAdd.length > 0) {
            if (addSlideContext) {
                handleConfirmAddSlidesToPresentation(slidesToAdd);
            } else {
                handleCreatePresentation({
                    name: 'New Presentation from Templates',
                    slides: slidesToAdd,
                });
            }
            setSelectedIds(new Set());
        }
    };
    
    const handleSaveTemplateChanges = (updatedTemplate: SlideData | Presentation) => {
        if (!updatedTemplate.id) return;
        // For SlideData, we pass Partial<SlideData>
        // For Presentation (Deck), we pass Partial<Presentation>
        // handleUpdateTemplate handles both types of updates via intersection type
        handleUpdateTemplate(updatedTemplate.id, updatedTemplate);
    };


    return (
        <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white p-6">
            {editingTemplate && (
                <TemplateEditorModal
                    isOpen={!!editingTemplate}
                    onClose={() => setEditingTemplate(null)}
                    template={editingTemplate}
                    onSave={handleSaveTemplateChanges}
                />
            )}
            {categorizeState && (
                <CategorizeAndCopyModal
                    itemToCopy={categorizeState.item}
                    itemSource={'source' in categorizeState.item ? categorizeState.item.source as 'internal' | 'external' : undefined}
                    userCategories={userCategories}
                    onClose={() => setCategorizeState(null)}
                    onConfirm={(item, categories) => {
                        if (categorizeState.action === 'copy') {
                            handleCopyCommunityItem(item, categories);
                        } else {
                            handleCopyItemAsMaster(item as SlideData, categories);
                        }
                        setCategorizeState(null);
                    }}
                    title={categorizeState.action === 'copy' ? 'Copy to My Library' : 'Save as Layout'}
                    confirmButtonText={categorizeState.action === 'copy' ? 'Copy Item' : 'Save as Layout'}
                />
            )}
            {slideForLayoutSave && (
                <SaveAsLayoutModal
                    isOpen={!!slideForLayoutSave}
                    onClose={() => setSlideForLayoutSave(null)}
                    slideName={getSlideTitle(slideForLayoutSave)}
                    userCategories={userCategories}
                    onSave={(name, categories) => {
                        if (slideForLayoutSave) {
                            handleSaveSlideAsMaster(slideForLayoutSave, name, categories);
                        }
                    }}
                />
            )}
            {itemToPreview && !('slides' in itemToPreview) && (
                <SlidePreviewModal
                    isOpen={!!itemToPreview}
                    onClose={() => setItemToPreview(null)}
                    slide={itemToPreview as SlideData}
                    onUseTemplate={(template) => handleCreatePresentation({ name: template.name || 'New Presentation', slides: [template]})}
                    activeTab={activeTab}
                    onCopyTemplate={(slide) => { setCategorizeState({ item: slide, action: 'copy' }); setItemToPreview(null); }}
                    onMakeLayout={(slide) => { setCategorizeState({ item: slide, action: 'makeLayout' }); setItemToPreview(null); }}
                    onDeleteTemplate={(id) => { handleDeleteTemplate(id); setItemToPreview(null); }}
                    onUpdateTemplate={handleUpdateTemplate}
                    onEditWithAI={(slide) => { setAiComposerItem(slide); setItemToPreview(null); }}
                    onEditTemplate={handleEditTemplate}
                />
            )}
            {itemToPreview && 'slides' in itemToPreview && (
                <DeckPreviewModal
                    isOpen={!!itemToPreview}
                    onClose={() => setItemToPreview(null)}
                    deck={itemToPreview as Presentation}
                    onUseDeck={onUseDeck}
                    activeTab={activeTab}
                    onCopyDeck={(deck) => { setCategorizeState({ item: deck, action: 'copy' }); setItemToPreview(null); }}
                    onDeleteDeck={(id) => { handleDeleteDeckTemplate(id); setItemToPreview(null); }}
                    onEditWithAI={(deck) => { setAiComposerItem(deck); setItemToPreview(null); }}
                    onEditTemplate={handleEditTemplate}
                />
            )}
            {deckToSplit && (
                <SplitDeckModal
                    isOpen={!!deckToSplit}
                    onClose={() => setDeckToSplit(null)}
                    deck={deckToSplit}
                    onConfirm={(options) => {
                        if (deckToSplit) {
                            handleSplitDeck(deckToSplit, options);
                        }
                    }}
                />
            )}
            
            <div className="flex-1 flex flex-col overflow-hidden">
                <TemplateBrowser
                    viewMode="library"
                    title={activeTab === 'my-library' ? 'My Library' : 'Community Templates'}
                    isCompactView={isCompactView}
                    setIsCompactView={setIsCompactView}
                    activeTab={activeTab}
                    setActiveTab={setActiveTab}
                    {...props}
                    onRenameCategory={handleRenameCategory}
                    onCreateCategory={handleCreateCategory}
                    onDeleteCategory={handleDeleteCategory}
                    userProfile={userProfile}
                    userSlideTemplates={userSlideTemplates}
                    communitySlideTemplates={communitySlideTemplates}
                    userDeckTemplates={userDeckTemplates}
                    userPresentations={userPresentations}
                    communityDeckTemplates={communityDeckTemplates}
                    onUseSlideTemplate={(template) => handleCreatePresentation({ name: template.name || 'New Presentation', slides: [template] })}
                    onUseDeckTemplate={onUseDeck}
                    onEditDeck={(id) => handleOpenItem(userPresentations.find(p => p.id === id)!)}
                    onUpdateTemplate={handleUpdateTemplate}
                    onDeleteTemplate={handleDeleteTemplate}
                    onDeletePresentation={handleDeleteDeckTemplate}
                    setItemToPreview={setItemToPreview}
                    setItemToCategorize={(item, action) => setCategorizeState({ item, action })}
                    highlightedTemplateId={highlightedTemplateId}
                    onUpdatePresentation={handleUpdateActivePresentation}
                    onDuplicatePresentation={handleDuplicatePresentation}
                    onDuplicateSlideTemplate={handleDuplicateSlideTemplate}
                    onSaveAsTemplate={handleSavePresentationAsTemplate}
                    onSaveSlideAsMaster={setSlideForLayoutSave}
                    userCategories={userCategories}
                    onCreateBlankPresentation={handleCreateBlankPresentation}
                    onToggleTemplateFavorite={handleToggleTemplateFavorite}
                    onTogglePresentationFavorite={handleTogglePresentationFavorite}
                    onToggleCommunityFavorite={handleToggleCommunityFavorite}
                    setItemToManageCategories={setItemToManageCategories}
                    selectedIds={selectedIds}
                    onToggleSelection={handleToggleSelection}
                    setAiComposerItem={setAiComposerItem}
                    onSplitDeck={setDeckToSplit}
                    onEditTemplate={(template) => setEditingTemplate(template)} // Use the local state for editing templates
                    handleRefreshTemplateMetadata={handleRefreshTemplateMetadata}
                    onImportTemplates={handleImportTemplates}
                    onSyncCommunityTemplates={syncCommunityTemplates}
                />
            </div>
             {selections > 0 && (
                <footer className="p-4 border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800/50 flex justify-end items-center gap-4 animate-subtle-fade-in">
                    <button onClick={() => setSelectedIds(new Set())} className="text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">Clear Selection</button>
                    <div className="text-right text-sm">
                        <p className="font-semibold text-gray-800 dark:text-gray-200">
                            {totalSlides} slide{totalSlides !== 1 ? 's' : ''}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            from {selections} selection{selections !== 1 ? 's' : ''}
                        </p>
                    </div>
                    <button 
                        onClick={handleActionFromSelection}
                        className="bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 px-6 rounded-lg transition-colors"
                    >
                        {addSlideContext ? 'Add to Presentation' : 'Create Presentation'}
                    </button>
                </footer>
            )}
        </div>
    );
};
            