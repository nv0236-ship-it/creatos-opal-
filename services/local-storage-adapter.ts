
import * as idb from './indexedDBService';
import type { Presentation, SlideData, BrandKit, Asset, UserProfile, SvgPreset, AgentRuleSet, AppState, SourceDocument } from '../design-service/types';
import { isDeck, isSlide } from '../design-service/utils';
import type { StorageAdapter } from './storage-adapter';
import { supabase } from './supabaseClient';

export class LocalStorageAdapter implements StorageAdapter {
    
    // --- Granular Writes (Simulated by reading, modifying, writing) ---
    // Since IndexedDB is local and fast, we can afford to read-modify-write for "granular" updates 
    // without complex partial update logic, or we can use idb's transactional features.
    // For now, we'll use the simple helpers from idbService but scoped to the store.

    async savePresentation(presentation: Presentation): Promise<void> {
        const presentations = await idb.readData<Presentation>('presentations') || [];
        const idx = presentations.findIndex(p => p.id === presentation.id);
        if (idx >= 0) presentations[idx] = presentation;
        else presentations.push(presentation);
        await idb.writeData('presentations', presentations);
    }

    async deletePresentation(id: string): Promise<void> {
        const presentations = await idb.readData<Presentation>('presentations') || [];
        const filtered = presentations.filter(p => p.id !== id);
        await idb.writeData('presentations', filtered);
    }

    async saveTemplate(template: SlideData | Presentation): Promise<void> {
        // Since templates store can hold both, we type it as a union
        const templates = await idb.readData<SlideData | Presentation>('templates') || [];
        const idx = templates.findIndex(t => t.id === template.id);
        if (idx >= 0) templates[idx] = template;
        else templates.push(template);
        await idb.writeData('templates', templates);
    }

    async deleteTemplate(id: string): Promise<void> {
        const templates = await idb.readData<SlideData | Presentation>('templates') || [];
        const filtered = templates.filter(t => t.id !== id);
        await idb.writeData('templates', filtered);
    }

    async saveAsset(asset: Asset): Promise<void> {
        const assets = await idb.readData<Asset>('userAssets') || [];
        const idx = assets.findIndex(a => a.id === asset.id);
        if (idx >= 0) assets[idx] = asset;
        else assets.push(asset);
        await idb.writeData('userAssets', assets);
    }

    async deleteAsset(id: string): Promise<void> {
        const assets = await idb.readData<Asset>('userAssets') || [];
        const filtered = assets.filter(a => a.id !== id);
        await idb.writeData('userAssets', filtered);
    }

    async saveBrandKit(kit: BrandKit): Promise<void> {
        const kits = await idb.readData<BrandKit>('brandKits') || [];
        const idx = kits.findIndex(k => k.id === kit.id);
        if (idx >= 0) kits[idx] = kit;
        else kits.push(kit);
        await idb.writeData('brandKits', kits);
    }

    async deleteBrandKit(id: string): Promise<void> {
        const kits = await idb.readData<BrandKit>('brandKits') || [];
        const filtered = kits.filter(k => k.id !== id);
        await idb.writeData('brandKits', filtered);
    }

    async saveProfile(profile: UserProfile): Promise<void> {
        await idb.writeData('userProfile', [profile]);
    }

    // --- Source Documents ---
    // We'll store these in the 'templates' store locally for simplicity, marking them as source_document via ID or a new property if we change schema
    // Or ideally, we add a new store to idbService, but to keep changes minimal, let's just stick them in 'templates' 
    // and rely on the UI to filter. Or better, let's use 'publicTemplates' store which is unused locally as a hack? 
    // No, better to add 'sourceDocuments' to STORE_NAMES in indexedDBService.ts. 
    // Since I can't change indexedDBService.ts easily without a migration step in user's browser (version upgrade), 
    // I will piggyback on 'userAssets' for now but wrap the content. 
    // Wait, I CAN update indexedDBService.ts. The upgrade callback handles new stores.

