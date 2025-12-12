
import React, { useRef } from 'react';
import { Icon } from './icons';
import type { SvgPreset } from '../design-service';

interface SvgPresetsManagerProps {
    presets: SvgPreset[];
    onDelete: (id: string) => void;
    onImport: (files: File[]) => void;
    onExport: () => void;
}

export const SvgPresetsManager: React.FC<SvgPresetsManagerProps> = ({ presets, onDelete, onImport, onExport }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            onImport(Array.from(e.target.files));
            e.target.value = '';
        }
    };

    return (
        <section className="h-full flex flex-col">
            <div className="flex-shrink-0 flex items-center justify-between mb-6 pb-4 border-b border-black/10 dark:border-white/10">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">SVG Presets</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Manage custom SVG shapes and icons.</p>
                </div>
                <div className="flex items-center gap-2">
                    <button onClick={onExport} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold rounded-lg px-4 py-2 flex items-center gap-2 shadow-sm transition-colors">
                        <Icon name="download" className="w-5 h-5" />
                        Export
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold rounded-lg px-4 py-2 flex items-center gap-2 shadow-sm transition-colors">
                        <Icon name="upload" className="w-5 h-5" />
                        Import JSON
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".json" multiple />
                </div>
            </div>

            <div className="flex-1 overflow-y-auto p-1">
                {presets.length === 0 ? (
                    <div className="text-center py-20 text-gray-500">
                        <p>No custom presets found.</p>
                        <p className="text-sm mt-1">Import a JSON file or save presets from the editor.</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                        {presets.map(preset => (
                            <div key={preset.id} className="group relative bg-gray-100 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700 flex flex-col items-center">
                                <div className="w-16 h-16 mb-3 text-gray-800 dark:text-gray-200" dangerouslySetInnerHTML={{ __html: preset.svgCode.replace(/width="[^"]*"/, 'width="100%"').replace(/height="[^"]*"/, 'height="100%"') }} />
                                <p className="text-sm font-semibold text-gray-900 dark:text-white text-center truncate w-full">{preset.name}</p>
                                <button 
                                    onClick={() => onDelete(preset.id)}
                                    className="absolute top-2 right-2 p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Icon name="trash" className="w-4 h-4" />
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
};
