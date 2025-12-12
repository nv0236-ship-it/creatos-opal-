
import React, { createContext, useContext } from 'react';
import type { 
    SlideData, Presentation, Asset, BrandKit, SvgPreset, AgentRuleSet, SourceDocument, DuplicateCheckState
} from '../design-service/types';

export interface LibraryContextType {
    userAssets: Asset[];
    setUserAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
    communityAssets: Asset[];
    setCommunityAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
    brandKits: BrandKit[];
    setBrandKits: React.Dispatch<React.SetStateAction<BrandKit[]>>;
    communityBrandKits: BrandKit[];
    setCommunityBrandKits: React.Dispatch<React.SetStateAction<BrandKit[]>>;
    userSlideTemplates: SlideData[];
    setUserSlideTemplates: React.Dispatch<React.SetStateAction<SlideData[]>>;
    masterTemplates: SlideData[];
    setMasterTemplates: React.Dispatch<React.SetStateAction<SlideData[]>>;
    userDeckTemplates: Presentation[];
    setUserDeckTemplates: React.Dispatch<React.SetStateAction<Presentation[]>>;
    communityDeckTemplates: Presentation[];
    setCommunityDeckTemplates: React.Dispatch<React.SetStateAction<Presentation[]>>;
    communitySlideTemplates: SlideData[];
    setCommunitySlideTemplates: React.Dispatch<React.SetStateAction<SlideData[]>>;
    userCategories: string[];
    setUserCategories: React.Dispatch<React.SetStateAction<string[]>>;
    userSvgPresets: SvgPreset[];
    setUserSvgPresets: React.Dispatch<React.SetStateAction<SvgPreset[]>>;
    agentRuleSets: AgentRuleSet[];
    setAgentRuleSets: React.Dispatch<React.SetStateAction<AgentRuleSet[]>>;
    duplicateCheck: DuplicateCheckState | null;
    setDuplicateCheck: React.Dispatch<React.SetStateAction<DuplicateCheckState | null>>;
    highlightedTemplateId: string | null;
    setHighlightedTemplateId: React.Dispatch<React.SetStateAction<string | null>>;
    sourceDocuments: SourceDocument[];
    setSourceDocuments: React.Dispatch<React.SetStateAction<SourceDocument[]>>;

    // Handlers
    handleAssetUpload: (files: File[]) => void;
    handleAddUserAsset: (asset: Asset) => Promise<void>;
    handleGenerateAsset: (prompt: string) => Promise<void>;
    handleCopyAssetToLibrary: (asset: Asset) => void;
    handleDeleteAsset: (id: string) => void;
    handleToggleAssetFavorite: (id: string) => void;
    handleIncrementAssetViewCount: (id: string) => void;

    handleSaveBrandKit: (kit: BrandKit) => void;
    handleDeleteBrandKit: (id: string) => void;

    handleToggleTemplateFavorite: (id: string) => void;
    handleToggleCommunityFavorite: (item: SlideData | Presentation) => void;
    handleUpdateTemplate: (id: string, updates: Partial<SlideData | Presentation>) => void;
    handleDeleteTemplate: (id: string) => void;
    handleDeleteDeckTemplate: (id: string) => void;
    handleCopyCommunityItem: (item: SlideData | Presentation, categories?: string[]) => void;
    handleCopyItemAsMaster: (item: SlideData, categories?: string[]) => void;
    handleAddTemplate: (template: SlideData) => SlideData;
    handleDuplicateSlideTemplate: (templateId: string) => void;
    handleSaveTemplate: (template: SlideData | Presentation) => void;
    handleSaveAsMaster: (slide: SlideData) => void;
    handleSaveSlideAsTemplate: (slide: SlideData) => void;
    handleSaveSlideAsMaster: (slide: SlideData, name: string, categories: string[]) => void;

    handleCreateCategory: (name: string) => void;
    handleDeleteCategory: (name: string) => void;
    handleRenameCategory: (oldName: string, newName: string) => void;
    handleUpdateItemCategories: (itemId: string, categories: string[]) => void;

    handleConfirmAddMasterToKit: (kitId: string, templateId: string) => void;

    handleImportTemplates: (files: File[]) => void;
    handleImportLayouts: (files: File[]) => void;
    handleImportTheme: (files: File[]) => void;
    
    handleSaveSvgPreset: (name: string, svgCode: string, preserveFills: boolean) => void;
    handleDeleteSvgPreset: (id: string) => void;
    handleExportSvgPresets: () => void;
    handleImportSvgPresets: (files: File[]) => void;
    
    handleSaveAgentRuleSet: (rule: AgentRuleSet) => void;
    handleDeleteAgentRuleSet: (id: string) => void;

    handleExportStarterPack: () => void;
    handleImportStarterPack: (files: File[]) => void;

    handleIngestDocument: (file: File) => Promise<void>;
    handleDeleteSourceDocument: (id: string) => void;
    handleUpdateSourceDocument: (id: string, updates: Partial<SourceDocument>) => void;

    // Compatibility / Misc
    templates: SlideData[];
    allAssets: Asset[];
    processAndCatalogTemplates: () => Promise<void>;
    handleGenerateTemplateVariations: (template: SlideData) => Promise<void>;
    handleGeneratePreviewTemplate: (prompt: string) => Promise<SlideData>;
    handleSaveTemplateToLibrary: (template: SlideData) => void;
    handleExportTemplatesForSupabase: () => void;
    handleUploadDatabaseBackup: (file: File) => Promise<void>;
    handleRefreshTemplateMetadata: () => Promise<void>;
    syncCommunityTemplates: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextType | undefined>(undefined);

export { LibraryContext };

export const LibraryProvider: React.FC<{ value: LibraryContextType, children: React.ReactNode }> = ({ value, children }) => (
    <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>
);

export const useLibraryContext = () => {
    const context = useContext(LibraryContext);
    if (context === undefined) {
        throw new Error('useLibraryContext must be used within a LibraryProvider');
    }
    return context;
};
