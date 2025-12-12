
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { type SlideData, type Presentation, type IconName, type UserProfile, isDeck, type SlideComponent, type ContainerComponent, downloadJson } from '../design-service';
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';
import { TemplatePropertiesModal } from './TemplatePropertiesModal';

interface LibraryCardProps {
    item: SlideData | Presentation;
    activeTab: 'my-library' | 'prior-projects' | 'community';
    onUseSlideTemplate: (template: SlideData) => void;
    onUseDeckTemplate: (deck: Presentation) => void;
    onEditDeck: (deckId: string) => void;
    onUpdateTemplate: (templateId: string, updates: Partial<SlideData>) => void;
    onDeleteTemplate: (templateId: string) => void;
    onDeletePresentation: (presentationId: string) => void;
    setItemToPreview: (item: SlideData | Presentation) => void;
    setItemToCategorize: (item: SlideData | Presentation, action: 'copy' | 'makeLayout') => void;
    highlightedTemplateId: string | null;
    userCategories?: string[];
    onUpdatePresentation?: (presentation: Presentation) => void;
    onDuplicatePresentation?: (presentationId: string) => void;
    onDuplicateSlideTemplate: (templateId: string) => void;
    onSaveAsTemplate?: (presentation: Presentation) => void;
    onSaveSlideAsMaster?: (slide: SlideData) => void;
    onToggleTemplateFavorite: (id: string) => void;
    onTogglePresentationFavorite: (id: string) => void;
    onToggleCommunityFavorite: (item: SlideData | Presentation) => void;
    setItemToManageCategories: (item: SlideData | Presentation) => void;
    isSelected: boolean;
    onToggleSelection: (id: string) => void;
    userProfile: UserProfile;
    setAiComposerItem: (item: SlideData | Presentation) => void;
    onSplitDeck?: (deck: Presentation) => void;
    onEditTemplate?: (template: SlideData | Presentation) => void;
    isCompactView?: boolean;
}

const formatTimeAgo = (date: Date): string => {
    const seconds = Math.floor((new Date().getTime() - date.getTime()) / 1000);
    if (seconds < 60) return "just now";
    const intervals: { [key: string]: number } = {
        year: 31536000,
        month: 2592000,
        day: 86400,
        hour: 3600,
        minute: 60
    };
    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
    }
    return "just now";
}

