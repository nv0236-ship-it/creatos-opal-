
import React, { useState, useMemo, useEffect } from 'react';
import { Modal } from './Modal';
import { Icon } from './icons';
import type { IconName, Asset, Presentation, SlideData } from '../design-service';
import { SlideArchetype } from '../design-service';
import { useLibraryContext } from '../context/LibraryContext';
import { AIImageEditor } from '../modules/tools/AIImageEditor';
import { IllustrationCreator } from '../modules/tools/IllustrationCreator';
import { IconCreator } from '../modules/tools/IconCreator';
import { InfographicCreator } from '../modules/tools/InfographicCreator';
import { CollageCreator } from '../modules/tools/CollageCreator';
import { AssetLibrary } from './AssetLibrary';
import { SlideBrowser } from './SlideBrowser';

interface InsertHubModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddComponent: (
        type: 'textbox' | 'shape' | 'image' | 'graph' | 'gantt' | 'diagram' | 'table' | 'mermaid' | 'layout' | 'container',
        subType?: string
    ) => void;
    onAddSlides: (slides: SlideData[]) => void;
    onAddBlankSlide: () => void;
    presentation: Presentation;
    initialSection?: string | null;
    initialSearchTerm?: string | null;
}

interface Category {
    key: string;
    label: string;
    icon: IconName;
}

interface CreationCardProps {
    icon: IconName;
    title: string;
    description: string;
    onClick: () => void;
    categoryLabel?: string;
}

const CreationCard: React.FC<CreationCardProps> = ({ icon, title, description, onClick, categoryLabel }) => (
    <button
        onClick={onClick}
        className="p-4 bg-gray-200 dark:bg-gray-800 rounded-lg border-2 border-transparent hover:border-violet-500 hover:bg-violet-50 dark:hover:bg-violet-500/10 text-left transition-all duration-200 shadow-sm hover:shadow-lg flex items-start gap-4 relative overflow-hidden group"
    >
        {categoryLabel && (
            <div className="absolute top-0 right-0 bg-gray-300 dark:bg-gray-700 px-2 py-0.5 text-[10px] font-bold text-gray-600 dark:text-gray-300 rounded-bl-lg opacity-50 group-hover:opacity-100 transition-opacity">
                {categoryLabel}
            </div>
        )}
        <Icon name={icon} className="w-8 h-8 text-violet-500 dark:text-violet-400 flex-shrink-0 mt-1" />
        <div>
            <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{description}</p>
        </div>
    </button>
);

const CATEGORIES: Category[] = [
    { key: 'text', label: 'Text', icon: 'text-size' },
    { key: 'charts', label: 'Charts', icon: 'chart' },
    { key: 'diagrams', label: 'Diagrams', icon: 'share' },
    { key: 'shapes', label: 'Shapes & Icons', icon: 'star' },
    { key: 'slides', label: 'Slides', icon: 'collection' },
    { key: 'media', label: 'Stored media', icon: 'image' },
];

const AI_TOOLS: Category[] = [
    { key: 'ai-image', label: 'Magic Enhance', icon: 'sparkles' },
    { key: 'ai-illustration', label: 'Magic illustrations', icon: 'pencil' },
    { key: 'ai-icon', label: 'Magic Icons', icon: 'star' },
    { key: 'ai-infographic', label: 'Magic Infographic', icon: 'chart' },
    { key: 'ai-collage', label: 'Magic Collage', icon: 'view-columns' },
];

// --- NLP & Search Engine Utilities ---

const STOP_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'of', 'is', 'are', 'it', 'this', 'that', 'slides', 'add', 'insert', 'create', 'make']);

// Simple heuristic stemmer for English
const stem = (word: string): string => {
    if (word.length < 4) return word;
    if (word.endsWith('ing')) return word.slice(0, -3);
    if (word.endsWith('ies')) return word.slice(0, -3) + 'y';
    if (word.endsWith('es')) return word.slice(0, -2);
    if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
    if (word.endsWith('ed')) return word.slice(0, -2);
    return word;
};

const normalize = (text: string): string => {
    return text.toLowerCase().trim();
};

const tokenize = (text: string): string[] => {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, '') // Remove punctuation
        .split(/\s+/)
        .filter(w => w.length > 1 && !STOP_WORDS.has(w))
        .map(stem);
};

