
import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { editImage, processDataUrl } from '../../design-service';
import type { Asset } from '../../design-service';
import { Icon } from '../../components/icons';
import { PromptInput } from '../../components/PromptInput';

const readFileAsBase64 = (file: File): Promise<{ dataUrl: string, base64: string, mimeType: string }> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            const img = new Image();
            img.onload = () => {
                const MAX_WIDTH = 1024;
                const MAX_HEIGHT = 1024;
                let width = img.width;
                let height = img.height;

                if (width > height) {
                    if (width > MAX_WIDTH) {
                        height *= MAX_WIDTH / width;
                        width = MAX_WIDTH;
                    }
                } else {
                    if (height > MAX_HEIGHT) {
                        width *= MAX_HEIGHT / height;
                        height = MAX_HEIGHT;
                    }
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    return reject(new Error('Could not get canvas context'));
                }
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', 0.9); 
                const base64 = dataUrl.split(',')[1];
                resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
            };
            img.onerror = () => reject(new Error('Failed to load image for processing.'));
            if (event.target?.result) {
                img.src = event.target.result as string;
            } else {
                reject(new Error('FileReader did not produce a result.'));
            }
        };
        reader.onerror = () => reject(new Error('FileReader failed to read the file.'));
        reader.readAsDataURL(file);
    });
};

const downloadImage = (dataUrl: string, filename: string) => {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

const CollapsibleSection: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean }> = ({ title, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-gray-200 dark:border-gray-700 py-4">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center text-left">
                <h3 className="font-semibold text-gray-800 dark:text-gray-200">{title}</h3>
                <Icon name="chevron-down" className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="mt-4">{children}</div>}
        </div>
    );
};

const AdjustmentSlider: React.FC<{
    label: string;
    value: number;
    onChange: (value: number) => void;
    min: number;
    max: number;
    step: number;
}> = ({ label, value, onChange, min, max, step }) => (
    <div>
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">{label}</label>
        <div className="flex items-center gap-2 mt-1">
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(e) => onChange(parseFloat(e.target.value))}
                className="w-full"
            />
            <span className="text-xs font-mono text-gray-700 dark:text-gray-300 w-12 text-center">{value}</span>
        </div>
    </div>
);

interface AIImageEditorProps {
    onBack: () => void;
    onInsert?: (asset: { dataUrl: string, name: string }) => void;
}