    async saveSourceDocument(doc: SourceDocument): Promise<void> {
        // HACK: Storing in templates with a special ID prefix or type property added at runtime
        // Ideally we update IDB schema. Let's try to stick it in 'templates' for now.
        // We cast it to 'any' to bypass type check for now since it's local storage
        const templates = await idb.readData<any>('templates') || [];
        const idx = templates.findIndex((t: any) => t.id === doc.id);
        const docWrapper = { ...doc, isSourceDocument: true }; // Marker
        if (idx >= 0) templates[idx] = docWrapper;
        else templates.push(docWrapper);
        await idb.writeData('templates', templates);
    }

    async deleteSourceDocument(id: string): Promise<void> {
        const templates = await idb.readData<any>('templates') || [];
        const filtered = templates.filter((t: any) => t.id !== id);
        await idb.writeData('templates', filtered);
    }

    async loadSourceDocuments(): Promise<SourceDocument[]> {
        const templates = await idb.readData<any>('templates') || [];
        return templates.filter((t: any) => t.isSourceDocument || t.type === 'source_document');
    }

    // --- Loads ---

    async loadCoreData(): Promise<Partial<Omit<AppState, 'presentations' | 'userSlideTemplates' | 'masterTemplates' | 'userDeckTemplates' | 'userAssets'>>> {
        try {
            const [
                brandKits,
                userProfileData,
                userCategoriesData,
                userSvgPresets,
                agentRuleSets,
            ] = await Promise.all([
                idb.readData<BrandKit>('brandKits'),
                idb.readData<UserProfile>('userProfile'),
                idb.readData<string[]>('userCategories'),
                idb.readData<SvgPreset>('userSvgPresets'),
                idb.readData<AgentRuleSet>('agentRuleSets'),
            ]);

            // Try to fetch community brand kits to augment local data (optional enhancement)
            let communityBrandKits: BrandKit[] = [];
            try {
                 // We keep this specific fetch here as 'Core Data' load is unified
                const { data, error } = await supabase.from('brand_kits').select('content').eq('is_public', true);
                if (!error && data) communityBrandKits = data.map((r: any) => r.content);
            } catch (e) {}

            return {
                brandKits: [...(brandKits || []), ...communityBrandKits],
                userProfile: userProfileData?.[0],
                userCategories: userCategoriesData?.[0] || [],
                userSvgPresets: userSvgPresets || [],
                agentRuleSets: agentRuleSets || [],
            };
        } catch (error) {
            console.error("LocalStorageAdapter: Failed to load core data:", error);
            return {};
        }
    }

    async loadPresentations(): Promise<Presentation[]> {
        return await idb.readData<Presentation>('presentations') || [];
    }

    async loadTemplates(): Promise<{ userSlideTemplates: SlideData[], masterTemplates: SlideData[], userDeckTemplates: Presentation[], communitySlideTemplates: SlideData[], communityDeckTemplates: Presentation[] }> {
        const templatesFromDb = await idb.readData<SlideData | Presentation | SourceDocument>('templates') || [];
        const userSlideTemplates: SlideData[] = [];
        const masterTemplates: SlideData[] = [];
        const userDeckTemplates: Presentation[] = [];
        
        // Filter out SourceDocuments
        (templatesFromDb as any[]).filter(t => !t.isSourceDocument && t.type !== 'source_document').forEach(item => {
            if (isDeck(item)) {
                userDeckTemplates.push(item as Presentation);
            } else if (isSlide(item) && item.isMaster) {
                masterTemplates.push(item as SlideData);
            } else if (isSlide(item)) {
                userSlideTemplates.push(item as SlideData);
            }
        });

        return { 
            userSlideTemplates, 
            masterTemplates, 
            userDeckTemplates, 
            communitySlideTemplates: [], 
            communityDeckTemplates: [] 
        };
    }

    async loadUserAssets(): Promise<Asset[]> {
        return await idb.readData<Asset>('userAssets') || [];
    }
    
    async loadCommunityAssets(): Promise<Asset[]> {
        // Local adapter does not handle community assets directly for the main load
        return [];
    }
    
    async loadCommunityBrandKits(): Promise<BrandKit[]> { return []; }

    async clearAllData(): Promise<void> {
        await Promise.all(idb.STORE_NAMES.map(storeName => idb.clearStore(storeName)));
    }
}
