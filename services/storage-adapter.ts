
import type { Presentation, SlideData, BrandKit, Asset, UserProfile, AppState, SourceDocument } from '../design-service/types';

export interface StorageAdapter {
    // Core Load Operations
    loadCoreData(): Promise<Partial<Omit<AppState, 'presentations' | 'userSlideTemplates' | 'masterTemplates' | 'userDeckTemplates' | 'userAssets'>>>;
    loadPresentations(): Promise<Presentation[]>;
    loadTemplates(): Promise<{ 
        userSlideTemplates: SlideData[], 
        masterTemplates: SlideData[], 
        userDeckTemplates: Presentation[],
        communitySlideTemplates: SlideData[],
        communityDeckTemplates: Presentation[]
    }>;
    loadUserAssets(): Promise<Asset[]>;
    loadCommunityAssets(): Promise<Asset[]>;
    loadCommunityBrandKits(): Promise<BrandKit[]>;
    
    // New: Source Documents
    loadSourceDocuments(): Promise<SourceDocument[]>;
    saveSourceDocument(doc: SourceDocument): Promise<void>;
    deleteSourceDocument(id: string): Promise<void>;

    // Granular Write Operations
    savePresentation(presentation: Presentation): Promise<void>;
    deletePresentation(id: string): Promise<void>;
    
    saveTemplate(template: SlideData | Presentation): Promise<void>;
    deleteTemplate(id: string): Promise<void>;
    
    saveAsset(asset: Asset): Promise<void>;
    deleteAsset(id: string): Promise<void>;
    
    saveBrandKit(kit: BrandKit): Promise<void>;
    deleteBrandKit(id: string): Promise<void>;
    
    saveProfile(profile: UserProfile): Promise<void>;

    // Utility
    clearAllData(): Promise<void>;
}