interface SearchableItem {
    id: string;
    title: string;
    description: string;
    category: string; // For grouping/display
    keywords: string[]; // Deep indexing keywords
    icon: IconName;
    view: string; // Which view to activate or...
    action: () => void; // ...direct action to take
}

export const InsertHubModal: React.FC<InsertHubModalProps> = ({ isOpen, onClose, onAddComponent, onAddSlides, onAddBlankSlide, presentation, initialSection, initialSearchTerm }) => {
    const [activeView, setActiveView] = useState<string>(initialSection || 'text');
    const [searchQuery, setSearchQuery] = useState(initialSearchTerm || '');
    
    // Ensure we switch to the requested section whenever the modal opens or initialSection changes
    useEffect(() => {
        if (isOpen && initialSection) {
            setActiveView(initialSection);
        }
    }, [isOpen, initialSection]);

    const { 
        userAssets, communityAssets, handleAssetUpload, handleGenerateAsset, 
        handleDeleteAsset, handleCopyAssetToLibrary, handleToggleAssetFavorite, 
        handleIncrementAssetViewCount 
    } = useLibraryContext();


    const handleAddComponentAndClose = (type: any, subType?: string) => {
        onAddComponent(type, subType);
        onClose();
    };
    
    const handleSelectAsset = (asset: Asset) => {
        onAddComponent('image', asset.url);
        onClose();
    };
    
    const handleAssetInsert = (asset: { dataUrl: string, name: string }) => {
        onAddComponent('image', asset.dataUrl);
        onClose();
    };
    
    // --- Build Search Index ---
    const searchIndex = useMemo<SearchableItem[]>(() => {
        const items: SearchableItem[] = [];
        
        // Helper to push items
        const add = (title: string, desc: string, cat: string, icon: IconName, kw: string[], action: () => void) => {
            items.push({
                id: `${cat}-${title}`.toLowerCase().replace(/\s+/g, '-'),
                title, description: desc, category: cat, icon, keywords: kw, view: '', action
            });
        };

        // Text
        add('Textbox', 'A block of editable text.', 'Text', 'text-size', ['paragraph', 'heading', 'title', 'font', 'write', 'copy'], () => handleAddComponentAndClose('textbox'));
        add('Quote', 'Highlight a quote with an author.', 'Text', 'chat-bubble-left-right', ['testimonial', 'review', 'citation', 'saying', 'speech'], () => handleAddComponentAndClose('diagram', SlideArchetype.QUOTE));
        add('Bulleted List', 'A list with a header.', 'Text', 'list-bullet', ['points', 'agenda', 'items', 'checklist', 'enumeration'], () => handleAddComponentAndClose('diagram', SlideArchetype.BULLETED_LIST));
        add('Simple List', 'A list without a header.', 'Text', 'list-bullet', ['plain', 'items', 'points'], () => handleAddComponentAndClose('diagram', SlideArchetype.BULLETED_LIST_WITHOUT_HEADER));

        // Charts
        add('Bar Chart', 'Compare values across categories.', 'Charts', 'chart', ['column', 'histogram', 'comparison', 'statistics', 'data'], () => handleAddComponentAndClose('graph', 'bar'));
        add('Line Chart', 'Show trends over time.', 'Charts', 'chart', ['trend', 'growth', 'progress', 'timeline', 'data'], () => handleAddComponentAndClose('graph', 'line'));
        add('Pie Chart', 'Display parts of a whole.', 'Charts', 'chart', ['donut', 'percentage', 'distribution', 'segments', 'share'], () => handleAddComponentAndClose('graph', 'pie'));
        add('Funnel Chart', 'Visualize stages in a process.', 'Charts', 'chart', ['sales', 'conversion', 'pipeline', 'stages', 'process'], () => handleAddComponentAndClose('graph', 'funnel'));
        add('Scatter Plot', 'Show relationships between variables.', 'Charts', 'chart', ['correlation', 'distribution', 'points', 'xy', 'analysis'], () => handleAddComponentAndClose('graph', 'scatter'));
        add('Radar Chart', 'Compare multiple variables.', 'Charts', 'chart', ['spider', 'web', 'capability', 'metrics', 'attributes'], () => handleAddComponentAndClose('graph', 'radar'));
        add('Gantt Chart', 'Track project schedules.', 'Charts', 'chart', ['timeline', 'project management', 'schedule', 'roadmap', 'planning'], () => handleAddComponentAndClose('gantt'));

        // Diagrams
        add('Empty Container', 'A blank container for grouping items.', 'Diagrams', 'layout', ['box', 'group', 'wrapper', 'border', 'container'], () => handleAddComponentAndClose('container'));
        add('Two-Column', 'Compare two items side-by-side.', 'Diagrams', 'view-columns', ['comparison', 'split', 'contrast', 'vs', 'versus'], () => handleAddComponentAndClose('diagram', SlideArchetype.COMPARISON));
        add('Org Chart', 'Illustrate team structure.', 'Diagrams', 'user', ['hierarchy', 'team', 'management', 'tree', 'roles'], () => handleAddComponentAndClose('diagram', SlideArchetype.ORGANIZATION_CHART));
        add('Process Flow', 'A sequence of steps.', 'Diagrams', 'arrow-right', ['steps', 'workflow', 'sequence', 'journey', 'path'], () => handleAddComponentAndClose('diagram', 'SEQUENTIAL_FLOW_horizontal'));
        add('Timeline', 'Display events in chronological order.', 'Diagrams', 'list-bullet', ['history', 'roadmap', 'milestones', 'schedule', 'dates'], () => handleAddComponentAndClose('diagram', SlideArchetype.TIMELINE));
        add('Grouping', 'Cluster related items.', 'Diagrams', 'puzzle-piece', ['categories', 'buckets', 'clusters', 'themes', 'boxes'], () => handleAddComponentAndClose('diagram', SlideArchetype.GROUPING));
        add('Venn Diagram', 'Show overlapping relationships.', 'Diagrams', 'share', ['overlap', 'sets', 'intersection', 'commonality', 'circles'], () => handleAddComponentAndClose('diagram', SlideArchetype.VENN));
        add('Mermaid Diagram', 'Create diagrams from code.', 'Diagrams', 'share', ['code', 'script', 'complex', 'flowchart', 'uml'], () => handleAddComponentAndClose('mermaid'));
        add('Table', 'Organize data in rows and columns.', 'Diagrams', 'view-columns', ['grid', 'spreadsheet', 'data', 'matrix', 'cells'], () => handleAddComponentAndClose('table'));
        add('2x2 Grid', 'Analyze concepts like SWOT.', 'Diagrams', 'view-columns', ['swot', 'matrix', 'quadrants', 'four', 'analysis'], () => handleAddComponentAndClose('diagram', SlideArchetype.SWOT));

        // Tools (Note: These switch views rather than closing)
        add('AI Image Editor', 'Remove backgrounds and edit images.', 'AI Tools', 'sparkles', ['magic', 'enhance', 'background remover', 'photo', 'edit'], () => setActiveView('ai-image'));
        add('Illustration Creator', 'Generate vector-like illustrations.', 'AI Tools', 'pencil', ['drawing', 'art', 'vector', 'sketch', 'graphic'], () => setActiveView('ai-illustration'));
        add('Icon Creator', 'Create custom icons.', 'AI Tools', 'star', ['symbol', 'logo', 'graphic', 'element', 'ui'], () => setActiveView('ai-icon'));
        add('Infographic Creator', 'Create infographics from data.', 'AI Tools', 'chart', ['data', 'visual', 'stats', 'nano', 'pro'], () => setActiveView('ai-infographic'));
        add('Collage Creator', 'Arrange images into grids.', 'AI Tools', 'view-columns', ['grid', 'gallery', 'photo', 'layout', 'montage'], () => setActiveView('ai-collage'));

        // Shapes (Primitives) - Grouped slightly for brevity in index, but could be individual
        const shapes = ['Rectangle', 'Oval', 'Line', 'Rhombus', 'Pill', 'Star', 'Triangle', 'Trapezium'];
        shapes.forEach(shape => {
            add(shape, `A ${shape.toLowerCase()} shape.`, 'Shapes', 'star', ['geometry', 'primitive', 'basic', 'element', 'form'], () => { setActiveView('shapes'); /* Ideally deep link to shape selection, but view switch is okay */ });
        });
        add('SVG Preset', 'Custom vector shapes.', 'Shapes', 'star', ['icon', 'logo', 'vector', 'custom', 'path'], () => setActiveView('shapes'));

        // View Switchers for discovery
        add('Browse Slides', 'Open the slide template browser.', 'Slides', 'collection', ['templates', 'layouts', 'library', 'pre-made', 'designs'], () => setActiveView('slides'));
        add('Media Library', 'Browse uploaded images and assets.', 'Media', 'image', ['photos', 'pictures', 'uploads', 'gallery', 'assets'], () => setActiveView('media'));

        return items;
    }, [handleAddComponentAndClose, setActiveView]);

    const searchResults = useMemo(() => {
        if (!searchQuery.trim()) return [];

        const queryTokens = tokenize(searchQuery);
        if (queryTokens.length === 0) return [];

        return searchIndex
            .map(item => {
                let score = 0;
                
                // 1. Title Match
                const titleTokens = tokenize(item.title);
                const titleMatches = queryTokens.filter(qt => titleTokens.some(tt => tt.includes(qt) || qt.includes(tt))).length;
                if (normalize(item.title).includes(normalize(searchQuery))) score += 50; // Exact substring match in title
                score += titleMatches * 20;

                // 2. Keyword Match
                const keywordMatches = item.keywords.reduce((acc, kw) => {
                    const kwTokens = tokenize(kw);
                    const match = queryTokens.some(qt => kwTokens.some(kt => kt === qt || kt.includes(qt)));
                    return acc + (match ? 1 : 0);
                }, 0);
                score += keywordMatches * 10;

                // 3. Description Match
                const descTokens = tokenize(item.description);
                const descMatches = queryTokens.filter(qt => descTokens.some(dt => dt.includes(qt))).length;
                score += descMatches * 5;
                
                // 4. Category Context Bonus
                if (normalize(item.category).includes(normalize(searchQuery))) score += 15;

                return { item, score };
            })
            .filter(result => result.score > 0)
            .sort((a, b) => b.score - a.score)
            .map(result => result.item);

    }, [searchQuery, searchIndex]);

    
    const renderContent = () => {
        // --- SEARCH OVERLAY ---
        if (searchQuery.trim()) {
            if (searchResults.length === 0) {
                return (
                    <div className="flex flex-col items-center justify-center h-full text-gray-500 dark:text-gray-400">
                        <Icon name="search" className="w-12 h-12 mb-4 opacity-20" />
                        <p className="text-lg font-semibold">No matches found</p>
                        <p className="text-sm">Try searching for "chart", "image", "list", or "timeline".</p>
                    </div>
                );
            }
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-subtle-fade-in">
                    {searchResults.map(item => (
                        <CreationCard
                            key={item.id}
                            icon={item.icon}
                            title={item.title}
                            description={item.description}
                            onClick={() => {
                                item.action();
                                // Only clear search if it's a view switch, otherwise the modal closes anyway
                                if (!item.action.toString().includes('onClose')) {
                                    setSearchQuery('');
                                }
                            }}
                            categoryLabel={item.category}
                        />
                    ))}
                </div>
            );
        }

        // --- DEFAULT VIEWS ---
        switch (activeView) {
            case 'text':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <CreationCard icon="text-size" title="Textbox" description="A block of editable text." onClick={() => handleAddComponentAndClose('textbox')} />
                        <CreationCard icon="chat-bubble-left-right" title="Quote" description="Highlight a quote with an author." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.QUOTE)} />
                        <CreationCard icon="list-bullet" title="Bulleted List" description="A list with a header." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.BULLETED_LIST)} />
                        <CreationCard icon="list-bullet" title="Simple List" description="A list without a header." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.BULLETED_LIST_WITHOUT_HEADER)} />
                    </div>
                );
            case 'media':
                 return (
                    <div className="h-full flex flex-col">
                       <AssetLibrary 
                            userAssets={userAssets}
                            communityAssets={communityAssets}
                            onUpload={handleAssetUpload}
                            onGenerate={handleGenerateAsset}
                            onDelete={handleDeleteAsset}
                            onCopy={handleCopyAssetToLibrary}
                            onToggleFavorite={handleToggleAssetFavorite}
                            onIncrementViewCount={handleIncrementAssetViewCount}
                            onSelect={handleSelectAsset}
                        />
                    </div>
                );
            case 'charts':
                 return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <CreationCard icon="chart" title="Bar Chart" description="Compare values across categories." onClick={() => handleAddComponentAndClose('graph', 'bar')} />
                        <CreationCard icon="chart" title="Line Chart" description="Show trends over time." onClick={() => handleAddComponentAndClose('graph', 'line')} />
                        <CreationCard icon="chart" title="Pie Chart" description="Display parts of a whole." onClick={() => handleAddComponentAndClose('graph', 'pie')} />
                        <CreationCard icon="chart" title="Funnel Chart" description="Visualize stages in a process." onClick={() => handleAddComponentAndClose('graph', 'funnel')} />
                        <CreationCard icon="chart" title="Scatter Plot" description="Show relationships between variables." onClick={() => handleAddComponentAndClose('graph', 'scatter')} />
                        <CreationCard icon="chart" title="Radar Chart" description="Compare multiple variables." onClick={() => handleAddComponentAndClose('graph', 'radar')} />
                    </div>
                );
            case 'diagrams':
                return (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <CreationCard icon="layout" title="Empty Container" description="A blank container for grouping items." onClick={() => handleAddComponentAndClose('container')} />
                        <CreationCard icon="view-columns" title="Two-Column" description="Compare two items side-by-side." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.COMPARISON)} />
                        <CreationCard icon="user" title="Org Chart" description="Illustrate team structure." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.ORGANIZATION_CHART)} />
                        <CreationCard icon="arrow-right" title="Process" description="A sequence of steps." onClick={() => handleAddComponentAndClose('diagram', 'SEQUENTIAL_FLOW_horizontal')} />
                        <CreationCard icon="list-bullet" title="Timeline" description="Display events in chronological order." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.TIMELINE)} />
                        <CreationCard icon="puzzle-piece" title="Grouping" description="Cluster related items." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.GROUPING)} />
                        <CreationCard icon="share" title="Venn Diagram" description="Show overlapping relationships." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.VENN)} />
                        <CreationCard icon="share" title="Mermaid Diagram" description="Create diagrams from code." onClick={() => handleAddComponentAndClose('mermaid')} />
                        <CreationCard icon="view-columns" title="Table" description="Organize data in rows and columns." onClick={() => handleAddComponentAndClose('table')} />
                        <CreationCard icon="view-columns" title="2x2 Grid" description="Analyze concepts like SWOT." onClick={() => handleAddComponentAndClose('diagram', SlideArchetype.SWOT)} />
                        <CreationCard icon="chart" title="Gantt Chart" description="Track project schedules." onClick={() => handleAddComponentAndClose('gantt')} />
                    </div>
                );
            case 'slides':
                return (
                    <div className="h-full flex flex-col bg-gray-50 dark:bg-[#1F2437] rounded-b-xl overflow-hidden">
                        <SlideBrowser
                            onAddSlides={onAddSlides}
                            onAddBlankSlide={onAddBlankSlide}
                            onClose={onClose}
                            currentPresentation={presentation}
                        />
                    </div>
                );
            case 'shapes':
                return <ShapesPanel onAddComponent={onAddComponent} onClose={onClose} onBack={() => setActiveView('media')} onNavigateTo={setActiveView} />;
            case 'ai-image':
                return <AIImageEditor onBack={() => setActiveView('media')} onInsert={handleAssetInsert} />;
            case 'ai-illustration':
                return <IllustrationCreator onBack={() => setActiveView('media')} onInsert={handleAssetInsert} />;
            case 'ai-icon':
                return <IconCreator onBack={() => setActiveView('media')} onInsert={handleAssetInsert} />;
            case 'ai-infographic':
                return <InfographicCreator onBack={() => setActiveView('media')} onInsert={handleAssetInsert} />;
            case 'ai-collage':
                return <CollageCreator onBack={() => setActiveView('media')} onInsert={handleAssetInsert} />;
            default:
                return null;
        }
    };

    const selfScrollingViews = ['slides', 'media'];
    // If search is active, we handle scrolling in the main area, so treat it like a non-self-scrolling view
    const isSelfScrolling = !searchQuery && selfScrollingViews.includes(activeView);

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="w-full max-w-7xl aspect-video max-h-[90vh]">
            <div className="flex h-full">
                <aside className="w-60 flex-shrink-0 bg-gray-50 dark:bg-gray-900/30 p-4 border-r border-gray-200 dark:border-gray-700 overflow-y-auto flex flex-col gap-4">
                    
                    {/* Deep Search Input */}
                    <div className="relative">
                        <input
                            type="text"
                            placeholder="Search anything..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg py-2 pl-9 pr-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500 focus:outline-none shadow-sm"
                            autoFocus={!initialSection}
                        />
                        <div className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400">
                            <Icon name="search" className="w-4 h-4" />
                        </div>
                        {searchQuery && (
                            <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                                <Icon name="x" className="w-3 h-3" />
                            </button>
                        )}
                    </div>

                    <nav className="space-y-1">
                        {CATEGORIES.map(cat => (
                            <button
                                key={cat.key}
                                onClick={() => { setActiveView(cat.key); setSearchQuery(''); }}
                                className={`w-full text-left p-2 rounded-md text-sm font-semibold flex items-center gap-3 ${activeView === cat.key && !searchQuery ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}
                            >
                                <Icon name={cat.icon} className="w-5 h-5" />
                                <span>{cat.label}</span>
                            </button>
                        ))}
                    </nav>
                    
                    <div>
                         <hr className="my-2 border-gray-200 dark:border-gray-700" />
                        <h3 className="px-2 mb-2 text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Generative Media</h3>
                         <nav className="space-y-1">
                            {AI_TOOLS.map(cat => (
                                <button
                                    key={cat.key}
                                    onClick={() => { setActiveView(cat.key); setSearchQuery(''); }}
                                    className={`w-full text-left p-2 rounded-md text-sm font-semibold flex items-center gap-3 ${activeView === cat.key && !searchQuery ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}
                                >
                                    <Icon name={cat.icon} className="w-5 h-5 text-violet-400" />
                                    <span>{cat.label}</span>
                                </button>
                            ))}
                        </nav>
                    </div>
                </aside>

                <main className="flex-1 flex flex-col overflow-hidden">
                     {searchQuery && (
                        <div className="p-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                             <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400">
                                {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} for "{searchQuery}"
                            </h3>
                        </div>
                     )}
                    {isSelfScrolling ? (
                        renderContent()
                    ) : (
                        <div className="flex-1 overflow-y-auto p-6 bg-gray-100 dark:bg-gray-800/30">
                           {renderContent()}
                        </div>
                    )}
                </main>
            </div>
        </Modal>
    );
};

