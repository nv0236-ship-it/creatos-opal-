import React from 'react';
import type { SlideData, Presentation, UserProfile } from '../design-service';
import { LibraryCard } from './LibraryCard';

interface TemplateShelfProps {
    title: string;
    items: (SlideData | Presentation)[];
    onViewAll: () => void;
    // Props to pass down to LibraryCard
    activeTab: 'my-library' | 'prior-projects' | 'community';
    onUseSlideTemplate: (template: SlideData) => void;
    onUseDeckTemplate: (deck: Presentation) => void;
    onEditDeck: (deckId: string) => void;
    onRefineTemplate: (template: SlideData) => void;
    onUpdateTemplate: (templateId: string, updates: Partial<SlideData>) => void;
    onDeleteTemplate: (templateId: string) => void;
    onDeletePresentation: (presentationId: string) => void;
    setItemToPreview: (item: SlideData | Presentation) => void;
    setItemToCategorize: (item: SlideData | Presentation, action: 'copy' | 'makeLayout') => void;
    highlightedTemplateId: string | null;
    userCategories?: string[];
    onUpdatePresentation?: (presentation: Presentation) => void;
    onDuplicatePresentation?: (presentationId: string) => void;
    onDuplicateSlideTemplate: (templateId: string) => void;
    onSaveAsTemplate?: (presentation: Presentation) => void;
    onAddMasterToKit: (templateId: string) => void;
    onToggleTemplateFavorite: (id: string) => void;
    onTogglePresentationFavorite: (id: string) => void;
    onToggleCommunityFavorite: (item: SlideData | Presentation) => void;
    setItemToManageCategories: (item: SlideData | Presentation) => void;
    userProfile: UserProfile;
    // FIX: Renamed 'setGuidedEditItem' to 'setAiComposerItem' to fix prop type error.
    setAiComposerItem: (item: SlideData | Presentation) => void;
}

export const TemplateShelf: React.FC<TemplateShelfProps> = (props) => {
    const { title, items, onViewAll } = props;
    
    if (items.length === 0) {
        return null; // Don't render empty shelves
    }

    return (
        <section>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold text-gray-200">{title}</h3>
                <button
                    onClick={onViewAll}
                    className="text-sm font-semibold text-violet-400 hover:text-violet-300"
                >
                    View All
                </button>
            </div>
            <div className="flex gap-6 overflow-x-auto pb-4 -mx-8 px-8 horizontal-scrollbar">
                {items.map(item => (
                    <div key={item.id} className="w-80 flex-shrink-0">
                        <LibraryCard 
                            {...props}
                            item={item}
                            isSelected={false} // Not selectable in shelf view
                            onToggleSelection={() => {}} // No-op
                        />
                    </div>
                ))}
            </div>
        </section>
    );
};