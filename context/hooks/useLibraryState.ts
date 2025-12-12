
import React, { useState, useCallback } from 'react';
import { nanoid } from 'nanoid';
import type { 
    SlideData, Presentation, Asset, BrandKit, SvgPreset, AgentRuleSet, SourceDocument, DuplicateCheckState, UserProfile
} from '../../design-service/types';
import { isDeck, downloadJson, processDataUrl } from '../../design-service/utils';
import * as storageService from '../../services/storageService';
import { extractSlideFromImage } from '../../design-service/gemini/knowledge-service';
import { loadPdfDocument, renderPdfPageToBase64 } from '../../design-service/pdf-utils';
import { loadPptxDocument } from '../../design-service/pptx-utils';
import { generateImage } from '../../design-service/gemini/image-service';
import { findBestTemplateForContent } from '../../design-service/gemini/search-service';
import { adaptSlideContent } from '../../design-service/gemini/layout-service';

interface UseLibraryStateProps {
    addTask: (name: string, onCancel?: () => void) => string;
    updateTask: (id: string, status: 'pending' | 'in-progress' | 'completed' | 'failed', message?: string) => void;
    userProfile: UserProfile;
}

export const useLibraryState = ({ addTask, updateTask, userProfile }: UseLibraryStateProps) => {
    // State
    const [userAssets, setUserAssets] = useState<Asset[]>([]);
    const [communityAssets, setCommunityAssets] = useState<Asset[]>([]);
    const [brandKits, setBrandKits] = useState<BrandKit[]>([]);
    const [communityBrandKits, setCommunityBrandKits] = useState<BrandKit[]>([]);
    const [userSlideTemplates, setUserSlideTemplates] = useState<SlideData[]>([]);
    const [masterTemplates, setMasterTemplates] = useState<SlideData[]>([]);
    const [userDeckTemplates, setUserDeckTemplates] = useState<Presentation[]>([]);
    const [communityDeckTemplates, setCommunityDeckTemplates] = useState<Presentation[]>([]);
    const [communitySlideTemplates, setCommunitySlideTemplates] = useState<SlideData[]>([]);
    const [userCategories, setUserCategories] = useState<string[]>([]);
    const [userSvgPresets, setUserSvgPresets] = useState<SvgPreset[]>([]);
    const [agentRuleSets, setAgentRuleSets] = useState<AgentRuleSet[]>([]);
    const [duplicateCheck, setDuplicateCheck] = useState<DuplicateCheckState | null>(null);
    const [highlightedTemplateId, setHighlightedTemplateId] = useState<string | null>(null);
    const [sourceDocuments, setSourceDocuments] = useState<SourceDocument[]>([]);

    // --- Assets ---
    
    const handleAssetUpload = useCallback(async (files: File[]) => {
        const newAssets: Asset[] = [];
        for (const file of files) {
            const taskId = addTask(`Uploading ${file.name}`);
            updateTask(taskId, 'in-progress');
            try {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                await new Promise<void>(resolve => {
                    reader.onloadend = async () => {
                        const { dataUrl } = await processDataUrl(reader.result as string);
                        const asset: Asset = {
                            id: `asset-${nanoid()}`,
                            url: dataUrl,
                            keywords: [file.name],
                            category: 'Uploads',
                            type: file.type.startsWith('image') ? 'image' : 'video',
                            source: 'user',
                            createdAt: new Date().toISOString(),
                            viewCount: 0
                        };
                        newAssets.push(asset);
                        await storageService.saveAsset(asset);
                        updateTask(taskId, 'completed');
                        resolve();
                    };
                });
            } catch (e) {
                updateTask(taskId, 'failed', 'Upload failed');
            }
        }
        setUserAssets(prev => [...newAssets, ...prev]);
    }, [addTask, updateTask]);

    const handleAddUserAsset = useCallback(async (asset: Asset) => {
        await storageService.saveAsset(asset);
        setUserAssets(prev => [asset, ...prev]);
    }, []);

    const handleGenerateAsset = useCallback(async (prompt: string) => {
        const taskId = addTask('Generating Image');
        updateTask(taskId, 'in-progress');
        try {
            const asset = await generateImage(prompt);
            await storageService.saveAsset(asset);
            setUserAssets(prev => [asset, ...prev]);
            updateTask(taskId, 'completed');
        } catch (e) {
            updateTask(taskId, 'failed', 'Generation failed');
        }
    }, [addTask, updateTask]);

    const handleDeleteAsset = useCallback(async (id: string) => {
        await storageService.deleteAsset(id);
        setUserAssets(prev => prev.filter(a => a.id !== id));
    }, []);

    const handleCopyAssetToLibrary = useCallback(async (asset: Asset) => {
        const newAsset = { ...asset, id: `asset-copy-${nanoid()}`, source: 'user' as const, isPublic: false };
        await storageService.saveAsset(newAsset);
        setUserAssets(prev => [newAsset, ...prev]);
    }, []);
    
    const handleToggleAssetFavorite = useCallback(async (id: string) => {
        setUserAssets(prev => prev.map(a => {
            if (a.id === id) {
                const updated = { ...a, isFavorite: !a.isFavorite };
                storageService.saveAsset(updated);
                return updated;
            }
            return a;
        }));
    }, []);

    const handleIncrementAssetViewCount = useCallback(async (id: string) => {
        // Optimistic update
        const updateList = (list: Asset[]) => list.map(a => {
            if (a.id === id) {
                const updated = { ...a, viewCount: (a.viewCount || 0) + 1 };
                // Only save if it's a user asset to avoid permission errors on public assets
                if (a.source === 'user') storageService.saveAsset(updated);
                return updated;
            }
            return a;
        });
        
        setUserAssets(prev => updateList(prev));
        setCommunityAssets(prev => updateList(prev));
    }, []);

    // --- Brand Kits ---

    const handleSaveBrandKit = useCallback(async (kit: BrandKit) => {
        await storageService.saveBrandKit(kit);
        setBrandKits(prev => {
            const index = prev.findIndex(k => k.id === kit.id);
            if (index >= 0) {
                const newKits = [...prev];
                newKits[index] = kit;
                return newKits;
            }
            return [...prev, kit];
        });
    }, []);

    const handleDeleteBrandKit = useCallback(async (id: string) => {
        await storageService.deleteBrandKit(id);
        setBrandKits(prev => prev.filter(k => k.id !== id));
    }, []);

    // --- Templates (Slides & Decks) ---

    const handleSaveTemplate = useCallback(async (template: SlideData | Presentation) => {
        await storageService.saveTemplate(template);
        if (isDeck(template)) {
            setUserDeckTemplates(prev => {
                const idx = prev.findIndex(t => t.id === template.id);
                if (idx >= 0) { const next = [...prev]; next[idx] = template; return next; }
                return [template, ...prev];
            });
        } else {
            if (template.isMaster) {
                setMasterTemplates(prev => {
                    const idx = prev.findIndex(t => t.id === template.id);
                    if (idx >= 0) { const next = [...prev]; next[idx] = template; return next; }
                    return [template, ...prev];
                });
            } else {
                setUserSlideTemplates(prev => {
                    const idx = prev.findIndex(t => t.id === template.id);
                    if (idx >= 0) { const next = [...prev]; next[idx] = template; return next; }
                    return [template, ...prev];
                });
            }
        }
    }, []);

    const handleUpdateTemplate = useCallback(async (id: string, updates: Partial<SlideData | Presentation>) => {
        // Try to find in all lists
        let found = false;
        let isDeckType = false;
        let isMaster = false;
        
        // Helper to update state and DB
        const updateInList = (list: any[], setList: React.Dispatch<React.SetStateAction<any[]>>) => {
            const idx = list.findIndex(t => t.id === id);
            if (idx >= 0) {
                found = true;
                const newItem = { ...list[idx], ...updates };
                setList(prev => { const next = [...prev]; next[idx] = newItem; return next; });
                storageService.saveTemplate(newItem);
                return true;
            }
            return false;
        };

        if (updateInList(userDeckTemplates, setUserDeckTemplates)) isDeckType = true;
        else if (updateInList(userSlideTemplates, setUserSlideTemplates)) {}
        else if (updateInList(masterTemplates, setMasterTemplates)) isMaster = true;
    }, [userDeckTemplates, userSlideTemplates, masterTemplates]);

    const handleDeleteTemplate = useCallback(async (id: string) => {
        await storageService.deleteTemplate(id);
        setUserSlideTemplates(prev => prev.filter(t => t.id !== id));
        setMasterTemplates(prev => prev.filter(t => t.id !== id));
    }, []);

    const handleDeleteDeckTemplate = useCallback(async (id: string) => {
        await storageService.deleteTemplate(id);
        setUserDeckTemplates(prev => prev.filter(t => t.id !== id));
    }, []);

    const handleToggleTemplateFavorite = useCallback((id: string) => {
        // Logic similar to update but focused on isFavorite toggle
        const toggle = (list: any[], setList: React.Dispatch<React.SetStateAction<any[]>>) => {
            setList(prev => prev.map(t => {
                if (t.id === id) {
                    const updated = { ...t, isFavorite: !t.isFavorite };
                    storageService.saveTemplate(updated);
                    return updated;
                }
                return t;
            }));
        };
        toggle(userSlideTemplates, setUserSlideTemplates);
        toggle(userDeckTemplates, setUserDeckTemplates);
    }, [userSlideTemplates, userDeckTemplates]);

    const handleToggleCommunityFavorite = useCallback((item: SlideData | Presentation) => {
        // Community items are read-only in DB usually, but we can copy to user lib or track locally
        // For now, we'll just toggle in state (session only) or TODO: save to a favorites list
        const toggle = (list: any[], setList: React.Dispatch<React.SetStateAction<any[]>>) => {
             setList(prev => prev.map(t => t.id === item.id ? { ...t, isFavorite: !t.isFavorite } : t));
        };
        toggle(communitySlideTemplates, setCommunitySlideTemplates);
        toggle(communityDeckTemplates, setCommunityDeckTemplates);
    }, [communitySlideTemplates, communityDeckTemplates]);

    const handleCopyCommunityItem = useCallback(async (item: SlideData | Presentation, categories: string[] = []) => {
        const newItem = JSON.parse(JSON.stringify(item));
        newItem.id = `${isDeck(item) ? 'deck' : 'slide'}-copy-${nanoid()}`;
        newItem.source = 'user';
        newItem.isPublic = false;
        if (categories.length > 0) newItem.categories = categories;
        
        await handleSaveTemplate(newItem);
    }, [handleSaveTemplate]);

    const handleCopyItemAsMaster = useCallback(async (item: SlideData, categories: string[] = []) => {
         const newLayout = JSON.parse(JSON.stringify(item));
         newLayout.id = `layout-${nanoid()}`;
         newLayout.isMaster = true;
         newLayout.source = 'user';
         if (categories.length > 0) newLayout.categories = categories;
         // Strip content? Optional.
         
         await handleSaveTemplate(newLayout);
    }, [handleSaveTemplate]);

    const handleAddTemplate = useCallback((template: SlideData) => {
        const newTemplate = { ...template, id: `template-${nanoid()}`, source: 'user' as const };
        handleSaveTemplate(newTemplate);
        return newTemplate;
    }, [handleSaveTemplate]);

    const handleDuplicateSlideTemplate = useCallback((templateId: string) => {
        const original = userSlideTemplates.find(t => t.id === templateId);
        if (original) {
            const copy = { ...original, id: `template-${nanoid()}`, name: `${original.name} (Copy)` };
            handleSaveTemplate(copy);
        }
    }, [userSlideTemplates, handleSaveTemplate]);

    const handleSaveSlideAsTemplate = useCallback((slide: SlideData) => {
         const template = { ...slide, id: `template-${nanoid()}`, source: 'user' as const, isMaster: false };
         handleSaveTemplate(template);
    }, [handleSaveTemplate]);

    const handleSaveAsMaster = useCallback((slide: SlideData) => {
         const layout = { ...slide, id: `layout-${nanoid()}`, isMaster: true, source: 'user' as const };
         handleSaveTemplate(layout);
    }, [handleSaveTemplate]);

    const handleSaveSlideAsMaster = useCallback((slide: SlideData, name: string, categories: string[]) => {
         const layout = { ...slide, id: `layout-${nanoid()}`, name, categories, isMaster: true, source: 'user' as const };
         handleSaveTemplate(layout);
    }, [handleSaveTemplate]);

    // --- Categories ---

    const handleCreateCategory = useCallback((name: string) => {
        if (!userCategories.includes(name)) {
            const newCats = [...userCategories, name];
            setUserCategories(newCats);
            // Save categories to a simple store (e.g. in user profile or separate doc)
            // Simplified: Assume profile update or separate call
        }
    }, [userCategories]);

    const handleDeleteCategory = useCallback((name: string) => {
        setUserCategories(prev => prev.filter(c => c !== name));
    }, []);

    const handleRenameCategory = useCallback((oldName: string, newName: string) => {
         setUserCategories(prev => prev.map(c => c === oldName ? newName : c));
         // Also update all items with this category?
    }, []);

    const handleUpdateItemCategories = useCallback((itemId: string, categories: string[]) => {
        handleUpdateTemplate(itemId, { categories });
    }, [handleUpdateTemplate]);

    const handleConfirmAddMasterToKit = useCallback((kitId: string, templateId: string) => {
        setBrandKits(prev => prev.map(k => {
            if (k.id === kitId && !k.masterLayouts.includes(templateId)) {
                const updated = { ...k, masterLayouts: [...k.masterLayouts, templateId] };
                storageService.saveBrandKit(updated);
                return updated;
            }
            return k;
        }));
    }, []);

    // --- Import/Export ---

    const handleImportTemplates = useCallback(async (files: File[]) => {
         for (const file of files) {
             try {
                 const text = await file.text();
                 const json = JSON.parse(text);
                 const templates = Array.isArray(json) ? json : [json];
                 for (const t of templates) {
                     // Basic validation
                     if (t.components && t.palette) {
                         // Reset ID to avoid collisions
                         t.id = `imported-${nanoid()}`;
                         t.source = 'user';
                         await handleSaveTemplate(t);
                     }
                 }
             } catch (e) {
                 console.error("Failed to import templates", e);
             }
         }
    }, [handleSaveTemplate]);

    const handleImportLayouts = useCallback((files: File[]) => {
        // Logic same as templates but mark isMaster = true
         files.forEach(async file => {
             try {
                 const text = await file.text();
                 const json = JSON.parse(text);
                 const layouts = Array.isArray(json) ? json : [json];
                 for (const l of layouts) {
                     l.id = `imported-layout-${nanoid()}`;
                     l.isMaster = true;
                     l.source = 'user';
                     await handleSaveTemplate(l);
                 }
             } catch(e) {}
         });
    }, [handleSaveTemplate]);

    const handleImportTheme = useCallback((files: File[]) => {
         files.forEach(async file => {
             try {
                 const text = await file.text();
                 const json = JSON.parse(text);
                 if (json.colors && json.typography) {
                     json.id = `imported-kit-${nanoid()}`;
                     await handleSaveBrandKit(json);
                 }
             } catch(e) {}
         });
    }, [handleSaveBrandKit]);

    const handleExportStarterPack = useCallback(() => {
        const pack = {
            templates: [...userSlideTemplates, ...userDeckTemplates, ...masterTemplates],
            brandKits: brandKits,
            assets: userAssets,
            userProfile: userProfile
        };
        downloadJson(pack, 'creatos-opal-backup.json');
    }, [userSlideTemplates, userDeckTemplates, masterTemplates, brandKits, userAssets, userProfile]);

    const handleImportStarterPack = useCallback(async (files: File[]) => {
        if (files.length === 0) return;
        try {
            const text = await files[0].text();
            const json = JSON.parse(text);
            
            if (json.templates) {
                for (const t of json.templates) await handleSaveTemplate(t);
            }
            if (json.brandKits) {
                for (const k of json.brandKits) await handleSaveBrandKit(k);
            }
            if (json.assets) {
                for (const a of json.assets) await storageService.saveAsset(a);
                setUserAssets(prev => [...json.assets, ...prev]);
            }
            alert('Backup imported successfully!');
        } catch (e) {
            console.error("Import failed", e);
            alert("Failed to import backup file.");
        }
    }, [handleSaveTemplate, handleSaveBrandKit]);

    // --- SVG Presets ---

    const handleSaveSvgPreset = useCallback((name: string, svgCode: string, preserveFills: boolean) => {
        const newPreset: SvgPreset = { id: `preset-${nanoid()}`, name, svgCode, preserveFills };
        setUserSvgPresets(prev => [...prev, newPreset]);
        // Persist logic needed
    }, []);

    const handleDeleteSvgPreset = useCallback((id: string) => {
        setUserSvgPresets(prev => prev.filter(p => p.id !== id));
    }, []);

    const handleExportSvgPresets = useCallback(() => {
        downloadJson(userSvgPresets, 'svg-presets.json');
    }, [userSvgPresets]);

    const handleImportSvgPresets = useCallback(async (files: File[]) => {
        if (files.length === 0) return;
        try {
            const text = await files[0].text();
            const json = JSON.parse(text);
            if (Array.isArray(json)) {
                setUserSvgPresets(prev => [...prev, ...json]);
            }
        } catch (e) {}
    }, []);

    // --- Agent Rules ---

    const handleSaveAgentRuleSet = useCallback((rule: AgentRuleSet) => {
         setAgentRuleSets(prev => {
             const idx = prev.findIndex(r => r.id === rule.id);
             if (idx >= 0) { const next = [...prev]; next[idx] = rule; return next; }
             return [...prev, rule];
         });
    }, []);

    const handleDeleteAgentRuleSet = useCallback((id: string) => {
         setAgentRuleSets(prev => prev.filter(r => r.id !== id));
    }, []);

    // --- Source Documents ---
    
    const handleIngestDocument = useCallback(async (file: File) => {
        const taskId = addTask(`Ingesting ${file.name}`, () => {}); // No cancel for now
        updateTask(taskId, 'in-progress', 'Analyzing document...');
        
        // Helper to perform the full template adaptation pipeline
        const adaptContentToTemplate = async (topic: string, details: string[]): Promise<SlideData | null> => {
             // 1. Find Best Template
             // STRICTLY EXCLUDE MASTERS
             const allTemplates = [
                ...userSlideTemplates, ...communitySlideTemplates
            ].map(t => ({ id: t.id!, name: t.name, categories: t.categories }));
            
            // If no user/community templates exist, we can't adapt. Return null to trigger fallback (or failure).
            if (allTemplates.length === 0) return null;

            const { templateIds } = await findBestTemplateForContent(
                { topic, details },
                allTemplates
            );
            
            let selectedTemplate: SlideData | undefined;
            if (templateIds && templateIds.length > 0) {
                 selectedTemplate = [...userSlideTemplates, ...communitySlideTemplates].find(t => t.id === templateIds[0]);
            } else {
                 // Fallback: Pick first available user/community template
                 selectedTemplate = userSlideTemplates[0] || communitySlideTemplates[0];
            }

            if (selectedTemplate) {
                 const contentPrompt = `Topic: "${topic}"\nExtracted Content:\n${details.join('\n')}`;
                 const slide = await adaptSlideContent(selectedTemplate, contentPrompt);
                 slide.sourceTemplateId = selectedTemplate.id;
                 return slide;
            }
            
            return null;
        }
        
        try {
            let extractedSlides: SlideData[] = [];
            const docId = `doc-${nanoid()}`;

            if (file.type === 'application/pdf') {
                const pdf = await loadPdfDocument(file);
                const numPages = pdf.numPages;
                
                // Process page by page
                for (let i = 0; i < numPages; i++) {
                    updateTask(taskId, 'in-progress', `Processing page ${i + 1} of ${numPages}...`);
                    const base64 = await renderPdfPageToBase64(pdf, i);
                    
                    try {
                        // Step 1: Deconstruct (Raw)
                        const rawSlide = await extractSlideFromImage({ base64, mimeType: 'image/jpeg' }, `Page ${i+1}`);
                        
                        // Step 2: Try to map to a template for consistent design (The "Universal Flow")
                        // Extract basic text to feed the template matcher
                        const textContent = rawSlide.components
                            .filter(c => c.type === 'textbox')
                            .map(c => (c as any).paragraph || (c as any).header)
                            .join('\n');
                        const lines = textContent.split('\n').filter(l => l.trim().length > 0);
                        
                        if (lines.length > 0) {
                            const topic = rawSlide.name || lines[0] || `Page ${i+1}`;
                            const details = lines.length > 1 ? lines.slice(1) : [lines[0]];
                            
                            const adaptedSlide = await adaptContentToTemplate(topic, details);
                            
                            if (adaptedSlide) {
                                adaptedSlide.name = `Page ${i + 1}`;
                                adaptedSlide.categories = ['Imported PDF'];
                                adaptedSlide.id = rawSlide.id; // Keep consistent ID
                                extractedSlides.push(adaptedSlide);
                            } else {
                                extractedSlides.push(rawSlide); // Fallback to raw deconstruction
                            }
                        } else {
                             extractedSlides.push(rawSlide);
                        }
                    } catch (err) {
                        console.warn(`Failed to extract slide from page ${i + 1}`, err);
                    }
                }
            } else if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                await new Promise<void>((resolve, reject) => {
                    reader.onloadend = async () => {
                         try {
                             const { dataUrl } = await processDataUrl(reader.result as string);
                             const base64 = dataUrl.split(',')[1];
                             
                             // Deconstruct
                             const rawSlide = await extractSlideFromImage({ base64, mimeType: file.type }, file.name);
                             
                             // Try to map to template
                             const textContent = rawSlide.components
                                .filter(c => c.type === 'textbox')
                                .map(c => (c as any).paragraph || (c as any).header)
                                .join('\n');
                             const lines = textContent.split('\n').filter(l => l.trim().length > 0);
                             
                             if (lines.length > 0) {
                                 const topic = rawSlide.name || file.name;
                                 const adaptedSlide = await adaptContentToTemplate(topic, lines);
                                 if (adaptedSlide) {
                                     adaptedSlide.id = rawSlide.id;
                                     adaptedSlide.name = file.name;
                                     extractedSlides.push(adaptedSlide);
                                 } else {
                                     extractedSlides.push(rawSlide);
                                 }
                             } else {
                                 extractedSlides.push(rawSlide);
                             }
                             
                             resolve();
                         } catch(e) { reject(e); }
                    };
                });
            } else if (file.name.endsWith('.pptx') || file.type === 'application/vnd.openxmlformats-officedocument.presentationml.presentation') {
                // PPTX Handling via Text Extraction AND Template Matching
                updateTask(taskId, 'in-progress', 'Parsing PowerPoint text...');
                const pptx = await loadPptxDocument(file);

                for (let i = 0; i < pptx.slideCount; i++) {
                    updateTask(taskId, 'in-progress', `Reconstructing slide ${i + 1} of ${pptx.slideCount}...`);
                    try {
                        const textContent = await pptx.getSlideText(i);
                        if (!textContent.trim()) continue;
                        
                        // Parse simple text structure for matching
                        const lines = textContent.split('\n').filter(l => l.trim().length > 0);
                        const topic = lines[0] || `Slide ${i + 1}`;
                        const details = lines.slice(1);
                        
                        const adaptedSlide = await adaptContentToTemplate(topic, details);
                        
                        if (adaptedSlide) {
                            adaptedSlide.name = `Slide ${i + 1}`;
                            adaptedSlide.categories = ['Imported PPTX'];
                            adaptedSlide.id = `pptx-slide-${nanoid()}`;
                            extractedSlides.push(adaptedSlide);
                        } 
                    } catch (err) {
                         console.warn(`Failed to reconstruct slide ${i + 1}`, err);
                    }
                }
            } else {
                 throw new Error("Unsupported file type. Please upload PDF, Image, or PPTX.");
            }

            if (extractedSlides.length > 0) {
                const newDoc: SourceDocument = {
                    id: docId,
                    name: file.name,
                    type: file.type.includes('pdf') ? 'pdf' : (file.name.endsWith('pptx') ? 'ppt' : 'image'),
                    originalAssetId: 'pending', 
                    extractedSlides,
                    createdAt: new Date().toISOString(),
                    status: 'ready',
                    totalPages: extractedSlides.length,
                    processedPages: extractedSlides.length
                };
                
                await storageService.saveSourceDocument(newDoc);
                setSourceDocuments(prev => [newDoc, ...prev]);
                updateTask(taskId, 'completed', `Successfully processed ${extractedSlides.length} slides.`);
            } else {
                updateTask(taskId, 'failed', 'No slides could be extracted.');
            }

        } catch (e: any) {
            console.error("Ingestion failed:", e);
            updateTask(taskId, 'failed', e.message || 'Ingestion failed');
        }
    }, [addTask, updateTask, userSlideTemplates, masterTemplates, communitySlideTemplates]);

    const handleDeleteSourceDocument = useCallback(async (id: string) => {
         await storageService.deleteSourceDocument(id);
         setSourceDocuments(prev => prev.filter(d => d.id !== id));
    }, []);
    
    const handleUpdateSourceDocument = useCallback(async (id: string, updates: Partial<SourceDocument>) => {
        setSourceDocuments(prev => prev.map(doc => {
            if (doc.id === id) {
                const updatedDoc = { ...doc, ...updates };
                storageService.saveSourceDocument(updatedDoc);
                return updatedDoc;
            }
            return doc;
        }));
    }, []);


    return {
        userAssets, setUserAssets,
        communityAssets, setCommunityAssets,
        brandKits, setBrandKits,
        communityBrandKits, setCommunityBrandKits,
        userSlideTemplates, setUserSlideTemplates,
        masterTemplates, setMasterTemplates,
        userDeckTemplates, setUserDeckTemplates,
        communityDeckTemplates, setCommunityDeckTemplates,
        communitySlideTemplates, setCommunitySlideTemplates,
        userCategories, setUserCategories,
        userSvgPresets, setUserSvgPresets,
        agentRuleSets, setAgentRuleSets,
        duplicateCheck, setDuplicateCheck,
        highlightedTemplateId, setHighlightedTemplateId,
        sourceDocuments, setSourceDocuments,

        // Handlers
        handleAssetUpload, handleAddUserAsset, handleGenerateAsset, handleCopyAssetToLibrary, 
        handleDeleteAsset, handleToggleAssetFavorite, handleIncrementAssetViewCount,
        handleSaveBrandKit, handleDeleteBrandKit, 
        handleToggleTemplateFavorite, handleToggleCommunityFavorite, handleUpdateTemplate, 
        handleDeleteTemplate, handleDeleteDeckTemplate, handleCopyCommunityItem, handleCopyItemAsMaster, 
        handleAddTemplate, handleDuplicateSlideTemplate, handleSaveTemplate, handleSaveAsMaster, 
        handleSaveSlideAsTemplate, handleSaveSlideAsMaster,
        handleCreateCategory, handleDeleteCategory, handleRenameCategory, handleUpdateItemCategories,
        handleConfirmAddMasterToKit, 
        handleImportTemplates, handleImportLayouts, handleImportTheme,
        handleSaveSvgPreset, handleDeleteSvgPreset, handleExportSvgPresets, handleImportSvgPresets,
        handleSaveAgentRuleSet, handleDeleteAgentRuleSet,
        handleExportStarterPack, handleImportStarterPack,
        
        handleIngestDocument, handleDeleteSourceDocument, handleUpdateSourceDocument,
        
        // Stubs for missing props
        templates: [], // Legacy compat
        allAssets: [...userAssets, ...communityAssets],
        processAndCatalogTemplates: async () => {},
        handleGenerateTemplateVariations: async () => {},
        handleGeneratePreviewTemplate: async () => ({} as any),
        handleSaveTemplateToLibrary: () => {},
        handleExportTemplatesForSupabase: () => {},
        handleUploadDatabaseBackup: async () => {},
        handleRefreshTemplateMetadata: async () => {},
        syncCommunityTemplates: async () => {}
    };
};
