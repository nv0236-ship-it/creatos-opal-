
import React, { useState, useRef, useCallback, useMemo, useEffect } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { editImage, generateIllustration, generateIcon, processDataUrl } from '../../design-service';
import type { Asset, IconName, BrandKit } from '../../design-service';
import { Icon } from '../../components/icons';
import { PromptInput } from '../../components/PromptInput';
import { AssetPickerModal } from '../../components/AssetPickerModal';
import { AIImageEditor } from './AIImageEditor';
import { CollageCreator } from './CollageCreator';
import { IconCreator } from './IconCreator';
import { IllustrationCreator } from './IllustrationCreator';
import { InfographicCreator } from './InfographicCreator';

const ToolCard: React.FC<{ icon: IconName; title: string; description: string; onClick: () => void }> = ({ icon, title, description, onClick }) => (
    <button onClick={onClick} className="p-6 bg-gray-100 dark:bg-gray-800/50 rounded-lg border-2 border-transparent hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10 text-left transition-all duration-200 shadow-sm hover:shadow-lg">
        <Icon name={icon} className="w-10 h-10 text-violet-500 dark:text-violet-400 mb-3"/>
        <h3 className="font-bold text-lg text-gray-900 dark:text-white">{title}</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>
    </button>
);


export const ToolsHub: React.FC = () => {
    const [activeTool, setActiveTool] = useState<string | null>(null);

    const tools = [
        { key: 'ai-editor', title: 'AI Image Editor', description: 'Remove backgrounds, change styles, and edit images with simple text prompts.', icon: 'sparkles' as IconName, component: AIImageEditor },
        { key: 'illustration-creator', title: 'Illustration Creator', description: 'Generate unique, styleable vector-like illustrations from text.', icon: 'pencil' as IconName, component: IllustrationCreator },
        { key: 'icon-creator', title: 'Icon Creator', description: 'Create custom icons in various styles, shapes, and colors.', icon: 'star' as IconName, component: IconCreator },
        { key: 'infographic-creator', title: 'Infographic Creator', description: 'Turn data and topics into visual infographics using Nano Banana Pro.', icon: 'chart' as IconName, component: InfographicCreator },
        { key: 'collage-creator', title: 'Collage Creator', description: 'Arrange your images into beautiful grid-based collages.', icon: 'view-columns' as IconName, component: CollageCreator },
    ];

    const ActiveToolComponent = tools.find(t => t.key === activeTool)?.component;

    return (
        <div className="w-full max-w-7xl mx-auto p-4 md:p-8 h-full flex flex-col">
            <header className="flex items-center gap-4 mb-8">
                {activeTool && (
                    <button onClick={() => setActiveTool(null)} className="p-2 bg-gray-200 dark:bg-gray-700/80 rounded-full hover:bg-gray-300 dark:hover:bg-gray-600">
                        <Icon name="chevron-left" className="w-6 h-6"/>
                    </button>
                )}
                <div>
                    <h1 className="text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                        {activeTool ? tools.find(t => t.key === activeTool)?.title : "Creative Tools"}
                    </h1>
                    <p className="text-gray-500 dark:text-gray-400 mt-1">
                        {activeTool ? tools.find(t => t.key === activeTool)?.description : "A suite of AI-powered tools to accelerate your creative workflow."}
                    </p>
                </div>
            </header>
            <main className="flex-1 overflow-y-auto">
                {ActiveToolComponent ? (
                    <ActiveToolComponent onBack={() => setActiveTool(null)} />
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {tools.map(tool => (
                            <ToolCard
                                key={tool.key}
                                icon={tool.icon}
                                title={tool.title}
                                description={tool.description}
                                onClick={() => setActiveTool(tool.key)}
                            />
                        ))}
                    </div>
                )}
            </main>
        </div>
    );
};
