
import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { SlideData, UserProfile } from '../design-service';
import { Icon } from './icons';
import { SlideDisplay } from './SlideDisplay';

interface LayoutsManagerProps {
    layoutTemplates: SlideData[];
    onDeleteItem: (templateId: string) => void;
    onPreviewItem: (template: SlideData) => void;
    onCreateNewLayout: () => void;
    userProfile: UserProfile;
    onUpdateProfile: (profile: UserProfile) => void;
    onImportLayouts?: (files: File[]) => void;
}

const FilterButton: React.FC<{ isActive: boolean; onClick: () => void; children: React.ReactNode; }> = ({ isActive, onClick, children }) => (
    <button
        onClick={onClick}
        className={`px-3 py-1.5 text-xs font-semibold rounded-full transition-colors ${
            isActive
                ? 'bg-violet-600 text-white'
                : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-gray-200'
        }`}
    >
        {children}
    </button>
);

const CategoryHeader: React.FC<{ category: string; count: number; isExpanded: boolean; onToggle: () => void; }> = ({ category, count, isExpanded, onToggle }) => (
    <button onClick={onToggle} className="flex items-center gap-2 mb-2 group w-full text-left">
        <Icon name="chevron-right" className={`w-5 h-5 text-gray-500 dark:text-gray-400 transform transition-transform ${isExpanded ? 'rotate-90' : ''}`} />
        <h3 className="text-xl font-bold text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">{category}</h3>
        <span className="text-sm font-medium text-gray-500 bg-gray-200 dark:bg-gray-700/50 px-2 py-0.5 rounded-full">{count}</span>
    </button>
);

