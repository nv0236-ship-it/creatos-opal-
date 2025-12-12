
import React from 'react';
import { Icon } from './icons';
import { useUIContext } from '../context/UIContext';
import { useLibraryContext } from '../context/LibraryContext';
import { Modal } from './Modal';

export const AddToKitModal: React.FC = () => {
    const { 
        addToKitState,
        setAddToKitState,
    } = useUIContext();

    const {
        brandKits,
        handleConfirmAddMasterToKit,
    } = useLibraryContext();

    const isOpen = !!addToKitState;
    const onClose = () => setAddToKitState(null);
    const onSelectKit = (kitId: string) => {
        if (addToKitState?.templateId) {
            handleConfirmAddMasterToKit(kitId, addToKitState.templateId);
            onClose();
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-md">
            <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add to a Theme</h2>
            </header>
            <main className="p-6 space-y-3 max-h-96 overflow-y-auto">
                {brandKits.map(kit => (
                    <button
                        key={kit.id}
                        onClick={() => onSelectKit(kit.id)}
                        className="w-full flex items-center gap-4 p-3 rounded-lg text-left transition-colors hover:bg-gray-100 dark:hover:bg-white/10"
                    >
                        <div className="w-12 h-12 bg-gray-100 dark:bg-gray-700 rounded-md flex items-center justify-center flex-shrink-0">
                            {kit.logoUrl ? (
                                <img src={kit.logoUrl} alt={`${kit.name} logo`} className="max-w-full max-h-full" />
                            ) : (
                                <Icon name="sparkles" className="w-6 h-6 text-gray-500 dark:text-gray-400" />
                            )}
                        </div>
                        <div className="flex-1">
                            <p className="font-semibold text-gray-900 dark:text-white">{kit.name}</p>
                            <div className="flex gap-1 mt-1">
                                {kit.colors.slice(0, 5).map((color, i) => (
                                    <div key={i} className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                                ))}
                            </div>
                        </div>
                    </button>
                ))}
                {brandKits.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No Themes found.</p>
                )}
            </main>
        </Modal>
    );
};
