
import type { StorageAdapter } from './storage-adapter';
import { supabase } from './supabaseClient';
import type { AppState, Presentation, SlideData, Asset, BrandKit, UserProfile, SourceDocument } from '../design-service/types';
import { isDeck, isSlide } from '../design-service/utils';
import { MASTER_LAYOUTS } from '../design-service';

export class SupabaseStorageAdapter implements StorageAdapter {
    private userId: string;
    constructor(userId: string) { this.userId = userId; }

    // Helper to resolve URL
    private resolveAssetUrl(pathOrUrl: string): string {
        if (!pathOrUrl) return '';
        if (pathOrUrl.startsWith('http') || pathOrUrl.startsWith('data:')) {
            return pathOrUrl;
        }
        // Assume it's a storage path, convert to public URL
        const { data } = supabase.storage.from('assets').getPublicUrl(pathOrUrl);
        return data.publicUrl;
    }

    // --- Granular Saves ---

    async savePresentation(presentation: Presentation): Promise<void> {
        try {
            const { error } = await supabase.from('presentations').upsert({
                id: presentation.id,
                user_id: this.userId,
                name: presentation.name,
                content: presentation,
                last_modified: new Date().toISOString(), // Update timestamp
                is_favorite: presentation.isFavorite || false,
                tags: presentation.tags || []
            });
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to save presentation", e.message || e);
            throw e;
        }
    }

    async deletePresentation(id: string): Promise<void> {
        try {
            const { error } = await supabase.from('presentations').delete().eq('id', id);
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to delete presentation", e.message || e);
            throw e;
        }
    }

    async saveTemplate(template: SlideData | Presentation): Promise<void> {
        try {
            const isDeckTemplate = isDeck(template);
            const isMaster = !isDeckTemplate && (template as SlideData).isMaster;
            const type = isDeckTemplate ? 'deck' : isMaster ? 'master' : 'slide';
            
            const { error } = await supabase.from('templates').upsert({
                id: template.id,
                owner_id: this.userId,
                name: template.name,
                type: type,
                categories: template.categories || [],
                content: template,
                is_public: (template as any).isPublic || false, // Handle public flag if set by admin
                updated_at: new Date().toISOString()
            });
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to save template", e.message || e);
            throw e;
        }
    }

    async deleteTemplate(id: string): Promise<void> {
        try {
            const { error } = await supabase.from('templates').delete().eq('id', id);
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to delete template", e.message || e);
            throw e;
        }
    }

    async saveAsset(asset: Asset): Promise<void> {
        try {
            // Ensure content is a plain object
            const contentJson = JSON.parse(JSON.stringify(asset));

            const fullPayload = {
                id: asset.id,
                user_id: this.userId,
                url: asset.url,
                content: contentJson, // Pass as object, Supabase client handles stringification for JSONB
                is_public: asset.isPublic || false,
                category: asset.category || 'Uploads',
                keywords: Array.isArray(asset.keywords) ? asset.keywords : [],
                type: asset.type || 'image',
                source: asset.source || 'user',
                view_count: asset.viewCount || 0
            };

            const { error } = await supabase.from('assets').upsert(fullPayload);
            
            if (error) {
                console.error("Supabase upsert error details:", error);
                throw error;
            }
        } catch (e: any) {
            console.error("Supabase: Failed to save asset metadata. Message:", e.message || e);
        }
    }

    async deleteAsset(id: string): Promise<void> {
        try {
            // Note: This only deletes the DB record. File cleanup in bucket would require extra logic/Edge Function
            const { error } = await supabase.from('assets').delete().eq('id', id);
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to delete asset", e.message || e);
            throw e;
        }
    }

    async saveBrandKit(kit: BrandKit): Promise<void> {
        try {
            if (kit.id === 'default') return; // Don't save the static default
            
            const payload = {
                id: kit.id,
                owner_id: this.userId,
                name: kit.name,
                content: kit,
                is_public: false,
                updated_at: new Date().toISOString()
            };

            const { error } = await supabase.from('brand_kits').upsert(payload);
            
            if (error) {
                 console.error("Supabase upsert Brand Kit Error:", error.message, error.details);
                 throw error;
            }
        } catch (e: any) {
            console.error("Supabase: Failed to save brand kit", e.message || e);
            throw e;
        }
    }

