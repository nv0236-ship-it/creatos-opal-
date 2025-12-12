
import React, { useState, useRef, useEffect } from 'react';
import { useUserContext } from '../../context/UserContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { generateIcon, generateSvgCode, processDataUrl, sanitizeSvg, type Asset } from '../../design-service';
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

interface IconCreatorProps {
    onBack: () => void;
    onInsert?: (asset: { dataUrl: string, name: string }) => void;
}

export const IconCreator: React.FC<IconCreatorProps> = ({ onBack, onInsert }) => {
    const { consumeAiCredit } = useUserContext();
    const { handleAddUserAsset } = useLibraryContext();
    const [icon, setIcon] = useState<{ dataUrl: string, base64: string, mimeType: string } | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isAdded, setIsAdded] = useState(false);
    const [prompt, setPrompt] = useState('a rocket ship');
    
    // New Feature State
    const [isThemeCompliant, setIsThemeCompliant] = useState(false);
    
    const [options, setOptions] = useState({
        style: 'flat', shape: 'none', iconColor: '#ffffff', backgroundColor: '#8B5CF6',
        borderWidth: 0, borderColor: '#4C1D95',
        duotone: { shadow: '#4C1D95', highlight: '#A78BFA' }
    });
    
    // Chat State
    const [conversation, setConversation] = useState<{ role: 'user' | 'model'; text: string }[]>([]);
    const [chatInput, setChatInput] = useState('');
    const conversationEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        conversationEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [conversation, isLoading]);

    const performGenerate = async (currentPrompt: string) => {
        if (!currentPrompt.trim() || !consumeAiCredit('AI Icon Generation')) return;
        setIsLoading(true);
        setIsAdded(false);
        try {
            if (isThemeCompliant) {
                // SVG Generation Mode
                let svgCode = await generateSvgCode(currentPrompt);
                
                // Robustness: Ensure it's clean and has the namespace required for Data URIs
                svgCode = sanitizeSvg(svgCode);
                if (!svgCode.includes('xmlns="http://www.w3.org/2000/svg"')) {
                    svgCode = svgCode.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
                }
                
                const base64 = btoa(unescape(encodeURIComponent(svgCode)));
                const dataUrl = `data:image/svg+xml;base64,${base64}`;
                setIcon({ dataUrl, base64, mimeType: 'image/svg+xml' });
            } else {
                // Raster Generation Mode
                const result = await generateIcon({ prompt: currentPrompt, ...options });
                const dataUrl = `data:${result.mimeType};base64,${result.base64}`;
                setIcon({ dataUrl, ...result });
            }
        } catch (error) {
            console.error(error);
            setConversation(prev => [...prev, { role: 'model', text: "Sorry, generation failed. Please try again." }]);
        } finally {
            setIsLoading(false);
        }
    };

    const handleGenerateButton = async () => {
        setConversation(prev => [...prev, { role: 'user', text: `Generate: ${prompt}` }]);
        await performGenerate(prompt);
        setConversation(prev => [...prev, { role: 'model', text: isThemeCompliant ? "Here is your scalable SVG icon." : "Here is your icon." }]);
    };
    
    const handleChatSubmit = async (data: { prompt: string }) => {
        setPrompt(data.prompt);
        setChatInput('');
        setConversation(prev => [...prev, { role: 'user', text: data.prompt }]);
        await performGenerate(data.prompt);
        setConversation(prev => [...prev, { role: 'model', text: "Icon generated based on your prompt." }]);
    };
    
    const handleAddToLibrary = async () => {
        if (!icon) return;
        const { dataUrl: compressedDataUrl } = await processDataUrl(icon.dataUrl);
        const newAsset: Asset = {
            id: `user-asset-${Date.now()}`, url: compressedDataUrl,
            keywords: [prompt.substring(0, 30), options.style, 'icon'],
            category: 'Icons', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
        };
        await handleAddUserAsset(newAsset);
        setIsAdded(true);
    };

    const handleInsert = async () => {
        if (!isAdded) {
            await handleAddToLibrary();
        }
        if (icon && onInsert) {
            onInsert({ dataUrl: icon.dataUrl, name: prompt });
        }
    };

    const styles = [{name: 'Flat', key: 'flat'}, {name: 'Outline', key: 'outline'}, {name: 'Thin', key: 'thin'}, {name: 'Minimalistic', key: 'minimalistic'}, {name: 'Filled', key: 'filled'}, {name: 'Duotone', key: 'duotone'}];
    const shapes = [{name: 'None', key: 'none'}, {name: 'Circle', key: 'circle'}, {name: 'Square', key: 'square'}, {name: 'Squircle', key: 'squircle'}];

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Left Sidebar: Controls + Chat */}
            <div className="lg:col-span-1 bg-gray-100 dark:bg-gray-800/50 rounded-lg p-4 flex flex-col h-full border border-gray-200 dark:border-gray-700">
                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-4">
                    <div>
                        <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4">
                            <Icon name="chevron-left" className="w-5 h-5" />
                            Back
                        </button>
                        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Prompt</label>
                        <input type="text" value={prompt} onChange={e => setPrompt(e.target.value)} className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm mt-1 text-gray-900 dark:text-white" />
                    </div>
                    
                    {/* Visual Controls - Disabled when SVG mode is active */}
                    <div className={`space-y-4 transition-all duration-300 ${isThemeCompliant ? 'opacity-30 pointer-events-none grayscale' : ''}`}>
                        <div>
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Style</label>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {styles.map(s => <button key={s.key} onClick={() => setOptions(o => ({...o, style: s.key}))} className={`px-3 py-1.5 text-xs rounded-full font-semibold ${options.style === s.key ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>{s.name}</button>)}
                            </div>
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Shape</label>
                            <div className="flex flex-wrap gap-2 mt-1">
                                {shapes.map(s => <button key={s.key} onClick={() => setOptions(o => ({...o, shape: s.key}))} className={`px-3 py-1.5 text-xs rounded-full font-semibold ${options.shape === s.key ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>{s.name}</button>)}
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Icon Color</label>
                            <input type="color" value={options.iconColor} onChange={e => setOptions(o => ({...o, iconColor: e.target.value}))} className="w-8 h-8 p-0 border-none rounded cursor-pointer" />
                        </div>
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Background Color</label>
                            <input type="color" value={options.backgroundColor} onChange={e => setOptions(o => ({...o, backgroundColor: e.target.value}))} className="w-8 h-8 p-0 border-none rounded cursor-pointer" />
                        </div>
                        <AdjustmentSlider label="Border Width" value={options.borderWidth} onChange={v => setOptions(o => ({...o, borderWidth: v}))} min={0} max={10} step={1} />
                        <div className="flex items-center justify-between">
                            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Border Color</label>
                            <input type="color" value={options.borderColor} onChange={e => setOptions(o => ({...o, borderColor: e.target.value}))} className="w-8 h-8 p-0 border-none rounded cursor-pointer" />
                        </div>
                    </div>
                    
                    <button onClick={handleGenerateButton} disabled={isLoading} className="w-full bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg disabled:bg-gray-500 mt-4">
                        {isLoading ? 'Generating...' : (isThemeCompliant ? 'Generate SVG' : 'Generate Icon')}
                    </button>
                    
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
                                   <span className="text-sm text-gray-500 dark:text-gray-300 animate-pulse-fast">Processing...</span>
                                </div>
                            </div>
                        )}
                        <div ref={conversationEndRef} />
                    </div>
                </div>

                {/* Chat Input & Toggle */}
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                    <PromptInput
                        prompt={chatInput}
                        onPromptChange={setChatInput}
                        onSubmit={handleChatSubmit}
                        isLoading={isLoading}
                        placeholder="Refine prompt..."
                        showAttachButton={false}
                    />

                    {/* Theme Compliance Checkbox */}
                    <div className="mt-3">
                        <label className="flex items-center gap-2 cursor-pointer group select-none">
                            <div className={`w-5 h-5 rounded border flex items-center justify-center transition-colors ${isThemeCompliant ? 'bg-violet-600 border-violet-600' : 'bg-white dark:bg-gray-700 border-gray-300 dark:border-gray-600 group-hover:border-violet-400'}`}>
                                {isThemeCompliant && <Icon name="check" className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
                            </div>
                            <input 
                                type="checkbox" 
                                className="hidden" 
                                checked={isThemeCompliant} 
                                onChange={e => setIsThemeCompliant(e.target.checked)} 
                            />
                            <div>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                                    Theme Color Compliance (SVG)
                                </span>
                            </div>
                        </label>
                         {isThemeCompliant && (
                            <p className="text-[10px] text-gray-500 dark:text-gray-400 mt-1 pl-7">
                                Generates a scalable SVG that automatically adapts to presentation themes.
                            </p>
                        )}
                    </div>
                </div>
            </div>
            
            {/* Right: Preview */}
            <div className="lg:col-span-2 space-y-4">
                 <div className="aspect-square bg-gray-200 dark:bg-gray-800/50 rounded-lg overflow-hidden relative flex items-center justify-center bg-no-repeat bg-center bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%202%22><path%20d=%22M1%202V0h1v2H0V1h1z%22%20fill-opacity=%22.05%22/></svg>')] bg-[length:20px_20px]">
                    {isLoading && <div className="w-8 h-8 border-4 border-t-transparent border-violet-400 rounded-full animate-spin"></div>}
                    {icon && <img src={icon.dataUrl} alt="Generated icon" className="w-full h-full object-contain" />}
                    {!icon && !isLoading && <div className="text-gray-400">Icon preview will appear here</div>}
                </div>
                <div className="flex items-center justify-end gap-2">
                    {icon && (
                        <>
                            <button onClick={handleGenerateButton} title="Regenerate" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                                <Icon name="arrow-path" className="w-5 h-5"/>
                            </button>
                            <button onClick={() => downloadImage(icon.dataUrl, isThemeCompliant ? 'icon.svg' : 'icon.png')} title="Download" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                                <Icon name="download" className="w-5 h-5"/>
                            </button>
                        </>
                    )}
                    <div className="flex-grow"></div>
                    {icon && (isAdded ? (
                        <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-300 font-semibold">
                            <Icon name="check-circle" className="w-5 h-5"/><span>Added!</span>
                        </div>
                    ) : (
                        <button onClick={handleAddToLibrary} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-4 rounded-lg">Add to Library</button>
                    ))}
                    {onInsert && icon && (
                        <button onClick={handleInsert} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg">Insert Icon</button>
                    )}
                </div>
            </div>
        </div>
    );
};
