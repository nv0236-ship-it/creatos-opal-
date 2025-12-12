
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { isDeck, type SlideData, type Presentation, type UserProfile, type IconName } from '../../design-service';
import { Icon } from '../../components/icons';
import { LibraryCard } from '../../components/LibraryCard';
import { SlideDisplay } from '../../components/SlideDisplay';

type SortOption = 'recent' | 'viewed' | 'alpha';

interface TemplateBrowserProps {
    viewMode: 'library' | 'projects';
    title: string;
    onRenameCategory: (oldCategory: string, newCategory: string) => void;
    onCreateCategory: (newCategory: string) => void;
    onDeleteCategory: (category: string) => void;
    userProfile: UserProfile;
    // Data props
    userSlideTemplates: SlideData[];
    communitySlideTemplates: SlideData[];
    userDeckTemplates: Presentation[];
    userPresentations: Presentation[];
    communityDeckTemplates: Presentation[];
    // Card props
    onUseSlideTemplate: (template: SlideData) => void;
    onUseDeckTemplate: (deck: Presentation) => void;
    onEditDeck: (deckId: string) => void;
    onUpdateTemplate: (templateId: string, updates: Partial<SlideData>) => void;
    onDeleteTemplate: (templateId: string) => void;
    onDeletePresentation: (presentationId: string) => void;
    setItemToPreview: (item: SlideData | Presentation) => void;
    setItemToCategorize: (item: SlideData | Presentation, action: 'copy' | 'makeLayout') => void;
    highlightedTemplateId: string | null;
    // New props for enhanced actions
    onUpdatePresentation: (presentation: Presentation) => void;
    onDuplicatePresentation: (presentationId: string) => void;
    onDuplicateSlideTemplate: (templateId: string) => void;
    onSaveAsTemplate: (presentation: Presentation) => void;
    onSaveSlideAsMaster: (slide: SlideData) => void;
    userCategories: string[];
    onCreateBlankPresentation?: () => void;
    onToggleTemplateFavorite: (id: string) => void;
    onTogglePresentationFavorite: (id: string) => void;
    onToggleCommunityFavorite: (item: SlideData | Presentation) => void;
    setItemToManageCategories: (item: SlideData | Presentation) => void;
    // Selection props
    selectedIds: Set<string>;
    onToggleSelection: (id: string) => void;
    onDownloadAllTemplates?: () => void;
    setAiComposerItem: (item: SlideData | Presentation) => void;
    onSplitDeck?: (deck: Presentation) => void;
    onEditTemplate?: (template: SlideData | Presentation) => void;
    isCompactView?: boolean;
    setIsCompactView?: React.Dispatch<React.SetStateAction<boolean>>;
    activeTab?: 'my-library' | 'community';
    setActiveTab?: React.Dispatch<React.SetStateAction<'my-library' | 'community'>>;
    handleRefreshTemplateMetadata?: () => void;
    onImportTemplates?: (files: File[]) => void;
    onSyncCommunityTemplates?: () => void;
}


