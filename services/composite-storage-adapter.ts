
import type { StorageAdapter } from './storage-adapter';
import { LocalStorageAdapter } from './local-storage-adapter';
import { RemoteStorageAdapter } from './remote-storage-adapter';
import type { Presentation, SlideData, Asset, BrandKit, AppState, UserProfile, SourceDocument } from '../design-service/types';

export class CompositeStorageAdapter implements StorageAdapter {
    private local: LocalStorageAdapter;
    private remote: RemoteStorageAdapter;

    constructor() {
        this.local = new LocalStorageAdapter();
        this.remote = new RemoteStorageAdapter();
    }

    // Writes delegated to local
    async savePresentation(p: Presentation) { return this.local.savePresentation(p); }
    async deletePresentation(id: string) { return this.local.deletePresentation(id); }
    async saveTemplate(t: SlideData | Presentation) { return this.local.saveTemplate(t); }
    async deleteTemplate(id: string) { return this.local.deleteTemplate(id); }
    async saveAsset(a: Asset) { return this.local.saveAsset(a); }
    async deleteAsset(id: string) { return this.local.deleteAsset(id); }
    async saveBrandKit(k: BrandKit) { return this.local.saveBrandKit(k); }
    async deleteBrandKit(id: string) { return this.local.deleteBrandKit(id); }
    async saveProfile(p: UserProfile) { return this.local.saveProfile(p); }
    
    // Source Documents
    async loadSourceDocuments() { return this.local.loadSourceDocuments(); }
    async saveSourceDocument(doc: SourceDocument) { return this.local.saveSourceDocument(doc); }
    async deleteSourceDocument(id: string) { return this.local.deleteSourceDocument(id); }

    async loadCoreData(): Promise<Partial<AppState>> {
        return this.local.loadCoreData();
    }

    async loadPresentations(): Promise<Presentation[]> {
        return this.local.loadPresentations();
    }

    async loadTemplates() {
        const [localTemplates, remoteTemplates] = await Promise.all([
            this.local.loadTemplates(),
            this.remote.loadTemplates()
        ]);

        return {
            userSlideTemplates: localTemplates.userSlideTemplates,
            masterTemplates: localTemplates.masterTemplates,
            userDeckTemplates: localTemplates.userDeckTemplates,
            communitySlideTemplates: [...localTemplates.communitySlideTemplates, ...remoteTemplates.communitySlideTemplates],
            communityDeckTemplates: [...localTemplates.communityDeckTemplates, ...remoteTemplates.communityDeckTemplates]
        };
    }

    async loadUserAssets(): Promise<Asset[]> {
        return this.local.loadUserAssets();
    }
    
    async loadCommunityAssets(): Promise<Asset[]> {
        return this.remote.loadCommunityAssets();
    }
    
    async loadCommunityBrandKits(): Promise<BrandKit[]> {
        return this.remote.loadCommunityBrandKits();
    }

    async clearAllData(): Promise<void> {
        await this.local.clearAllData();
    }
}