const MenuItem: React.FC<{icon: IconName, text: string, onClick: () => void, isDelete?: boolean}> = ({icon, text, onClick, isDelete}) => (
    <li>
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm text-left ${isDelete ? 'text-red-500 hover:bg-red-500/10' : 'text-gray-800 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10'}`}
        >
            <Icon name={icon} className="w-4 h-4" />
            <span>{text}</span>
        </button>
    </li>
);

export const LibraryCard: React.FC<LibraryCardProps> = (props) => {
    const { 
        item, activeTab, onUseSlideTemplate, onUseDeckTemplate, onEditDeck, 
        onDeleteTemplate, onDeletePresentation, setItemToCategorize,
        setItemToPreview, onToggleTemplateFavorite, 
        onTogglePresentationFavorite, onToggleCommunityFavorite, setItemToManageCategories,
        onDuplicatePresentation, onSaveAsTemplate,
        onDuplicateSlideTemplate, userProfile, onSaveSlideAsMaster,
        setAiComposerItem, onSplitDeck, onEditTemplate, isCompactView,
        onUpdateTemplate, onUpdatePresentation
    } = props;
    
    const [openMenuId, setOpenMenuId] = useState<string | null>(null);
    const [isEditingName, setIsEditingName] = useState(false);
    const [tempName, setTempName] = useState(item.name || '');
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isPropertiesModalOpen, setIsPropertiesModalOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

     useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const isDeckItem = isDeck(item);
    const isCommunity = activeTab === 'community';
    const isPriorProject = activeTab === 'prior-projects';
    const isMyLibrary = activeTab === 'my-library';
    
    // Check if item is public/community sourced
    const isPublicItem = (item as any).isPublic || (item as any).source === 'community' || item.source === 'external';

    const slideToDisplay = useMemo(() => {
        return isDeckItem ? item.slides[currentIndex] : item;
    }, [isDeckItem, item, currentIndex]);
    
    const handleMenuToggle = (e: React.MouseEvent, itemId: string) => {
        e.stopPropagation();
        setOpenMenuId(itemId === openMenuId ? null : itemId);
    };

    const handleActionAndClose = (action: () => void) => {
        action();
        setOpenMenuId(null);
    };
    
    const handleDownloadJson = () => {
        const exportFileDefaultName = `${(item.name || (isDeckItem ? 'deck' : 'slide')).replace(/ /g, '_')}.json`;
        downloadJson(item, exportFileDefaultName);
    };

    const handleRename = () => {
        if (isDeckItem) {
            props.onUpdatePresentation?.({ ...item, name: tempName });
        } else {
            props.onUpdateTemplate(item.id!, { name: tempName });
        }
        setIsEditingName(false);
    };
    
    const handleTogglePublic = () => {
        const newPublicStatus = !isPublicItem;
        // Use 'external' instead of 'community' to match types.
        const updates: Partial<SlideData> = { 
            isPublic: newPublicStatus, 
            source: newPublicStatus ? 'external' : 'user' 
        };

        if (isDeckItem && onUpdatePresentation) {
            onUpdatePresentation({ ...item, ...updates } as Presentation);
        } else {
            onUpdateTemplate(item.id!, updates);
        }
        alert(`Item is now ${newPublicStatus ? 'Public' : 'Private'}. It may move tabs.`);
    };

    const handlePrev = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isDeckItem) {
            setCurrentIndex(prev => (prev - 1 + item.slides.length) % item.slides.length);
        }
    };
    
    const handleNext = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (isDeckItem) {
            setCurrentIndex(prev => (prev + 1) % item.slides.length);
        }
    };

    if (isCompactView) {
        return (
            <div
                onClick={() => isPriorProject ? onEditDeck(item.id!) : setItemToPreview(item)}
                className="group/card relative cursor-pointer"
            >
                <div className={`aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden border-2 transition-all duration-300 ${props.isSelected ? 'border-violet-500 ring-2 ring-violet-500' : 'border-gray-200 dark:border-gray-700 group-hover/card:border-violet-400'}`}>
                    <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                        <SlideDisplay slideData={slideToDisplay} layoutGridStyle={userProfile.layoutGridStyle} />
                    </div>
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 truncate group-hover/card:text-gray-800 dark:group-hover/card:text-white" title={item.name}>{item.name}</p>
            </div>
        );
    }

    return (
        <div className="group/card relative flex flex-col bg-white dark:bg-[#1F2437] rounded-lg shadow-sm hover:shadow-lg transition-all duration-300 border border-gray-200 dark:border-gray-700">
             <TemplatePropertiesModal 
                isOpen={isPropertiesModalOpen} 
                onClose={() => setIsPropertiesModalOpen(false)} 
                item={item} 
            />
            <div onClick={() => isPriorProject ? onEditDeck(item.id!) : setItemToPreview(item)} className="relative aspect-video rounded-t-lg overflow-hidden cursor-pointer bg-gray-100 dark:bg-gray-800">
                <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                    <SlideDisplay slideData={slideToDisplay} layoutGridStyle={userProfile.layoutGridStyle} />
                </div>
                {isDeckItem && item.slides.length > 1 && (
                    <>
                        <button onClick={handlePrev} className="absolute left-2 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-black/40 text-white opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-black/60">
                            <Icon name="chevron-left" className="w-5 h-5" />
                        </button>
                        <button onClick={handleNext} className="absolute right-2 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full bg-black/40 text-white opacity-0 group-hover/card:opacity-100 transition-opacity hover:bg-black/60">
                            <Icon name="chevron-right" className="w-5 h-5" />
                        </button>
                        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 px-2 py-0.5 rounded-full bg-black/50 text-white text-xs opacity-0 group-hover/card:opacity-100 transition-opacity">
                            {currentIndex + 1} / {item.slides.length}
                        </div>
                    </>
                )}
                <div className="absolute top-2 right-2 flex gap-2">
                    {isPublicItem && (
                        <div className="inline-flex items-center justify-center px-2 py-1 rounded-full text-[10px] font-bold bg-blue-500 text-white shadow-sm" title="Publicly visible">
                            Public
                        </div>
                    )}
                    {item.source === 'internal' && (
                         <div className="inline-flex items-center justify-center px-2 py-1 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-sm" title="Internal Template">
                            Internal
                        </div>
                    )}
                </div>
            </div>
            <div className="p-4">
                {isEditingName ? (
                    <input
                        type="text"
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        onBlur={handleRename}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter') handleRename();
                            if (e.key === 'Escape') {
                                setIsEditingName(false);
                                setTempName(item.name || '');
                            }
                        }}
                        onClick={e => e.stopPropagation()}
                        className="w-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white p-1 rounded-md text-sm border border-violet-500 focus:ring-1 focus:ring-violet-400 focus:outline-none"
                        autoFocus
                    />
                ) : (
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{item.name}</p>
                )}
                 <div className="mt-2 flex items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700/60 text-gray-600 dark:text-gray-300">
                        <Icon name={isPriorProject ? 'device' : 'collection'} className="w-3 h-3"/>
                        {isDeckItem ? 'Deck' : 'Slide'}
                    </div>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                        <img src={userProfile.avatarUrl} alt="user avatar" className="w-6 h-6 rounded-full" />
                        {isDeckItem && 'lastModified' in item ? <span>Last viewed {formatTimeAgo(new Date(item.lastModified))}</span> : null}
                        {!isDeckItem && <span className="capitalize">{item.categories?.[0] || 'Template'}</span>}
                    </div>
                    <div className="relative" ref={openMenuId === item.id ? menuRef : null}>
                        <button onClick={(e) => handleMenuToggle(e, item.id!)} className="p-1.5 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
                            <Icon name="ellipsis-vertical" className="w-5 h-5"/>
                        </button>
                        {openMenuId === item.id && (
                            <div className="absolute right-0 bottom-full mb-2 w-60 bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-white/10 rounded-md shadow-lg p-1 animate-subtle-fade-in z-20">
                                <ul>
                                     <MenuItem icon="text-size" text="Properties" onClick={() => handleActionAndClose(() => setIsPropertiesModalOpen(true))} />
                                     <hr className="my-1 border-gray-200 dark:border-white/10" />
                                     {isPriorProject && (
                                        <>
                                            <MenuItem icon="pencil" text="Open Project" onClick={() => handleActionAndClose(() => onEditDeck(item.id!))} />
                                            <MenuItem icon="sparkles" text="Edit with AI" onClick={() => handleActionAndClose(() => setAiComposerItem(item))} />
                                            <MenuItem icon="pencil" text="Rename" onClick={() => handleActionAndClose(() => setIsEditingName(true))} />
                                            <MenuItem icon={item.isFavorite ? 'star-solid' : 'star'} text={item.isFavorite ? 'Unfavorite' : 'Favorite'} onClick={() => handleActionAndClose(() => onTogglePresentationFavorite(item.id!))} />
                                            <MenuItem icon="plus-circle" text="Duplicate" onClick={() => handleActionAndClose(() => onDuplicatePresentation!(item.id!))} />
                                            <MenuItem icon="collection" text="Save as Template" onClick={() => handleActionAndClose(() => onSaveAsTemplate!(item as Presentation))} />
                                            {onSplitDeck && isDeckItem && <MenuItem icon="scissors" text="Split into Slides..." onClick={() => handleActionAndClose(() => onSplitDeck(item as Presentation))} />}
                                            {isDeckItem && item.slides.length === 1 && (
                                                <MenuItem icon="layout" text="Save as Layout" onClick={() => handleActionAndClose(() => onSaveSlideAsMaster!(item.slides[0]))} />
                                            )}
                                            <MenuItem icon="puzzle-piece" text="Modify Categories..." onClick={() => handleActionAndClose(() => setItemToManageCategories(item))} />
                                            <MenuItem icon="download" text="Download .json" onClick={() => handleActionAndClose(handleDownloadJson)} />
                                            <hr className="my-1 border-gray-200 dark:border-white/10" />
                                            <MenuItem icon="trash" text="Delete Project" onClick={() => handleActionAndClose(() => onDeletePresentation(item.id!))} isDelete />
                                        </>
                                    )}
                                     {isMyLibrary && (
                                        <>
                                            <MenuItem icon="play" text="Use Template" onClick={() => handleActionAndClose(() => isDeckItem ? onUseDeckTemplate(item) : onUseSlideTemplate(item))} />
                                            <MenuItem icon="pencil" text="Edit Template" onClick={() => handleActionAndClose(() => onEditTemplate!(item))} />
                                            <MenuItem icon="sparkles" text="Edit with AI" onClick={() => handleActionAndClose(() => setAiComposerItem(item))} />
                                            <MenuItem icon="pencil" text="Rename" onClick={() => handleActionAndClose(() => setIsEditingName(true))} />
                                            <MenuItem icon={item.isFavorite ? 'star-solid' : 'star'} text={item.isFavorite ? 'Unfavorite' : 'Favorite'} onClick={() => handleActionAndClose(() => onToggleTemplateFavorite(item.id!))} />
                                            <MenuItem icon="puzzle-piece" text="Change Category..." onClick={() => handleActionAndClose(() => setItemToManageCategories(item))} />
                                            <MenuItem icon="download" text="Download .json" onClick={() => handleActionAndClose(handleDownloadJson)} />
                                            {userProfile.isAdmin && (
                                                <MenuItem icon="globe-alt" text={isPublicItem ? "Unpublish" : "Publish to Community"} onClick={() => handleActionAndClose(handleTogglePublic)} />
                                            )}
                                            <MenuItem icon="trash" text="Delete Template" onClick={() => handleActionAndClose(() => {
                                                if (isDeckItem) {
                                                    onDeletePresentation(item.id!);
                                                } else {
                                                    onDeleteTemplate(item.id!);
                                                }
                                            })} isDelete />
                                        </>
                                    )}
                                    {isCommunity && (
                                        <>
                                            <MenuItem icon="play" text="Use Template" onClick={() => handleActionAndClose(() => isDeckItem ? onUseDeckTemplate(item) : onUseSlideTemplate(item))} />
                                            <MenuItem icon="sparkles" text="Edit with AI" onClick={() => handleActionAndClose(() => setAiComposerItem(item))} />
                                            <MenuItem icon="plus-circle" text="Copy to My Library" onClick={() => handleActionAndClose(() => setItemToCategorize(item, 'copy'))} />
                                            <MenuItem icon="download" text="Download .json" onClick={() => handleActionAndClose(handleDownloadJson)} />
                                            {/* Admin Mode Options */}
                                            {userProfile.isAdmin && (
                                                <>
                                                    <hr className="my-1 border-gray-200 dark:border-white/10" />
                                                    <MenuItem icon="pencil" text="Edit (Admin)" onClick={() => handleActionAndClose(() => onEditTemplate!(item))} />
                                                    <MenuItem icon="globe-alt" text="Unpublish (Admin)" onClick={() => handleActionAndClose(handleTogglePublic)} />
                                                    <MenuItem icon="trash" text="Delete (Admin)" onClick={() => handleActionAndClose(() => isDeckItem ? onDeletePresentation(item.id!) : onDeleteTemplate(item.id!))} isDelete />
                                                </>
                                            )}
                                        </>
                                    )}
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};
