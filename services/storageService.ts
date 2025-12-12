
import type { StorageAdapter } from './storage-adapter';
import type { AppState, Presentation, SlideData, Asset, BrandKit, UserProfile, SourceDocument } from '../design-service/types';
import { LocalStorageAdapter } from './local-storage-adapter';
import { SupabaseStorageAdapter } from './supabase-storage-adapter';
import { CompositeStorageAdapter } from './composite-storage-adapter';
import { supabase } from './supabaseClient';

let storageAdapter: StorageAdapter | null = null;
let currentUserId: string | null = null;

// Initialize with Composite (Local + Read-Only Remote) by default
const getAdapter = async (): Promise<StorageAdapter> => {
    if (!storageAdapter) {
        storageAdapter = new CompositeStorageAdapter();
    }
    return storageAdapter;
}

export const setStorageAdapter = (adapter: StorageAdapter) => {
    storageAdapter = adapter;
    // Track user ID if it's a Supabase adapter to allow re-instantiation for sync
    if (adapter instanceof SupabaseStorageAdapter) {
        // We can't easily access the private userId property, so we rely on the session
        supabase.auth.getSession().then(({ data }) => {
            if (data.session) currentUserId = data.session.user.id;
        });
    }
    console.log("Storage adapter switched:", adapter.constructor.name);
};

export const getStorageAdapter = () => storageAdapter;

// --- EXPLICIT ADAPTER ACCESS FOR SYNC ---
export const getLocalStorageAdapter = () => new LocalStorageAdapter();

export const getRemoteStorageAdapter = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) throw new Error("Cannot get remote adapter: No active session");
    return new SupabaseStorageAdapter(data.session.user.id);
};

// Reads
export const loadCoreData = async () => (await getAdapter()).loadCoreData();
export const loadPresentations = async () => (await getAdapter()).loadPresentations();
export const loadTemplates = async () => (await getAdapter()).loadTemplates();
export const loadUserAssets = async () => (await getAdapter()).loadUserAssets();
export const loadCommunityAssets = async () => (await getAdapter()).loadCommunityAssets();
export const loadCommunityBrandKits = async () => (await getAdapter()).loadCommunityBrandKits();
export const loadSourceDocuments = async () => (await getAdapter()).loadSourceDocuments();

// Granular Writes
export const savePresentation = async (p: Presentation) => (await getAdapter()).savePresentation(p);
export const deletePresentation = async (id: string) => (await getAdapter()).deletePresentation(id);

export const saveTemplate = async (t: SlideData | Presentation) => (await getAdapter()).saveTemplate(t);
export const deleteTemplate = async (id: string) => (await getAdapter()).deleteTemplate(id);

export const saveAsset = async (a: Asset) => (await getAdapter()).saveAsset(a);
export const deleteAsset = async (id: string) => (await getAdapter()).deleteAsset(id);

export const saveBrandKit = async (k: BrandKit) => (await getAdapter()).saveBrandKit(k);
export const deleteBrandKit = async (id: string) => (await getAdapter()).deleteBrandKit(id);

export const saveProfile = async (p: UserProfile) => (await getAdapter()).saveProfile(p);

export const saveSourceDocument = async (doc: SourceDocument) => (await getAdapter()).saveSourceDocument(doc);
export const deleteSourceDocument = async (id: string) => (await getAdapter()).deleteSourceDocument(id);

// Legacy Compatibility wrapper
export const saveState = async (state: AppState) => {
    for (const p of state.presentations) {
        await (await getAdapter()).savePresentation(p); 
    }
    if (state.userProfile) {
        await (await getAdapter()).saveProfile(state.userProfile);
    }
};

export const clearAllData = async () => (await getAdapter()).clearAllData();
