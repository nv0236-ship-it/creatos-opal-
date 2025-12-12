
import React from 'react';
import { PromptInput } from './PromptInput';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { usePresentationContext } from '../context/PresentationContext';
import { Modal } from './Modal';
import { extractTextFromPdf } from '../design-service';

export const AiCreateModal: React.FC = () => {
    const { setIsAiCreateModalOpen } = useUIContext();
    const { consumeAiCredit } = useUserContext();
    const { handleStartPresentationGeneration } = usePresentationContext();

    const onClose = () => {
        setIsAiCreateModalOpen(false);
    };

    const handleSubmit = async (data: { prompt: string; file?: File; useDeepResearch?: boolean }) => {
        let textToSend = (data.prompt ?? '').trim().replace(/^["'“”‘’]+|["'“”‘’]+$/g, '');
        if (!textToSend && !data.file) return;

        if (!consumeAiCredit('AI Presentation Generation')) {
            onClose();
            return;
        }

        if (data.file) {
             try {
                let fileContent = '';
                
                if (data.file.type === 'application/pdf') {
                    fileContent = await extractTextFromPdf(data.file);
                    // Limit text length to prevent context window overflow
                    fileContent = fileContent.substring(0, 30000); 
                } else {
                    // Fallback for text files
                    fileContent = await data.file.text();
                }

                textToSend += `\n\nPlease incorporate content from the attached file (${data.file.name}):\n\n${fileContent}`;
            } catch (e) {
                console.error("Error reading file:", e);
                // Optionally show an alert or a small inline error before closing
                alert(`Sorry, I couldn't read the file ${data.file.name}. Ensure it is a text-readable PDF or text file.`);
                return;
            }
        }
        
        handleStartPresentationGeneration(textToSend, data.useDeepResearch);
        
        onClose();
    };

    return (
        <Modal isOpen={true} onClose={onClose} containerClassName="bg-[#1F2437] border-gray-700 max-w-2xl">
            <header className="p-4 border-b border-gray-700 flex justify-between items-center">
                <h2 className="text-lg font-bold text-white">Create with AI</h2>
            </header>
            <main className="p-6">
                <p className="text-sm text-gray-400 mb-4">Describe the presentation you want to create. The AI will generate an outline, then create each slide one by one.</p>
                <PromptInput
                    prompt=""
                    onPromptChange={() => {}}
                    onSubmit={handleSubmit}
                    isLoading={false} // Loading is now handled globally
                    placeholder="e.g., 'a 5-slide pitch deck for an AI startup'"
                    showAttachButton={true}
                    fileInputAccept=".txt, .md, .pdf"
                />
            </main>
        </Modal>
    );
};

export default AiCreateModal;