export const LayoutsManager: React.FC<LayoutsManagerProps> = ({ 
    layoutTemplates, 
    onDeleteItem, 
    onPreviewItem, 
    onCreateNewLayout, 
    userProfile,
    onUpdateProfile,
    onImportLayouts
}) => {
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [headerFilter, setHeaderFilter] = useState<'all' | 'header' | 'footer' | 'header-footer' | 'none'>('all');
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
    const [isStylePopoverOpen, setIsStylePopoverOpen] = useState(false);
    const stylePopoverRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const gridStyle = useMemo(() => userProfile.layoutGridStyle || { color: '#cbd5e1', width: 2, style: 'dashed' }, [userProfile.layoutGridStyle]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (stylePopoverRef.current && !stylePopoverRef.current.contains(event.target as Node)) {
                setIsStylePopoverOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const structuralCategories = useMemo(() => {
        const categoryOrder = ['Full Bleed', 'Columns', 'Rows', 'Grids', 'Asymmetric', 'Shaped'];
        const availableCategories = new Set<string>();
        layoutTemplates.forEach(layout => {
            const mainCat = categoryOrder.find(cat => layout.categories?.includes(cat));
            if (mainCat) {
                availableCategories.add(mainCat);
            }
        });
        const sortedAvailable = categoryOrder.filter(cat => availableCategories.has(cat));
        return ['All', ...sortedAvailable];
    }, [layoutTemplates]);
    
    useEffect(() => {
        const initialExpansionState: Record<string, boolean> = {};
        structuralCategories.forEach(cat => {
            if (cat !== 'All') {
                initialExpansionState[cat] = true;
            }
        });
        setExpandedCategories(initialExpansionState);
    }, [structuralCategories]);

    const styledLayouts = useMemo(() => {
        return layoutTemplates.map(layout => {
            const newLayout = JSON.parse(JSON.stringify(layout));
            newLayout.components.forEach((comp: any) => {
                if (comp.type === 'container' && comp.border) {
                    comp.border = { ...gridStyle };
                }
            });
            return newLayout;
        });
    }, [layoutTemplates, gridStyle]);

    const filteredLayouts = useMemo(() => {
        let layouts = [...styledLayouts];

        if (selectedCategory !== 'All') {
            layouts = layouts.filter(layout => layout.categories?.includes(selectedCategory));
        }

        switch (headerFilter) {
            case 'header':
                layouts = layouts.filter(l => l.categories?.includes('Header Layouts') && !l.categories?.includes('Header & Footer Layouts'));
                break;
            case 'footer':
                layouts = layouts.filter(l => l.categories?.includes('Footer Layouts') && !l.categories?.includes('Header & Footer Layouts'));
                break;
            case 'header-footer':
                layouts = layouts.filter(l => l.categories?.includes('Header & Footer Layouts'));
                break;
            case 'none':
                layouts = layouts.filter(l =>
                    !l.categories?.includes('Header Layouts') &&
                    !l.categories?.includes('Footer Layouts') &&
                    !l.categories?.includes('Header & Footer Layouts')
                );
                break;
            case 'all':
            default:
                break;
        }

        return layouts;
    }, [styledLayouts, selectedCategory, headerFilter]);

    const layoutsByCategory = useMemo(() => {
        const categoryOrder = ['Full Bleed', 'Columns', 'Rows', 'Grids', 'Asymmetric', 'Shaped'];
        return filteredLayouts.reduce((acc, layout) => {
            const mainCat = categoryOrder.find(cat => layout.categories?.includes(cat)) || 'Other';
             if (!acc[mainCat]) {
                acc[mainCat] = [];
            }
            acc[mainCat].push(layout);
            return acc;
        }, {} as Record<string, SlideData[]>);
    }, [filteredLayouts]);

    const toggleCategoryExpansion = (category: string) => {
        setExpandedCategories(prev => ({ ...prev, [category]: !prev[category] }));
    };

    const handleGridStyleChange = (updates: Partial<UserProfile['layoutGridStyle']>) => {
        onUpdateProfile({
            ...userProfile,
            layoutGridStyle: {
                ...gridStyle,
                ...updates
            } as { color: string; width: number; style: 'solid' | 'dashed' }
        });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0 && onImportLayouts) {
            onImportLayouts(Array.from(e.target.files));
            e.target.value = '';
        }
    };

    const renderLayoutGrid = (layouts: SlideData[]) => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {layouts.map(template => (
                <div key={template.id} className="group relative">
                    <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700 shadow-md group-hover:shadow-xl transition-shadow">
                        <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                            <SlideDisplay slideData={template} />
                        </div>
                        <div className="absolute inset-0 bg-black/70 flex flex-col gap-2 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => onPreviewItem(template)} className="bg-white/10 hover:bg-white/20 text-white text-xs font-bold px-3 py-1.5 rounded-full">
                                Preview
                            </button>
                        </div>
                    </div>
                    <div className="flex justify-between items-start mt-2">
                        <p className="font-semibold text-gray-800 dark:text-gray-200 text-sm truncate pr-2">{template.name}</p>
                        <button onClick={() => onDeleteItem(template.id!)} className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                            <Icon name="trash" className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            ))}
        </div>
    );

    return (
        <section className="h-full flex flex-col">
            <div className="flex-shrink-0 flex items-center justify-between mb-6 pb-4 border-b border-black/10 dark:border-white/10">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Layouts</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Reusable slide structures that can be applied to any theme.</p>
                </div>
                <div className="flex items-center gap-2">
                    {onImportLayouts && (
                        <>
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" multiple />
                            <button 
                                onClick={() => fileInputRef.current?.click()}
                                className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg px-4 py-2 flex items-center gap-2 shadow-sm transition-colors"
                            >
                                <Icon name="upload" className="w-5 h-5" />
                                Import
                            </button>
                        </>
                    )}
                    <div className="relative" ref={stylePopoverRef}>
                        <button onClick={() => setIsStylePopoverOpen(o => !o)} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg px-4 py-2 flex items-center gap-2 shadow-sm transition-colors" title="Grid Style Settings">
                            <Icon name="gear" className="w-5 h-5" />
                        </button>
                        {isStylePopoverOpen && (
                            <div className="absolute top-full right-0 mt-2 w-64 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-2xl p-4 z-10 animate-subtle-fade-in space-y-4">
                                <h4 className="text-sm font-bold text-gray-800 dark:text-white">Grid Style</h4>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm text-gray-600 dark:text-gray-300">Color</label>
                                    <input type="color" value={gridStyle.color} onChange={e => handleGridStyleChange({ color: e.target.value })} className="w-8 h-8 p-0 border-none rounded cursor-pointer" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm text-gray-600 dark:text-gray-300">Thickness (px)</label>
                                    <input type="number" min="1" max="5" value={gridStyle.width} onChange={e => handleGridStyleChange({ width: parseInt(e.target.value, 10) || 1 })} className="w-16 bg-gray-100 dark:bg-gray-700 p-1 text-sm rounded border-gray-300 dark:border-gray-500" />
                                </div>
                                <div className="flex items-center justify-between">
                                    <label className="text-sm text-gray-600 dark:text-gray-300">Style</label>
                                    <div className="flex items-center gap-1 bg-gray-200 dark:bg-gray-700/50 p-1 rounded-md">
                                        <button onClick={() => handleGridStyleChange({ style: 'solid' })} className={`px-2 py-0.5 text-xs rounded ${gridStyle.style === 'solid' ? 'bg-white dark:bg-gray-600' : ''}`}>Solid</button>
                                        <button onClick={() => handleGridStyleChange({ style: 'dashed' })} className={`px-2 py-0.5 text-xs rounded ${gridStyle.style === 'dashed' ? 'bg-white dark:bg-gray-600' : ''}`}>Dashed</button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                    <button onClick={onCreateNewLayout} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-lg px-4 py-2 flex items-center gap-2 shadow-sm transition-colors">
                        <Icon name="plus" className="w-5 h-5" />
                        New Layout
                    </button>
                </div>
            </div>

            <div className="flex-1 flex overflow-hidden">
                <aside className="w-56 flex-shrink-0 bg-gray-50 dark:bg-[#111827] p-4 border-r border-t border-b border-l border-black/10 dark:border-white/10 rounded-l-lg overflow-y-auto">
                    <h3 className="text-xs font-bold uppercase text-gray-500 px-2 mb-2">Structure</h3>
                    <nav className="space-y-1">
                        {structuralCategories.map(cat => (
                            <button
                                key={cat}
                                onClick={() => setSelectedCategory(cat)}
                                className={`w-full text-left p-2 rounded-md text-sm font-semibold transition-colors ${selectedCategory === cat ? 'bg-violet-100 text-violet-700 dark:bg-violet-600 dark:text-white' : 'text-gray-700 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10'}`}
                            >
                                {cat}
                            </button>
                        ))}
                    </nav>
                </aside>
                
                <main className="flex-1 flex flex-col bg-white dark:bg-gray-900 border-t border-r border-b border-black/10 dark:border-white/10 rounded-r-lg">
                    <div className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">Filter by:</span>
                        <FilterButton isActive={headerFilter === 'all'} onClick={() => setHeaderFilter('all')}>All</FilterButton>
                        <FilterButton isActive={headerFilter === 'none'} onClick={() => setHeaderFilter('none')}>Base Layouts</FilterButton>
                        <FilterButton isActive={headerFilter === 'header'} onClick={() => setHeaderFilter('header')}>With Header</FilterButton>
                        <FilterButton isActive={headerFilter === 'footer'} onClick={() => setHeaderFilter('footer')}>With Footer</FilterButton>
                        <FilterButton isActive={headerFilter === 'header-footer'} onClick={() => setHeaderFilter('header-footer')}>Header & Footer</FilterButton>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6">
                        {filteredLayouts.length === 0 ? (
                            <div className="text-center py-20 text-gray-500">
                                <p>No layouts match the current filters.</p>
                            </div>
                        ) : (
                            <div className="space-y-8">
                                {selectedCategory !== 'All' 
                                    ? renderLayoutGrid(filteredLayouts)
                                    : Object.entries(layoutsByCategory)
                                        .sort(([catA], [catB]) => structuralCategories.indexOf(catA) - structuralCategories.indexOf(catB))
                                        .map(([category, layouts]) => {
                                            if (!layouts || (layouts as SlideData[]).length === 0 || category === 'Other') return null;
                                            const isExpanded = expandedCategories[category] ?? false;
                                            return (
                                                <section key={category}>
                                                    <CategoryHeader
                                                        category={category}
                                                        count={(layouts as SlideData[]).length}
                                                        isExpanded={isExpanded}
                                                        onToggle={() => toggleCategoryExpansion(category)}
                                                    />
                                                    {isExpanded && renderLayoutGrid(layouts as SlideData[])}
                                                </section>
                                            );
                                        })
                                }
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </section>
    );
};
