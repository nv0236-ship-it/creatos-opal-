
import React, { useState, useRef, useCallback } from 'react';
import { useLibraryContext } from '../../context/LibraryContext';
import { processDataUrl, type Asset } from '../../design-service';
import { Icon } from '../../components/icons';
import { AssetPickerModal } from '../../components/AssetPickerModal';

const loadImage = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        if (!src.startsWith('data:') && !src.startsWith('blob:')) {
            try {
                const url = new URL(src);
                if (url.origin !== window.location.origin) {
                    img.crossOrigin = 'anonymous';
                }
            } catch (e) {
                // Not a full URL, likely relative
            }
        }
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(`Failed to load image at ${src}`));
        img.src = src;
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

interface CollageCreatorProps {
    onBack: () => void;
    onInsert?: (asset: { dataUrl: string, name: string }) => void;
}

export const CollageCreator: React.FC<CollageCreatorProps> = ({ onBack, onInsert }) => {
    const { userAssets, communityAssets, handleAddUserAsset } = useLibraryContext();
    const [isAssetPickerOpen, setIsAssetPickerOpen] = useState(false);
    const [activeCellIndex, setActiveCellIndex] = useState<number | null>(null);
    const [cellImages, setCellImages] = useState<Record<number, string>>({});
    const gridRef = useRef<HTMLDivElement>(null);
    const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');

    const layouts = [
        { name: '2x2', cells: 4, gridClasses: 'grid-cols-2 grid-rows-2', specialCellClasses: {} },
        { name: '3x1', cells: 3, gridClasses: 'grid-cols-3', specialCellClasses: {} },
        { name: '1x3', cells: 3, gridClasses: 'grid-rows-3', specialCellClasses: {} },
        { name: '3x3', cells: 9, gridClasses: 'grid-cols-3 grid-rows-3', specialCellClasses: {} },
        { name: 'Featured Left', cells: 3, gridClasses: 'grid-cols-3 grid-rows-2', specialCellClasses: { 0: 'col-span-2 row-span-2' } },
        { name: 'Featured Right', cells: 3, gridClasses: 'grid-cols-3 grid-rows-2', specialCellClasses: { 1: 'col-span-2 row-span-2' } },
        { name: 'Featured Top', cells: 3, gridClasses: 'grid-cols-2 grid-rows-2', specialCellClasses: { 0: 'col-span-2' } },
        { name: 'Featured Bottom', cells: 3, gridClasses: 'grid-cols-2 grid-rows-2', specialCellClasses: { 1: 'col-span-2' } },
    ];
    const [activeLayout, setActiveLayout] = useState(layouts[0]);
    const gridCells = Array.from({ length: activeLayout.cells });

    const handleCellClick = (index: number) => {
        setActiveCellIndex(index);
        setIsAssetPickerOpen(true);
    };

    const handleSelectAsset = (asset: Asset) => {
        if (activeCellIndex !== null) {
            setCellImages(prev => ({ ...prev, [activeCellIndex]: asset.url }));
            setSaveState('idle');
        }
        setIsAssetPickerOpen(false);
        setActiveCellIndex(null);
    };
    
    const generateCollageDataUrl = useCallback(async (): Promise<string | null> => {
        if (!gridRef.current) return null;

        const CANVAS_WIDTH = 1920;
        const gridRect = gridRef.current.getBoundingClientRect();
        const scale = CANVAS_WIDTH / gridRect.width;
        const CANVAS_HEIGHT = gridRect.height * scale;

        const canvas = document.createElement('canvas');
        canvas.width = CANVAS_WIDTH;
        canvas.height = CANVAS_HEIGHT;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        
        ctx.fillStyle = getComputedStyle(document.body).getPropertyValue('background-color');
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        const cellElements = Array.from(gridRef.current.children);
        
        const imagePromises = gridCells.map(async (_, index) => {
            const imageSrc = cellImages[index];
            if (!imageSrc) return null;
            try {
                const img = await loadImage(imageSrc);
                return { img, cellElement: cellElements[index] };
            } catch (e) {
                console.error(`Failed to load image for cell ${index}:`, e);
                return null;
            }
        }).filter(Boolean);

        try {
            const loadedImages = (await Promise.all(imagePromises)).filter(Boolean) as {img: HTMLImageElement, cellElement: Element}[];

            for (const { img, cellElement } of loadedImages) {
                const cellRect = cellElement.getBoundingClientRect();
                const cellX = (cellRect.left - gridRect.left) * scale;
                const cellY = (cellRect.top - gridRect.top) * scale;
                const cellWidth = cellRect.width * scale;
                const cellHeight = cellRect.height * scale;

                const imgRatio = img.width / img.height;
                const cellRatio = cellWidth / cellHeight;
                let sx = 0, sy = 0, sWidth = img.width, sHeight = img.height;

                if (imgRatio > cellRatio) {
                    sHeight = img.height;
                    sWidth = sHeight * cellRatio;
                    sx = (img.width - sWidth) / 2;
                } else {
                    sWidth = img.width;
                    sHeight = sWidth / cellRatio;
                    sy = (img.height - sHeight) / 2;
                }

                ctx.save();
                ctx.beginPath();
                ctx.rect(cellX, cellY, cellWidth, cellHeight);
                ctx.clip();
                ctx.drawImage(img, sx, sy, sWidth, sHeight, cellX, cellY, cellWidth, cellHeight);
                ctx.restore();
            }

            return canvas.toDataURL('image/png');
        } catch(e) {
            console.error('Error generating collage data URL:', e);
            alert(`Could not save collage. One or more images may be from a restricted source. Error: ${e instanceof Error ? e.message : String(e)}`);
            return null;
        }
    }, [gridCells, cellImages, activeLayout]);

    const handleSaveCollage = async () => {
        setSaveState('saving');
        try {
            const dataUrl = await generateCollageDataUrl();
            if (dataUrl) {
                const { dataUrl: compressedDataUrl } = await processDataUrl(dataUrl);
                const newAsset: Asset = {
                    id: `user-asset-collage-${Date.now()}`, url: compressedDataUrl,
                    keywords: ['collage', activeLayout.name],
                    category: 'Collages', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
                };
                await handleAddUserAsset(newAsset);
                setSaveState('saved');
            } else {
                setSaveState('idle');
            }
        } catch (e) {
            console.error("Failed to save collage asset:", e);
            alert("Failed to save collage to library. Please try again.");
            setSaveState('idle');
        }
    };

    const handleDownloadCollage = async () => {
        const dataUrl = await generateCollageDataUrl();
        if (dataUrl) {
            downloadImage(dataUrl, 'collage.png');
        }
    };
    
    const handleInsert = async () => {
        if (!onInsert) return;
        
        try {
            const dataUrl = await generateCollageDataUrl();
            if (dataUrl) {
                if (saveState !== 'saved') {
                    setSaveState('saving');
                    try {
                        const { dataUrl: compressedDataUrl } = await processDataUrl(dataUrl);
                        const newAsset: Asset = {
                            id: `user-asset-collage-${Date.now()}`, url: compressedDataUrl,
                            keywords: ['collage', activeLayout.name],
                            category: 'Collages', type: 'image', createdAt: new Date().toISOString(), viewCount: 0,
                        };
                        await handleAddUserAsset(newAsset);
                        setSaveState('saved');
                    } catch (persistErr) {
                        console.warn("Failed to persist collage to library, but proceeding with insert.", persistErr);
                        setSaveState('idle');
                    }
                }
                onInsert({ dataUrl, name: 'collage' });
            }
        } catch (e) {
            console.error("Failed to insert collage:", e);
            alert("Failed to create collage. Please check if any images are restricted.");
        }
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <AssetPickerModal isOpen={isAssetPickerOpen} onClose={() => setIsAssetPickerOpen(false)} assets={[...userAssets, ...communityAssets]} onSelectAsset={handleSelectAsset} />
            <div className="lg:col-span-1 bg-gray-100 dark:bg-gray-800/50 rounded-lg p-4">
                <h3 className="text-lg font-bold mb-4 text-gray-900 dark:text-white">Collage Settings</h3>
                <div>
                    <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Layout</label>
                    <div className="grid grid-cols-2 gap-2 mt-2">
                        {layouts.map(layout => (
                            <button key={layout.name} onClick={() => { setActiveLayout(layout); setSaveState('idle'); }} className={`px-3 py-2 text-xs rounded-md font-semibold ${activeLayout.name === layout.name ? 'bg-violet-600 text-white' : 'bg-gray-200 dark:bg-gray-700'}`}>{layout.name}</button>
                        ))}
                    </div>
                </div>
            </div>
            <div className="lg:col-span-2 space-y-4">
                <div ref={gridRef} className={`grid ${activeLayout.gridClasses} gap-2 aspect-video bg-gray-200 dark:bg-gray-800/50 rounded-lg p-2`}>
                    {gridCells.map((_, index) => (
                        <div key={index} onClick={() => handleCellClick(index)} className={`bg-gray-300 dark:bg-gray-700/50 rounded-md flex items-center justify-center cursor-pointer hover:ring-2 hover:ring-violet-500 overflow-hidden ${activeLayout.specialCellClasses[index] || ''}`}>
                            {cellImages[index] ? (
                                <img src={cellImages[index]} alt={`cell ${index}`} className="w-full h-full object-cover" crossOrigin="anonymous" />
                            ) : (
                                <Icon name="plus" className="w-8 h-8 text-gray-500 dark:text-gray-600" />
                            )}
                        </div>
                    ))}
                </div>
                <div className="flex justify-end gap-2">
                    <button onClick={handleDownloadCollage} title="Download" className="p-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-full transition-colors">
                        <Icon name="download" className="w-5 h-5" />
                    </button>
                    <div className="flex-grow"></div>
                    <button onClick={handleSaveCollage} disabled={saveState !== 'idle'} className="bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-50 min-w-[140px] flex items-center justify-center">
                        {saveState === 'idle' && 'Save to Library'}
                        {saveState === 'saving' && <><Icon name="arrow-path" className="w-4 h-4 animate-spin mr-2"/> Saving...</>}
                        {saveState === 'saved' && <><Icon name="check" className="w-5 h-5 mr-2" /> Saved!</>}
                    </button>
                    {onInsert && (
                         <button onClick={handleInsert} disabled={saveState === 'saving'} className="bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 px-6 rounded-lg disabled:bg-gray-500 min-w-[160px]">
                            {saveState === 'saving' ? 'Processing...' : 'Insert Collage'}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