    async deleteBrandKit(id: string): Promise<void> {
        try {
            const { error } = await supabase.from('brand_kits').delete().eq('id', id);
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to delete brand kit", e.message || e);
            throw e;
        }
    }

    async saveProfile(profile: UserProfile): Promise<void> {
        try {
            const { error } = await supabase.from('profiles').upsert({
                id: this.userId,
                full_name: profile.name,
                avatar_url: profile.avatarUrl,
                plan: profile.plan,
                credits: profile.aiCredits,
                updated_at: new Date().toISOString()
            });
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to save profile", e.message || e);
            throw e;
        }
    }

    // --- Source Documents ---
    async saveSourceDocument(doc: SourceDocument): Promise<void> {
         try {
            // Store as a 'deck' type (valid in DB constraint) but mark with isSourceDocument flag
            // This bypasses strict enum constraints on 'type' column
            const contentToSave = { ...doc, isSourceDocument: true };

            const { error } = await supabase.from('templates').upsert({
                id: doc.id,
                owner_id: this.userId,
                name: doc.name,
                type: 'deck', 
                categories: ['Imported Source Document'],
                content: contentToSave,
                is_public: false,
                updated_at: new Date().toISOString()
            });
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to save source document", e.message || e);
            throw e;
        }
    }
    
    async deleteSourceDocument(id: string): Promise<void> {
        try {
            const { error } = await supabase.from('templates').delete().eq('id', id);
            if (error) throw error;
        } catch (e: any) {
            console.error("Supabase: Failed to delete source document", e.message || e);
            throw e;
        }
    }
    
    async loadSourceDocuments(): Promise<SourceDocument[]> {
         try {
            const { data, error } = await supabase
                .from('templates')
                .select('content')
                .eq('owner_id', this.userId)
                .eq('type', 'deck'); // Fetch decks, then filter
            
            if (error) throw error;
            
            // Filter results for our special marker flag
            return data 
                ? data
                    .map((row: any) => row.content)
                    .filter((content: any) => content && content.isSourceDocument) as SourceDocument[] 
                : [];
         } catch(e) {
             console.error("Failed to load source documents", e);
             return [];
         }
    }

    // --- Load Operations ---

    async loadPresentations(): Promise<Presentation[]> {
        try {
            const { data, error } = await supabase
                .from('presentations')
                .select('content')
                .eq('user_id', this.userId)
                .order('last_modified', { ascending: false });

            if (error) throw error;
            return data ? data.map((row: any) => row.content as Presentation) : [];
        } catch (error) {
            console.error("Error loading presentations:", error);
            return [];
        }
    }
    
    async loadTemplates() { 
        const userSlideTemplates: SlideData[] = [];
        const userDeckTemplates: Presentation[] = [];
        const communitySlideTemplates: SlideData[] = [];
        const communityDeckTemplates: Presentation[] = [];
        const masterTemplates: SlideData[] = [];

        try {
            // Load user templates
            const { data: userData, error: userError } = await supabase
                .from('templates')
                .select('content, type')
                .eq('owner_id', this.userId);
            
            if (userData) {
                userData.forEach((row: any) => {
                    const item = row.content;
                    
                    // SKIP Source Documents in normal template load
                    if (item.isSourceDocument) return;

                    if (row.type === 'deck') userDeckTemplates.push(item);
                    else if (row.type === 'master') masterTemplates.push(item);
                    else if (row.type === 'slide') userSlideTemplates.push(item);
                });
            }

            // Load community templates
            const { data: commData } = await supabase
                .from('templates')
                .select('content, type')
                .eq('is_public', true);

            if (commData) {
                commData.forEach((row: any) => {
                    const item = row.content;
                    item.source = 'external';
                    if (row.type === 'deck') communityDeckTemplates.push(item);
                    else if (row.type === 'slide') communitySlideTemplates.push(item);
                });
            }

            // Load built-in master templates (if any in DB)
            const { data: masterData } = await supabase
                .from('templates')
                .select('content')
                .eq('type', 'master');

            if (masterData) {
                masterData.forEach((row: any) => {
                    masterTemplates.push(row.content);
                });
            }
        } catch (e) {
            console.error("Error loading templates:", e);
        }

        return { 
            userSlideTemplates, 
            masterTemplates, 
            userDeckTemplates, 
            communitySlideTemplates, 
            communityDeckTemplates 
        }; 
    }

