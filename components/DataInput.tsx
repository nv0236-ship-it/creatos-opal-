import React, { useState, useRef } from 'react';
import { Icon } from './icons';
import { generateChartData } from '../design-service';
// FIX: Corrected import for GraphComponent
import type { GraphComponent } from '../design-service';
import { useUserContext } from '../context/UserContext';

interface DataInputProps {
    onDataGenerated: (data: GraphComponent['data']) => void;
    consumeAiCredit: (featureName: string) => boolean;
}

type Tab = 'text' | 'file' | 'image';

export const DataInput: React.FC<DataInputProps> = ({ onDataGenerated, consumeAiCredit }) => {
    const [activeTab, setActiveTab] = useState<Tab>('text');
    const [textInput, setTextInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!consumeAiCredit('AI Chart Data Generation')) return;
        setIsLoading(true);
        setError(null);

        const reader = new FileReader();
        if (file.type.startsWith('image/')) {
            reader.onloadend = async () => {
                const dataUrl = reader.result as string;
                const base64 = dataUrl.split(',')[1];
                try {
                    const result = await generateChartData({ image: { base64, mimeType: file.type } });
                    onDataGenerated(result);
                } catch (err: any) {
                    setError(err.message);
                } finally {
                    setIsLoading(false);
                }
            };
            reader.readAsDataURL(file);
        } else { // Assume text file
            reader.onload = async (event) => {
                const text = event.target?.result as string;
                try {
                    const result = await generateChartData({ text });
                    onDataGenerated(result);
                } catch (err: any) {
                    setError(err.message);
                } finally {
                    setIsLoading(false);
                }
            };
            reader.readAsText(file);
        }
        e.target.value = ''; // Reset file input
    };

    const handleTextSubmit = async () => {
        if (!textInput.trim()) return;
        if (!consumeAiCredit('AI Chart Data Generation')) return;

        setIsLoading(true);
        setError(null);
        try {
            const result = await generateChartData({ text: textInput });
            onDataGenerated(result);
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    };

    const TabButton: React.FC<{ tab: Tab, children: React.ReactNode }> = ({ tab, children }) => (
        <button
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`flex-1 text-center px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${activeTab === tab ? 'bg-gray-600 dark:bg-gray-700 text-white' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
        >
            {children}
        </button>
    );

    return (
        <div className="space-y-2">
            <div className="flex bg-gray-200 dark:bg-gray-900/80 p-1 rounded-lg border border-gray-300 dark:border-gray-600">
                <TabButton tab="text">Text</TabButton>
                <TabButton tab="file">File</TabButton>
                <TabButton tab="image">Image (beta)</TabButton>
            </div>
            {error && <p className="text-xs text-red-500 dark:text-red-400">{error}</p>}
            {isLoading ? (
                <div className="flex items-center justify-center p-4">
                    <div className="w-6 h-6 border-2 border-t-transparent border-violet-500 dark:border-violet-400 rounded-full animate-spin"></div>
                    <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Processing...</span>
                </div>
            ) : (
                <div>
                    {activeTab === 'text' && (
                        <div className="flex gap-2">
                            <textarea
                                value={textInput}
                                onChange={(e) => setTextInput(e.target.value)}
                                placeholder="Paste table data or describe the chart..."
                                className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-sm text-gray-900 dark:text-white min-h-[80px]"
                            />
                            <button onClick={handleTextSubmit} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold px-4 rounded-md text-sm">
                                Go
                            </button>
                        </div>
                    )}
                    {(activeTab === 'file' || activeTab === 'image') && (
                        <button type="button" onClick={() => fileInputRef.current?.click()} className="w-full p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg text-gray-500 dark:text-gray-400 hover:border-violet-500 hover:text-violet-600 dark:hover:text-white transition-colors text-center">
                            <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept={activeTab === 'image' ? "image/*" : ".csv,.json,.txt,image/*"} />
                            Click to upload {activeTab === 'image' ? 'an image of a chart or table' : 'a file (CSV, JSON, TXT, or image)'}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};
