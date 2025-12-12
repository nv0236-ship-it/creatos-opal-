
import React, { useState, useMemo, useRef } from 'react';
import type { Asset } from '../design-service';
import { Icon } from './icons';

interface AssetLibraryProps {
    userAssets: Asset[];
    communityAssets: Asset[];
    onUpload: (files: File[]) => void;
    onGenerate: (prompt: string) => Promise<void>;
    onDelete: (assetId: string) => void;
    onCopy: (asset: Asset) => void;
    onToggleFavorite: (assetId: string) => void;
    onIncrementViewCount: (assetId: string) => void;
    onSelect?: (asset: Asset) => void;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
    userAssets,
    communityAssets,
    onUpload,
    onGenerate,
    onDelete,
    onCopy,
    onToggleFavorite,
    onIncrementViewCount,
    onSelect
}) => {
    const [activeTab, setActiveTab] = useState<'my-assets' | 'community'>('my-assets');
    const [searchTerm, setSearchTerm] = useState('');
    const [isDragOver, setIsDragOver] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatePrompt, setGeneratePrompt] = useState('');
    const [visibleCount, setVisibleCount] = useState(50); // Pagination for performance

    // Ensure arrays are valid to prevent crashes
    const safeUserAssets = Array.isArray(userAssets) ? userAssets : [];
    const safeCommunityAssets = Array.isArray(communityAssets) ? communityAssets : [];

    const currentAssets = activeTab === 'my-assets' ? safeUserAssets : safeCommunityAssets;

    const filteredAssets = useMemo(() => {
        // FIX: Pre-filter assets to ensure they have a valid URL
        // Also ensure asset object itself is not null/undefined
        const validAssets = currentAssets.filter(asset => asset && asset.url);
        
        if (!searchTerm) return validAssets;
        const lowerTerm = searchTerm.toLowerCase();
        return validAssets.filter(asset => 
            (asset.keywords && asset.keywords.some(k => k.toLowerCase().includes(lowerTerm))) ||
            (asset.category && asset.category.toLowerCase().includes(lowerTerm))
        );
    }, [currentAssets, searchTerm]);

    // Limit rendered assets to prevent DOM freezing with large Base64 images
    const visibleAssets = useMemo(() => filteredAssets.slice(0, visibleCount), [filteredAssets, visibleCount]);

    const handleLoadMore = () => {
        setVisibleCount(prev => prev + 50);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(true);
    };

    const handleDragLeave = () => {
        setIsDragOver(false);
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            onUpload(Array.from(e.dataTransfer.files));
        }
    };

    const handleGenerateClick = async () => {
        if (!generatePrompt.trim()) return;
        setIsGenerating(true);
        await onGenerate(generatePrompt);
        setIsGenerating(false);
        setGeneratePrompt('');
    };

    const handleAssetClick = (asset: Asset) => {
        if (onSelect) {
            onSelect(asset);
        }
        if (asset.id) {
            onIncrementViewCount(asset.id);
        }
    };

    return (
        <div className="h-full flex flex-col">
            {/* Toolbar */}
            <div className="flex-shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-2 bg-gray-100 dark:bg-gray-800/50 p-1 rounded-lg">
                    <button 
                        onClick={() => { setActiveTab('my-assets'); setVisibleCount(50); }}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${activeTab === 'my-assets' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        My Assets
                    </button>
                    <button 
                        onClick={() => { setActiveTab('community'); setVisibleCount(50); }}
                        className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors ${activeTab === 'community' ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
                    >
                        Community
                    </button>
                </div>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-64">
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={activeTab === 'community' ? "Search community photos..." : "Search my uploads..."}
                            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-sm focus:ring-2 focus:ring-violet-500 outline-none text-gray-900 dark:text-white"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                            <Icon name="search" className="w-4 h-4" />
                        </div>
                    </div>
                    {activeTab === 'my-assets' && (
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="flex items-center gap-2 px-4 py-2 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-lg text-sm font-semibold hover:bg-gray-800 dark:hover:bg-gray-200 transition-colors"
                        >
                            <Icon name="upload" className="w-4 h-4" />
                            <span className="hidden sm:inline">Upload</span>
                        </button>
                    )}
                    <input type="file" ref={fileInputRef} onChange={(e) => e.target.files && onUpload(Array.from(e.target.files))} className="hidden" multiple accept="image/*" />
                </div>
            </div>

            {/* AI Generation (Only visible in My Assets) */}
            {activeTab === 'my-assets' && (
                <div className="mb-6 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 rounded-xl p-4 border border-violet-500/20">
                    <div className="flex gap-3">
                        <div className="flex-1 relative">
                            <input
                                type="text"
                                value={generatePrompt}
                                onChange={(e) => setGeneratePrompt(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerateClick()}
                                placeholder="Describe an image to generate with AI..."
                                className="w-full pl-4 pr-12 py-3 bg-white dark:bg-gray-800 rounded-lg border border-violet-200 dark:border-violet-900/50 focus:ring-2 focus:ring-violet-500 outline-none text-gray-900 dark:text-white placeholder-gray-500"
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Icon name="sparkles" className="w-5 h-5 text-violet-500" />
                            </div>
                        </div>
                        <button 
                            onClick={handleGenerateClick}
                            disabled={isGenerating || !generatePrompt.trim()}
                            className="px-6 py-2 bg-violet-600 hover:bg-violet-500 disabled:bg-gray-400 text-white font-bold rounded-lg transition-colors flex items-center gap-2"
                        >
                            {isGenerating ? <Icon name="arrow-path" className="w-5 h-5 animate-spin" /> : 'Generate'}
                        </button>
                    </div>
                </div>
            )}

            {/* Asset Grid */}
            <div 
                className={`flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900/50 rounded-xl border-2 border-dashed transition-colors ${isDragOver ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20' : 'border-transparent'}`}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
            >
                {filteredAssets.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-gray-400">
                        <Icon name="image" className="w-12 h-12 mb-3 opacity-20" />
                        <p className="font-medium">No assets found</p>
                        {activeTab === 'my-assets' && <p className="text-sm mt-1">Upload images or generate one with AI</p>}
                    </div>
                ) : (
                    <div className="flex flex-col h-full">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 p-4">
                            {visibleAssets.map((asset, index) => (
                                <div key={asset.id || index} className="group relative aspect-square bg-white dark:bg-gray-800 rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-all border border-gray-200 dark:border-gray-700">
                                    <img 
                                        loading="lazy"
                                        src={asset.url} 
                                        alt={asset.keywords ? asset.keywords.join(', ') : 'Asset'} 
                                        className="w-full h-full object-cover cursor-pointer"
                                        onClick={() => handleAssetClick(asset)}
                                    />
                                    
                                    {/* Local Indicator */}
                                    {asset.url.startsWith('data:') && (
                                         <div className="absolute top-2 left-2 px-2 py-0.5 bg-amber-500/90 text-white text-[10px] font-bold rounded-full shadow-sm pointer-events-none">
                                            Local Only
                                        </div>
                                    )}

                                    {/* Overlay Controls */}
                                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-between p-2 pointer-events-none">
                                        <div className="flex justify-end pointer-events-auto">
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); if(asset.id) onToggleFavorite(asset.id); }}
                                                className={`p-1.5 rounded-full ${asset.isFavorite ? 'text-yellow-400' : 'text-white hover:text-yellow-400'} hover:bg-white/20`}
                                            >
                                                <Icon name={asset.isFavorite ? "star-solid" : "star"} className="w-4 h-4" />
                                            </button>
                                        </div>
                                        
                                        <div className="flex items-center gap-2 pointer-events-auto">
                                            {activeTab === 'my-assets' ? (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); if(asset.id) onDelete(asset.id); }}
                                                    className="p-1.5 bg-red-500/80 hover:bg-red-600 text-white rounded-md backdrop-blur-sm transition-colors"
                                                    title="Delete"
                                                >
                                                    <Icon name="trash" className="w-4 h-4" />
                                                </button>
                                            ) : (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); onCopy(asset); }}
                                                    className="flex-1 py-1.5 bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold rounded-md backdrop-blur-sm transition-colors flex items-center justify-center gap-1"
                                                >
                                                    <Icon name="plus" className="w-3 h-3" /> Add
                                                </button>
                                            )}
                                            {onSelect && (
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); handleAssetClick(asset); }}
                                                    className="flex-1 py-1.5 bg-white/20 hover:bg-white/30 text-white text-xs font-bold rounded-md backdrop-blur-sm transition-colors"
                                                >
                                                    Use
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    
                                    {asset.category && (
                                        <div className="absolute bottom-2 left-2 px-2 py-0.5 bg-black/50 backdrop-blur-md rounded text-[10px] text-white font-medium pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity">
                                            {asset.category}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                        {visibleAssets.length < filteredAssets.length && (
                            <div className="p-4 text-center">
                                <button 
                                    onClick={handleLoadMore}
                                    className="px-6 py-2 bg-gray-200 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-full hover:bg-gray-300 dark:hover:bg-gray-700 text-sm font-semibold"
                                >
                                    Load More
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