    async loadUserAssets(): Promise<Asset[]> { 
        try {
            const { data, error } = await supabase
                .from('assets')
                .select('*')
                .eq('user_id', this.userId);
                
            if (error) throw error;
            
            if (!data) return [];

            return data.map((row: any) => {
                const finalUrl = this.resolveAssetUrl(row.url);
                
                // Handle potential double-encoding of JSONB
                let contentObj = row.content;
                if (typeof contentObj === 'string') {
                    try {
                        contentObj = JSON.parse(contentObj);
                    } catch (e) {
                        contentObj = null;
                    }
                }

                if (contentObj && typeof contentObj === 'object') {
                    const asset = contentObj as Asset;
                    asset.url = finalUrl; // Ensure URL is resolved to signed/public URL
                    return asset;
                }
                
                // Fallback reconstruction
                return {
                    id: row.id,
                    url: finalUrl,
                    keywords: row.keywords || [],
                    category: row.category || 'Uploads',
                    type: row.type || 'image',
                    source: row.source || 'user',
                    createdAt: row.created_at || new Date().toISOString(),
                    viewCount: 0,
                    isPublic: row.is_public || false
                } as Asset;
            });
        } catch (error) {
            console.error("Error loading user assets:", error);
            return [];
        }
    }

    async loadCommunityAssets(): Promise<Asset[]> {
        try {
             const { data, error } = await supabase
                .from('assets')
                .select('*')
                .or('is_public.eq.true,source.eq.community');

            if (error) throw error;
            
            if (!data) return [];
            
            return data.map((row: any) => {
                const finalUrl = this.resolveAssetUrl(row.url);
                
                let contentObj = row.content;
                if (typeof contentObj === 'string') {
                    try { contentObj = JSON.parse(contentObj); } catch (e) {}
                }

                if (contentObj && typeof contentObj === 'object') {
                    const asset = contentObj as Asset;
                    asset.url = finalUrl;
                    return asset;
                }
                
                // Fallback
                if (row.url) {
                     return {
                        id: row.id,
                        url: finalUrl,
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
            }).filter((a): a is Asset => a !== null); 
        } catch (error) {
            console.warn("Failed to load community assets (might be empty or permission issue):", error);
            return [];
        }
    }
    
    async loadCommunityBrandKits(): Promise<BrandKit[]> {
        try {
            const { data, error } = await supabase
                .from('brand_kits')
                .select('content')
                .eq('is_public', true); // Explicitly check is_public column
                
            if (error) throw error;
            return data ? data.map((row: any) => row.content as BrandKit) : [];
        } catch (error) {
            return [];
        }
    }

    async loadCoreData(): Promise<Partial<Omit<AppState, 'presentations' | 'userSlideTemplates' | 'masterTemplates' | 'userDeckTemplates' | 'userAssets'>>> { 
        try {
            let profile: UserProfile | undefined;
            const { data: profileData } = await supabase.from('profiles').select('*').eq('id', this.userId).maybeSingle();
            
            if (profileData) {
                const row = profileData as any;
                profile = {
                    name: row.full_name || 'User',
                    avatarUrl: row.avatar_url || '',
                    plan: (row.plan as UserProfile['plan']) || 'free',
                    aiCredits: row.credits || 10,
                    theme: 'dark', 
                    jobRole: 'Designer', 
                    communityScope: 'public', 
                    showThirdPartyTemplates: true,
                    // Check both boolean and text role for admin status
                    isAdmin: row.is_admin || row.role === 'admin' || false,
                };
            }

            const { data: kitData } = await supabase
                .from('brand_kits')
                .select('content')
                .eq('owner_id', this.userId);
                
            const brandKits = kitData ? kitData.map((r: any) => r.content as BrandKit) : [];

            return { 
                userProfile: profile,
                brandKits
            }; 
        } catch (e) {
            console.error("Error loading core data:", e);
            return {};
        }
    } 

    async clearAllData(): Promise<void> {
        console.warn("SupabaseStorageAdapter: Clear Data requested. Remote data was NOT wiped for safety.");
    }
}
