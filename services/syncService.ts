
import { getLocalStorageAdapter, getRemoteStorageAdapter } from './storageService';
import type { StorageAdapter } from './storage-adapter';
import type { Presentation, SlideData, Asset, BrandKit, UserProfile, SourceDocument } from '../design-service/types';
import { isDeck } from '../design-service/utils';

type SyncDirection = 'pull' | 'push';

interface SyncStats {
    presentations: number;
    templates: number;
    assets: number;
    brandKits: number;
    sourceDocs: number;
    profile: boolean;
}

/**
 * PULL: Cloud -> Local (Overwrites Local)
 * PUSH: Local -> Cloud (Overwrites Cloud)
 */
export const performBatchSync = async (direction: SyncDirection): Promise<SyncStats> => {
    let source: StorageAdapter;
    let target: StorageAdapter;

    // Initialize adapters
    if (direction === 'pull') {
        source = await getRemoteStorageAdapter();
        target = getLocalStorageAdapter();
        // Clear local before pulling to ensure exact replica
        await target.clearAllData();
    } else {
        source = getLocalStorageAdapter();
        target = await getRemoteStorageAdapter();
    }

    const stats: SyncStats = {
        presentations: 0,
        templates: 0,
        assets: 0,
        brandKits: 0,
        sourceDocs: 0,
        profile: false
    };

    // 1. Profile
    const coreData = await source.loadCoreData();
    if (coreData.userProfile) {
        await target.saveProfile(coreData.userProfile);
        stats.profile = true;
    }

    // 2. Brand Kits (User only)
    if (coreData.brandKits) {
        // Filter out default/community kits if needed, but saveBrandKit usually handles upsert
        for (const kit of coreData.brandKits) {
            await target.saveBrandKit(kit);
            stats.brandKits++;
        }
    }

    // 3. Presentations
    const presentations = await source.loadPresentations();
    for (const p of presentations) {
        await target.savePresentation(p);
        stats.presentations++;
    }

    // 4. Templates (Slides & Decks)
    // Note: loadTemplates returns separate arrays, but saveTemplate handles both
    const templates = await source.loadTemplates();
    
    const allTemplates = [
        ...templates.userSlideTemplates,
        ...templates.userDeckTemplates,
        ...templates.masterTemplates
    ];

    for (const t of allTemplates) {
        await target.saveTemplate(t);
        stats.templates++;
    }

    // 5. Assets
    const assets = await source.loadUserAssets();
    for (const a of assets) {
        await target.saveAsset(a);
        stats.assets++;
    }
    
    // 6. Source Documents
    const docs = await source.loadSourceDocuments();
    for (const d of docs) {
        await target.saveSourceDocument(d);
        stats.sourceDocs++;
    }

    return stats;
};
