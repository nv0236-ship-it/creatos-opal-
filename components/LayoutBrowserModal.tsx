
import React, { useState, useMemo } from 'react';
import type { SlideData } from '../design-service';
import { Modal } from './Modal';
import { useLibraryContext } from '../context/LibraryContext';
import { SlideDisplay } from './SlideDisplay';

interface LayoutBrowserModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLayout: (layoutId: string) => void;
}

const LayoutPreviewCard: React.FC<{ layout: SlideData; onSelect: () => void; }> = ({ layout, onSelect }) => {
  return (
    <div onClick={onSelect} className="group cursor-pointer">
      <div className="aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg overflow-hidden border-2 border-gray-300 dark:border-gray-700 group-hover:border-violet-500 transition-all duration-200 shadow-md group-hover:shadow-xl group-hover:-translate-y-1">
        <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
          <SlideDisplay slideData={layout} />
        </div>
      </div>
      <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mt-2 text-center group-hover:text-violet-600 dark:group-hover:text-violet-400 truncate">{layout.name}</p>
    </div>
  );
};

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


export const LayoutBrowserModal: React.FC<LayoutBrowserModalProps> = ({ isOpen, onClose, onSelectLayout }) => {
    const { masterTemplates } = useLibraryContext();
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [headerFilter, setHeaderFilter] = useState<'all' | 'header' | 'footer' | 'header-footer' | 'none'>('all');

    const structuralCategories = useMemo(() => {
        const categoryOrder = ['Full Bleed', 'Columns', 'Rows', 'Grids', 'Asymmetric', 'Shaped'];
        const availableCategories = new Set<string>();
        masterTemplates.forEach(layout => {
            const mainCat = categoryOrder.find(cat => layout.categories?.includes(cat));
            if (mainCat) {
                availableCategories.add(mainCat);
            }
        });
        const sortedAvailable = categoryOrder.filter(cat => availableCategories.has(cat));
        return ['All', ...sortedAvailable];
    }, [masterTemplates]);

    const filteredLayouts = useMemo(() => {
        let layouts = [...masterTemplates];

        // 1. Filter by left sidebar structural category
        if (selectedCategory !== 'All') {
            layouts = layouts.filter(layout => layout.categories?.includes(selectedCategory));
        }

        // 2. Filter by top header/footer tags
        switch (headerFilter) {
            case 'header':
                layouts = layouts.filter(l => l.categories?.includes('Header Layouts'));
                break;
            case 'footer':
                layouts = layouts.filter(l => l.categories?.includes('Footer Layouts'));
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
    }, [masterTemplates, selectedCategory, headerFilter]);

    const layoutsByCategory = useMemo(() => {
        const grouped: Record<string, SlideData[]> = {};
        const categoriesToDisplay = selectedCategory === 'All'
            ? structuralCategories.filter(c => c !== 'All')
            : [selectedCategory];
        
        categoriesToDisplay.forEach(category => {
            const layoutsInThisCategory = filteredLayouts.filter(layout => layout.categories?.includes(category));
            if (layoutsInThisCategory.length > 0) {
                grouped[category] = layoutsInThisCategory;
            }
        });
        return grouped;
    }, [filteredLayouts, structuralCategories, selectedCategory]);

  const handleSelect = (layoutId: string) => {
    onSelectLayout(layoutId);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-7xl h-5/6">
      <div className="flex flex-col h-full">
        <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Select a Layout</h2>
        </header>
        <div className="flex-1 flex overflow-hidden">
          <aside className="w-56 flex-shrink-0 bg-gray-50 dark:bg-gray-900/30 p-4 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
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
          <main className="flex-1 flex flex-col overflow-hidden bg-gray-100 dark:bg-gray-800/30">
             <div className="flex-shrink-0 p-4 border-b border-gray-200 dark:border-gray-700 flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-gray-500 dark:text-gray-400">Filter by:</span>
                <FilterButton isActive={headerFilter === 'all'} onClick={() => setHeaderFilter('all')}>All</FilterButton>
                <FilterButton isActive={headerFilter === 'none'} onClick={() => setHeaderFilter('none')}>Base Layouts</FilterButton>
                <FilterButton isActive={headerFilter === 'header'} onClick={() => setHeaderFilter('header')}>With Header</FilterButton>
                <FilterButton isActive={headerFilter === 'footer'} onClick={() => setHeaderFilter('footer')}>With Footer</FilterButton>
                <FilterButton isActive={headerFilter === 'header-footer'} onClick={() => setHeaderFilter('header-footer')}>Header & Footer</FilterButton>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-8">
                {Object.keys(layoutsByCategory).length > 0 ? (
                    Object.entries(layoutsByCategory).map(([category, layouts]) => {
                        const typedLayouts = layouts as SlideData[];
                        return typedLayouts && typedLayouts.length > 0 && (
                        <section key={category}>
                            <h3 className="text-lg font-bold text-gray-800 dark:text-gray-200 mb-4">{category}</h3>
                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                {typedLayouts.map(layout => (
                                    <LayoutPreviewCard key={layout.id} layout={layout} onSelect={() => handleSelect(layout.id!)} />
                                ))}
                            </div>
                        </section>
                        )
                    })
                ) : (
                    <div className="text-center py-20 text-gray-500">
                        <p>No layouts match the current filters.</p>
                    </div>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </Modal>
  );
};