const FilterRadioButton: React.FC<{
    value: string;
    currentValue: string;
    onSelect: (value: string) => void;
    children: React.ReactNode;
}> = ({ value, currentValue, onSelect, children }) => (
     <button onClick={() => onSelect(value)} className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 p-2 rounded-md hover:bg-black/10 dark:hover:bg-white/10 w-full text-left">
        <div className={`w-4 h-4 rounded-full border-2 ${value === currentValue ? 'border-violet-500 bg-violet-500' : 'border-gray-400 dark:border-gray-500'} flex items-center justify-center`}>
            {value === currentValue && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
        </div>
        <span>{children}</span>
    </button>
);

const ProjectListItem: React.FC<{ item: Presentation, onEditDeck: (id: string) => void }> = ({ item, onEditDeck }) => (
    <button onClick={() => onEditDeck(item.id)} className="w-full flex items-center gap-4 px-4 py-3 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 transition-colors">
        <div className="w-24 h-14 bg-gray-200 dark:bg-gray-800 rounded-md p-0.5 border border-gray-300 dark:border-gray-700 flex-shrink-0">
             <div className="w-[800%] h-[800%] transform scale-[0.125] origin-top-left pointer-events-none">
                <SlideDisplay slideData={item.slides[0]} />
            </div>
        </div>
        <div className="flex-1 text-left min-w-0">
            <p className="font-semibold text-gray-900 dark:text-white truncate">{item.name}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{item.slides.length} slides</p>
        </div>
        <div className="text-sm text-gray-500 dark:text-gray-500 flex-shrink-0">
            Last modified: {new Date(item.lastModified).toLocaleDateString()}
        </div>
    </button>
);

const FilterTabButton: React.FC<{
    activeFilter: string;
    filter: string;
    setFilter: (filter: any) => void;
    children: React.ReactNode;
    icon: IconName;
}> = ({ activeFilter, filter, setFilter, children, icon }) => (
    <button
        onClick={() => setFilter(filter)}
        className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 ${activeFilter === filter ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300' : 'text-gray-600 hover:bg-gray-200 dark:text-gray-400 dark:hover:bg-gray-700'}`}
    >
        <Icon name={icon} className="w-4 h-4" />
        {children}
    </button>
);


export const TemplateBrowser: React.FC<TemplateBrowserProps> = (props) => {
    const { title, onRenameCategory, userProfile, onCreateCategory, onDeleteCategory, viewMode, activeTab, setActiveTab, isCompactView, setIsCompactView, onImportTemplates } = props;

    const [editingCategory, setEditingCategory] = useState<string | null>(null);
    const [tempCategoryName, setTempCategoryName] = useState('');
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    const [searchTerm, setSearchTerm] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | 'presentation' | 'deck' | 'slide' | 'flyer' | 'banner'>('all');
    const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'in-built'>('all');
    const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'premium'>('all');
    const [isFilterOpen, setIsFilterOpen] = useState(false);
    const filterRef = useRef<HTMLDivElement>(null);
    const [isSortOpen, setIsSortOpen] = useState(false);
    const sortMenuRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    
    const [projectsViewMode, setProjectsViewMode] = useState<'grid' | 'list'>('grid');
    const [projectsFilter, setProjectsFilter] = useState<'all' | 'recents' | 'favorites'>('all');
    const [sortOption, setSortOption] = useState<SortOption>('recent');
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({ 'Timeline Templates': true });
    
    const isProjectsView = props.viewMode === 'projects';

     const itemsForCurrentContext = useMemo(() => {
        if (isProjectsView) {
            return props.userPresentations;
        }
        if (activeTab === 'my-library') {
            return [...props.userSlideTemplates, ...props.userDeckTemplates];
        }
        if (activeTab === 'community') {
            return [...props.communitySlideTemplates, ...props.communityDeckTemplates];
        }
        return [
            ...props.userSlideTemplates, 
            ...props.userDeckTemplates,
            ...props.communitySlideTemplates, 
            ...props.communityDeckTemplates
        ];
    }, [
        props.userPresentations, props.userSlideTemplates, 
        props.userDeckTemplates, props.communitySlideTemplates, props.communityDeckTemplates, 
        isProjectsView, activeTab
    ]);
    
    const allCategories = useMemo(() => {
        const categorySet = new Set<string>();
        itemsForCurrentContext.forEach(item => {
            item.categories?.forEach(cat => {
                if (cat === 'Layouts') return;
                categorySet.add(cat);
                if (cat.includes(' / ')) {
                    categorySet.add(cat.split(' / ')[0].trim());
                }
            });
        });

        props.userCategories.forEach(cat => categorySet.add(cat));

        const order = ['All', 'Favorites', 'Structural Layouts', 'Content Layouts', 'Timeline Templates'];
        return ['All', 'Favorites', ...Array.from(categorySet)].sort((a, b) => {
            const indexA = order.indexOf(a);
            const indexB = order.indexOf(b);
            if (indexA !== -1 && indexB !== -1) return indexA - indexB;
            if (indexA !== -1) return -1;
            if (indexB !== -1) return 1;
            return a.localeCompare(b);
        });
    }, [itemsForCurrentContext, props.userCategories]);

    const categoryTree = useMemo(() => {
        const tree = new Map<string, string[]>();
        const topLevel = new Set<string>();

        allCategories.forEach(cat => {
            if (cat.includes(' / ')) {
                const parent = cat.split(' / ')[0].trim();
                topLevel.add(parent);
            } else if (cat !== 'All' && cat !== 'Favorites') {
                topLevel.add(cat);
            }
        });

        const sortedTopLevel = Array.from(topLevel).sort((a,b) => a.localeCompare(b));
        
        sortedTopLevel.forEach(parent => tree.set(parent, []));

        allCategories.forEach(cat => {
            if (cat.includes(' / ')) {
                const parts = cat.split(' / ');
                const parent = parts[0].trim();
                const child = parts.slice(1).join(' / ').trim();
                if (tree.has(parent)) {
                    tree.get(parent)!.push(child);
                }
            }
        });
        
        return tree;
    }, [allCategories]);

    const [selectedCategory, setSelectedCategory] = useState<string>('All');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
                setIsFilterOpen(false);
            }
            if (sortMenuRef.current && !sortMenuRef.current.contains(event.target as Node)) {
                setIsSortOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredAndSortedItems = useMemo(() => {
        let itemsToFilter = isProjectsView ? itemsForCurrentContext : (
            selectedCategory === 'All'
            ? itemsForCurrentContext
            : itemsForCurrentContext.filter(item => 
                item.isFavorite && selectedCategory === 'Favorites' ||
                item.categories?.some(cat => cat.startsWith(selectedCategory))
            )
        );

        if (isProjectsView) {
            if (projectsFilter === 'recents') {
                 itemsToFilter = [...(itemsToFilter as Presentation[])].sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
            } else if (projectsFilter === 'favorites') {
                itemsToFilter = itemsToFilter.filter(item => item.isFavorite);
            }
        }
        
        const filtered = itemsToFilter.filter(item => {
            const isItemPremium = !!item.isPremium;
            const isPresentationObject = isDeck(item);

            if (typeFilter !== 'all') {
                if (typeFilter === 'deck') { 
                    if (!isPresentationObject || item.type !== 'deck') return false;
                } else if (typeFilter === 'presentation') {
                    if (!isPresentationObject || item.type !== 'presentation') return false;
                } else if (typeFilter === 'slide') {
                    if (isPresentationObject) return false;
                } else if (['flyer', 'banner'].includes(typeFilter)) {
                    return false;
                }
            }
            
            if (sourceFilter !== 'all') {
                if (sourceFilter === 'user') {
                    if ('source' in item && (item.source === 'internal' || item.source === 'external')) return false;
                } else if (sourceFilter === 'in-built') {
                    if (!('source' in item) || (item.source !== 'internal' && item.source !== 'external')) return false;
                }
            }
            
            if (!userProfile.showThirdPartyTemplates && 'source' in item && item.source === 'external') {
                return false;
            }

            if (accessFilter === 'premium' && !isItemPremium) return false;
            if (accessFilter === 'free' && isItemPremium) return false;
            
            if (searchTerm) {
                if (!item.name?.toLowerCase().includes(searchTerm.toLowerCase())) return false;
            }
            return true;
        });

        return [...filtered].sort((a, b) => {
            const aDate = a.createdAt ? new Date(a.createdAt).getTime() : (isDeck(a) ? new Date(a.lastModified).getTime() : 0);
            const bDate = b.createdAt ? new Date(b.createdAt).getTime() : (isDeck(b) ? new Date(b.lastModified).getTime() : 0);
            const aViewCount = a.viewCount || 0;
            const bViewCount = b.viewCount || 0;

            switch (sortOption) {
                case 'recent': return bDate - aDate;
                case 'viewed': return bViewCount - aViewCount;
                case 'alpha': return (a.name || '').localeCompare(b.name || '');
                default: return 0;
            }
        });
    }, [selectedCategory, itemsForCurrentContext, typeFilter, sourceFilter, accessFilter, searchTerm, userProfile.showThirdPartyTemplates, isProjectsView, projectsFilter, sortOption]);

    const handleRename = () => {
        if (editingCategory) {
            onRenameCategory(editingCategory, tempCategoryName);
            if (selectedCategory === editingCategory) {
                setSelectedCategory(tempCategoryName.trim());
            }
            setEditingCategory(null);
        }
    };
    
    const handleCreateCategory = () => {
        const trimmed = newCategoryName.trim();
        if (trimmed) {
            onCreateCategory(trimmed);
            setNewCategoryName('');
            setIsAddingCategory(false);
            setSelectedCategory(trimmed);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0 && onImportTemplates) {
            onImportTemplates(Array.from(e.target.files));
            e.target.value = '';
        }
    };

    const isSourceFilterActive = !isProjectsView;
    const filterCount = 
        (typeFilter !== 'all' ? 1 : 0) + 
        (isSourceFilterActive && sourceFilter !== 'all' ? 1 : 0) +
        (accessFilter !== 'all' ? 1 : 0);

    const handleClearFilters = () => {
        setTypeFilter('all');
        setSourceFilter('all');
        setAccessFilter('all');
    };

    const sortOptions: { value: SortOption; label: string }[] = [
        { value: 'recent', label: 'Most Recent' },
        { value: 'viewed', label: 'Most Viewed' },
        { value: 'alpha', label: 'Alphabetical' },
    ];
    const currentSortLabel = sortOptions.find(o => o.value === sortOption)?.label;

    const SortDropdown = () => (
        <div className="relative" ref={sortMenuRef}>
            <button onClick={() => setIsSortOpen(o => !o)} className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-black/10 dark:hover:bg-white/10 px-3 py-1.5 rounded-md transition-colors">
                <Icon name="arrows-right-left" className="w-4 h-4 transform rotate-90" />
                <span>{currentSortLabel}</span>
            </button>
            {isSortOpen && (
                <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-[#1F2437] border border-black/10 dark:border-white/10 rounded-md shadow-lg z-20 p-1">
                    {sortOptions.map(opt => (
                        <button key={opt.value} onClick={() => { setSortOption(opt.value); setIsSortOpen(false); }} className="w-full text-left flex items-center gap-2 px-3 py-1.5 rounded text-sm hover:bg-white/10 text-gray-800 dark:text-gray-300">
                            {opt.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );

    return (
        <section className="h-full flex flex-col">
            {isProjectsView ? (
                <header className="flex-shrink-0 flex items-center justify-between gap-4 mb-4 relative z-20">
                     <div className="flex items-center gap-2">
                        <FilterTabButton activeFilter={projectsFilter} filter="all" setFilter={setProjectsFilter} icon="collection">All</FilterTabButton>
                        <FilterTabButton activeFilter={projectsFilter} filter="recents" setFilter={setProjectsFilter} icon="history">Recently viewed</FilterTabButton>
                        <FilterTabButton activeFilter={projectsFilter} filter="favorites" setFilter={setProjectsFilter} icon="star">Favorites</FilterTabButton>
                    </div>
                    <div className="flex items-center gap-2">
                         <SortDropdown />
                        <div className="relative w-64">
                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder="Search projects..."
                                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full py-2 pl-10 pr-4 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500"
                            />
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                <Icon name="search" className="w-5 h-5" />
                            </div>
                        </div>
                        <div className="p-1 bg-gray-200 dark:bg-gray-800 rounded-lg flex items-center">
                            <button onClick={() => setProjectsViewMode('grid')} className={`px-2 py-1 rounded-md ${projectsViewMode === 'grid' ? 'bg-white dark:bg-gray-700 shadow' : ''}`}><Icon name="view-columns" className="w-5 h-5"/></button>
                            <button onClick={() => setProjectsViewMode('list')} className={`px-2 py-1 rounded-md ${projectsViewMode === 'list' ? 'bg-white dark:bg-gray-700 shadow' : ''}`}><Icon name="list-bullet" className="w-5 h-5"/></button>
                        </div>
                    </div>
                </header>
            ) : (
                <header className="flex-shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4 pb-6 border-b border-black/10 dark:border-white/10 relative z-20">
                    <div className="flex-1 flex items-center gap-4 min-w-0">
                        {viewMode === 'library' && setActiveTab ? (
                            <div className="flex items-center gap-2 p-1 bg-gray-200 dark:bg-gray-800 rounded-lg">
                                <button onClick={() => setActiveTab('my-library')} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeTab === 'my-library' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>My Library</button>
                                <button onClick={() => setActiveTab('community')} className={`px-3 py-1.5 text-sm font-semibold rounded-md transition-colors ${activeTab === 'community' ? 'bg-white dark:bg-gray-700 shadow text-gray-800 dark:text-white' : 'text-gray-500 dark:text-gray-400 hover:bg-white/50 dark:hover:bg-gray-700/50'}`}>Community</button>
                            </div>
                        ) : (
                            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <SortDropdown />
                        <div className="relative" ref={filterRef}>
                            <button onClick={() => setIsFilterOpen(!isFilterOpen)} className="flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300 hover:bg-black/10 dark:hover:bg-white/10 px-3 py-1.5 rounded-md transition-colors">
                                <span>Filter</span>
                                {filterCount > 0 && <span className="bg-violet-600 text-white text-xs font-bold w-5 h-5 flex items-center justify-center rounded-full">{filterCount}</span>}
                                <Icon name="chevron-down" className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                            </button>
                            {isFilterOpen && (
                                <div className="absolute top-full right-0 mt-2 w-56 bg-white dark:bg-[#1F2437] border border-black/10 dark:border-white/10 rounded-md shadow-lg z-20 p-2">
                                    <div className="flex justify-between items-center pb-2 mb-2 border-b border-gray-200 dark:border-gray-600/50">
                                        <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 px-2">Filters</h4>
                                        {filterCount > 0 && (
                                            <button onClick={handleClearFilters} className="text-xs font-semibold text-violet-500 dark:text-violet-400 hover:underline px-2">
                                                Clear all
                                            </button>
                                        )}
                                    </div>
                                    <h4 className="text-xs font-bold uppercase text-gray-500 px-2 mb-1">Type</h4>
                                    <FilterRadioButton value="all" currentValue={typeFilter} onSelect={(v) => setTypeFilter(v as any)}>All</FilterRadioButton>
                                    <FilterRadioButton value="slide" currentValue={typeFilter} onSelect={(v) => setTypeFilter(v as any)}>Slides</FilterRadioButton>
                                    <FilterRadioButton value="deck" currentValue={typeFilter} onSelect={(v) => setTypeFilter(v as any)}>Decks</FilterRadioButton>
                                    
                                    <div className="mt-2">
                                        <h4 className="text-xs font-bold uppercase text-gray-500 px-2 mb-1">Access</h4>
                                        <FilterRadioButton value="all" currentValue={accessFilter} onSelect={(v) => setAccessFilter(v as any)}>All</FilterRadioButton>
                                        <FilterRadioButton value="free" currentValue={accessFilter} onSelect={(v) => setAccessFilter(v as any)}>Free</FilterRadioButton>
                                        <FilterRadioButton value="premium" currentValue={accessFilter} onSelect={(v) => setAccessFilter(v as any)}>Premium</FilterRadioButton>
                                    </div>
                                    {isSourceFilterActive && (
                                        <div className="mt-2">
                                            <h4 className="text-xs font-bold uppercase text-gray-500 px-2 mb-1">Source</h4>
                                            <FilterRadioButton value="all" currentValue={sourceFilter} onSelect={(v) => setSourceFilter(v as any)}>All Sources</FilterRadioButton>
                                            <FilterRadioButton value="user" currentValue={sourceFilter} onSelect={(v) => setSourceFilter(v as any)}>User Generated</FilterRadioButton>
                                            <FilterRadioButton value="in-built" currentValue={sourceFilter} onSelect={(v) => setSourceFilter(v as any)}>In-built</FilterRadioButton>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <div className="relative flex-grow max-w-sm w-full">
                            <input
                                type="search"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={isProjectsView ? "Search projects..." : "Search templates..."}
                                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full py-2 pl-10 pr-4 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500"
                            />
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                <Icon name="search" className="w-5 h-5" />
                            </div>
                        </div>
                        {viewMode === 'library' && setIsCompactView && (
                            <div className="p-1 bg-gray-200 dark:bg-gray-800 rounded-lg flex items-center">
                                <button onClick={() => setIsCompactView(false)} className={`px-2 py-1 rounded-md ${!isCompactView ? 'bg-white dark:bg-gray-700 shadow' : ''}`}><Icon name="view-columns" className="w-5 h-5"/></button>
                                <button onClick={() => setIsCompactView(true)} className={`px-2 py-1 rounded-md ${isCompactView ? 'bg-white dark:bg-gray-700 shadow' : ''}`}><Icon name="layout" className="w-5 h-5"/></button>
                            </div>
                        )}
                    </div>
                </header>
            )}

            <div className="flex-1 flex overflow-hidden pt-6">
                {!isProjectsView && (
                    <aside className="w-60 bg-gray-50 dark:bg-[#111827] flex-shrink-0 p-4 border-r border-black/10 dark:border-white/10 flex flex-col">
                        <div className="flex items-center justify-between px-2 mb-2">
                            <h3 className="text-xs font-bold uppercase text-gray-500">Categories</h3>
                            {viewMode === 'library' && props.handleRefreshTemplateMetadata && (
                                <button
                                    onClick={props.handleRefreshTemplateMetadata}
                                    className="text-gray-400 hover:text-white"
                                    title="Refresh metadata. AI will analyze templates without metadata and add categories, tags, etc."
                                >
                                    <Icon name="arrow-path" className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                        <div className="flex-1 overflow-y-auto pr-2 -mr-4 space-y-1">
                            {['All', 'Favorites'].map(cat => (
                                <button key={cat} onClick={() => { setSelectedCategory(cat); }} className={`w-full text-left p-2 rounded-md text-sm font-semibold flex items-center gap-2 ${selectedCategory === cat ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}>
                                    {cat === 'Favorites' ? <Icon name="star-solid" className="w-4 h-4 text-yellow-400" /> : <Icon name="collection" className="w-4 h-4" />}
                                    <span>{cat}</span>
                                </button>
                            ))}
                            <hr className="border-black/10 dark:border-white/10 my-2" />
                            {Array.from(categoryTree.entries()).map(([parent, children]) => {
                                const isExpanded = !!expandedCategories[parent];
                                return (
                                    <div key={parent}>
                                        <button onClick={() => { setSelectedCategory(parent); setExpandedCategories(p => ({ ...p, [parent]: !p[parent] })); }} className={`w-full text-left p-2 rounded-md text-sm font-semibold flex items-center justify-between group ${selectedCategory.startsWith(parent) ? 'bg-violet-100/50 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300' : 'text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}>
                                            <span className="truncate">{parent}</span>
                                            {children.length > 0 && <Icon name="chevron-down" className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />}
                                        </button>
                                        {isExpanded && children.length > 0 && (
                                            <div className="pl-4 mt-1 space-y-1">
                                                {children.map(child => (
                                                    <button key={child} onClick={() => { setSelectedCategory(`${parent} / ${child}`); }} className={`w-full text-left px-2 py-1 rounded-md text-sm font-medium flex items-center gap-2 ${selectedCategory === `${parent} / ${child}` ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-black/5 dark:hover:bg-white/10'}`}>
                                                        <span className="truncate">{child}</span>
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="mt-2 pt-2 border-t border-black/10 dark:border-white/10">
                            {isAddingCategory ? (
                                <div className="flex gap-1">
                                    <input type="text" value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleCreateCategory()} className="w-full bg-white dark:bg-gray-800 p-1 text-sm rounded border-gray-300 dark:border-gray-600" autoFocus />
                                    <button onClick={handleCreateCategory} className="p-1.5 bg-green-500 text-white rounded"><Icon name="check" className="w-4 h-4"/></button>
                                    <button onClick={() => setIsAddingCategory(false)} className="p-1.5 bg-gray-500 text-white rounded"><Icon name="x" className="w-4 h-4"/></button>
                                </div>
                            ) : (
                                <button onClick={() => setIsAddingCategory(true)} className="w-full flex items-center gap-2 p-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-md">
                                    <Icon name="plus" className="w-4 h-4"/> New Category
                                </button>
                            )}
                        </div>
                    </aside>
                )}
                <main className="flex-1 flex flex-col p-6 bg-gray-50 dark:bg-gray-900">
                    <div className="flex-1 overflow-y-auto">
                         {filteredAndSortedItems.length === 0 && !isProjectsView ? (
                            <div className="text-center py-20 text-gray-500">
                                <p className="font-semibold">No items found</p>
                                <p className="mt-1 text-sm">Try adjusting your filters or search term.</p>
                            </div>
                        ) : (
                            projectsViewMode === 'list' && isProjectsView ? (
                                <div className="space-y-2">
                                    {filteredAndSortedItems.map(item => <ProjectListItem key={item.id} item={item as Presentation} onEditDeck={props.onEditDeck} />)}
                                </div>
                            ) : (
                                <div className={`grid gap-6 ${isCompactView ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10' : 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'}`}>
                                    {filteredAndSortedItems.map(item => {
                                        let cardActiveTab: 'my-library' | 'prior-projects' | 'community';
                                        if (props.viewMode === 'projects') {
                                            cardActiveTab = 'prior-projects';
                                        } else {
                                            const isCommunityItem = 'source' in item && (item.source === 'internal' || item.source === 'external');
                                            cardActiveTab = isCommunityItem ? 'community' : 'my-library';
                                        }
                                        return (
                                            <LibraryCard
                                                key={item.id}
                                                item={item}
                                                {...props}
                                                isCompactView={isCompactView}
                                                activeTab={cardActiveTab}
                                                isSelected={props.selectedIds.has(item.id!)}
                                                onToggleSelection={props.onToggleSelection}
                                                setAiComposerItem={props.setAiComposerItem}
                                            />
                                        )
                                    })}
                                </div>
                            )
                        )}
                    </div>
                </main>
            </div>
        </section>
    );
};