// Internal component for shapes panel
const ShapesPanel: React.FC<{onAddComponent: (type: 'shape', subType: string) => void; onClose: () => void; onBack: () => void; onNavigateTo: (view: string) => void;}> = ({ onAddComponent, onClose, onBack, onNavigateTo }) => {
    const shapeOptions: { name: string, type: string }[] = [
        { name: 'Rectangle', type: 'rectangle' }, { name: 'Oval', type: 'oval' }, { name: 'Line', type: 'line' }, { name: 'Rhombus', type: 'rhombus' },
        { name: 'Pill', type: 'pill' }, { name: 'Star', type: 'star' }, { name: 'Triangle', type: 'triangle' },
        { name: 'Trapezium', type: 'trapezium' },
    ];

    const handleSelect = (subType: string) => {
        onAddComponent('shape', subType);
        onClose();
    };

    return (
        <div>
            <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4">
                <Icon name="chevron-left" className="w-5 h-5" />
                Back to Media
            </button>
            <h3 className="text-xl font-bold mb-4 text-gray-900 dark:text-white">Shapes & Icons</h3>
            <div className="space-y-4">
                <div>
                    <h4 className="text-xs font-bold uppercase text-gray-500 mb-2">Primitives</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                        {shapeOptions.map(opt => <button key={opt.type} onClick={() => handleSelect(opt.type)} className="p-3 bg-gray-200 dark:bg-gray-700/50 rounded-md text-sm font-semibold hover:ring-2 hover:ring-violet-500 text-gray-800 dark:text-gray-200">{opt.name}</button>)}
                    </div>
                </div>
                
                <div>
                     <button onClick={() => onNavigateTo('ai-icon')} className="w-full p-4 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 border border-violet-500/20 rounded-lg text-sm font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 flex items-center justify-center gap-2 transition-colors">
                        <Icon name="sparkles" className="w-5 h-5"/>
                        Create Magic Icon
                     </button>
                </div>

                <div>
                     <button onClick={() => handleSelect('customSvg')} className="w-full p-3 bg-gray-200 dark:bg-gray-700/50 rounded-md text-sm font-semibold hover:ring-2 hover:ring-violet-500 text-gray-800 dark:text-gray-200">From SVG Code...</button>
                </div>
            </div>
        </div>
    );
};
