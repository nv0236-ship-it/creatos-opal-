
import React, { useState } from 'react';
import type { Presentation, SlideData } from '../../design-service/types';
import { SlidePreviewModal } from '../../components/SlidePreviewModal';
import { DeckPreviewModal } from '../../components/DeckPreviewModal';
import { CategorizeAndCopyModal } from '../../components/CategorizeAndCopyModal';
import { TemplateBrowser } from '../templates/TemplateBrowser';
import { useLibraryContext } from '../../context/LibraryContext';
import { usePresentationContext } from '../../context/PresentationContext';
import { useUserContext } from '../../context/UserContext';
import { useUIContext } from '../../context/UIContext';
import { Icon } from '../../components/icons';
import { SaveAsLayoutModal } from '../../components/SaveAsLayoutModal';
import { getSlideTitle } from '../../design-service';
import { SplitDeckModal } from '../../components/SplitDeckModal';
import type { SplitOptions } from '../../components/SplitDeckModal';
import { TemplateEditorModal } from '../../components/TemplateEditorModal';

interface HomeProps {
    setItemToManageCategories: (item: SlideData | Presentation) => void;
    setAiComposerItem: (item: SlideData | Presentation) => void;
}

export const Home: React.FC<HomeProps> = ({ setItemToManageCategories, setAiComposerItem }) => {
    const {
        userSlideTemplates, communitySlideTemplates, userDeckTemplates, communityDeckTemplates,
        handleUpdateTemplate, handleDeleteTemplate, handleCopyCommunityItem, handleCopyItemAsMaster,
        highlightedTemplateId, userCategories, handleToggleTemplateFavorite, 
        handleToggleCommunityFavorite, handleCreateCategory, handleDeleteCategory, handleRenameCategory,
        handleDuplicateSlideTemplate, handleSaveSlideAsMaster
    } = useLibraryContext();

    const {
        userPresentations, handleDeletePresentation, handleCreatePresentation, onUseDeck,
        handleUpdateActivePresentation, handleDuplicatePresentation, handleSavePresentationAsTemplate,
        handleOpenItem, handleTogglePresentationFavorite, handleCreateBlankPresentation,
        handleSplitDeck, handleEditTemplate
    } = usePresentationContext();
    
    const { userProfile } = useUserContext();
    const { setIsAiCreateModalOpen, navigateTo } = useUIContext();

    const [categorizeState, setCategorizeState] = useState<{ item: SlideData | Presentation; action: 'copy' | 'makeLayout' } | null>(null);
    const [itemToPreview, setItemToPreview] = useState<SlideData | Presentation | null>(null);
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [slideForLayoutSave, setSlideForLayoutSave] = useState<SlideData | null>(null);
    const [deckToSplit, setDeckToSplit] = useState<Presentation | null>(null);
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

    const handleSaveTemplateChanges = (updatedTemplate: SlideData | Presentation) => {
        if (!updatedTemplate.id) return;
        handleUpdateTemplate(updatedTemplate.id, updatedTemplate);
    };

    return (
        <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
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
                    activeTab={'prior-projects'}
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
                    activeTab={'prior-projects'}
                    onCopyDeck={(deck) => { setCategorizeState({ item: deck, action: 'copy' }); setItemToPreview(null); }}
                    onDeleteDeck={(id) => { handleDeletePresentation(id); setItemToPreview(null); }}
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
            
            <div className="flex-1 flex flex-col overflow-hidden p-6">
                 <div className="flex items-center gap-4 mb-6">
                    <button onClick={() => handleCreateBlankPresentation()} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold transition-colors shadow-md">
                        <Icon name="plus" className="w-5 h-5" />
                        <span>New Project</span>
                    </button>
                    <button onClick={() => navigateTo('TEMPLATE_LIBRARY')} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-800 dark:text-white font-semibold transition-colors border border-gray-300 dark:border-gray-600 shadow-sm">
                        <Icon name="collection" className="w-5 h-5" />
                        New from template
                    </button>
                </div>
                <TemplateBrowser
                    viewMode="projects"
                    title="My Projects"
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
                    onDeletePresentation={handleDeletePresentation}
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
                    onEditTemplate={(template) => setEditingTemplate(template)}
                />
            </div>
        </div>
    );
};
            