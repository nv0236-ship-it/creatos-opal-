
import React, { useState } from 'react';
import { Modal } from './Modal';
import { LocalPresentationProvider } from './LocalPresentationProvider';
import { SlideEditor } from '../modules/editor';
import type { SlideData, Presentation } from '../design-service';
import { isDeck, isSlide, INITIAL_SLIDE_DATA } from '../design-service';
import { Icon } from './icons';

interface TemplateEditorModalProps {
    isOpen: boolean;
    onClose: () => void;
    template: SlideData | Presentation;
    onSave: (updatedTemplate: SlideData | Presentation) => void;
}

export const TemplateEditorModal: React.FC<TemplateEditorModalProps> = ({ isOpen, onClose, template, onSave }) => {
    // Convert to Presentation format for the editor
    const initialPresentation: Presentation = React.useMemo(() => {
        if (isDeck(template)) {
            return { ...template, type: 'presentation' };
        } else {
            return {
                id: `temp-pres-${Date.now()}`,
                name: template.name || 'Untitled Template',
                slides: [template],
                lastModified: new Date().toISOString(),
                type: 'presentation',
                isCollaborative: false,
                brandKitId: 'default', // or inherit
            };
        }
    }, [template]);

    const [currentPresentation, setCurrentPresentation] = useState<Presentation>(initialPresentation);
    const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);

    const handleSave = () => {
        if (isDeck(template)) {
            onSave({ ...currentPresentation, type: 'deck' });
        } else {
            // Save just the first slide
            onSave({ ...currentPresentation.slides[0], name: currentPresentation.name });
        }
        onClose();
    };

    if (!isOpen) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="w-full h-full max-w-full max-h-full !rounded-none">
            <LocalPresentationProvider 
                presentation={currentPresentation} 
                onPresentationUpdate={setCurrentPresentation}
            >
                <div className="flex flex-col h-full bg-gray-900 text-white">
                    <header className="flex items-center justify-between px-6 py-3 border-b border-white/10 bg-[#1F2437]">
                        <div className="flex items-center gap-4">
                            <div className="p-2 bg-violet-500/20 rounded-lg">
                                <Icon name="layout" className="w-6 h-6 text-violet-400" />
                            </div>
                            <div>
                                <h2 className="font-bold text-lg">Editing Template</h2>
                                <p className="text-xs text-gray-400">{currentPresentation.name}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                             <button 
                                onClick={onClose}
                                className="px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                            >
                                Cancel
                            </button>
                            <button 
                                onClick={handleSave}
                                className="px-6 py-2 text-sm font-bold bg-violet-600 hover:bg-violet-500 text-white rounded-lg shadow-lg transition-colors flex items-center gap-2"
                            >
                                <Icon name="check" className="w-4 h-4" />
                                Save Template
                            </button>
                        </div>
                    </header>
                    
                    <div className="flex-1 overflow-hidden relative">
                        <SlideEditor
                            presentation={currentPresentation}
                            showSidebar={isDeck(template)} // Only show sidebar if it's a deck template
                            selectedComponentIds={selectedComponentIds}
                            setSelectedComponentIds={setSelectedComponentIds}
                        />
                    </div>
                </div>
            </LocalPresentationProvider>
        </Modal>
    );
};
