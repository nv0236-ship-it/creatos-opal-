import React, { useState, useMemo } from 'react';
import type { Asset } from '../design-service';
import { Modal } from './Modal';
import { Icon } from './icons';

interface AssetPickerModalProps {
    isOpen: boolean;
    onClose: () => void;
    assets: Asset[];
    onSelectAsset: (asset: Asset) => void;
}

export const AssetPickerModal: React.FC<AssetPickerModalProps> = ({ isOpen, onClose, assets, onSelectAsset }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredAssets = useMemo(() => {
        if (!searchTerm) return assets;
        return assets.filter(asset =>
            asset.keywords.some(kw => kw.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }, [assets, searchTerm]);

    const handleSelect = (asset: Asset) => {
        onSelectAsset(asset);
        onClose();
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-4xl h-5/6">
            <div className="flex flex-col h-full">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Select an Asset</h2>
                    <div className="relative w-64">
                        <input
                            type="search"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder="Search assets..."
                            className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-full py-2 pl-10 pr-4 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-2 focus:ring-violet-500"
                        />
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                            <Icon name="search" className="w-5 h-5" />
                        </div>
                    </div>
                </header>
                <main className="flex-1 overflow-y-auto p-4 bg-gray-100 dark:bg-gray-800/30">
                    {filteredAssets.length === 0 ? (
                        <div className="text-center py-20 text-gray-500">
                            <p>No assets found.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
                            {filteredAssets.map(asset => (
                                <div
                                    key={asset.id || asset.url}
                                    onClick={() => handleSelect(asset)}
                                    className="group relative aspect-square bg-gray-200 dark:bg-gray-800 rounded-lg cursor-pointer overflow-hidden"
                                >
                                    <img src={asset.url} alt={asset.keywords.join(', ')} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                        <Icon name="check" className="w-8 h-8 text-white" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </Modal>
    );
};
