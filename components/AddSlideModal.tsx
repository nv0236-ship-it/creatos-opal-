
import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { type SlideData, type Presentation, isDeck, getSearchableContentSummary, performSemanticSearch } from '../design-service';
import { Icon } from './icons';
import { SlideDisplay } from './SlideDisplay';
import { useLibraryContext } from '../context/LibraryContext';
import { usePresentationContext } from '../context/PresentationContext';
import { Modal } from './Modal';

interface AddSlideModalProps {
    isOpen: boolean;
    onClose: () => void;
    presentation: Presentation;
    onAddSlides: (slides: SlideData[]) => void;
    onAddBlankSlide: () => void;
}

interface SearchableSlide extends SlideData {
    sourceType: 'template' | 'presentation' | 'document';
    sourceName?: string;
}
interface SearchableDeck extends Presentation {
    sourceType: 'deck-template';
}
type SearchableItem = SearchableSlide | SearchableDeck;
interface CategorizedRecommendations {
    [category: string]: SearchableItem[];
}


const TemplateCard: React.FC<{
    item: SearchableItem;
    isSelected: boolean;
    onSelect: () => void;
}> = ({ item, isSelected, onSelect }) => {
    const isDeckItem = isDeck(item);
    const slideToDisplay = isDeckItem ? item.slides[0] : (item as SearchableSlide);
    const title = item.name || 'Untitled';
    let description = '';
    
    if (isDeckItem) {
        description = `${item.slides.length} slides`;
    } else if ((item as SearchableSlide).sourceType === 'document') {
        description = `From: ${(item as SearchableSlide).sourceName}`;
    } else {
        description = (item as SearchableSlide).description || '';
    }
    
    return (
        <button
            onClick={onSelect}
            className={`flex-shrink-0 w-48 aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg overflow-hidden border-2 transition-colors relative group ${isSelected ? 'border-violet-500' : 'border-gray-300 dark:border-gray-700 hover:border-gray-400 dark:hover:border-gray-600'}`}
        >
            <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                <SlideDisplay slideData={slideToDisplay} />
            </div>
            <div className="absolute inset-0 bg-black/60 dark:bg-black/70 flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity p-2 text-center">
                 <p className="font-bold text-white text-sm">{title}</p>
                 {description && <p className="text-xs text-gray-300 mt-1 truncate w-full" title={description}>{description}</p>}
            </div>
             {isSelected && 
                <div className="absolute top-2 right-2 bg-violet-600 rounded-full p-1 pointer-events-none z-10">
                    <Icon name="check" className="w-4 h-4 text-white" />
                </div>
            }
            {isDeckItem && (
                 <div className="absolute top-2 left-2 text-white text-[10px] font-bold px-2 py-0.5 rounded z-10 bg-sky-600/80">
                    DECK
                </div>
            )}
            {(item as SearchableSlide).sourceType === 'document' && (
                 <div className="absolute top-2 left-2 text-white text-[10px] font-bold px-2 py-0.5 rounded z-10 bg-emerald-600/80">
                    DOC
                </div>
            )}
        </button>
    )
};

