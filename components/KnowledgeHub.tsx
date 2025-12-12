
import React, { useState } from 'react';
import type { Asset, BrandKit, SlideData } from '../design-service';
import { AssetLibrary } from './AssetLibrary';
import { BrandKitEditor } from './BrandKitEditor';
import { Icon } from './icons';

interface KnowledgeHubProps {
    assets: Asset[];
    userAssets: Asset[];
    communityAssets: Asset[];
    brandKits: BrandKit[];
    onUpload: (files: File[]) => void;
    onGenerateAsset: (prompt: string) => Promise<void>;
    onDeleteAsset: (assetId: string) => void;
    onCopyAsset: (asset: Asset) => void;
    onSaveBrandKit: (kit: BrandKit) => void;
    onDeleteBrandKit: (kitId: string) => void;
    layoutTemplates: SlideData[];
    onAddTemplate: (template: SlideData) => SlideData;
    onToggleFavorite: (assetId: string) => void;
    onUpdateTemplate: (templateId: string, updates: Partial<SlideData>) => void;
    onIncrementViewCount: (assetId: string) => void;
}

type KnowledgeHubTab = 'BRAND_KITS' | 'ASSETS' | 'GUARDRAILS';

export const KnowledgeHub: React.FC<KnowledgeHubProps> = (props) => {
    const [activeTab, setActiveTab] = useState<KnowledgeHubTab>('BRAND_KITS');

    const TabButton: React.FC<{tab: KnowledgeHubTab, children: React.ReactNode}> = ({ tab, children }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 font-semibold text-sm rounded-md transition-colors ${activeTab === tab ? 'bg-violet-600 text-white' : 'hover:bg-white/10 text-gray-300'}`}
        >
            {children}
        </button>
    );
    
    const AIGuardrailsPlaceholder = () => (
         <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-800/50 rounded-lg border border-gray-700 mt-6">
            <Icon name="gear" className="w-16 h-16 mb-4" />
            <h2 className="text-2xl font-bold text-gray-400">AI Guardrails</h2>
            <p className="mt-2 text-center max-w-md">This feature is coming soon! You'll be able to define rules and constraints for the AI to ensure brand compliance.</p>
        </div>
    )

    return (
        <div className="w-full max-w-7xl mx-auto p-4 md:p-8 h-full flex flex-col">
            <header className="flex items-center justify-between mb-8">
                <div className="text-left">
                    <h1 className="text-4xl font-extrabold tracking-tight">Themes</h1>
                    <p className="text-gray-400 mt-1">Your central repository for themes and assets.</p>
                </div>
            </header>
            
            <nav className="flex items-center justify-start gap-2 p-1 bg-gray-800/50 border border-gray-700 rounded-lg mb-8 self-start">
                <TabButton tab="BRAND_KITS">Themes</TabButton>
                <TabButton tab="ASSETS">Asset Library</TabButton>
                <TabButton tab="GUARDRAILS">AI Guardrails</TabButton>
            </nav>

            <main className="flex-1 overflow-y-auto">
                {activeTab === 'ASSETS' && <AssetLibrary 
                                                userAssets={props.userAssets} 
                                                communityAssets={props.communityAssets}
                                                onUpload={props.onUpload} 
                                                onGenerate={props.onGenerateAsset} 
                                                onDelete={props.onDeleteAsset} 
                                                onCopy={props.onCopyAsset}
                                                onToggleFavorite={props.onToggleFavorite}
                                                onIncrementViewCount={props.onIncrementViewCount}
                                            />}
                {activeTab === 'BRAND_KITS' && <BrandKitEditor 
                                                    brandKits={props.brandKits} 
                                                    onSave={props.onSaveBrandKit} 
                                                    onDelete={props.onDeleteBrandKit} 
                                                    masterTemplates={props.layoutTemplates}
                                                    onAddTemplate={props.onAddTemplate}
                                                    onUpdateTemplate={props.onUpdateTemplate} 
                                                />}
                {activeTab === 'GUARDRAILS' && <AIGuardrailsPlaceholder />}
            </main>
        </div>
    );
};
