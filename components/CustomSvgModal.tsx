
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Modal } from './Modal';
// FIX: Corrected import for types
import { sanitizeSvg, processSvgForTheme, generateSvgCode, type ConversationMessage } from '../design-service';
import { PromptInput } from './PromptInput';
import { useUserContext } from '../context/UserContext';
import { Icon } from './icons';

interface CustomSvgModalProps {
    isOpen: boolean;
    onClose: () => void;
    initialSvg: string;
    initialPreserveFills: boolean;
    onSave: (svgData: string, preserveFills: boolean) => void;
    onSavePreset?: (name: string, svgData: string, preserveFills: boolean) => void;
}

export const CustomSvgModal: React.FC<CustomSvgModalProps> = ({ isOpen, onClose, initialSvg, initialPreserveFills, onSave, onSavePreset }) => {
    const { consumeAiCredit } = useUserContext();
    const [svgData, setSvgData] = useState(initialSvg);
    const [preserveFills, setPreserveFills] = useState(initialPreserveFills);
    
    // AI State
    const [aiPrompt, setAiPrompt] = useState('');
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [conversation, setConversation] = useState<ConversationMessage[]>([]);
    const conversationEndRef = useRef<HTMLDivElement>(null);

    // Preset Save State
    const [showSavePresetUI, setShowSavePresetUI] = useState(false);
    const [presetName, setPresetName] = useState('');
    const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');


    useEffect(() => {
        if (isOpen) {
            setSvgData(initialSvg);
            setPreserveFills(initialPreserveFills);
            setConversation([{ role: 'model', text: "Hello! How can I help you with your SVG?" }]);
            setSaveStatus('idle');
            setShowSavePresetUI(false);
            setPresetName('');
        }
    }, [isOpen, initialSvg, initialPreserveFills]);

     useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isAiLoading]);

    const previewSvg = useMemo(() => {
        let processed = sanitizeSvg(svgData);
        if (!preserveFills) {
            processed = processSvgForTheme(processed);
        }
        return processed;
    }, [svgData, preserveFills]);

    const handleSave = () => { onSave(svgData, preserveFills); onClose(); };

    const handleSavePresetClick = () => {
        if (presetName.trim() && onSavePreset) {
            setSaveStatus('saving');
            onSavePreset(presetName.trim(), svgData, preserveFills);
            
            // Simulate a brief delay for feedback visibility
            setTimeout(() => {
                setSaveStatus('saved');
                setTimeout(() => {
                    setSaveStatus('idle');
                    setShowSavePresetUI(false);
                    setPresetName('');
                }, 1500);
            }, 500);
        }
    };

    const handleAiGenerate = async (data: { prompt: string; file?: File; image?: { base64: string; mimeType: string } }) => {
        const userPrompt = data.prompt.trim();
        if ((!userPrompt && !data.file && !data.image) || !consumeAiCredit('SVG AI Assistant')) return;

        setConversation(prev => [...prev, { role: 'user', text: userPrompt || 'Analyze image' }]);
        setAiPrompt('');
        setIsAiLoading(true);

        let imageInput: { base64: string; mimeType: string } | undefined = data.image;

        // Handle attached file if it's an image
        if (data.file && data.file.type.startsWith('image/')) {
            try {
                const base64 = await new Promise<string>((resolve, reject) => {
                    const reader = new FileReader();
                    reader.onload = () => resolve((reader.result as string).split(',')[1]);
                    reader.onerror = error => reject(error);
                    reader.readAsDataURL(data.file!);
                });
                imageInput = { base64, mimeType: data.file.type };
            } catch (e) {
                console.error("Error reading attached image file:", e);
                const errorMessage = "Sorry, I had trouble reading the attached image. Please try again.";
                setConversation(prev => [...prev, { role: 'model', text: errorMessage }]);
                setIsAiLoading(false);
                return;
            }
        }

        try {
            const newCode = await generateSvgCode(userPrompt, svgData, imageInput);
            setSvgData(newCode);
            setConversation(prev => [...prev, { role: 'model', text: "Done! I've updated the SVG code for you. How does it look?" }]);
        } catch (e) {
            console.error("Failed to generate SVG code:", e);
            const errorMessage = "Sorry, I had trouble generating that SVG. Please try describing your change differently.";
            setConversation(prev => [...prev, { role: 'model', text: errorMessage }]);
        } finally {
            setIsAiLoading(false);
        }
    };


    return (
        <Modal isOpen={isOpen} onClose={onClose} containerClassName="max-w-7xl h-5/6">
            <div className="flex flex-col h-full">
                <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">AI SVG Studio</h2>
                </header>
                <main className="p-6 grid grid-cols-2 gap-6 flex-1 overflow-hidden bg-gray-100 dark:bg-gray-800/20">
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
                                placeholder="Describe an SVG, a change, or attach an image..."
                                showAttachButton={true}
                                fileInputAccept="image/*"
                            />
                        </div>
                    </div>
                    <div className="flex flex-col h-full gap-4">
                        <div className="flex flex-col flex-grow-[2]">
                            <textarea
                                value={svgData}
                                onChange={e => setSvgData(e.target.value)}
                                className="w-full h-full font-mono text-xs bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 resize-none"
                                placeholder="<svg>...</svg>"
                            />
                            <label className="flex items-center gap-2 mt-2 text-sm text-gray-800 dark:text-gray-200">
                                <input type="checkbox" checked={preserveFills} onChange={e => setPreserveFills(e.target.checked)} className="rounded text-violet-600 focus:ring-violet-500" />
                                Preserve original colors
                            </label>
                        </div>
                        <div className="flex flex-col flex-grow-[1]">
                            <div className="flex-1 flex items-center justify-center p-4 bg-gray-200 dark:bg-black/20 rounded-lg">
                                <div className="w-full h-full text-violet-500" dangerouslySetInnerHTML={{ __html: previewSvg }} />
                            </div>
                        </div>
                    </div>
                </main>
                <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0">
                    <div className="flex items-center gap-2">
                        {onSavePreset && (
                            <>
                                {showSavePresetUI ? (
                                    <div className="flex items-center gap-2 animate-subtle-fade-in">
                                        <input 
                                            type="text" 
                                            value={presetName} 
                                            onChange={e => setPresetName(e.target.value)} 
                                            placeholder="Preset Name"
                                            className="w-48 px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                                            autoFocus
                                            onKeyDown={e => e.key === 'Enter' && handleSavePresetClick()}
                                        />
                                        <button 
                                            onClick={handleSavePresetClick} 
                                            disabled={!presetName.trim() || saveStatus === 'saving'}
                                            className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold disabled:opacity-50 flex items-center gap-1"
                                        >
                                            {saveStatus === 'saving' ? <Icon name="arrow-path" className="w-4 h-4 animate-spin"/> : <Icon name="star" className="w-4 h-4"/>}
                                            Save
                                        </button>
                                        <button onClick={() => setShowSavePresetUI(false)} className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700">
                                            <Icon name="x" className="w-4 h-4"/>
                                        </button>
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => setShowSavePresetUI(true)} 
                                        className="flex items-center gap-2 text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 text-sm font-semibold px-2 py-1 rounded-md hover:bg-violet-50 dark:hover:bg-violet-900/20 transition-colors"
                                    >
                                        <Icon name="star" className="w-4 h-4"/>
                                        {saveStatus === 'saved' ? 'Saved to Library!' : 'Save as Preset'}
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                    <div className="flex gap-3">
                        <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm text-gray-800 dark:text-white">Cancel</button>
                        <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Insert to Slide</button>
                    </div>
                </footer>
            </div>
        </Modal>
    );
};
