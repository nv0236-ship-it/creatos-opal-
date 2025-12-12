
import React, { useState, useEffect } from 'react';
import { useLibraryContext } from '../../context/LibraryContext';
import { SlideEditor } from '../editor';
import { Icon } from '../../components/icons';
import type { Presentation, AgentRuleSet } from '../../design-service';
import { INITIAL_SLIDE_DATA } from '../../design-service';
import { LocalPresentationProvider } from '../../components/LocalPresentationProvider';

interface TemplateStudioEditorProps {
    activeRule: AgentRuleSet | null;
}

export const TemplateStudioEditor: React.FC<TemplateStudioEditorProps> = ({ activeRule }) => {
    const [presentation, setPresentation] = useState<Presentation | null>(null);
    const [selectedComponentIds, setSelectedComponentIds] = useState<string[]>([]);

    useEffect(() => {
        // Create a dummy presentation for the editor when the component mounts
        const newSlide = { ...INITIAL_SLIDE_DATA, id: `slide-studio-${Date.now()}` };
        const pres: Presentation = {
            id: `pres-studio-${Date.now()}`, name: 'Template Studio', slides: [newSlide],
            lastModified: new Date().toISOString(), type: 'presentation', isCollaborative: false,
        };
        setPresentation(pres);
    }, []);
    
    if (!activeRule) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-400">
                <Icon name="puzzle-piece" className="w-12 h-12 text-gray-500"/>
                <p className="mt-2 text-sm">Select a rule to view the Template Studio.</p>
            </div>
        );
    }
    
    if (!presentation) {
        return <div>Loading Editor...</div>
    }

    return (
        <LocalPresentationProvider
            presentation={presentation}
            onPresentationUpdate={setPresentation}
            activeRule={activeRule}
        >
            <SlideEditor
                presentation={presentation}
                showSidebar={false}
                selectedComponentIds={selectedComponentIds}
                setSelectedComponentIds={setSelectedComponentIds}
            />
        </LocalPresentationProvider>
    );
};
