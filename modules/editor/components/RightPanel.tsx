
import React, { useState, useRef, useEffect, useMemo } from 'react';
import type { SlideData, IconName, SlideComponent, TextBoxComponent, GraphComponent, DiagramComponent, TableComponent, QuadrantSection, ContainerComponent, ShapeComponent, ImageComponent, BrandKit } from '../../../design-service';
import { Icon } from '../../../components/icons';
import { SlideDisplay } from '../../../components/SlideDisplay';
// FIX: Import color utility functions from design-service
import { stringifyTextbox, SlideArchetype, getOpacityFromColor, applyOpacityToColor, getBaseColor, AVAILABLE_ICONS } from '../../../design-service';

const serializeChartData = (data: GraphComponent['data']): string => {
    if (!data || !data.labels || !data.datasets) return '';
    const headers = ['Category', ...data.datasets.map(ds => ds.label || 'Series')];
    const rows = data.labels.map((label, index) => {
        const values = data.datasets.map(ds => {
            const value = ds.values[index];
            if (Array.isArray(value)) {
                return `"[${value.join(',')}]"`; // Quote array values
            }
            return value ?? '';
        });
        return [label, ...values].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
};

const deserializeChartData = (csv: string): GraphComponent['data'] => {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return { labels: [], datasets: [] };

    const headers = lines[0].split(',').map(h => h.trim());
    const datasetLabels = headers.slice(1);
    
    const labels: string[] = [];
    const valueMatrix: (number | any[])[][] = datasetLabels.map(() => []);

    for (let i = 1; i < lines.length; i++) {
        // Basic CSV parsing, doesn't handle commas within quoted strings well, but good for this use case.
        const values = lines[i].split(',').map(v => v.trim());
        labels.push(values[0] || '');
        for (let j = 0; j < datasetLabels.length; j++) {
            const strValue = values[j + 1];
            // Handle array-like data for scatter plots, e.g., "[10, 8.04]"
            if (strValue?.startsWith('"[') && strValue.endsWith(']"')) {
                try {
                    const parsedArray = JSON.parse(strValue.slice(1, -1));
                    if (Array.isArray(parsedArray)) {
                        valueMatrix[j].push(parsedArray);
                        continue;
                    }
                } catch (e) {
                    // fall through to parseFloat
                }
            }
            const numValue = parseFloat(strValue);
            valueMatrix[j].push(isNaN(numValue) ? 0 : numValue);
        }
    }

    const datasets = datasetLabels.map((label, index) => ({
        label: label,
        values: valueMatrix[index]
    }));

    return { labels, datasets };
};

const LabeledInput: React.FC<{ label: string, value: string, onChange: (e: React.ChangeEvent<HTMLInputElement>) => void, type?: string }> = ({ label, value, onChange, type = 'text' }) => (
    <div>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-sm"
      />
    </div>
);

const LabeledTextarea: React.FC<{ label: string, value: string, onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void, rows?: number }> = ({ label, value, onChange, rows = 3 }) => (
    <div>
      <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">{label}</label>
      <textarea
        value={value}
        onChange={onChange}
        rows={rows}
        className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-sm"
      />
    </div>
);

const ColorSwatchPicker: React.FC<{
  colors: string[];
  onSelect: (color: string) => void;
  selectedValue?: string;
  className?: string;
}> = ({ colors, onSelect, selectedValue, className }) => (
    <div className={`flex flex-wrap gap-2 ${className || ''}`}>
        {colors.map(color => (
            <button
                key={color}
                onClick={() => onSelect(color)}
                className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${selectedValue === color ? 'border-white ring-2 ring-offset-2 ring-offset-gray-800 ring-white' : 'border-transparent'}`}
                style={{ backgroundColor: color }}
                title={color}
            />
        ))}
        <button onClick={() => onSelect('transparent')} className="w-5 h-5 rounded-full border border-white/20 transition-transform hover:scale-110 bg-no-repeat bg-center bg-[url('data:image/svg+xml;utf8,<svg%20xmlns=%22http://www.w3.org/2000/svg%22%20viewBox=%220%200%202%22><path%20d=%22M1%202V0h1v2H0V1h1z%22%20fill-opacity=%22.2%22/></svg>')]" title="transparent" />
    </div>
);

const VaryControl: React.FC<{label: string, onAdd: () => void, onRemove: () => void}> = ({label, onAdd, onRemove}) => (
    <div className="flex items-center justify-between text-sm">
        <span className="text-gray-300">{label}</span>
        <div className="flex items-center gap-1">
            <button onClick={onRemove} className="w-6 h-6 rounded-md bg-gray-700 hover:bg-gray-600 text-white font-bold">-</button>
            <button onClick={onAdd} className="w-6 h-6 rounded-md bg-gray-700 hover:bg-gray-600 text-white font-bold">+</button>
        </div>
    </div>
);

const ShapeIcon = ({ shape, className }: { shape: string; className: string }) => {
    const props = { className, fill: 'currentColor', stroke: 'none' };
    switch (shape) {
        case 'rectangle': return <svg viewBox="0 0 24 24" {...props}><rect x="3" y="6" width="18" height="12" rx="2" /></svg>;
        case 'rounded-rectangle': return <svg viewBox="0 0 24 24" {...props}><rect x="3" y="6" width="18" height="12" rx="6" /></svg>;
        case 'circle': return <svg viewBox="0 0 24 24" {...props}><circle cx="12" cy="12" r="8" /></svg>;
        case 'pill': return <svg viewBox="0 0 24 24" {...props}><rect x="3" y="6" width="18" height="12" rx="6" /></svg>;
        case 'diamond': return <svg viewBox="0 0 24 24" {...props}><path d="M12 2 L22 12 L12 22 L2 12 Z" /></svg>;
        case 'chevron': return <svg viewBox="0 0 24 24" {...props}><path d="M4 4 h12 l4 8 l-4 8 H4 l4 -8 Z" /></svg>;
        case 'square': return <svg viewBox="0 0 24 24" {...props}><rect x="4" y="4" width="16" height="16" rx="1" /></svg>;
        case 'star': return <svg viewBox="0 0 24 24" {...props}><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" /></svg>;
        case 'hexagon': return <svg viewBox="0 0 24 24" {...props}><path d="M12 2l8.66 5v10l-8.66 5L3.34 17V7L12 2z" /></svg>;
        default: return null;
    }
};

const shapeOptions: { name: 'rectangle' | 'circle' | 'pill' | 'diamond' | 'chevron' | 'rounded-rectangle' }[] = [
    { name: 'rectangle' },
    { name: 'rounded-rectangle' },
    { name: 'circle' },
    { name: 'pill' },
    { name: 'diamond' },
    { name: 'chevron' },
];

const AccentPositionGrid: React.FC<{ 
    value: string; 
    onChange: (val: string) => void 
}> = ({ value, onChange }) => {
    const positions = [
        'top-left', 'top-center', 'top-right',
        'middle-left', 'middle-center', 'middle-right',
        'bottom-left', 'bottom-center', 'bottom-right'
    ];
    return (
        <div className="grid grid-cols-3 gap-1 w-20">
            {positions.map(pos => (
                <button
                    key={pos}
                    onClick={() => onChange(pos)}
                    className={`h-5 rounded-sm border transition-all ${value === pos ? 'bg-violet-600 border-violet-600' : 'bg-gray-800 border-transparent hover:border-gray-600'}`}
                    title={pos}
                />
            ))}
        </div>
    );
};

interface RightPanelProps {
    activeSlide: SlideData;
    activeBrandKit: BrandKit;
    selectedComponents: SlideComponent[];
    onUpdateSelectedComponentText: (text: string) => void;
    onUpdateSelectedComponentData: (data: GraphComponent['data']) => void;
    onUpdateSelectedComponentStyle: (property: string, value: any) => void;
    onUpdateSelectedComponentProperty: (path: string, value: any, skipHistory?: boolean) => void;
    onVaryComponent: (componentId: string, action: string) => void;
    onUpdateSlideProperty: (path: string, value: any) => void;
    onOpenAssetPicker: () => void;
    onOpenComponentImagePicker: () => void;
    onOpenTimelineItemImagePicker: (componentId: string, itemIndex: number) => void;
    onOpenProcessItemImagePicker: (componentId: string, itemIndex: number) => void;
    onOpenGroupItemImagePicker: (componentId: string, itemIndex: number) => void;
    onOpenSaveSvgPresetModal?: (svgCode: string, preserveFills: boolean) => void;
    onEditCustomSvg?: () => void;
    onOpenLayoutBrowser?: () => void;
    onShuffleLayout?: () => void;
}


export const RightPanel: React.FC<RightPanelProps> = ({
    activeSlide,
    activeBrandKit,
    selectedComponents, onUpdateSelectedComponentText, onUpdateSelectedComponentData,
    onUpdateSelectedComponentStyle, onUpdateSelectedComponentProperty, onVaryComponent,
    onUpdateSlideProperty, onOpenAssetPicker,
    onOpenComponentImagePicker,
    onOpenTimelineItemImagePicker, onOpenProcessItemImagePicker, onOpenGroupItemImagePicker,
    onOpenSaveSvgPresetModal,
    onEditCustomSvg,
}) => {
    const [editedContent, setEditedContent] = useState('');
    const [editedChartData, setEditedChartData] = useState('');
    
    // Local state to prevent flickering on slider controls
    const [localMarkerSize, setLocalMarkerSize] = useState<number | undefined>(undefined);
    const [localMarkerOffset, setLocalMarkerOffset] = useState<number | undefined>(undefined);
    
    // For Icon Selection Popup
    const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
    
    // Refs for file inputs
    const accentImageInputRef = useRef<HTMLInputElement>(null);


    const showSelectionPanel = selectedComponents.length > 0;
    
    const singleSelected = useMemo(() => {
        return selectedComponents.length === 1 ? selectedComponents[0] : null;
    }, [selectedComponents]);
    
    const singleSelectedTextbox = useMemo(() => singleSelected?.type === 'textbox' ? singleSelected as TextBoxComponent : null, [singleSelected]);
    const singleSelectedGraph = useMemo(() => singleSelected?.type === 'graph' ? singleSelected as GraphComponent : null, [singleSelected]);
    const singleSelectedDiagram = useMemo(() => singleSelected?.type === 'diagram' ? singleSelected as DiagramComponent : null, [singleSelected]);
    const singleSelectedTable = useMemo(() => singleSelected?.type === 'table' ? singleSelected as TableComponent : null, [singleSelected]);
    const singleSelectedContainer = useMemo(() => singleSelected?.type === 'container' ? singleSelected as ContainerComponent : null, [singleSelected]);
    const singleSelectedShape = useMemo(() => singleSelected?.type === 'shape' ? singleSelected as ShapeComponent : null, [singleSelected]);
    const singleSelectedImage = useMemo(() => singleSelected?.type === 'image' ? singleSelected as ImageComponent : null, [singleSelected]);


    const currentFontSize = useMemo(() => {
        if (selectedComponents.length > 0) {
            const firstSize = (selectedComponents[0] as any).fontSize;
            if (selectedComponents.every(c => (c as any).fontSize === firstSize)) {
                return firstSize || 16;
            }
        }
        return 16;
    }, [selectedComponents]);
    
    const currentTextColor = useMemo(() => {
        if (selectedComponents.length > 0) {
            const firstColor = (selectedComponents[0] as any).color;
            if (selectedComponents.every(c => (c as any).color === firstColor)) {
                return firstColor;
            }
        }
        return undefined; // Inconsistent colors
    }, [selectedComponents]);
    
    const currentSecondaryColor = useMemo(() => {
        if (selectedComponents.length > 0 && selectedComponents.every(c => ['textbox'].includes(c.type))) {
            const firstColor = (selectedComponents[0] as any).secondaryColor;
            if (selectedComponents.every(c => (c as any).secondaryColor === firstColor)) {
                return firstColor;
            }
        }
        return undefined; // Inconsistent colors
    }, [selectedComponents]);

    useEffect(() => {
        if (singleSelectedTextbox) {
            setEditedContent(stringifyTextbox(singleSelectedTextbox));
        }
        if (singleSelectedGraph) {
            setEditedChartData(serializeChartData(singleSelectedGraph.data));
        }
        if ((singleSelectedDiagram?.archetype as SlideArchetype) === SlideArchetype.TIMELINE) {
            setLocalMarkerSize(singleSelectedDiagram.markerSize ?? 16);
            setLocalMarkerOffset(singleSelectedDiagram.markerOffset ?? 4);
        }
    }, [singleSelectedTextbox, singleSelectedGraph, singleSelectedDiagram]);

    const handleDirectFontSizeChange = (newSize: number) => {
        if (isNaN(newSize)) return;
        const clampedSize = Math.max(4, Math.min(256, newSize));
        onUpdateSelectedComponentStyle('fontSize', clampedSize);
    };
    
    const handleAccentImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onload = (ev) => {
                if (ev.target?.result) {
                    onUpdateSelectedComponentProperty('accentProfile.image', ev.target.result);
                }
            };
            reader.readAsDataURL(file);
        }
        // Reset so change event fires again if same file selected
        e.target.value = '';
    };

    const themeColors = useMemo(() => {
        if (!activeBrandKit) return [];
        return [...activeBrandKit.colors, ...activeBrandKit.backgrounds];
    }, [activeBrandKit]);

    const orientableArchetypes = [SlideArchetype.SEQUENTIAL_FLOW, SlideArchetype.GROUPING, SlideArchetype.TIMELINE];
    const isDiagramOrientable = singleSelectedDiagram ? orientableArchetypes.includes(singleSelectedDiagram.archetype as SlideArchetype) : false;
    const shapeRadiuses = [{label: "Sharp", value: "0px"}, {label: "Subtle", value: "0.25rem"}, {label: "Rounded", value: "0.5rem"}, {label: "Pill", value: "9999px"}];
    
    const timelineLayoutOptions = useMemo(() => {
        if (!singleSelectedDiagram || singleSelectedDiagram.archetype !== SlideArchetype.TIMELINE) return [];
        const options = ['default'];
        if (singleSelectedDiagram.orientation === 'vertical') {
            options.push('alternating', 'cards', 'metro');
        } else { // horizontal
            options.push('detailed');
        }
        return options;
    }, [singleSelectedDiagram]);

    const colorableArchetypes = [
        SlideArchetype.TIMELINE,
        SlideArchetype.SEQUENTIAL_FLOW,
        SlideArchetype.GROUPING,
        SlideArchetype.SWOT,
        SlideArchetype.MATRIX,
        SlideArchetype.VENN,
        SlideArchetype.FLOW_CHART,
        SlideArchetype.ORGANIZATION_CHART,
        SlideArchetype.COMPARISON,
    ];
    const isDiagramColorable = singleSelectedDiagram ? colorableArchetypes.includes(singleSelectedDiagram.archetype as SlideArchetype) : false;
    const swotKeyMap: Record<string, string> = {
        strengths: 'strength',
        weaknesses: 'weakness',
        opportunities: 'opportunity',
        threats: 'threat'
    };

    return (
        <div className="flex flex-col h-full bg-[#111827]">
             <div className="p-4 border-b border-white/10">
                <h3 className="font-semibold text-white flex items-center gap-3">
                    <Icon name="pencil" className="w-5 h-5 text-gray-400" />
                    {selectedComponents.length > 0 ? "Selection Details" : "Slide Background"}
                </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
                <div className="space-y-4">
                    {selectedComponents.length === 0 && (
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Background Color</label>
                                <ColorSwatchPicker
                                    colors={themeColors}
                                    selectedValue={activeSlide.palette.background}
                                    onSelect={(color) => {
                                        onUpdateSlideProperty('palette.background', color);
                                    }}
                                />
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Background Image</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        type="text"
                                        placeholder="Paste image URL..."
                                        value={activeSlide.backgroundImage?.url || ''}
                                        onChange={(e) => {
                                            const url = e.target.value;
                                            onUpdateSlideProperty('backgroundImage.url', url || undefined);
                                        }}
                                        className="w-full bg-gray-900/50 text-white p-2 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-sm"
                                    />
                                    <button onClick={onOpenAssetPicker} className="p-2 bg-gray-700/80 hover:bg-gray-700 rounded-md flex-shrink-0" title="Choose from library">
                                        <Icon name="collection" className="w-5 h-5 text-gray-300"/>
                                    </button>
                                </div>
                            </div>

                            {activeSlide.backgroundImage?.url && (
                                <div>
                                    <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Image Overlay Opacity</label>
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="range"
                                            min="0"
                                            max="1"
                                            step="0.05"
                                            value={activeSlide.backgroundImage?.overlayOpacity ?? 0}
                                            onChange={(e) => onUpdateSlideProperty('backgroundImage.overlayOpacity', parseFloat(e.target.value))}
                                            className="w-full"
                                        />
                                        <span className="text-sm text-white font-mono w-16 text-center bg-gray-900/50 py-1 rounded">
                                            {((activeSlide.backgroundImage?.overlayOpacity ?? 0) * 100).toFixed(0)}%
                                        </span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                    {showSelectionPanel && (
                        <div className="space-y-4">
                            {singleSelectedImage && (
                                <div className="space-y-4">
                                    <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Image</h4>
                                    <div className="relative aspect-video bg-gray-900/50 rounded-md overflow-hidden">
                                        <img src={singleSelectedImage.src} alt={singleSelectedImage.alt} className="w-full h-full object-contain" />
                                    </div>
                                    <button
                                        onClick={onOpenComponentImagePicker}
                                        className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 rounded-md text-sm"
                                    >
                                        Replace Image
                                    </button>
                                </div>
                            )}
                            {(singleSelectedShape || isDiagramColorable) && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Primary Color</label>
                                        <ColorSwatchPicker
                                            colors={themeColors}
                                            selectedValue={getBaseColor(singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor)}
                                            onSelect={(selectedColor) => {
                                                const propertyToUpdate = singleSelectedShape ? 'color' : 'primaryColor';
                                                const currentColor = singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor;
                                                const currentOpacity = getOpacityFromColor(currentColor);
                                                const newColorWithOpacity = applyOpacityToColor(selectedColor, currentOpacity);
                                                onUpdateSelectedComponentProperty(propertyToUpdate, newColorWithOpacity);
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Secondary Color</label>
                                        <ColorSwatchPicker
                                            colors={themeColors}
                                            selectedValue={getBaseColor((singleSelected as any).secondaryColor)}
                                            onSelect={(selectedColor) => {
                                                onUpdateSelectedComponentProperty('secondaryColor', selectedColor);
                                            }}
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Fill Opacity</label>
                                        <div className="flex items-center gap-3">
                                            <input
                                                type="range"
                                                min="0"
                                                max="1"
                                                step="0.01"
                                                value={getOpacityFromColor(singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor)}
                                                onChange={(e) => {
                                                    const newOpacity = parseFloat(e.target.value);
                                                    const propertyToUpdate = singleSelectedShape ? 'color' : 'primaryColor';
                                                    const currentColor = singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor;
                                                    const baseColor = getBaseColor(currentColor) || activeBrandKit.colors[0];
                                                    const newColor = applyOpacityToColor(baseColor, newOpacity);
                                                    onUpdateSelectedComponentProperty(propertyToUpdate, newColor, true);
                                                }}
                                                onMouseUp={(e) => {
                                                    const newOpacity = parseFloat((e.target as HTMLInputElement).value);
                                                    const propertyToUpdate = singleSelectedShape ? 'color' : 'primaryColor';
                                                    const currentColor = singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor;
                                                    const baseColor = getBaseColor(currentColor) || activeBrandKit.colors[0];
                                                    const newColor = applyOpacityToColor(baseColor, newOpacity);
                                                    onUpdateSelectedComponentProperty(propertyToUpdate, newColor, false);
                                                }}
                                                className="w-full"
                                            />
                                            <span className="text-sm text-white font-mono w-16 text-center bg-gray-900/50 py-1 rounded">
                                                {(getOpacityFromColor(singleSelectedShape ? singleSelectedShape.color : (singleSelected as DiagramComponent).primaryColor) * 100).toFixed(0)}%
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {singleSelectedShape && (
                                <div className="space-y-4">
                                    {singleSelectedShape.shapeType === 'customSvg' && (
                                        <div className="space-y-2">
                                             <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1">Custom Shape Actions</label>
                                            {onEditCustomSvg && (
                                                 <button 
                                                    onClick={onEditCustomSvg} 
                                                    className="w-full bg-gray-700 hover:bg-gray-600 text-white font-semibold py-2 rounded-md text-sm flex items-center justify-center gap-2 mb-2"
                                                >
                                                    <Icon name="pencil" className="w-4 h-4" />
                                                    Edit SVG Code
                                                </button>
                                            )}
                                            {onOpenSaveSvgPresetModal && (
                                                <button 
                                                    onClick={() => onOpenSaveSvgPresetModal(singleSelectedShape.svgData || '', singleSelectedShape.preserveFills || false)} 
                                                    className="w-full bg-violet-600 hover:bg-violet-500 text-white font-semibold py-2 rounded-md text-sm flex items-center justify-center gap-2"
                                                >
                                                    <Icon name="star" className="w-4 h-4" />
                                                    Save as Preset
                                                </button>
                                            )}
                                            <div className="flex items-center gap-2 mt-2 text-xs text-gray-400">
                                                <input 
                                                    type="checkbox" 
                                                    checked={singleSelectedShape.preserveFills} 
                                                    onChange={(e) => onUpdateSelectedComponentProperty('preserveFills', e.target.checked)}
                                                    className="rounded bg-gray-700 border-gray-600 text-violet-600 focus:ring-violet-500"
                                                />
                                                <span>Preserve original colors</span>
                                            </div>
                                        </div>
                                    )}

                                    {singleSelectedShape.shapeType === 'primitive' && (
                                        <div className="space-y-4 pt-4 mt-4 border-t border-white/10">
                                            <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Icon</h4>
                                            <LabeledInput
                                                label="Icon Name"
                                                value={singleSelectedShape.icon || ''}
                                                onChange={e => onUpdateSelectedComponentProperty('icon', e.target.value)}
                                            />
                                            <div>
                                                <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Icon Color</label>
                                                <ColorSwatchPicker
                                                    colors={themeColors}
                                                    selectedValue={singleSelectedShape.iconColor}
                                                    onSelect={(color) => onUpdateSelectedComponentProperty('iconColor', color === 'transparent' ? undefined : color)}
                                                />
                                            </div>
                                        </div>
                                    )}
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Border Radius</label>
                                        <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg">
                                            {shapeRadiuses.map(opt => (
                                                <button
                                                    key={opt.value}
                                                    onClick={() => onUpdateSelectedComponentProperty('borderRadius', opt.value)}
                                                    className={`w-full px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                                                        (singleSelectedShape.borderRadius || '0px') === opt.value ? 'bg-gray-700 shadow' : 'text-gray-400 hover:bg-gray-800'
                                                    }`}
                                                >
                                                    {opt.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Border</label>
                                        <div className="space-y-3">
                                            <div className="grid grid-cols-2 gap-3">
                                                <div>
                                                    <label className="text-xs text-gray-500">Width (px)</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="50"
                                                        value={singleSelectedShape.border?.width ?? 0}
                                                        onChange={(e) => {
                                                            const width = parseInt(e.target.value, 10) || 0;
                                                            if (width === 0) {
                                                                onUpdateSelectedComponentProperty('border', undefined);
                                                            } else {
                                                                const newBorder = {
                                                                    ...(singleSelectedShape.border || { style: 'solid', color: activeBrandKit.colors[0] }),
                                                                    width,
                                                                };
                                                                onUpdateSelectedComponentProperty('border', newBorder);
                                                            }
                                                        }}
                                                        className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 mt-1"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="text-xs text-gray-500">Style</label>
                                                    <select
                                                        value={singleSelectedShape.border?.style ?? 'solid'}
                                                        onChange={(e) => {
                                                            const style = e.target.value as 'solid' | 'dashed' | 'dotted';
                                                            const newBorder = {
                                                                ...(singleSelectedShape.border || { width: 1, color: activeBrandKit.colors[0] }),
                                                                style,
                                                            };
                                                            onUpdateSelectedComponentProperty('border', newBorder);
                                                        }}
                                                        disabled={!singleSelectedShape.border}
                                                        className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 mt-1 disabled:opacity-50"
                                                    >
                                                        <option value="solid">Solid</option>
                                                        <option value="dashed">Dashed</option>
                                                        <option value="dotted">Dotted</option>
                                                    </select>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-xs text-gray-500">Color</label>
                                                <div className="mt-1">
                                                    <ColorSwatchPicker
                                                        colors={themeColors}
                                                        selectedValue={singleSelectedShape.border?.color}
                                                        onSelect={(color) => {
                                                            const newBorder = {
                                                                ...(singleSelectedShape.border || { width: 1, style: 'solid' }),
                                                                color,
                                                            };
                                                            onUpdateSelectedComponentProperty('border', newBorder);
                                                        }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {singleSelectedDiagram && (
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-2">Text Color</label>
                                        <ColorSwatchPicker
                                            colors={themeColors}
                                            selectedValue={singleSelectedDiagram.textColor}
                                            onSelect={(color) => onUpdateSelectedComponentProperty('textColor', color === 'transparent' ? undefined : color)}
                                        />
                                    </div>
                                    
                                    {isDiagramOrientable && (
                                        <div>
                                            <label className="text-sm font-semibold text-gray-500 dark:text-gray-400 block mb-2">Orientation</label>
                                            <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg">
                                                <button onClick={() => onUpdateSelectedComponentStyle('orientation', 'horizontal')} className={`w-full px-3 py-1 text-xs font-semibold rounded-md transition-colors ${(singleSelectedDiagram.orientation || 'horizontal') === 'horizontal' ? 'bg-gray-700 shadow' : 'text-gray-400 hover:bg-gray-800'}`}>Horizontal</button>
                                                <button onClick={() => onUpdateSelectedComponentStyle('orientation', 'vertical')} className={`w-full px-3 py-1 text-xs font-semibold rounded-md transition-colors ${singleSelectedDiagram.orientation === 'vertical' ? 'bg-gray-700 shadow' : 'text-gray-400 hover:bg-gray-800'}`}>Vertical</button>
                                            </div>
                                        </div>
                                    )}

                                    {/* NODE ACCENTS CONTROL */}
                                    <div className="space-y-4 pt-4 mt-4 border-t border-white/10">
                                        <div className="flex items-center justify-between">
                                             <h4 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Node Accents</h4>
                                             <button 
                                                onClick={() => {
                                                    const defaultProfile = {
                                                        visible: true,
                                                        shape: 'circle',
                                                        position: 'top-right',
                                                        size: 24,
                                                        offsetX: 10,
                                                        offsetY: -10,
                                                        color: activeBrandKit.colors[0],
                                                        contentMode: 'number',
                                                        contentColor: '#ffffff'
                                                    };
                                                    onUpdateSelectedComponentProperty('accentProfile', singleSelectedDiagram.accentProfile?.visible ? { ...singleSelectedDiagram.accentProfile, visible: false } : { ...(singleSelectedDiagram.accentProfile || defaultProfile), visible: true });
                                                }}
                                                className={`w-10 h-5 rounded-full relative transition-colors ${singleSelectedDiagram.accentProfile?.visible ? 'bg-violet-600' : 'bg-gray-700'}`}
                                            >
                                                <div className={`absolute top-1 left-1 w-3 h-3 bg-white rounded-full transition-transform ${singleSelectedDiagram.accentProfile?.visible ? 'translate-x-5' : ''}`} />
                                            </button>
                                        </div>

                                        {singleSelectedDiagram.accentProfile?.visible && (
                                            <div className="p-3 bg-gray-800/30 rounded-lg border border-white/5 space-y-3">
                                                 <div className="flex justify-between items-start">
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500 mb-1 block">Shape</label>
                                                        <div className="flex gap-1 bg-gray-900/50 p-0.5 rounded">
                                                            {['circle', 'square', 'diamond', 'star'].map(shape => (
                                                                <button
                                                                    key={shape}
                                                                    onClick={() => onUpdateSelectedComponentProperty('accentProfile.shape', shape)}
                                                                    className={`p-1 rounded ${singleSelectedDiagram.accentProfile?.shape === shape ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'}`}
                                                                    title={shape}
                                                                >
                                                                    <ShapeIcon shape={shape} className="w-4 h-4" />
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>
                                                     <div>
                                                        <label className="text-xs font-semibold text-gray-500 mb-1 block">Position</label>
                                                        <AccentPositionGrid 
                                                            value={singleSelectedDiagram.accentProfile.position} 
                                                            onChange={(p) => onUpdateSelectedComponentProperty('accentProfile.position', p)} 
                                                        />
                                                    </div>
                                                </div>
                                                
                                                 <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <LabeledInput label="Size" type="number" value={String(singleSelectedDiagram.accentProfile.size)} onChange={(e) => onUpdateSelectedComponentProperty('accentProfile.size', parseInt(e.target.value))} />
                                                    </div>
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 block">Content</label>
                                                        <select 
                                                            value={singleSelectedDiagram.accentProfile.contentMode}
                                                            onChange={(e) => onUpdateSelectedComponentProperty('accentProfile.contentMode', e.target.value)}
                                                            className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-sm"
                                                        >
                                                            <option value="none">None</option>
                                                            <option value="number">Number</option>
                                                            <option value="icon">Icon</option>
                                                            <option value="image">Image</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                
                                                {/* Expanded Content Controls */}
                                                {singleSelectedDiagram.accentProfile.contentMode === 'icon' && (
                                                    <div>
                                                        <div className="flex justify-between items-center mb-1">
                                                            <label className="text-xs font-semibold text-gray-500">Select Icon</label>
                                                            <button 
                                                                onClick={() => setIsIconPickerOpen(!isIconPickerOpen)} 
                                                                className="text-[10px] text-violet-400 hover:underline"
                                                            >
                                                                {isIconPickerOpen ? 'Close' : 'Change'}
                                                            </button>
                                                        </div>
                                                        {isIconPickerOpen && (
                                                            <div className="grid grid-cols-5 gap-1 mb-2 bg-gray-900 p-2 rounded border border-gray-700 max-h-32 overflow-y-auto">
                                                                {AVAILABLE_ICONS.slice(0, 20).map(icon => ( // Limit for perf, or paginate
                                                                    <button
                                                                        key={icon}
                                                                        onClick={() => {
                                                                            onUpdateSelectedComponentProperty('accentProfile.icon', icon);
                                                                            setIsIconPickerOpen(false);
                                                                        }}
                                                                        className="p-1 hover:bg-gray-700 rounded text-gray-300"
                                                                        title={icon}
                                                                    >
                                                                        <Icon name={icon} className="w-4 h-4" />
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        )}
                                                        <div className="flex items-center gap-2 bg-gray-900/50 p-1.5 rounded border border-gray-600">
                                                            <Icon name={singleSelectedDiagram.accentProfile.icon || 'star'} className="w-4 h-4 text-gray-300" />
                                                            <span className="text-xs text-gray-300">{singleSelectedDiagram.accentProfile.icon || 'star'}</span>
                                                        </div>
                                                    </div>
                                                )}

                                                {singleSelectedDiagram.accentProfile.contentMode === 'image' && (
                                                    <div>
                                                        <label className="text-xs font-semibold text-gray-500 mb-1 block">Image</label>
                                                        <div className="flex gap-2">
                                                            <input 
                                                                type="text" 
                                                                value={singleSelectedDiagram.accentProfile.image || ''}
                                                                placeholder="Image URL..."
                                                                onChange={(e) => onUpdateSelectedComponentProperty('accentProfile.image', e.target.value)}
                                                                className="flex-1 bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-xs"
                                                            />
                                                            <button 
                                                                onClick={() => accentImageInputRef.current?.click()}
                                                                className="p-1 bg-gray-700 hover:bg-gray-600 rounded border border-gray-500 text-white"
                                                                title="Upload Image"
                                                            >
                                                                <Icon name="upload" className="w-4 h-4" />
                                                            </button>
                                                            <input 
                                                                type="file" 
                                                                ref={accentImageInputRef} 
                                                                onChange={handleAccentImageUpload} 
                                                                className="hidden" 
                                                                accept="image/*"
                                                            />
                                                        </div>
                                                    </div>
                                                )}

                                                 <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <LabeledInput label="Offset X" type="number" value={String(singleSelectedDiagram.accentProfile.offsetX)} onChange={(e) => onUpdateSelectedComponentProperty('accentProfile.offsetX', parseInt(e.target.value))} />
                                                    </div>
                                                    <div>
                                                        <LabeledInput label="Offset Y" type="number" value={String(singleSelectedDiagram.accentProfile.offsetY)} onChange={(e) => onUpdateSelectedComponentProperty('accentProfile.offsetY', parseInt(e.target.value))} />
                                                    </div>
                                                </div>

                                                 <div>
                                                    <label className="text-xs font-semibold text-gray-500 mb-2 block">Accent Colors</label>
                                                     <div className="flex gap-4">
                                                        <div className="space-y-1">
                                                             <span className="text-[10px] text-gray-400">Fill</span>
                                                             <ColorSwatchPicker 
                                                                colors={themeColors} 
                                                                selectedValue={singleSelectedDiagram.accentProfile.color} 
                                                                onSelect={(c) => onUpdateSelectedComponentProperty('accentProfile.color', c)} 
                                                             />
                                                        </div>
                                                        {singleSelectedDiagram.accentProfile.contentMode !== 'none' && singleSelectedDiagram.accentProfile.contentMode !== 'image' && (
                                                             <div className="space-y-1">
                                                                <span className="text-[10px] text-gray-400">Content</span>
                                                                <ColorSwatchPicker 
                                                                    colors={themeColors} 
                                                                    selectedValue={singleSelectedDiagram.accentProfile.contentColor} 
                                                                    onSelect={(c) => onUpdateSelectedComponentProperty('accentProfile.contentColor', c)} 
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {singleSelectedDiagram.archetype === SlideArchetype.TIMELINE && (
                                        <div className="space-y-4 pt-4 mt-4 border-t border-white/10">
                                            <h4 className="text-sm font-semibold text-gray-400">Timeline Style</h4>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-400 block mb-2">Layout Style</label>
                                                <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg flex-wrap">
                                                    {timelineLayoutOptions.map(variant => (
                                                        <button
                                                            key={variant}
                                                            onClick={() => onUpdateSelectedComponentProperty('layoutVariant', variant)}
                                                            className={`flex-1 px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                                                                (singleSelectedDiagram.layoutVariant || 'default') === variant ? 'bg-gray-700 shadow' : 'text-gray-400 hover:bg-gray-800'
                                                            }`}
                                                        >
                                                            {variant.charAt(0).toUpperCase() + variant.slice(1)}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            {/* Legacy Timeline Marker Controls - Can be redundant if using Accents, but kept for compatibility */}
                                            <div>
                                                <label className="text-xs font-semibold text-gray-400 block mb-2">Marker Shape</label>
                                                <div className="flex items-center gap-2">
                                                    {['circle', 'square', 'diamond', 'chevron'].map(shape => (
                                                        <button
                                                            key={shape}
                                                            onClick={() => onUpdateSelectedComponentProperty('markerShape', shape)}
                                                            className={`w-8 h-8 flex items-center justify-center rounded-md transition-colors ${
                                                                (singleSelectedDiagram.markerShape || 'circle') === shape ? 'bg-violet-600 text-white' : 'bg-gray-700/50 text-gray-400 hover:bg-gray-600'
                                                            }`}
                                                            title={shape}
                                                        >
                                                            {shape === 'circle' && <div className="w-3 h-3 rounded-full bg-current" />}
                                                            {shape === 'square' && <div className="w-3 h-3 bg-current" />}
                                                            {shape === 'diamond' && <div className="w-3 h-3 bg-current rotate-45" />}
                                                            {shape === 'chevron' && <div className="w-3 h-3 bg-current chevron-marker" />}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-400 block mb-2">Marker Size (px)</label>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="range"
                                                        min="4"
                                                        max="48"
                                                        step="1"
                                                        value={localMarkerSize ?? 16}
                                                        onChange={(e) => {
                                                            const newSize = parseInt(e.target.value, 10);
                                                            setLocalMarkerSize(newSize);
                                                            onUpdateSelectedComponentProperty('markerSize', newSize, true);
                                                        }}
                                                        onMouseUp={() => onUpdateSelectedComponentProperty('markerSize', localMarkerSize, false)}
                                                        className="w-full"
                                                    />
                                                    <span className="text-sm text-white font-mono w-12 text-center bg-gray-900/50 py-1 rounded">
                                                        {localMarkerSize ?? 16}
                                                    </span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-gray-400 block mb-2">Marker Offset (px)</label>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="range"
                                                        min="-24"
                                                        max="24"
                                                        step="1"
                                                        value={localMarkerOffset ?? 4}
                                                        onChange={(e) => {
                                                            const newOffset = parseInt(e.target.value, 10);
                                                            setLocalMarkerOffset(newOffset);
                                                            onUpdateSelectedComponentProperty('markerOffset', newOffset, true);
                                                        }}
                                                        onMouseUp={() => onUpdateSelectedComponentProperty('markerOffset', localMarkerOffset, false)}
                                                        className="w-full"
                                                    />
                                                    <span className="text-sm text-white font-mono w-12 text-center bg-gray-900/50 py-1 rounded">
                                                        {localMarkerOffset ?? 4}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* ... rest of the diagram editors ... */}
                                    {/* (Existing Sequential/Grouping Editors follow here) */}
                                    {(singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW || singleSelectedDiagram.archetype === SlideArchetype.GROUPING) && (
                                        <>
                                            <div className="space-y-3 pt-4 mt-4 border-t border-white/10">
                                                <h4 className="text-sm font-semibold text-gray-400">
                                                    {singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'Process Step Styles' : 'Group Styles'}
                                                </h4>
                                                {(singleSelectedDiagram.content.sequentialFlow || singleSelectedDiagram.content.grouping)?.map((item, index) => (
                                                    <div key={index} className="p-2 border border-gray-700 rounded-md mb-2">
                                                        <p className="text-xs font-semibold text-gray-300 mb-2 truncate">
                                                             {singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? `Step ${index + 1}: ${item.title}` : `Group ${index + 1}: ${((item as any).header || (item as any).title)}`}
                                                        </p>
                                                        <div className="flex items-center gap-1 mb-2">
                                                            {shapeOptions.map(opt => (
                                                                <button
                                                                    key={opt.name}
                                                                    onClick={() => onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].shape`, opt.name)}
                                                                    className={`flex-1 p-1.5 rounded-md transition-colors ${(item.shape || 'rectangle') === opt.name ? 'bg-violet-600 text-white' : 'bg-gray-700/50 text-gray-400 hover:bg-gray-600 hover:text-white'}`}
                                                                    title={opt.name.charAt(0).toUpperCase() + opt.name.slice(1)}
                                                                >
                                                                    <ShapeIcon shape={opt.name} className="w-5 h-5 mx-auto" />
                                                                </button>
                                                            ))}
                                                        </div>
                                                        <div className="mb-2">
                                                           <label className="text-[10px] uppercase text-gray-500 font-bold mb-1 block">Node Color</label>
                                                           <ColorSwatchPicker
                                                               colors={themeColors}
                                                               selectedValue={(item as any).color}
                                                               onSelect={(c) => onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].color`, c)}
                                                           />
                                                        </div>
                                                        <div>
                                                            <label className="text-xs font-semibold text-gray-400 block mb-1">Icon or Image</label>
                                                            <div className="flex items-center gap-2">
                                                                <input
                                                                    type="text"
                                                                    value={item.icon || ''}
                                                                    onChange={e => {
                                                                        onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].icon`, e.target.value);
                                                                        if (e.target.value) {
                                                                            onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].imageUrl`, undefined);
                                                                        }
                                                                    }}
                                                                    placeholder="Icon name..."
                                                                    className="w-full bg-gray-900/50 text-white p-1 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500 text-sm"
                                                                />
                                                                <button onClick={() => singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? onOpenProcessItemImagePicker(singleSelectedDiagram.id, index) : onOpenGroupItemImagePicker(singleSelectedDiagram.id, index)} className="p-1.5 bg-gray-700/80 hover:bg-gray-700 rounded-md flex-shrink-0" title="Choose image">
                                                                    <Icon name="image" className="w-4 h-4 text-gray-300"/>
                                                                </button>
                                                            </div>
                                                            {item.imageUrl && (
                                                                <>
                                                                    <div className="mt-2 flex items-center gap-2">
                                                                        <img src={item.imageUrl} className="w-10 h-10 object-cover rounded" alt="step thumbnail"/>
                                                                        <p className="text-xs text-gray-400 truncate flex-1">{item.imageUrl.split('/').pop()}</p>
                                                                        <button onClick={() => onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].imageUrl`, undefined)} className="p-1 text-red-500 hover:text-red-400 rounded-full">
                                                                            <Icon name="x" className="w-3 h-3"/>
                                                                        </button>
                                                                    </div>
                                                                    <div className="mt-2">
                                                                        <label className="text-xs font-semibold text-gray-400 block mb-1">Image Overlay Opacity</label>
                                                                        <div className="flex items-center gap-2">
                                                                            <input
                                                                                type="range" min="0" max="1" step="0.05"
                                                                                value={item.imageUrlOverlayOpacity ?? 0}
                                                                                onChange={(e) => onUpdateSelectedComponentProperty(`content.${singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW ? 'sequentialFlow' : 'grouping'}[${index}].imageUrlOverlayOpacity`, parseFloat(e.target.value))}
                                                                                className="w-full"
                                                                            />
                                                                            <span className="text-xs font-mono bg-gray-800/50 px-2 py-0.5 rounded">
                                                                                {((item.imageUrlOverlayOpacity ?? 0) * 100).toFixed(0)}%
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}

                                    <div className="space-y-3">
                                        <h4 className="text-sm font-semibold text-gray-400">Content</h4>
                                        {singleSelectedDiagram.archetype === SlideArchetype.QUOTE && singleSelectedDiagram.content.quote && (
                                            <>
                                                <LabeledTextarea label="Quote Text" value={singleSelectedDiagram.content.quote.text} onChange={e => onUpdateSelectedComponentProperty('content.quote.text', e.target.value)} />
                                                <LabeledInput label="Author" value={singleSelectedDiagram.content.quote.author} onChange={e => onUpdateSelectedComponentProperty('content.quote.author', e.target.value)} />
                                            </>
                                        )}
                                         {(singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW || singleSelectedDiagram.archetype === SlideArchetype.GROUPING) && (singleSelectedDiagram.content.sequentialFlow || singleSelectedDiagram.content.grouping)?.map((item, index) => {
                                            const isGrouping = singleSelectedDiagram.archetype === SlideArchetype.GROUPING;
                                            const propertyName = isGrouping ? 'header' : 'title';
                                            const contentKey = isGrouping ? 'grouping' : 'sequentialFlow';
                                            return (
                                            <div key={index} className="p-2 border border-gray-700 rounded-md space-y-2">
                                                <LabeledInput 
                                                    label={`${isGrouping ? 'Group' : 'Step'} ${index + 1} Title`} 
                                                    value={(item as any)[propertyName] || ''} 
                                                    onChange={e => onUpdateSelectedComponentProperty(`content.${contentKey}[${index}].${propertyName}`, e.target.value)}
                                                />
                                                <LabeledTextarea 
                                                    label="Description" 
                                                    value={item.description} 
                                                    onChange={e => onUpdateSelectedComponentProperty(`content.${contentKey}[${index}].description`, e.target.value)} 
                                                    rows={2}
                                                />
                                            </div>
                                        )})}
                                        {singleSelectedDiagram.archetype === SlideArchetype.TIMELINE && singleSelectedDiagram.content.timeline?.map((event, index) => (
                                            <div key={index} className="p-2 border border-gray-700 rounded-md space-y-2">
                                                <LabeledInput label={`Event ${index + 1} Date`} value={event.date} onChange={e => onUpdateSelectedComponentProperty(`content.timeline[${index}].date`, e.target.value)} />
                                                <LabeledInput label="Title" value={event.title} onChange={e => onUpdateSelectedComponentProperty(`content.timeline[${index}].title`, e.target.value)} />
                                                <LabeledTextarea label="Description" value={event.description} onChange={e => onUpdateSelectedComponentProperty(`content.timeline[${index}].description`, e.target.value)} rows={2}/>
                                            </div>
                                        ))}
                                    </div>

                                    <div>
                                        <label className="text-sm font-semibold text-gray-400 block mb-2">Vary Content</label>
                                        <div className="space-y-2">
                                            {(singleSelectedDiagram.archetype === SlideArchetype.SEQUENTIAL_FLOW || singleSelectedDiagram.archetype === SlideArchetype.GROUPING) && <VaryControl label="Items" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-item')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-item')} />}
                                            {singleSelectedDiagram.archetype === SlideArchetype.TIMELINE && <VaryControl label="Events" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-item')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-item')} />}
                                            {(singleSelectedDiagram.archetype === SlideArchetype.BULLETED_LIST || singleSelectedDiagram.archetype === SlideArchetype.BULLETED_LIST_WITHOUT_HEADER) && <VaryControl label="Bullets" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-bullet')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-bullet')} />}
                                            {singleSelectedDiagram.archetype === SlideArchetype.FLOW_CHART && <VaryControl label="Nodes" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-node')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-node')} />}
                                            {singleSelectedDiagram.archetype === SlideArchetype.COMPARISON && <><VaryControl label="Rows" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-row')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-row')} /><VaryControl label="Columns" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-col')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-col')} /></>}
                                            {singleSelectedDiagram.archetype === SlideArchetype.MATRIX && <><VaryControl label="Rows" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-row')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-row')} /><VaryControl label="Columns" onAdd={() => onVaryComponent(singleSelectedDiagram.id, 'add-col')} onRemove={() => onVaryComponent(singleSelectedDiagram.id, 'remove-col')} /></>}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {/* ... Rest of existing component logic ... */}
                             <div className="pt-4 mt-4 border-t border-white/10 space-y-4">
                                {singleSelectedTextbox && (
                                    <div>
                                        <label className="text-sm font-semibold text-gray-400 block mb-2">Content</label>
                                        <textarea
                                            value={editedContent}
                                            onChange={(e) => setEditedContent(e.target.value)}
                                            onBlur={() => onUpdateSelectedComponentText(editedContent)}
                                            className="w-full h-32 bg-gray-900/50 text-white p-2 rounded-md border border-gray-600 focus:ring-1 focus:ring-violet-500"
                                        />
                                    </div>
                                )}
                                {/* ... Other components ... */}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
