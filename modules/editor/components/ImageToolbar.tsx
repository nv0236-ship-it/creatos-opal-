import React from 'react';
import type { ImageComponent } from '../../../design-service';
import { Icon } from '../../../components/icons';

interface ImageToolbarProps {
    component: ImageComponent;
    onUpdate: (path: string, value: any) => void;
}

const ToolbarButton: React.FC<{ onClick: () => void; isActive: boolean; children: React.ReactNode; title: string }> = ({ onClick, isActive, children, title }) => (
    <button
        onClick={onClick}
        title={title}
        className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${isActive ? 'bg-violet-600 text-white' : 'bg-gray-900/50 text-gray-300 hover:bg-gray-700'}`}
    >
        {children}
    </button>
);

export const ImageToolbar: React.FC<ImageToolbarProps> = ({ component, onUpdate }) => {
    const { objectFit = 'cover', effects } = component;
    const opacity = effects?.opacity ?? 1;
    const blur = effects?.blur ?? 0;

    return (
        <div className="bg-gray-800/80 backdrop-blur-sm rounded-lg shadow-2xl p-2 flex items-center gap-4 text-white animate-subtle-fade-in">
            <div className="flex items-center gap-1">
                <ToolbarButton onClick={() => onUpdate('objectFit', 'contain')} isActive={objectFit === 'contain'} title="Fit">Fit</ToolbarButton>
                <ToolbarButton onClick={() => onUpdate('objectFit', 'cover')} isActive={objectFit === 'cover'} title="Fill (Crop)">Fill</ToolbarButton>
            </div>
            
            <div className="h-5 w-px bg-white/20" />

            <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-gray-400">Opacity</label>
                <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={opacity}
                    onChange={(e) => onUpdate('effects.opacity', parseFloat(e.target.value))}
                    className="w-24"
                />
            </div>
            
            <div className="h-5 w-px bg-white/20" />

            <div className="flex items-center gap-2">
                <label className="text-xs font-semibold text-gray-400">Blur</label>
                <input
                    type="range"
                    min="0"
                    max="20"
                    step="0.5"
                    value={blur}
                    onChange={(e) => onUpdate('effects.blur', parseFloat(e.target.value))}
                    className="w-24"
                />
            </div>
        </div>
    );
};