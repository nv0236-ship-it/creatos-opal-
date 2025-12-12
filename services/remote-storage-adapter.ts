
import type { StorageAdapter } from './storage-adapter';
import { supabase } from './supabaseClient';
import { 
    DEFAULT_COMMUNITY_TEMPLATES, 
    DEFAULT_PUBLIC_TEMPLATES, 
    ASSET_LIBRARY,
} from '../design-service';
import type {
    Presentation,
    SlideData,
    Asset,
    BrandKit,
    CommunityData,
    AppState,
    UserProfile,
    SourceDocument
} from '../design-service/types';

export class RemoteStorageAdapter implements StorageAdapter {
    private cachedData: CommunityData | null = null;
    private fetchPromise: Promise<CommunityData> | null = null;

    private async getCommunityData(): Promise<CommunityData> {
        // Simple in-memory caching for the session to prevent spamming Supabase on every click
        if (this.cachedData) return this.cachedData;
        if (this.fetchPromise) return this.fetchPromise;

        this.fetchPromise = (async () => {
            try {
                // Fetch Public Data from Supabase
                // We fetch everything marked is_public.
                const [templatesRes, assetsRes, kitsRes] = await Promise.all([
                    supabase.from('templates').select('content, type').eq('is_public', true),
                    supabase.from('assets').select('*').eq('is_public', true), // Select all columns for fallback
                    supabase.from('brand_kits').select('content').eq('is_public', true)
                ]);

                const slideTemplates: SlideData[] = [];
                const deckTemplates: Presentation[] = [];

                // Process Templates
                if (templatesRes.data) {
                    templatesRes.data.forEach((row: any) => {
                        if (!row.content) return;
                        
                        const item = row.content;
                        // Ensure source is marked correctly for UI logic
                        item.source = 'external'; 
                        item.isPublic = true;
                        
                        // Robust Type Inference: Use DB type column, fallback to content structure
                        let type = row.type;
                        if (!type) {
                            if (item.slides && Array.isArray(item.slides)) type = 'deck';
                            else type = 'slide';
                        }
                        
                        if (type === 'deck') {
                            deckTemplates.push(item);
                        } else if (type === 'slide') {
                            slideTemplates.push(item);
                        }
                    });
                }

                // Process Assets with Fallback
                const assets = assetsRes.data 
                    ? assetsRes.data.map((row: any) => {
                         // Prefer rich content JSON
                        if (row.content && row.content.url) {
                            return { ...row.content, source: 'community' };
                        }
                        // Fallback to flat columns if content is missing/broken
                        if (row.url) {
                            return {
                                id: row.id,
                                url: row.url,
                                keywords: row.keywords || [],
                                category: row.category || 'Community',
                                type: row.type || 'image',
                                source: 'community',
                                createdAt: row.created_at,
                                viewCount: 0,
                                isPublic: true
                            } as Asset;
                        }
                        return null;
                    }).filter((a: any) => a !== null)
                    : [];

                // Process Brand Kits
                const brandKits = kitsRes.data 
                    ? kitsRes.data.map((r: any) => r.content) 
                    : [];

                this.cachedData = {
                    // Merge with defaults to ensure the app is never empty for guests
                    // We put defaults first, so live data appends to the list
                    slideTemplates: [...DEFAULT_COMMUNITY_TEMPLATES, ...slideTemplates],
                    deckTemplates: [...DEFAULT_PUBLIC_TEMPLATES, ...deckTemplates],
                    assets: [...ASSET_LIBRARY, ...assets],
                    brandKits: brandKits
                };
                
                return this.cachedData!;

            } catch (e) {
                console.error("RemoteStorageAdapter: Failed to connect to Supabase public tables.", e);
                console.info("Falling back to built-in defaults.");
                
                this.cachedData = {
                    slideTemplates: DEFAULT_COMMUNITY_TEMPLATES,
                    deckTemplates: DEFAULT_PUBLIC_TEMPLATES,
                    assets: ASSET_LIBRARY,
                    brandKits: []
                };
                return this.cachedData!;
            }
        })();

        return this.fetchPromise;
    }
    
    // Read-Only Stubs (Remote adapter does not support writing)
    async savePresentation(p: Presentation) {}
    async deletePresentation(id: string) {}
    async saveTemplate(t: SlideData | Presentation) {}
    async deleteTemplate(id: string) {}
    async saveAsset(a: Asset) {}
    async deleteAsset(id: string) {}
    async saveBrandKit(k: BrandKit) {}
    async deleteBrandKit(id: string) {}
    async saveProfile(p: UserProfile) {}

    // Source Document Stubs
    async loadSourceDocuments(): Promise<SourceDocument[]> { return []; }
    async saveSourceDocument(doc: SourceDocument) {}
    async deleteSourceDocument(id: string) {}

    async loadCoreData(): Promise<Partial<AppState>> { return {}; }
    async loadPresentations(): Promise<Presentation[]> { return []; }

    async loadTemplates() {
        const data = await this.getCommunityData();
        return {
            userSlideTemplates: [],
            masterTemplates: [],
            userDeckTemplates: [],
            communitySlideTemplates: data.slideTemplates,
            communityDeckTemplates: data.deckTemplates
        };
    }

    async loadUserAssets(): Promise<Asset[]> { return []; }
    async loadCommunityAssets(): Promise<Asset[]> { const data = await this.getCommunityData(); return data.assets; }
    async loadCommunityBrandKits(): Promise<BrandKit[]> { const data = await this.getCommunityData(); return data.brandKits; }
    async clearAllData(): Promise<void> {}
}
