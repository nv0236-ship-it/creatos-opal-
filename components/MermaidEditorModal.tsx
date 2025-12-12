import React, { useState, useEffect, useRef } from 'react';
import type { MermaidComponent, Palette } from '../design-service';
import { Modal } from './Modal';
import { MermaidRenderer } from './MermaidRenderer';
import { PromptInput } from './PromptInput';
import { generateMermaidCode } from '../design-service';
import { useUserContext } from '../context/UserContext';

interface MermaidEditorModalProps {
    isOpen: boolean;
    onClose: () => void;
    component: MermaidComponent;
    onSave: (code: string) => void;
    palette: Palette;
}

interface ConversationMessage {
    role: 'user' | 'model';
    text: string;
}

export const MermaidEditorModal: React.FC<MermaidEditorModalProps> = ({ isOpen, onClose, component, onSave, palette }) => {
    const { consumeAiCredit } = useUserContext();
    const [code, setCode] = useState(component.mermaidCode);
    const [previewComponent, setPreviewComponent] = useState(component);
    const [aiPrompt, setAiPrompt] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [conversation, setConversation] = useState<ConversationMessage[]>([]);
    const conversationEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            setCode(component.mermaidCode);
            setPreviewComponent(component);
            setAiPrompt('');
            setConversation([{ role: 'model', text: "Hello! How can I help you design your diagram?" }]);
        }
    }, [isOpen, component]);

    useEffect(() => {
        const timer = setTimeout(() => {
            setPreviewComponent(prev => ({ ...prev, mermaidCode: code }));
        }, 300); // Debounce preview update
        return () => clearTimeout(timer);
    }, [code]);

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isAiLoading]);

    const handleSave = () => {
        onSave(code);
        onClose();
    };

    const handleAiGenerate = async (data: { prompt: string }) => {
        const userPrompt = data.prompt.trim();
        if (!userPrompt || !consumeAiCredit('Mermaid AI Assistant')) return;
        
        setConversation(prev => [...prev, { role: 'user', text: userPrompt }]);
        setAiPrompt('');
        setIsAiLoading(true);

        try {
            const newCode = await generateMermaidCode(userPrompt, code);
            setCode(newCode);
            setConversation(prev => [...prev, { role: 'model', text: "Done! I've updated the diagram for you. What's next?" }]);
        } catch (e) {
            console.error("Failed to generate Mermaid code:", e);
            const errorMessage = "Sorry, I had trouble generating that diagram. Please try describing your change differently.";
            setConversation(prev => [...prev, { role: 'model', text: errorMessage }]);
        } finally {
            setIsAiLoading(false);
        }
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-7xl h-5/6">
            <div className="flex flex-col h-full">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex-shrink-0 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">AI Diagram Studio</h2>
                </header>
                <main className="flex-1 grid grid-cols-2 gap-4 p-4 overflow-hidden bg-gray-100 dark:bg-gray-800/20">
                    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700/50">
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            {conversation.map((msg, i) => (
                                <div key={i} className={`w-full flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                    <div className={`px-3 py-2 rounded-xl max-w-sm ${msg.role === 'user' ? 'bg-violet-600/80 text-white rounded-br-none' : 'bg-gray-200 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                                        <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                                    </div>
                                </div>
                            ))}
                            {isAiLoading && (
                                <div className="flex justify-start">
                                    <div className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200">
                                       <span className="text-gray-500 dark:text-gray-300 animate-pulse-fast">Generating...</span>
                                    </div>
                                </div>
                            )}
                            <div ref={conversationEndRef} />
                        </div>
                        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                             <PromptInput
                                prompt={aiPrompt}
                                onPromptChange={setAiPrompt}
                                onSubmit={handleAiGenerate}
                                isLoading={isAiLoading}
                                placeholder="Describe a change to the diagram..."
                            />
                        </div>
                    </div>
                    <div className="flex flex-col">
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Live Preview</label>
                        <div className="flex-1 flex items-center justify-center p-4 bg-gray-200 dark:bg-black/20 rounded-lg">
                            <div className="w-full h-full bg-white dark:bg-gray-900 shadow-lg rounded-md">
                                <MermaidRenderer component={previewComponent} palette={palette} />
                            </div>
                        </div>
                    </div>
                </main>
                 <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end items-center flex-shrink-0">
                    <div className="flex items-center gap-3">
                        <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm">Cancel</button>
                        <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Done</button>
                    </div>
                </footer>
            </div>
        </Modal>
    );
};