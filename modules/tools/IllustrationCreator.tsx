
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { generateIllustration, processDataUrl, type Asset } from '../../design-service';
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

interface IllustrationCreatorProps {
    onBack: () => void;
    onInsert?: (asset: { dataUrl: string, name: string }) => void;
}

export const IllustrationCreator: React.FC<IllustrationCreatorProps> = ({ onBack, onInsert }) => {
    const { consumeAiCredit } = useUserContext();
    const { handleAddUserAsset } = useLibraryContext();
    const [illustration, setIllustration] = useState<{ dataUrl: string, base64: string, mimeType: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isAdded, setIsAdded] = useState(false);
    const [activeStyle, setActiveStyle] = useState('flat');
    const [conversation, setConversation] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
    const [currentPrompt, setCurrentPrompt] = useState('');
    const conversationEndRef = useRef<HTMLDivElement>(null);

    const performGeneration = useCallback(async (prompt: string, style: string, isNewPrompt: boolean) => {
        if (!prompt || !consumeAiCredit('AI Illustration Generation')) return;

        let newConversation = [...conversation];
        if (isNewPrompt) {
            const userMessage = { role: 'user' as const, text: prompt };
            newConversation.push(userMessage);
            setConversation(newConversation);
            setCurrentPrompt('');
        }

        setIsLoading(true);
        setError(null);
        setIsAdded(false);

        try {
            const result = await generateIllustration(prompt, style, newConversation);
            const dataUrl = `data:${result.mimeType};base64,${result.base64}`;
            setIllustration({ dataUrl, ...result });

            const modelMessage = isNewPrompt
                ? "Here's the generated illustration. You can refine it further."
                : `Here is the "${style.replace('-',' ')}" version.`;
            setConversation(prev => [...prev, { role: 'model', text: modelMessage }]);
        } catch (err) {
            console.error("Illustration generation failed:", err);
            const errorMessage = err instanceof Error ? err.message : "An unknown error occurred.";
            setError(errorMessage);
            setConversation(prev => [...prev, { role: 'model', text: `Sorry, I ran into an error: ${errorMessage}` }]);
        } finally {
            setIsLoading(false);
        }
    }, [conversation, consumeAiCredit]);

    const handleGenerate = (data: { prompt: string }) => {
        performGeneration(data.prompt.trim(), activeStyle, true);
    };

    const handleRegenerate = () => {
        const lastUserPrompt = [...conversation].reverse().find(m => m.role === 'user');
        if (lastUserPrompt) {
            performGeneration(lastUserPrompt.text, activeStyle, false);
        }
    };

    const handleStyleClick = (newStyle: string) => {
        setActiveStyle(newStyle);

        if (illustration) {
            const lastUserPrompt = [...conversation].reverse().find(m => m.role === 'user');
            if (lastUserPrompt) {
                performGeneration(lastUserPrompt.text, newStyle, false);
            }
        }
    };

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isLoading]);
    
    const handleAddToLibrary = async () => {
        if (!illustration) return;
        
        const { dataUrl: compressedDataUrl } = await processDataUrl(illustration.dataUrl);

        const initialPrompt = conversation.find(m => m.role === 'user')?.text || 'illustration';
        const newAsset: Asset = {
            id: `user-asset-${Date.now()}`, url: compressedDataUrl,
            keywords: [initialPrompt.substring(0, 30), activeStyle, 'illustration'],
            category: 'Illustrations', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
        };
        await handleAddUserAsset(newAsset);
        setIsAdded(true);
    };

    const handleInsert = async () => {
        if (!isAdded) {
            await handleAddToLibrary();
        }
        if (illustration && onInsert) {
            const name = conversation.find(m => m.role === 'user')?.text || 'illustration';
            onInsert({ dataUrl: illustration.dataUrl, name });
        }
    };

    const styles = [
        { name: 'Flat', key: 'flat' }, { name: '3D Render', key: '3d-render' }, { name: 'Cartoon', key: 'cartoon' },
        { name: 'Retro', key: 'retro' }, { name: 'Geometric', key: 'geometric' },
        { name: 'Caricature', key: 'caricature' }, { name: 'Comic Book', key: 'comic-book' },
    ];
    
    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-gray-100 dark:bg-gray-800/50 rounded-lg p-4 flex flex-col h-full">
                <div className="flex-1 overflow-y-auto pr-2 -mr-4 space-y-4">
                    {conversation.map((msg, index) => (
                        <div key={index} className={`w-full flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`px-3 py-2 rounded-xl max-w-xs text-sm ${msg.role === 'user' ? 'bg-violet-600 text-white rounded-br-none' : 'bg-gray-200 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200 rounded-bl-none'}`}>
                                {msg.text}
                            </div>
                        </div>
                    ))}
                    {isLoading && (
                        <div className="flex justify-start">
                            <div className="px-3 py-2 rounded-lg bg-gray-200 dark:bg-gray-700/50 text-gray-800 dark:text-gray-200">
                               <span className="text-sm text-gray-500 dark:text-gray-300 animate-pulse-fast">Generating...</span>
                            </div>
                        </div>
                    )}
                    <div ref={conversationEndRef} />
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <PromptInput
                        prompt={currentPrompt}
                        onPromptChange={setCurrentPrompt}
                        onSubmit={handleGenerate}
                        isLoading={isLoading}
                        placeholder={conversation.length === 0 ? "Describe an illustration..." : "Describe a change..."}
                    />
                </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
                <div>
                    <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Style</h4>
                    <div className="flex flex-wrap gap-2">
                        {styles.map(style => (
                            <button key={style.key} onClick={() => handleStyleClick(style.key)} className={`px-3 py-1.5 text-xs rounded-full font-semibold ${activeStyle === style.key ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>
                                {style.name}
                            </button>
                        ))}
                    </div>
                </div>
                 <div className="aspect-square bg-gray-200 dark:bg-gray-800/50 rounded-lg overflow-hidden relative flex items-center justify-center bg-no-repeat bg-center bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%202%22><path%20d=%22M1%202V0h1v2H0V1h1z%22%20fill-opacity=%22.05%22/></svg>')] bg-[length:20px_20px]">
                    {isLoading && !illustration && <div className="text-gray-500">Generating initial illustration...</div>}
                    {error && <p className="text-sm text-red-500 p-4">{error}</p>}
                    {illustration && <img src={illustration.dataUrl} alt="Generated illustration" className="w-full h-full object-contain" />}
                    {isLoading && illustration && <div className="absolute inset-0 bg-black/50 flex items-center justify-center"><div className="w-8 h-8 border-4 border-t-transparent border-white rounded-full animate-spin"></div></div>}
                </div>
                 {illustration && (
                    <div className="flex items-center justify-end gap-2">
                        <button onClick={handleRegenerate} title="Regenerate" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                            <Icon name="arrow-path" className="w-5 h-5"/>
                        </button>
                        <button onClick={() => downloadImage(illustration.dataUrl, 'illustration.png')} title="Download" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                            <Icon name="download" className="w-5 h-5" />
                        </button>
                        <div className="flex-grow"></div>
                        {isAdded ? (
                             <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 font-semibold"><Icon name="check-circle" className="w-5 h-5"/><span>Added!</span></div>
                        ) : (
                            <button onClick={handleAddToLibrary} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-4 rounded-lg">Add to Library</button>
                        )}
                        {onInsert && (
                            <button onClick={handleInsert} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg">Insert Illustration</button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};