export const AddSlideModal: React.FC<AddSlideModalProps> = ({ isOpen, onClose, presentation, onAddSlides, onAddBlankSlide }) => {
    const { userSlideTemplates, userDeckTemplates, communityDeckTemplates, communitySlideTemplates, sourceDocuments } = useLibraryContext();
    const { userPresentations, handleEnterAddSlideMode, startSingleSlideCreation } = usePresentationContext();

    const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [isSearching, setIsSearching] = useState(false);
    const [aiSearchResults, setAiSearchResults] = useState<SearchableItem[]>([]);
    
    const handleStartOver = useCallback(() => {
        setSelectedTemplateIds([]);
        setSearchTerm('');
        setAiSearchResults([]);
    }, []);
    
    const resetAndClose = useCallback(() => {
        handleStartOver();
        onClose();
    }, [handleStartOver, onClose]);

    useEffect(() => {
        if (!isOpen) {
            handleStartOver();
        }
    }, [isOpen, handleStartOver]);
    
    const allSearchableItems = useMemo((): SearchableItem[] => {
        const presentationSlides: SearchableSlide[] = userPresentations
            .filter(p => p.type === 'presentation')
            .flatMap(p => 
                p.slides.map((s, slideIndex) => ({
                    ...s, 
                    id: s.id || `gen-pres-slide-${p.id}-${slideIndex}`, 
                    name: s.name || 'Untitled Slide',
                    sourceType: 'presentation',
                    sourceName: p.name
                }))
            );

        const templateSlides: SearchableSlide[] = userSlideTemplates.filter(t => t.id).map(t => ({
            ...t,
            id: t.id!,
            sourceType: 'template'
        }));

        const userDecks: SearchableDeck[] = userDeckTemplates
            .map(p => ({ ...p, sourceType: 'deck-template' }));
        
        const communityDecks: SearchableDeck[] = communityDeckTemplates.map(p => ({
            ...p,
            sourceType: 'deck-template'
        }));

        // Flatten source documents
        const docSlides: SearchableSlide[] = sourceDocuments.flatMap(doc => 
            doc.extractedSlides.map((s, i) => ({
                ...s,
                id: s.id || `doc-slide-${doc.id}-${i}`,
                name: s.name || `Slide ${i + 1}`,
                sourceType: 'document',
                sourceName: doc.name
            }))
        );

        const allItems: SearchableItem[] = [...templateSlides, ...userDecks, ...communityDecks, ...presentationSlides, ...docSlides];
        
        const uniqueItems: SearchableItem[] = [];
        const seenIds = new Set<string>();

        for (const item of allItems) {
            if (item.id && !seenIds.has(item.id)) {
                uniqueItems.push(item);
                seenIds.add(item.id);
            }
        }
        return uniqueItems;
    }, [userSlideTemplates, userDeckTemplates, communityDeckTemplates, userPresentations, sourceDocuments]);
    
    useEffect(() => {
        if (searchTerm.trim().length > 2) {
            const handleSearch = async () => {
                setIsSearching(true);
                const itemsToSearch = allSearchableItems.map(item => ({
                    id: item.id!,
                    name: item.name,
                    summary: getSearchableContentSummary(item)
                }));
                const rankedIds = await performSemanticSearch(searchTerm, itemsToSearch);
                
                const itemMap = new Map(allSearchableItems.map(item => [item.id, item]));
                const rankedItems = rankedIds.map(id => itemMap.get(id)).filter((i): i is SearchableItem => !!i);

                setAiSearchResults(rankedItems);
                setIsSearching(false);
            };
            const debounce = setTimeout(handleSearch, 500); // Debounce API calls
            return () => clearTimeout(debounce);
        } else {
            setAiSearchResults([]);
        }
    }, [searchTerm, allSearchableItems]);
    
    const { recommendationCategories, quickStartItems } = useMemo(() => {
        const isNewDeck = presentation.slides.length <= 1;
        const categories: CategorizedRecommendations = {};
        
        const starterNames = ['title', 'agenda', 'section header'];
        const localQuickStartItems = allSearchableItems.filter(item => 
            !isDeck(item) && item.sourceType === 'template' && starterNames.some(name => item.name?.toLowerCase().includes(name))
        ).slice(0, 3);
        
        if (isNewDeck) {
            categories["Popular Deck Templates"] = allSearchableItems.filter(isDeck).slice(0, 8);
            
            const docSlides = allSearchableItems.filter(item => !isDeck(item) && item.sourceType === 'document');
            if (docSlides.length > 0) {
                 categories["From Knowledge Base"] = docSlides.slice(0, 10);
            }

            const popularSingleSlides = ['comparison', 'quote', 'team', 'timeline', 'chart', 'image', 'features'];
            categories["Useful Single Slides"] = allSearchableItems.filter(item => 
                !isDeck(item) && item.sourceType === 'template' && popularSingleSlides.some(name => item.name?.toLowerCase().includes(name))
            ).slice(0, 8);
        } else {
            const presentationContent = [presentation.name, ...presentation.slides.map(s => s.name || '')].join(' ').toLowerCase();
            const keywords = presentationContent.split(/\s+/).filter(w => w.length > 3);
            const scoredItems = allSearchableItems
                .map(item => {
                    let score = 0;
                    const itemContent = item.name?.toLowerCase() || '';
                    keywords.forEach(kw => { if (itemContent.includes(kw)) score++; });
                    // Boost knowledge base items if they match
                    if ((item as any).sourceType === 'document') score += 1;
                    return { item, score };
                })
                .filter(item => item.score > 0)
                .sort((a, b) => b.score - a.score)
                .map(item => item.item);
            
            categories["Suggested Based on Your Content"] = scoredItems.slice(0, 10);
            
             // Explicitly show documents section if available
            const docSlides = allSearchableItems.filter(item => !isDeck(item) && item.sourceType === 'document');
            if (docSlides.length > 0) {
                 categories["From Knowledge Base"] = docSlides.slice(0, 8);
            }
            
            categories["From Your Other Projects"] = allSearchableItems.filter(item => (item as any).sourceType === 'presentation' && (item as any).sourceName !== presentation.name).slice(0, 8);
        }

        return {
            recommendationCategories: Object.fromEntries(Object.entries(categories).filter(([_, items]) => items.length > 0)),
            quickStartItems: localQuickStartItems
        };
    }, [presentation, allSearchableItems]);


    const handleSelectTemplate = (templateId: string) => {
        setSelectedTemplateIds(prev =>
            prev.includes(templateId) ? prev.filter(id => id !== templateId) : [...prev, templateId]
        );
    };
    
    const handleAddSelectedSlides = () => {
        const slidesToAdd: SlideData[] = [];
        selectedTemplateIds.forEach(id => {
            const item = allSearchableItems.find(i => i.id === id);
            if (item) {
                if (isDeck(item)) { // It's a deck
                    const deckSlides = JSON.parse(JSON.stringify(item.slides));
                    slidesToAdd.push(...deckSlides);
                } else { // It's a single slide
                    slidesToAdd.push(item as SlideData);
                }
            }
        });

        if (slidesToAdd.length > 0) {
            onAddSlides(slidesToAdd);
            resetAndClose();
        }
    };

    const { selections, totalSlides } = useMemo(() => {
        const selectionsCount = selectedTemplateIds.length;
        let slidesCount = 0;

        selectedTemplateIds.forEach(id => {
            const item = allSearchableItems.find(i => i.id === id);
            if (item) {
                if (isDeck(item)) {
                    slidesCount += item.slides.length;
                } else { // It's a single slide
                    slidesCount += 1;
                }
            }
        });

        return { selections: selectionsCount, totalSlides: slidesCount };
    }, [selectedTemplateIds, allSearchableItems]);
    
    const blankSlideTemplate: SlideData = {id: 'blank-slide', name: "Blank Slide", description: "Start with a clean slate.", palette: { background: "#ffffff", text: "#111827", primary: "#8b5cf6", secondary: "#9ca3af" }, components: []};

    const handleAddBlankClick = () => {
        onAddBlankSlide();
        resetAndClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={resetAndClose} containerClassName="max-w-7xl">
            <div className="relative flex flex-col max-h-[95vh] h-full">
                <header className="p-6 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                    <div className="flex justify-between items-start">
                        <div>
                            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Add Slide</h2>
                            <p className="text-gray-500 dark:text-gray-400">Choose a slide from your library, knowledge base, or start blank.</p>
                        </div>
                    </div>
                </header>

                <main className="p-6 flex-1 overflow-y-auto bg-gray-50 dark:bg-gray-900/50">
                    <div className="space-y-8">
                        <div className="flex justify-between items-center -mt-2">
                            <h3 className="text-lg font-semibold text-gray-700 dark:text-gray-300">
                                {searchTerm ? `Search Results for "${searchTerm}"` : 'Add a Slide'}
                            </h3>
                            <div className="relative w-64">
                                <input
                                    type="search"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    placeholder="Search library & docs..."
                                    className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full py-2 pl-10 pr-4 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500"
                                />
                                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                                    <Icon name="search" className="w-5 h-5" />
                                </div>
                            </div>
                        </div>
                        {isSearching ? (
                            <div className="flex items-center justify-center py-8">
                                <Icon name="arrow-path" className="w-6 h-6 animate-spin text-violet-500" />
                                <p className="ml-3 text-gray-500">Performing deep search...</p>
                            </div>
                        ) : searchTerm ? (
                            <div className="flex flex-wrap gap-4">
                                {aiSearchResults.map(item => (
                                    <TemplateCard key={item.id} item={item} isSelected={selectedTemplateIds.includes(item.id!)} onSelect={() => handleSelectTemplate(item.id!)} />
                                ))}
                                {aiSearchResults.length === 0 && !isSearching && <p className="text-gray-500 w-full text-center py-8">No results found for "{searchTerm}".</p>}
                            </div>
                        ) : (
                            <>
                                <section>
                                    <h4 className="text-md font-semibold text-gray-500 dark:text-gray-400 mb-3">Quick Start</h4>
                                    <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
                                        <TemplateCard item={blankSlideTemplate as SearchableSlide} isSelected={false} onSelect={handleAddBlankClick} />
                                        {quickStartItems.map(item => (
                                            <TemplateCard key={item.id} item={item} isSelected={selectedTemplateIds.includes(item.id!)} onSelect={() => handleSelectTemplate(item.id!)} />
                                        ))}
                                    </div>
                                </section>
                                
                                {Object.entries(recommendationCategories).map(([category, items]) => (
                                    <section key={category}>
                                        <h4 className="text-md font-semibold text-gray-500 dark:text-gray-400 mb-3">{category}</h4>
                                        <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
                                            {(items as SearchableItem[]).map(item => (
                                                <TemplateCard key={item.id} item={item} isSelected={selectedTemplateIds.includes(item.id!)} onSelect={() => handleSelectTemplate(item.id!)} />
                                            ))}
                                        </div>
                                    </section>
                                ))}
                            </>
                        )}
                    </div>
                </main>
                
                <footer className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div>
                        <button
                            onClick={() => { handleEnterAddSlideMode(presentation.id); onClose(); }}
                            className="text-sm font-semibold text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-500 transition-colors flex items-center gap-2"
                            title="Leave the editor and go to the full library view"
                        >
                            <Icon name="collection" className="w-5 h-5"/>
                            <span>View Full Library</span>
                        </button>
                    </div>
                    <div className="flex items-center gap-4">
                        {selections > 0 && (
                            <div className="text-right text-sm">
                                <p className="font-semibold text-gray-800 dark:text-gray-200">{totalSlides} slide{totalSlides !== 1 ? 's' : ''}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">from {selections} selection{selections !== 1 ? 's' : ''}</p>
                            </div>
                        )}
                        <button 
                            onClick={handleAddSelectedSlides}
                            disabled={selections === 0}
                            className="bg-violet-600 hover:bg-violet-500 disabled:bg-gray-400 dark:disabled:bg-gray-600 text-white font-bold py-3 px-6 rounded-lg transition-colors"
                        >
                            Add
                        </button>
                    </div>
                </footer>
            </div>
        </Modal>
    );
};
