
import React, { useState, useRef, useEffect } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { generateInfographic, processDataUrl, type Asset } from '../../design-service';
import { Icon } from '../../components/icons';
import { PromptInput } from '../../components/PromptInput';

const downloadImage = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

interface InfographicCreatorProps {
    onBack: () => void;
    onInsert?: (asset: { dataUrl: string, name: string }) => void;
}

export const InfographicCreator: React.FC<InfographicCreatorProps> = ({ onBack, onInsert }) => {
    const { consumeAiCredit } = useUserContext();
    const { handleAddUserAsset } = useLibraryContext();
    const [infographic, setInfographic] = useState<{ dataUrl: string, base64: string, mimeType: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isAdded, setIsAdded] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [aspectRatio, setAspectRatio] = useState<'1:1' | '3:4' | '4:3' | '16:9'>('3:4');
    
    // Chat State
    const [conversation, setConversation] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
    const [chatInput, setChatInput] = useState('');
    const conversationEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isLoading]);

    const performGenerate = async (currentPrompt: string) => {
        if (!currentPrompt.trim() || !consumeAiCredit('AI Infographic Generation')) return;
        
        setIsLoading(true);
        setError(null);
        setIsAdded(false);

        try {
            const result = await generateInfographic(currentPrompt, aspectRatio);
            const dataUrl = `data:${result.mimeType};base64,${result.base64}`;
            setInfographic({ dataUrl, ...result });
        } catch (err) {
            console.error("Infographic generation failed:", err);
            const errMsg = err instanceof Error ? err.message : "Failed to generate infographic.";
            setError(errMsg);
            setConversation(prev => [...prev, { role: 'model', text: `Error: ${errMsg}` }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateButton = async () => {
        setConversation(prev => [...prev, { role: 'user', text: `Generate: ${prompt}` }]);
        await performGenerate(prompt);
        setConversation(prev => [...prev, { role: 'model', text: "Infographic created." }]);
    };
    
    const handleChatSubmit = async (data: { prompt: string }) => {
        setPrompt(data.prompt);
        setChatInput('');
        setConversation(prev => [...prev, { role: 'user', text: data.prompt }]);
        await performGenerate(data.prompt);
        setConversation(prev => [...prev, { role: 'model', text: "Infographic created." }]);
    };
    
    const handleAddToLibrary = async () => {
        if (!infographic) return;
        const { dataUrl: compressedDataUrl } = await processDataUrl(infographic.dataUrl);
        const newAsset: Asset = {
            id: `user-asset-${Date.now()}`, url: compressedDataUrl,
            keywords: [prompt.substring(0, 30), 'infographic', 'data'],
            category: 'Infographics', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
        };
        await handleAddUserAsset(newAsset);
        setIsAdded(true);
    };

    const handleInsert = async () => {
        if (!isAdded) {
            await handleAddToLibrary();
        }
        if (infographic && onInsert) {
            onInsert({ dataUrl: infographic.dataUrl, name: 'Infographic' });
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
             <div className="lg:col-span-1 bg-gray-100 dark:bg-gray-800/50 rounded-lg p-4 space-y-4 flex flex-col h-full border border-gray-200 dark:border-gray-700">
                <div className="flex-shrink-0">
                    <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2">
                        <Icon name="chevron-left" className="w-4 h-4" />
                        Back
                    </button>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Infographic Creator</h3>
                </div>
                
                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4">
                    <div>
                         <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Topic or Data</label>
                         {/* This prompt input is static control, we use a separate one for chat below */}
                         <input type="text" value={prompt} onChange={e => setPrompt(e.target.value)} className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm mt-1 text-gray-900 dark:text-white" placeholder="e.g. 'Coffee Trends'" />
                    </div>

                    <div>
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Aspect Ratio</label>
                        <div className="grid grid-cols-2 gap-2 mt-2">
                            {['3:4', '1:1', '4:3', '16:9'].map((ratio) => (
                                <button
                                    key={ratio}
                                    onClick={() => setAspectRatio(ratio as any)}
                                    className={`px-3 py-2 text-xs rounded-md font-semibold border ${
                                        aspectRatio === ratio 
                                        ? 'bg-violet-600 text-white border-violet-600' 
                                        : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
                                    }`}
                                >
                                    {ratio}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button 
                        onClick={handleGenerateButton} 
                        disabled={isLoading || !prompt}
                        className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-2 px-4 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                        {isLoading ? <Icon name="arrow-path" className="w-5 h-5 animate-spin" /> : <Icon name="sparkles" className="w-5 h-5" />}
                        Generate
                    </button>
                    
                    <div className="text-xs text-gray-400 mt-2">
                        * Requires a paid API key for Nano Banana Pro (Gemini 3).
                    </div>
                    
                     {/* Chat History */}
                     <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                        {conversation.map((msg, index) => (
                            <div key={index} className={`w-full flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`px-3 py-2 rounded-xl max-w-xs text-sm ${msg.role === 'user' ? 'bg-violet-600 text-white rounded-br-none' : 'bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                                    {msg.text}
                                </div>
                            </div>
                        ))}
                        {isLoading && (
                             <div className="flex justify-start">
                                <div className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-gray-700 text-gray-800 dark:text-gray-200">
                                   <span className="text-sm text-gray-500 dark:text-gray-300 animate-pulse-fast">Generating...</span>
                                </div>
                            </div>
                        )}
                        <div ref={conversationEndRef} />
                    </div>
                </div>

                {/* Chat Input */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <PromptInput
                        prompt={chatInput}
                        onPromptChange={setChatInput}
                        onSubmit={handleChatSubmit}
                        isLoading={isLoading}
                        placeholder="Refine topic..."
                        showAttachButton={false}
                    />
                </div>
            </div>

            <div className="lg:col-span-2 flex flex-col gap-4">
                 <div className="flex-1 bg-gray-200 dark:bg-gray-800/50 rounded-lg overflow-hidden relative flex items-center justify-center min-h-[400px] bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%202%22><path%20d=%22M1%202V0h1v2H0V1h1z%22%20fill-opacity=%22.05%22/></svg>')] bg-[length:20px_20px]">
                    {isLoading && (
                        <div className="flex flex-col items-center gap-3">
                            <div className="w-10 h-10 border-4 border-t-transparent border-violet-500 rounded-full animate-spin"></div>
                            <p className="text-gray-500 font-medium">Designing infographic...</p>
                        </div>
                    )}
                    {!isLoading && !infographic && !error && (
                        <div className="text-center text-gray-400">
                            <Icon name="chart" className="w-12 h-12 mx-auto mb-2 opacity-50" />
                            <p>Enter a topic to generate an infographic.</p>
                        </div>
                    )}
                    {error && <p className="text-sm text-red-500 p-4 max-w-md text-center">{error}</p>}
                    {infographic && <img src={infographic.dataUrl} alt="Generated Infographic" className="max-w-full max-h-[600px] object-contain shadow-lg" />}
                </div>

                {infographic && (
                    <div className="flex items-center justify-end gap-2">
                        <button onClick={() => downloadImage(infographic.dataUrl, 'infographic.png')} title="Download" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                            <Icon name="download" className="w-5 h-5"/>
                        </button>
                        <div className="flex-grow"></div>
                        {isAdded ? (
                            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 font-semibold"><Icon name="check-circle" className="w-5 h-5"/><span>Added!</span></div>
                        ) : (
                            <button onClick={handleAddToLibrary} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-4 rounded-lg">Add to Library</button>
                        )}
                        {onInsert && (
                            <button onClick={handleInsert} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg">Insert Infographic</button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
