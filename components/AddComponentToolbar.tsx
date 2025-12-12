
import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { createPortal } from 'react-dom';
import { Icon } from './icons';

export interface TouchupConfig {
    images: boolean;
    shapes: boolean;
    markers: boolean;
    icons: boolean;
}

export interface TweakConfig {
    orientation: boolean;
    archetype: boolean;
    timelineStyle: boolean;
    theme: boolean;
}

export const AddComponentToolbar: React.FC<{
    onOpenLayoutBrowser: () => void;
    onOpenThemePicker: () => void;
    onApplyLayout: (layoutId: string) => void;
    onApplyTheme: (kitId: string, mode: 'light' | 'dark') => void;
    onOpenDesignIdeas: () => void;
    onOpenInsertHub: () => void;
    isDesignIdeasLoading?: boolean;
    onTransform?: () => void;
    onTouchup?: (config: TouchupConfig) => void;
    onTweak?: (config: TweakConfig) => void;
    onToggleDesignPanel?: () => void;
    isDesignPanelOpen?: boolean;
    onInspectLayouts?: () => void;
}> = ({ 
    onOpenLayoutBrowser, 
    onOpenThemePicker, 
    onApplyLayout, 
    onApplyTheme, 
    onOpenDesignIdeas, 
    onOpenInsertHub, 
    isDesignIdeasLoading, 
    onTransform, 
    onTouchup,
    onTweak,
    onToggleDesignPanel,
    isDesignPanelOpen,
    onInspectLayouts
}) => {
    
    // Configuration State
    const [touchupConfig, setTouchupConfig] = useState<TouchupConfig>({ images: true, shapes: true, markers: true, icons: true });
    const [tweakConfig, setTweakConfig] = useState<TweakConfig>({ orientation: true, archetype: true, timelineStyle: true, theme: true });
    
    // Dropdown Visibility State
    const [activeDropdown, setActiveDropdown] = useState<'touchup' | 'tweak' | null>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const touchupRef = useRef<HTMLDivElement>(null);
    const tweakRef = useRef<HTMLDivElement>(null);

    // Close dropdowns on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                // Also check if we clicked the trigger button, which is handled by the button onClick
                // We rely on stopPropagation in the button click usually, but if the portal is outside...
                // The portal click stopPropagation handles clicks INSIDE the dropdown.
                // Clicks outside (including on the toolbar buttons) will trigger this.
                // However, clicking the toggle button again might close then immediately re-open if not careful.
                // The toggle button's onClick handles the logic, but we need to ensure we don't double-fire.
                // Since the dropdown is in a portal, clicking the trigger button IS "outside" the dropdown ref.
                // So this listener fires.
                // We just need to make sure the toggle button logic checks if it's already open/closed or if we let this listener handle closing.
                // Usually, simplest is: This listener closes ANY open dropdown.
                // The toggle button uses stopPropagation to prevent this listener if clicking the toggle.
                setActiveDropdown(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // Close on resize
    useEffect(() => {
        const handleResize = () => setActiveDropdown(null);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const actionButtonClass = "group relative text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white bg-transparent hover:bg-black/5 dark:hover:bg-white/10 rounded-full flex items-center h-8 px-2.5 text-sm font-semibold transition-all duration-200 active:scale-95 whitespace-nowrap";
    const primaryButtonClass = "group text-white bg-violet-600 hover:bg-violet-500 rounded-full flex items-center gap-2 px-3 py-1.5 text-sm font-bold shadow-lg shadow-violet-500/20 transition-all duration-200 hover:scale-105 active:scale-95 hover:shadow-violet-500/40 whitespace-nowrap";
    const iconButtonClass = "group text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white bg-transparent hover:bg-black/5 dark:hover:bg-white/10 rounded-full flex items-center justify-center w-8 h-8 transition-all duration-200";

    const ConfigDropdown = ({ 
        title, 
        options, 
        onChange, 
        onClose,
        anchorRef
    }: { 
        title: string, 
        options: any, 
        onChange: (key: string, val: boolean) => void,
        onClose: () => void,
        anchorRef: React.RefObject<HTMLDivElement>
    }) => {
        const [coords, setCoords] = useState<{top: number, left: number} | null>(null);

        useLayoutEffect(() => {
            if (anchorRef.current) {
                const rect = anchorRef.current.getBoundingClientRect();
                setCoords({
                    top: rect.bottom + 8,
                    left: rect.left
                });
            }
        }, [anchorRef]);

        if (!coords) return null;

        return createPortal(
            <div 
                ref={dropdownRef}
                style={{ top: coords.top, left: coords.left }}
                className="fixed min-w-[12rem] bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl p-2 z-[100] animate-subtle-fade-in"
                onMouseDown={(e) => e.stopPropagation()} // Prevent closing when clicking inside
            >
                <div className="flex justify-between items-center px-2 pb-2 border-b border-gray-100 dark:border-gray-700 mb-1">
                    <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">{title}</span>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-white"><Icon name="x" className="w-3 h-3"/></button>
                </div>
                {Object.entries(options).map(([key, value]) => {
                    const isChecked = value as boolean;
                    return (
                        <label key={key} className="flex items-center justify-between px-2 py-2 hover:bg-gray-50 dark:hover:bg-white/5 rounded-md cursor-pointer group transition-colors">
                            <span className="text-sm font-medium text-gray-700 dark:text-gray-200 capitalize group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                            <div className="relative">
                                <input 
                                    type="checkbox" 
                                    checked={isChecked} 
                                    onChange={(e) => onChange(key, e.target.checked)}
                                    className="peer sr-only"
                                />
                                <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-200 ${
                                    isChecked 
                                        ? 'bg-violet-600 border-violet-600 shadow-sm' 
                                        : 'bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 group-hover:border-violet-400'
                                }`}>
                                    <Icon 
                                        name="check" 
                                        className={`w-3.5 h-3.5 text-white transition-transform duration-200 ${isChecked ? 'scale-100' : 'scale-0'}`} 
                                        strokeWidth={3}
                                    />
                                </div>
                            </div>
                        </label>
                    );
                })}
            </div>,
            document.body
        );
    };

    return (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 flex flex-nowrap items-center gap-0.5 p-1 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-full shadow-lg dark:shadow-black/40 ring-1 ring-black/5 dark:ring-white/5 max-w-[98vw] overflow-x-auto no-scrollbar">
            
            {/* Insert Button */}
            <button 
                onClick={onOpenInsertHub} 
                title="Insert Component" 
                className={primaryButtonClass}
            >
                <Icon name="plus" className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
                <span>Insert</span>
            </button>

            <div className="w-px h-6 bg-gray-300 dark:bg-white/20 mx-1 flex-shrink-0"></div>

            {/* Touchup (Styling/Details) */}
            {onTouchup && (
                <div ref={touchupRef} className="relative flex items-center group flex-shrink-0">
                    <button 
                        onClick={() => onTouchup(touchupConfig)}
                        title="Adjust styles, images, and details"
                        className={`${actionButtonClass} rounded-r-none pr-1`}
                    >
                        <Icon name="paint-brush" className="w-4 h-4 mr-1.5 transition-transform duration-300 group-hover:-rotate-12" />
                        <span>Touchup</span>
                    </button>
                    <button
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            // Only toggle if we are clicking the chevron specifically
                            setActiveDropdown(activeDropdown === 'touchup' ? null : 'touchup'); 
                        }}
                        onMouseDown={(e) => e.stopPropagation()} // Prevent document listener from closing immediately
                        className="h-8 pl-0.5 pr-2 bg-transparent hover:bg-black/5 dark:hover:bg-white/10 rounded-r-full border-l border-gray-300 dark:border-white/10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                         <Icon name="chevron-down" className="w-3 h-3" />
                    </button>
                    
                    {activeDropdown === 'touchup' && (
                        <ConfigDropdown 
                            title="Touchup Scope"
                            options={touchupConfig}
                            onChange={(key, val) => setTouchupConfig(prev => ({...prev, [key]: val}))}
                            onClose={() => setActiveDropdown(null)}
                            anchorRef={touchupRef}
                        />
                    )}
                </div>
            )}

            {/* Tweak (Structure/Orientation) */}
            {onTweak && (
                <div ref={tweakRef} className="relative flex items-center group flex-shrink-0">
                    <button 
                        onClick={() => onTweak(tweakConfig)}
                        title="Adjust orientation and diagram structure"
                        className={`${actionButtonClass} rounded-r-none pr-1`}
                    >
                        <Icon name="sliders" className="w-4 h-4 mr-1.5 transition-transform duration-300 group-hover:rotate-180" />
                        <span>Tweak</span>
                    </button>
                     <button
                        onClick={(e) => { 
                            e.stopPropagation(); 
                            setActiveDropdown(activeDropdown === 'tweak' ? null : 'tweak'); 
                        }}
                        onMouseDown={(e) => e.stopPropagation()} // Prevent document listener from closing immediately
                        className="h-8 pl-0.5 pr-2 bg-transparent hover:bg-black/5 dark:hover:bg-white/10 rounded-r-full border-l border-gray-300 dark:border-white/10 flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                    >
                         <Icon name="chevron-down" className="w-3 h-3" />
                    </button>

                    {activeDropdown === 'tweak' && (
                        <ConfigDropdown 
                            title="Tweak Scope"
                            options={tweakConfig}
                            onChange={(key, val) => setTweakConfig(prev => ({...prev, [key]: val}))}
                            onClose={() => setActiveDropdown(null)}
                            anchorRef={tweakRef}
                        />
                    )}
                </div>
            )}

            {/* Transform (Layout Shuffle) */}
             {onTransform && (
                <button 
                    onClick={onTransform}
                    onDoubleClick={onOpenLayoutBrowser}
                    title="Transform layout (Double click to browse)"
                    className={`${actionButtonClass} flex-shrink-0`}
                >
                    <Icon name="arrows-right-left" className="w-4 h-4 mr-1.5 transition-transform duration-300 group-hover:scale-110" />
                    <span>Transform</span>
                </button>
            )}

            {/* Revamp (Design Ideas) */}
            <button 
                onClick={onOpenDesignIdeas} 
                title="Generate complete design ideas" 
                className={`${actionButtonClass} flex-shrink-0`}
                disabled={isDesignIdeasLoading}
            >
                {isDesignIdeasLoading ? (
                    <Icon name="arrow-path" className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                    <Icon name="sparkles" className="w-4 h-4 mr-1.5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-12" />
                )}
                <span>Design Ideas</span>
            </button>

            {/* Design Panel Toggle */}
            {(onToggleDesignPanel || onInspectLayouts) && <div className="w-px h-6 bg-gray-300 dark:bg-white/20 mx-1 flex-shrink-0"></div>}
            
            {onInspectLayouts && (
                <button
                    onClick={onInspectLayouts}
                    title="Layout Logic Debugger"
                    className={`${iconButtonClass} flex-shrink-0`}
                >
                    <Icon name="information-circle" className="w-4 h-4" />
                </button>
            )}

            {onToggleDesignPanel && (
                <button 
                    onClick={onToggleDesignPanel}
                    title={isDesignPanelOpen ? "Close Edit Panel" : "Open Edit Panel"}
                    className={`${actionButtonClass} ${isDesignPanelOpen ? 'bg-black/5 dark:bg-white/10 text-gray-900 dark:text-white' : ''} !px-2.5 flex-shrink-0`}
                >
                    <Icon name="sliders" className="w-4 h-4 transition-transform duration-300 group-hover:rotate-90" />
                </button>
            )}
        </div>
    );
};
