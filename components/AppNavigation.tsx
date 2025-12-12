
import React, { useState, useRef } from 'react';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { usePresentationContext } from '../context/PresentationContext';
import { useLibraryContext } from '../context/LibraryContext';
import { Icon } from './icons';
import { exportPresentationToPPT, type View, type IconName } from '../design-service';

interface SidebarItem {
    view: View;
    icon: IconName;
    label: string;
}

interface AppNavigationProps {
    isAiPanelOpen: boolean;
    setIsAiPanelOpen: (isOpen: boolean) => void;
    onShowLandingPage: () => void;
}

export const AppNavigation: React.FC<AppNavigationProps> = ({ isAiPanelOpen, setIsAiPanelOpen, onShowLandingPage }) => {
    const { 
        view, navigateTo, setIsProfileModalOpen, setIsInsertHubOpen 
    } = useUIContext();
    
    const { userProfile } = useUserContext();
    
    const { 
        activePresentation, handleCreateBlankPresentation, 
        handleCreateStreamingPresentation 
    } = usePresentationContext();
    
    const { 
        handleImportTemplates, handleImportLayouts, handleImportTheme,
        handleImportSvgPresets, handleImportStarterPack, handleUploadDatabaseBackup,
        handleExportTemplatesForSupabase, handleExportStarterPack
    } = useLibraryContext();

    const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    
    // Refs
    const actionsMenuRef = useRef<HTMLDivElement>(null);
    const importTemplatesInputRef = useRef<HTMLInputElement>(null);
    const importLayoutsInputRef = useRef<HTMLInputElement>(null);
    const importThemeInputRef = useRef<HTMLInputElement>(null);
    const importSvgPresetsInputRef = useRef<HTMLInputElement>(null);
    const importStarterPackInputRef = useRef<HTMLInputElement>(null);
    const uploadBackupInputRef = useRef<HTMLInputElement>(null);

    // Click Outside Handler
    React.useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
                setIsActionsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    // File Handlers
    const handleTemplatesFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) { handleImportTemplates(Array.from(e.target.files)); e.target.value = ''; }
    };
    const handleLayoutsFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) { handleImportLayouts(Array.from(e.target.files)); e.target.value = ''; }
    };
    const handleThemeFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) { handleImportTheme(Array.from(e.target.files)); e.target.value = ''; }
    };
    const handleSvgPresetsFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) { handleImportSvgPresets(Array.from(e.target.files)); e.target.value = ''; }
    };
    const handleStarterPackFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) { handleImportStarterPack(Array.from(e.target.files)); e.target.value = ''; }
    };
    const handleBackupFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) { handleUploadDatabaseBackup(e.target.files[0]); e.target.value = ''; }
    };

    const handleExportToPPT = async () => {
        if (!activePresentation) return;
        setIsExporting(true);
        setIsActionsMenuOpen(false);
        try {
            await exportPresentationToPPT(activePresentation);
        } catch (error) {
            console.error('Failed to export presentation:', error);
            alert(`An error occurred during export: ${error instanceof Error ? error.message : 'Unknown error'}`);
        } finally {
            setIsExporting(false);
        }
    };

    const sidebarItems: SidebarItem[] = [
        { view: 'HOME', icon: 'home', label: 'Home' },
        { view: 'TEMPLATE_LIBRARY', icon: 'book-open', label: 'Templates' },
        { view: 'BRAND_HUB', icon: 'puzzle-piece', label: 'Design System' },
        { view: 'KNOWLEDGE_BASE', icon: 'collection', label: 'Knowledge' },
        { view: 'TOOLS', icon: 'gear', label: 'Tools' },
    ];

    return (
        <aside className="w-20 bg-gray-100 dark:bg-[#111827] flex flex-col items-center py-4 gap-4 border-r border-black/10 dark:border-white/10 flex-shrink-0 z-40">
            {/* Hidden Inputs */}
            <input type="file" ref={importTemplatesInputRef} onChange={handleTemplatesFileSelected} className="hidden" accept=".json" multiple />
            <input type="file" ref={importLayoutsInputRef} onChange={handleLayoutsFileSelected} className="hidden" accept=".json" multiple />
            <input type="file" ref={importThemeInputRef} onChange={handleThemeFileSelected} className="hidden" accept=".json" multiple />
            <input type="file" ref={importSvgPresetsInputRef} onChange={handleSvgPresetsFileSelected} className="hidden" accept=".json" multiple />
            <input type="file" ref={importStarterPackInputRef} onChange={handleStarterPackFileSelected} className="hidden" accept=".json" multiple />
            <input type="file" ref={uploadBackupInputRef} onChange={handleBackupFileSelected} className="hidden" accept=".json" />

            {/* Action Menu */}
            <div className="relative" ref={actionsMenuRef}>
                <button onClick={() => setIsActionsMenuOpen(!isActionsMenuOpen)} className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-white/10" title="Actions">
                    <Icon name="sparkles" className="w-8 h-8 text-gray-700 dark:text-gray-300" />
                </button>
                {isActionsMenuOpen && (
                    <div className="absolute top-0 left-full ml-2 w-72 bg-white dark:bg-[#1F2437] border border-black/10 dark:border-white/10 rounded-lg shadow-2xl p-2 animate-subtle-fade-in z-50">
                        <ul>
                            <li>
                                <button onClick={() => { handleCreateBlankPresentation(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="plus" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">New Presentation</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Start a new presentation deck.</p>
                                    </div>
                                </button>
                            </li>
                            <li>
                                <button onClick={() => { onShowLandingPage(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="globe-alt" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">View Landing Page</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Go back to the start screen.</p>
                                    </div>
                                </button>
                            </li>
                            <li className="my-1 h-px bg-gray-200 dark:bg-white/10"></li>
                            <li>
                                <button
                                    onClick={handleExportToPPT}
                                    disabled={!activePresentation || isExporting}
                                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    <Icon name="download" className={`w-5 h-5 text-gray-500 dark:text-gray-400 ${isExporting ? 'animate-spin' : ''}`} />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">{isExporting ? 'Exporting...' : 'Export to PPT'}</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">{isExporting ? 'Please wait...' : 'Save as a .pptx file.'}</p>
                                    </div>
                                </button>
                            </li>
                            <li className="my-1 h-px bg-gray-200 dark:bg-white/10"></li>
                            <li>
                                <button onClick={() => { importTemplatesInputRef.current?.click(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="upload" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">Import Templates</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Add custom templates to your library.</p>
                                    </div>
                                </button>
                            </li>
                             <li>
                                <button onClick={() => { handleExportStarterPack(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="download" className="w-5 h-5 text-violet-500" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">Export Full Backup</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Save data (templates, themes, assets).</p>
                                    </div>
                                </button>
                            </li>
                            <li>
                                <button onClick={() => { importStarterPackInputRef.current?.click(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="upload" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">Import Backup</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Restore data from a backup file.</p>
                                    </div>
                                </button>
                            </li>
                            <li className="my-1 h-px bg-gray-200 dark:bg-white/10"></li>
                            <li>
                                <button onClick={() => { handleExportTemplatesForSupabase(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                    <Icon name="collection" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
                                    <div className="flex-1">
                                        <p className="font-semibold text-gray-900 dark:text-white">Export Templates (JSON)</p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Export templates only (for import).</p>
                                    </div>
                                </button>
                            </li>
                            {userProfile.isAdmin && (
                                <li>
                                    <button onClick={() => { uploadBackupInputRef.current?.click(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-md hover:bg-gray-100 dark:hover:bg-white/10 text-sm text-left">
                                        <Icon name="cloud-arrow-up" className="w-5 h-5 text-violet-500" />
                                        <div className="flex-1">
                                            <p className="font-semibold text-gray-900 dark:text-white">Upload to Cloud Import</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Upload backup to trigger Edge Function import.</p>
                                        </div>
                                    </button>
                                </li>
                            )}
                        </ul>
                    </div>
                )}
            </div>

            {/* Navigation Items */}
            <nav className="flex-1 flex flex-col items-center gap-2 w-full px-2">
                {sidebarItems.map((item) => (
                    <button
                        key={item.view}
                        onClick={() => navigateTo(item.view)}
                        title={item.label}
                        className={`w-full flex flex-col items-center p-3 rounded-lg transition-colors ${view === item.view ? 'bg-violet-100 dark:bg-violet-600/30 text-violet-600 dark:text-violet-300' : 'hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400'}`}
                    >
                        <Icon name={item.icon} className="w-6 h-6" />
                        <span className="text-xs mt-1">{item.label}</span>
                    </button>
                ))}
            </nav>
            
            {/* Bottom Actions */}
            <div className="w-full px-2 flex flex-col items-center gap-2">
                 <button
                    onClick={() => setIsAiPanelOpen(!isAiPanelOpen)}
                    title="AI Assistant"
                    className={`w-full flex flex-col items-center p-3 rounded-lg transition-colors ${isAiPanelOpen ? 'bg-violet-100 dark:bg-violet-600/30 text-violet-600 dark:text-violet-300' : 'hover:bg-gray-200 dark:hover:bg-white/10 text-gray-500 dark:text-gray-400'}`}
                 >
                     <Icon name="sparkles" className="w-6 h-6" />
                 </button>
                <button onClick={() => setIsProfileModalOpen(true)} className="w-full" title={userProfile.name}>
                    <img src={userProfile.avatarUrl} alt="User avatar" className="w-10 h-10 rounded-full mx-auto bg-gray-700"/>
                </button>
            </div>
        </aside>
    );
};