export const AIImageEditor: React.FC<AIImageEditorProps> = ({ onBack, onInsert }) => {
    const { consumeAiCredit } = useUserContext();
    const { handleAddUserAsset, brandKits } = useLibraryContext();
    const [originalImage, setOriginalImage] = useState<{ dataUrl: string, file: File, base64: string, mimeType: string } | null>(null);
    const [processedImage, setProcessedImage] = useState<{ dataUrl: string, base64: string, mimeType: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isAdded, setIsAdded] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    
    // Chat State
    const [conversation, setConversation] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
    const [promptInput, setPromptInput] = useState('');
    const conversationEndRef = useRef<HTMLDivElement>(null);
    
    const [activeAIStyle, setActiveAIStyle] = useState<string | null>('Remove Background');
    const [manualAdjustments, setManualAdjustments] = useState({
        brightness: 100, contrast: 100, saturate: 100, blur: 0, opacity: 100,
    });
    const defaultBrandKit = brandKits[0] || { colors: ['#A78BFA', '#9CA3AF', '#34D399', '#FBBF24', '#1F2937', '#F9FAFB'] };
    const [duotoneColors, setDuotoneColors] = useState({
        shadow: defaultBrandKit.colors[4],
        highlight: defaultBrandKit.colors[0],
    });

    const imageStyle = useMemo(() => ({
        filter: `brightness(${manualAdjustments.brightness}%) contrast(${manualAdjustments.contrast}%) saturate(${manualAdjustments.saturate}%) blur(${manualAdjustments.blur}px)`,
        opacity: `${manualAdjustments.opacity}%`,
    }), [manualAdjustments]);

    // Scroll to bottom of chat
    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isLoading]);

    const processImage = useCallback(async (file: File, prompt: string, styleName: string, isUserMessage = false) => {
        if (!consumeAiCredit('AI Image Editor')) return;
        
        if (isUserMessage) {
             setConversation(prev => [...prev, { role: 'user', text: prompt }]);
        }

        setIsLoading(true);
        setError(null);
        setProcessedImage(null);
        setIsAdded(false);
        setActiveAIStyle(styleName);

        try {
            const { dataUrl, base64, mimeType } = await readFileAsBase64(file);
            if (!originalImage) {
                setOriginalImage({ dataUrl, file, base64, mimeType });
            }

            const result = await editImage(base64, mimeType, prompt);

            if (result.image) {
                const finalMimeType = 'image/png';
                const processedDataUrl = `data:${finalMimeType};base64,${result.image.base64}`;
                setProcessedImage({ dataUrl: processedDataUrl, base64: result.image.base64, mimeType: finalMimeType });
                
                if (isUserMessage) {
                    setConversation(prev => [...prev, { role: 'model', text: "Done! How does this look?" }]);
                }
            } else {
                throw new Error("The AI did not return an image. Please try again.");
            }
        } catch (err) {
            console.error("Image processing failed:", err);
            const errMsg = err instanceof Error ? err.message : "An unknown error occurred.";
            setError(errMsg);
            if (isUserMessage) {
                 setConversation(prev => [...prev, { role: 'model', text: `Error: ${errMsg}` }]);
            }
        } finally {
            setIsLoading(false);
        }
    }, [consumeAiCredit, originalImage]);
    
    const handleInitialUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setOriginalImage(null);
            setIsAdded(false);
            setConversation([{ role: 'model', text: 'Image uploaded. Applying default background removal.' }]);
            processImage(file, "remove the background, make the background transparent", 'Remove Background', false);
            e.target.value = '';
        }
    };

    // Handle Paste
    useEffect(() => {
        const handlePaste = (e: ClipboardEvent) => {
            if (originalImage) return; // Only allow paste on the upload screen
            
            const items = e.clipboardData?.items;
            if (!items) return;

            for (let i = 0; i < items.length; i++) {
                if (items[i].type.startsWith('image')) {
                    const file = items[i].getAsFile();
                    if (file) {
                        e.preventDefault();
                        setOriginalImage(null);
                        setIsAdded(false);
                        setConversation([{ role: 'model', text: 'Image pasted from clipboard. Applying default background removal.' }]);
                        processImage(file, "remove the background, make the background transparent", 'Remove Background', false);
                        return;
                    }
                }
            }
        };

        window.addEventListener('paste', handlePaste);
        return () => window.removeEventListener('paste', handlePaste);
    }, [originalImage, processImage]);
    
    const handleStyleChange = (prompt: string, styleName: string) => {
        if (originalImage) {
            setIsAdded(false);
            if (styleName === 'Duotone') {
                const duotonePrompt = `remove the background and apply a bold duotone effect using the shadow color ${duotoneColors.shadow} and the highlight color ${duotoneColors.highlight}.`;
                processImage(originalImage.file, duotonePrompt, styleName, true);
            } else {
                processImage(originalImage.file, prompt, styleName, true); // Treat style clicks as user actions
            }
        }
    };
    
    const handleChatSubmit = (data: { prompt: string }) => {
        if (!originalImage) return;
        setPromptInput('');
        processImage(originalImage.file, data.prompt, 'Custom', true);
    };

    const getFinalCanvasDataUrl = useCallback((): Promise<string | null> => {
        return new Promise((resolve) => {
            if (!processedImage || !canvasRef.current) {
                resolve(null);
                return;
            }

            const canvas = canvasRef.current;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
                resolve(null);
                return;
            }

            const img = new Image();
            img.onload = () => {
                canvas.width = img.width;
                canvas.height = img.height;
                ctx.filter = `brightness(${manualAdjustments.brightness}%) contrast(${manualAdjustments.contrast}%) saturate(${manualAdjustments.saturate}%) blur(${manualAdjustments.blur}px)`;
                ctx.globalAlpha = manualAdjustments.opacity / 100;
                ctx.drawImage(img, 0, 0);
                resolve(canvas.toDataURL('image/png'));
            };
            img.onerror = () => resolve(null);
            img.src = processedImage.dataUrl;
        });
    }, [processedImage, manualAdjustments]);

    const handleAddToLibrary = async () => {
        const finalDataUrl = await getFinalCanvasDataUrl();
        if (!finalDataUrl || !originalImage) return;

        const { dataUrl: compressedDataUrl } = await processDataUrl(finalDataUrl);

        const newAsset: Asset = {
            id: `user-asset-${Date.now()}`, url: compressedDataUrl,
            keywords: [originalImage.file.name.split('.').slice(0, -1).join('.'), activeAIStyle || 'edited'],
            category: 'Edited', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
        };

        await handleAddUserAsset(newAsset);
        setIsAdded(true);
    };

    const handleDownload = async () => {
        const dataUrl = await getFinalCanvasDataUrl();
        if (dataUrl) {
            downloadImage(dataUrl, 'edited-image.png');
        }
    };
    
    const handleInsert = async () => {
        if (!isAdded) {
            await handleAddToLibrary();
        }
        const finalDataUrl = await getFinalCanvasDataUrl();
        if (finalDataUrl && originalImage && onInsert) {
            onInsert({ dataUrl: finalDataUrl, name: originalImage.file.name });
        }
    };

    const graphicStyles = [
        { name: 'Simplified', prompt: "remove the background and redraw the subject in a simplified, clean, vector logo style." },
        { name: 'Duotone', prompt: '' },
        { name: 'Colorful', prompt: "remove the background and make the subject extremely vibrant and colorful, like a sticker." },
        { name: 'Line Art', prompt: "remove the background and convert the subject into a clean, black and white line art drawing." }
    ];

    const artisticStyles = [
        { name: 'Manga', prompt: "remove the background and redraw the subject in a classic black and white manga style with screen tones." },
        { name: 'Watercolor', prompt: "remove the background and give the subject a soft, blended watercolor painting effect." },
        { name: 'Vintage', prompt: "remove the background and apply a vintage, sepia-toned, slightly faded photograph effect." },
        { name: 'Neon Punk', prompt: "remove the background and give the subject a vibrant, glowing neon punk aesthetic with electric blues and pinks." }
    ];

    return (
        <div className="space-y-6 h-full flex flex-col">
             <div className="flex-shrink-0">
                 <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4">
                    <Icon name="chevron-left" className="w-5 h-5" />
                    Back to Tools
                </button>
            </div>
            <canvas ref={canvasRef} className="hidden" />
            
            {!originalImage ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-center flex-1">
                    <Icon name="upload" className="w-12 h-12 text-gray-400 mb-4" />
                    <h3 className="text-xl font-semibold text-gray-800 dark:text-gray-200">Upload an Image</h3>
                    <p className="text-gray-500 dark:text-gray-400 mt-2">Drag and drop, paste from clipboard, or click to select.</p>
                    <button onClick={() => fileInputRef.current?.click()} className="mt-6 bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg">Select Image</button>
                    <input type="file" ref={fileInputRef} onChange={handleInitialUpload} className="hidden" accept="image/*" />
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start h-full min-h-0">
                    {/* LEFT: Controls & Chat */}
                    <div className="lg:col-span-1 bg-gray-100 dark:bg-gray-800/50 rounded-lg p-4 flex flex-col h-full border border-gray-200 dark:border-gray-700">
                        <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4">
                            {/* Manual Controls */}
                            <CollapsibleSection title="AI Styles" defaultOpen>
                                <div className="space-y-4">
                                    <div>
                                        <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Graphic</h5>
                                        <div className="grid grid-cols-2 gap-2">
                                            {graphicStyles.map(style => (<button key={style.name} onClick={() => handleStyleChange(style.prompt, style.name)} className={`px-3 py-2 text-xs rounded-md font-semibold ${activeAIStyle === style.name ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>{style.name}</button>))}
                                        </div>
                                    </div>
                                    <div>
                                        <h5 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Artistic</h5>
                                        <div className="grid grid-cols-2 gap-2">
                                            {artisticStyles.map(style => (<button key={style.name} onClick={() => handleStyleChange(style.prompt!, style.name)} className={`px-3 py-2 text-xs rounded-md font-semibold ${activeAIStyle === style.name ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>{style.name}</button>))}
                                        </div>
                                    </div>
                                </div>
                            </CollapsibleSection>
                            {activeAIStyle === 'Duotone' && (
                                <CollapsibleSection title="Duotone Colors" defaultOpen>
                                    <div className="space-y-4">
                                         <div className="flex items-center justify-between"><label htmlFor="shadow-color" className="text-sm font-semibold text-gray-700 dark:text-gray-200">Shadow</label><input id="shadow-color" type="color" value={duotoneColors.shadow} onChange={e => setDuotoneColors(c => ({...c, shadow: e.target.value}))} className="w-8 h-8 p-0 border-none rounded cursor-pointer" /></div>
                                         <div className="flex items-center justify-between"><label htmlFor="highlight-color" className="text-sm font-semibold text-gray-700 dark:text-gray-200">Highlight</label><input id="highlight-color" type="color" value={duotoneColors.highlight} onChange={e => setDuotoneColors(c => ({...c, highlight: e.target.value}))} className="w-8 h-8 p-0 border-none rounded cursor-pointer" /></div>
                                        <div className="flex gap-1 mt-1">{defaultBrandKit.colors.slice(0, 5).map((color) => (<button key={color} onClick={() => setDuotoneColors({shadow: color, highlight: duotoneColors.highlight})} className="w-5 h-5 rounded-full" style={{backgroundColor: color}} />))}</div>
                                    </div>
                                </CollapsibleSection>
                            )}
                            <CollapsibleSection title="Manual Adjustments">
                                 <div className="space-y-4">
                                    <AdjustmentSlider label="Brightness" value={manualAdjustments.brightness} onChange={v => setManualAdjustments(prev => ({...prev, brightness: v}))} min={0} max={200} step={10} />
                                    <AdjustmentSlider label="Contrast" value={manualAdjustments.contrast} onChange={v => setManualAdjustments(prev => ({...prev, contrast: v}))} min={0} max={200} step={10} />
                                    <AdjustmentSlider label="Saturation" value={manualAdjustments.saturate} onChange={v => setManualAdjustments(prev => ({...prev, saturate: v}))} min={0} max={200} step={10} />
                                    <AdjustmentSlider label="Blur" value={manualAdjustments.blur} onChange={v => setManualAdjustments(prev => ({...prev, blur: v}))} min={0} max={20} step={1} />
                                    <AdjustmentSlider label="Opacity" value={manualAdjustments.opacity} onChange={v => setManualAdjustments(prev => ({...prev, opacity: v}))} min={0} max={100} step={5} />
                                 </div>
                            </CollapsibleSection>

                            {/* Conversation History */}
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
                                           <span className="text-sm text-gray-500 dark:text-gray-300 animate-pulse-fast">Processing...</span>
                                        </div>
                                    </div>
                                )}
                                <div ref={conversationEndRef} />
                            </div>
                        </div>
                        
                        {/* Prompt Input Fixed at Bottom */}
                        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                            <PromptInput
                                prompt={promptInput}
                                onPromptChange={setPromptInput}
                                onSubmit={handleChatSubmit}
                                isLoading={isLoading}
                                placeholder="Describe edits..."
                                showAttachButton={false}
                            />
                        </div>
                    </div>

                    {/* RIGHT: Image Area */}
                    <div className="lg:col-span-2 space-y-6 flex flex-col h-full overflow-y-auto">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Original</h4>
                                <div className="aspect-square bg-gray-200 dark:bg-gray-800/50 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700">
                                    <img src={originalImage.dataUrl} alt="Original" className="w-full h-full object-contain" />
                                </div>
                            </div>
                            <div>
                                <h4 className="font-semibold text-gray-800 dark:text-gray-200 mb-2">Result</h4>
                                <div className="aspect-square bg-gray-200 dark:bg-gray-800/50 rounded-lg overflow-hidden border border-gray-300 dark:border-gray-700 relative flex items-center justify-center bg-no-repeat bg-center bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%202%22><path%20d=%22M1%202V0h1v2H0V1h1z%22%20fill-opacity=%22.05%22/></svg>')] bg-[length:20px_20px]">
                                    {isLoading && <div className="flex flex-col items-center text-gray-500"><div className="w-8 h-8 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div><p className="mt-2 text-sm">Applying style...</p></div>}
                                    {!isLoading && error && <p className="text-sm text-red-500 p-4">{error}</p>}
                                    {processedImage && !isLoading && <img src={processedImage.dataUrl} alt="Processed" className="w-full h-full object-contain" style={imageStyle} />}
                                    {!processedImage && !isLoading && !error && <div className="text-gray-400 text-sm">Processed image will appear here</div>}
                                </div>
                            </div>
                        </div>
                        {processedImage && (
                            <div className="flex items-center justify-end gap-2 p-4 bg-gray-100 dark:bg-gray-800/50 rounded-lg">
                                <button onClick={() => fileInputRef.current?.click()} className="text-sm font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mr-auto">Upload another</button>
                                <button onClick={handleDownload} title="Download" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                                    <Icon name="download" className="w-5 h-5" />
                                </button>
                                {isAdded ? (
                                    <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 font-semibold"><Icon name="check-circle" className="w-5 h-5"/><span>Added!</span></div>
                                ) : (
                                    <button onClick={handleAddToLibrary} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-4 rounded-lg">Add to Library</button>
                                )}
                                {onInsert && (
                                    <button onClick={handleInsert} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg">Insert Image</button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};
