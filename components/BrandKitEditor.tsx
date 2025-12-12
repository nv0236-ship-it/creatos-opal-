
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
    type BrandKit, type SlideData, type MasterElementPosition,
    FONT_OPTIONS
} from '../design-service';
import { Icon } from './icons';
import { PromptInput } from './PromptInput';
import { useUserContext } from '../context/UserContext';
import { ai } from '../design-service/gemini/core'; 

interface BrandKitEditorProps {
    brandKits: BrandKit[];
    communityBrandKits?: BrandKit[];
    onSave: (kit: BrandKit) => Promise<void> | void;
    onDelete: (kitId: string) => void;
    masterTemplates: SlideData[];
    onAddTemplate: (template: SlideData) => SlideData;
    onUpdateTemplate: (templateId: string, updates: Partial<SlideData>) => void;
}

// --- Visual Components ---

const ThemeThumbnail: React.FC<{ kit: BrandKit; isSelected: boolean; onClick: () => void }> = ({ kit, isSelected, onClick }) => {
    const bgStyle = { backgroundColor: kit.backgrounds[0] };
    const textStyle = { color: kit.colors[4], fontFamily: kit.typography.heading };
    const accentStyle = { backgroundColor: kit.colors[0] };

    return (
        <button 
            onClick={onClick}
            className={`flex-shrink-0 w-36 h-24 rounded-lg border-2 transition-all duration-200 relative overflow-hidden group text-left flex flex-col shadow-sm hover:shadow-md ${isSelected ? 'border-violet-500 ring-2 ring-violet-500/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-400'}`}
            style={bgStyle}
        >
            <div className="p-3 flex-1 flex flex-col justify-between">
                <div>
                    <div className="h-1.5 w-1/3 rounded-full mb-1.5" style={accentStyle} />
                    <div className="text-[10px] font-bold leading-tight opacity-90 truncate w-full" style={textStyle}>
                        {kit.name}
                    </div>
                </div>
                <div className="flex gap-1 mt-1">
                    {kit.colors.slice(0, 3).map((c, i) => (
                        <div key={i} className="w-2 h-2 rounded-full" style={{ backgroundColor: c }} />
                    ))}
                </div>
            </div>
            {isSelected && (
                <div className="absolute top-1 right-1 bg-violet-600 text-white rounded-full p-0.5 shadow-sm">
                    <Icon name="check" className="w-2.5 h-2.5" strokeWidth={4} />
                </div>
            )}
        </button>
    );
};

const ColorSwatchMini: React.FC<{ color: string; onChange: (val: string) => void }> = ({ color, onChange }) => (
    <div className="relative group w-10 h-10 rounded-full border-2 border-gray-200 dark:border-gray-700 overflow-hidden cursor-pointer hover:scale-110 transition-transform shadow-sm ring-1 ring-black/5">
        <div className="absolute inset-0" style={{ backgroundColor: color }} />
        <input
            type="color"
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
    </div>
);

const PositionGrid: React.FC<{ 
    label: string; 
    value: MasterElementPosition['position']; 
    onChange: (pos: MasterElementPosition['position']) => void 
}> = ({ label, value, onChange }) => {
    const positions: MasterElementPosition['position'][] = [
        'top-left', 'top-center', 'top-right',
        'bottom-left', 'bottom-center', 'bottom-right'
    ];
    
    return (
        <div>
            <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">{label}</label>
            <div className="grid grid-cols-3 gap-2 w-32">
                {positions.map(pos => (
                    <button
                        key={pos}
                        onClick={() => onChange(pos)}
                        className={`h-8 rounded-md border-2 transition-all ${value === pos ? 'bg-violet-600 border-violet-600' : 'bg-gray-100 dark:bg-gray-800 border-transparent hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                        title={pos}
                    />
                ))}
            </div>
        </div>
    );
};

const SmoothAccordion: React.FC<{ title: string; isOpen: boolean; onToggle: () => void; icon: string; children: React.ReactNode }> = ({ title, isOpen, onToggle, icon, children }) => {
    return (
        <div className="border-b border-gray-200 dark:border-gray-800 last:border-0">
            <button 
                onClick={onToggle}
                className={`w-full flex items-center justify-between p-6 transition-colors ${isOpen ? 'bg-white dark:bg-gray-800/50' : 'hover:bg-gray-50 dark:hover:bg-white/5'}`}
            >
                <div className="flex items-center gap-3 font-bold text-base text-gray-800 dark:text-gray-100">
                    <Icon name={icon as any} className={`w-5 h-5 ${isOpen ? 'text-violet-600' : 'text-gray-400'}`} />
                    {title}
                </div>
                <Icon name="chevron-down" className={`w-5 h-5 text-gray-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                <div className="overflow-hidden">
                    <div className="p-6 pt-2">
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
};

const MasterElementPreview: React.FC<{ position: MasterElementPosition['position']; children: React.ReactNode; }> = ({ position, children }) => {
    const positionClasses: Record<MasterElementPosition['position'], string> = {
        'top-left': 'top-8 left-8 text-left', 'top-center': 'top-8 left-1/2 -translate-x-1/2 text-center', 'top-right': 'top-8 right-8 text-right',
        'bottom-left': 'bottom-8 left-8 text-left', 'bottom-center': 'bottom-8 left-1/2 -translate-x-1/2 text-center', 'bottom-right': 'bottom-8 right-8 text-right',
    };
    return <div className={`absolute z-30 pointer-events-none ${positionClasses[position]}`}>{children}</div>;
};

const ThemePreview: React.FC<{ kit: BrandKit, mode: 'light' | 'dark' }> = ({ kit, mode }) => {
    const backgroundColor = mode === 'light' ? kit.backgrounds[0] : kit.backgrounds[1];
    const textColor = mode === 'light' ? kit.colors[4] : kit.colors[5];
    const logoUrl = mode === 'light' ? kit.logoUrl : (kit.logoLightUrl || kit.logoUrl);

    // Dynamic contrast for button text
    const getContrastYIQ = (hexcolor: string) => {
        hexcolor = hexcolor.replace("#", "");
        if (hexcolor.length === 3) hexcolor = hexcolor.split('').map(c => c+c).join('');
        var r = parseInt(hexcolor.substr(0,2),16);
        var g = parseInt(hexcolor.substr(2,2),16);
        var b = parseInt(hexcolor.substr(4,2),16);
        var yiq = ((r*299)+(g*587)+(b*114))/1000;
        return (yiq >= 128) ? 'black' : 'white';
    }
    const buttonTextColor = getContrastYIQ(kit.colors[0]);

    return (
        <div 
            className="w-full aspect-video rounded-xl shadow-2xl relative overflow-hidden transition-all duration-500 transform hover:scale-[1.01]" 
            style={{ backgroundColor: backgroundColor }}
        >
            <div className="absolute -top-[20%] -right-[10%] w-[60%] h-[80%] rounded-full opacity-10 blur-[100px]" style={{ backgroundColor: kit.colors[0] }} />
            <div className="absolute -bottom-[20%] -left-[10%] w-[60%] h-[80%] rounded-full opacity-10 blur-[100px]" style={{ backgroundColor: kit.colors[1] }} />
            
            <div className="relative z-10 h-full flex flex-col p-16">
                <div className="flex-1 flex gap-12 items-center">
                    <div className="flex-1 space-y-8">
                        <div>
                             <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase mb-4 bg-black/5 dark:bg-white/10" style={{ color: textColor }}>
                                Brand Identity
                            </span>
                            <h1 className="text-5xl font-bold leading-tight tracking-tight" style={{ fontFamily: kit.typography.heading, color: textColor }}>
                                {kit.name}
                            </h1>
                            <div className="h-1.5 w-24 mt-6 rounded-full" style={{ backgroundColor: kit.colors[1] }} />
                        </div>
                        <p className="text-xl opacity-80 leading-relaxed max-w-lg" style={{ fontFamily: kit.typography.body, color: textColor }}>
                            Consistent, scalable, and beautiful. Your brand automatically applied to every slide.
                        </p>
                        <div className="flex gap-4 pt-2">
                             <button 
                                className={`px-8 py-4 text-sm font-bold rounded shadow-lg transition-transform hover:scale-105 ${kit.shapeStyle.shadow}`}
                                style={{ 
                                    backgroundColor: kit.colors[0], 
                                    color: buttonTextColor, 
                                    borderRadius: kit.shapeStyle.borderRadius,
                                    fontFamily: kit.typography.body
                                }}
                            >
                                Primary Action
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="absolute inset-0 pointer-events-none">
                {kit.masterElements.logo.visible && (
                    <MasterElementPreview position={kit.masterElements.logo.position}>
                        {logoUrl ? (
                            <img src={logoUrl} alt="logo" className="h-10 opacity-90 object-contain" />
                        ) : (
                             <div className="h-10 px-4 border-2 border-dashed border-current flex items-center justify-center font-bold tracking-widest opacity-50" style={{color: textColor, borderColor: textColor}}>
                                LOGO
                             </div>
                        )}
                    </MasterElementPreview>
                )}
                {kit.masterElements.date.visible && (
                    <MasterElementPreview position={kit.masterElements.date.position}>
                        <span className="text-xs font-bold tracking-wide opacity-50 uppercase" style={{ color: textColor, fontFamily: kit.typography.body }}>
                            {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                        </span>
                    </MasterElementPreview>
                )}
                {kit.masterElements.slideNumber.visible && (
                    <MasterElementPreview position={kit.masterElements.slideNumber.position}>
                        <span className="text-sm font-bold opacity-40" style={{ color: textColor, fontFamily: kit.typography.body }}>01 / 24</span>
                    </MasterElementPreview>
                )}
                 {kit.masterElements.customFooter && kit.masterElements.customFooter.visible && (
                    <MasterElementPreview position={kit.masterElements.customFooter.position}>
                        <span className="text-xs font-bold tracking-wide opacity-50 uppercase" style={{ color: textColor, fontFamily: kit.typography.body }}>
                            {kit.masterElements.customFooter.text || 'CONFIDENTIAL'}
                        </span>
                    </MasterElementPreview>
                )}
            </div>
        </div>
    );
};

export const BrandKitEditor: React.FC<BrandKitEditorProps> = ({ brandKits, communityBrandKits = [], onSave }) => {
    const [activeKitId, setActiveKitId] = useState<string | null>(null);
    const [editedKit, setEditedKit] = useState<BrandKit | null>(null);
    const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light');
    const { consumeAiCredit } = useUserContext();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    
    // Auto-save feedback state
    const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
    
    // AI State
    const [isAiLoading, setIsAiLoading] = useState(false);
    const [aiError, setAiError] = useState<string | null>(null);
    const [aiPrompt, setAiPrompt] = useState('');
    
    // Manual Fetch State
    const [manualUrlInput, setManualUrlInput] = useState('');
    const [isFetchingLogo, setIsFetchingLogo] = useState(false);

    // Collapsible Sections - Default to null (all closed)
    const [openSection, setOpenSection] = useState<'palette' | 'type' | 'logo' | 'footer' | null>(null);

    const allKits = useMemo(() => [...brandKits, ...communityBrandKits], [brandKits, communityBrandKits]);

    useEffect(() => {
        if (!activeKitId && brandKits.length > 0) setActiveKitId(brandKits[0].id);
        if (activeKitId && !allKits.find(k => k.id === activeKitId)) setActiveKitId(brandKits[0]?.id || null);
    }, [allKits, activeKitId, brandKits]);
    
    useEffect(() => {
        const activeKit = allKits.find(k => k.id === activeKitId);
        if (activeKit) {
            setEditedKit(JSON.parse(JSON.stringify(activeKit)));
        } else {
            setEditedKit(null);
        }
    }, [activeKitId, allKits]);

    useEffect(() => {
        return () => {
            if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
        };
    }, []);
    
    const handleUpdateKit = (updates: Partial<BrandKit>, skipSave: boolean = false) => {
        if (editedKit) {
            const newKit = { ...editedKit, ...updates };
            setEditedKit(newKit);
            if (!skipSave && !communityBrandKits.some(k => k.id === newKit.id)) {
                setSaveStatus('saving');
                
                if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);

                saveTimeoutRef.current = setTimeout(async () => {
                    try {
                        await onSave(newKit);
                        setSaveStatus('saved');
                    } catch (e) {
                        console.error("Save failed in BrandKitEditor", e);
                        setSaveStatus('error');
                    }
                }, 1000);
            }
        }
    };

    const handleNewKit = () => {
        const newKit: BrandKit = {
            id: `kit-${Date.now()}`, name: `New Theme ${brandKits.length + 1}`,
            colors: ['#6366f1', '#ec4899', '#14b8a6', '#f59e0b', '#1f2937', '#ffffff'],
            backgrounds: ['#ffffff', '#111827'],
            typography: { heading: 'Inter', body: 'Inter' },
            logoUrl: null, logoLightUrl: null, masterLayouts: [],
            masterElements: { 
                logo: { visible: false, position: 'top-left' }, 
                date: { visible: false, position: 'bottom-center' }, 
                slideNumber: { visible: true, position: 'bottom-right' },
                customFooter: { visible: false, position: 'bottom-left', text: 'CONFIDENTIAL' }
            },
            shapeStyle: { borderRadius: '0.5rem', shadow: 'shadow-lg' },
            iconography: { style: 'outline', color: 'primary' },
        };
        onSave(newKit);
        setActiveKitId(newKit.id);
    };

    const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handleUpdateKit({ logoUrl: reader.result as string });
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleManualLogoFetch = async () => {
        if (!manualUrlInput.trim()) return;
        
        setIsFetchingLogo(true);
        // Robust domain cleaning: remove protocol, www, and any path
        let domain = manualUrlInput.trim().toLowerCase();
        domain = domain.replace(/^(https?:\/\/)?(www\.)?/, '');
        domain = domain.split('/')[0];
        
        const logoUrl = `https://img.logo.dev/${domain}?token=pk_XYqTrRLbR0aNEo-NEs2PyA`;
        
        try {
            // Validate that the image actually loads before setting it
            await new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = resolve;
                img.onerror = reject;
                img.src = logoUrl;
            });
            
            handleUpdateKit({ logoUrl });
            setManualUrlInput('');
        } catch (e) {
            alert(`Could not find a logo for "${domain}". Please check the domain or try uploading an image manually.`);
        } finally {
            setIsFetchingLogo(false);
        }
    };

    // Advanced AI Handler
    const handleAiPrompt = async (data: { prompt: string; file?: File }) => {
        if (!consumeAiCredit('Theme AI Designer')) return;
        if (!editedKit) return;

        setIsAiLoading(true);
        setAiError(null);
        try {
            const systemPrompt = `You are an expert design system architect.
            Modify the current brand kit JSON based on the user's request.
            
            **Capabilities:**
            1. **Colors:** Change 'colors' and 'backgrounds'.
            2. **Typography:** Change 'heading' and 'body' fonts. Use ONLY these available fonts: ${FONT_OPTIONS.join(', ')}. If user asks for a font not listed, pick the closest visual match from the list.
            3. **Logo Fetching:** If the user mentions a specific company (e.g., "Google", "Stripe"), you MUST set the 'logoUrl' to "https://img.logo.dev/[domain]?token=pk_XYqTrRLbR0aNEo-NEs2PyA". Infer the domain (e.g., "google.com", "stripe.com"). If no company is mentioned, keep the existing logoUrl or set to null if requested.
            4. **Placement:** Change visibility and positions in 'masterElements'.
            5. **Custom Text:** If user asks for confidential or footer text, update 'masterElements.customFooter'.
            
            Current Kit: ${JSON.stringify(editedKit)}
            User Request: "${data.prompt}"
            
            Return ONLY the updated JSON for the BrandKit object. Ensure valid JSON.`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: [{ text: systemPrompt }],
                config: { responseMimeType: 'application/json' }
            });
            
            const newKit = JSON.parse(response.text.trim());
            newKit.id = editedKit.id; 
            
            setEditedKit(newKit);
            onSave(newKit);
            setAiPrompt('');
        } catch (e: any) {
            console.error("AI Update Failed", e);
            setAiError(`AI Error: ${e.message || "Request failed"}. Please check your API Key.`);
        } finally {
            setIsAiLoading(false);
        }
    };

    if (!editedKit) return <div className="flex items-center justify-center h-full text-gray-500">Loading...</div>;

    const isCommunityKit = communityBrandKits.some(k => k.id === editedKit.id);

    return (
        <div className="flex h-full bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-200">
            {/* LEFT PANEL: Controls - UPDATED WIDTH */}
            <aside className="w-[450px] flex-shrink-0 flex flex-col border-r border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-[#111827]">
                
                {/* 1. Theme Selector (Horizontal Scroll) */}
                <div className="p-6 border-b border-gray-200 dark:border-gray-800">
                    <div className="flex justify-between items-center mb-4">
                        <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Themes</span>
                        <button onClick={handleNewKit} className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline">+ New</button>
                    </div>
                    <div className="flex gap-4 overflow-x-auto pb-2 -mx-2 px-2 horizontal-scrollbar">
                        {allKits.map(kit => (
                            <ThemeThumbnail 
                                key={kit.id} 
                                kit={kit} 
                                isSelected={kit.id === activeKitId} 
                                onClick={() => setActiveKitId(kit.id)} 
                            />
                        ))}
                    </div>
                </div>

                {/* 2. Manual Controls (Accordions) */}
                <div className="flex-1 overflow-y-auto p-0 space-y-0">
                    
                    {/* PALETTE */}
                    <SmoothAccordion title="Color Palette" isOpen={openSection === 'palette'} onToggle={() => setOpenSection(openSection === 'palette' ? null : 'palette')} icon="paint-brush">
                        <div className="space-y-8">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Brand Accents</label>
                                <div className="flex flex-wrap gap-4">
                                    {editedKit.colors.slice(0, 4).map((c, i) => (
                                        <ColorSwatchMini key={i} color={c} onChange={(val) => {
                                            const newC = [...editedKit.colors]; newC[i] = val; handleUpdateKit({ colors: newC });
                                        }} />
                                    ))}
                                </div>
                            </div>
                            
                            <div className="p-4 rounded-lg">
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Text Colors</label>
                                <div className="flex flex-wrap gap-6">
                                    <div className="flex flex-col gap-2">
                                         <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Primary Text</span>
                                         <div className="flex items-center gap-3">
                                            <ColorSwatchMini color={editedKit.colors[4]} onChange={(val) => {
                                                const newC = [...editedKit.colors]; newC[4] = val; handleUpdateKit({ colors: newC });
                                            }} />
                                            <span className="text-xs font-mono text-gray-400 uppercase">{editedKit.colors[4]}</span>
                                         </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                         <span className="text-sm font-medium text-gray-600 dark:text-gray-400">Inverse Text</span>
                                         <div className="flex items-center gap-3">
                                            <ColorSwatchMini color={editedKit.colors[5]} onChange={(val) => {
                                                const newC = [...editedKit.colors]; newC[5] = val; handleUpdateKit({ colors: newC });
                                            }} />
                                            <span className="text-xs font-mono text-gray-400 uppercase">{editedKit.colors[5]}</span>
                                         </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3 block">Backgrounds</label>
                                <div className="flex gap-4">
                                    {editedKit.backgrounds.map((c, i) => (
                                        <ColorSwatchMini key={i} color={c} onChange={(val) => {
                                            const newB = [...editedKit.backgrounds]; newB[i] = val; handleUpdateKit({ backgrounds: newB });
                                        }} />
                                    ))}
                                </div>
                            </div>
                        </div>
                    </SmoothAccordion>

                    {/* TYPOGRAPHY */}
                    <SmoothAccordion title="Typography" isOpen={openSection === 'type'} onToggle={() => setOpenSection(openSection === 'type' ? null : 'type')} icon="text-size">
                        <div className="space-y-6">
                            <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 block">Headings</label>
                                <select 
                                    value={editedKit.typography.heading} 
                                    onChange={(e) => handleUpdateKit({ typography: { ...editedKit.typography, heading: e.target.value } })}
                                    className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm p-3 focus:ring-2 focus:ring-violet-500 outline-none"
                                    style={{ fontFamily: editedKit.typography.heading }}
                                >
                                    {FONT_OPTIONS.map(f => <option key={f} value={f} style={{fontFamily: f}}>{f}</option>)}
                                </select>
                            </div>
                             <div>
                                <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 block">Body Text</label>
                                <select 
                                    value={editedKit.typography.body} 
                                    onChange={(e) => handleUpdateKit({ typography: { ...editedKit.typography, body: e.target.value } })}
                                    className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-sm p-3 focus:ring-2 focus:ring-violet-500 outline-none"
                                    style={{ fontFamily: editedKit.typography.body }}
                                >
                                    {FONT_OPTIONS.map(f => <option key={f} value={f} style={{fontFamily: f}}>{f}</option>)}
                                </select>
                            </div>
                        </div>
                    </SmoothAccordion>

                    {/* LOGO & ASSETS */}
                    <SmoothAccordion title="Logo & Assets" isOpen={openSection === 'logo'} onToggle={() => setOpenSection(openSection === 'logo' ? null : 'logo')} icon="image">
                        <div className="space-y-6">
                             <div className="flex items-start gap-4">
                                <div onClick={() => fileInputRef.current?.click()} className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-600 flex items-center justify-center cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 flex-shrink-0 transition-colors">
                                    {editedKit.logoUrl ? <img src={editedKit.logoUrl} className="max-w-full max-h-full p-1 object-contain" /> : <Icon name="plus" className="w-6 h-6 text-gray-400"/>}
                                </div>
                                <input type="file" ref={fileInputRef} onChange={handleLogoUpload} className="hidden" accept="image/*" />
                                <div className="flex-1 space-y-3">
                                    <div className="flex flex-col">
                                        <label className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-1">Logo Fetch</label>
                                        <div className="flex gap-2">
                                            <input 
                                                type="text" 
                                                placeholder="example.com" 
                                                value={manualUrlInput}
                                                onChange={e => setManualUrlInput(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleManualLogoFetch()}
                                                className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md p-1.5 text-sm outline-none focus:ring-1 focus:ring-violet-500"
                                            />
                                            <button 
                                                onClick={handleManualLogoFetch} 
                                                disabled={isFetchingLogo}
                                                className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 px-3 py-1.5 rounded-md text-xs font-bold min-w-[60px] flex justify-center"
                                            >
                                                {isFetchingLogo ? <Icon name="arrow-path" className="w-3 h-3 animate-spin"/> : 'Fetch'}
                                            </button>
                                        </div>
                                    </div>
                                    <button 
                                        onClick={() => handleUpdateKit({ masterElements: { ...editedKit.masterElements, logo: { ...editedKit.masterElements.logo, visible: !editedKit.masterElements.logo.visible } } })}
                                        className={`w-full px-3 py-1.5 rounded text-xs font-bold transition-colors border ${editedKit.masterElements.logo.visible ? 'bg-green-100 border-green-200 text-green-700' : 'bg-gray-100 border-gray-200 text-gray-500'}`}
                                    >
                                        {editedKit.masterElements.logo.visible ? 'LOGO VISIBLE' : 'LOGO HIDDEN'}
                                    </button>
                                </div>
                             </div>
                             <PositionGrid 
                                label="Logo Position" 
                                value={editedKit.masterElements.logo.position} 
                                onChange={(pos) => handleUpdateKit({ masterElements: { ...editedKit.masterElements, logo: { ...editedKit.masterElements.logo, position: pos, visible: true } } })} 
                            />
                        </div>
                    </SmoothAccordion>

                    {/* FOOTER */}
                    <SmoothAccordion title="Footer Layout" isOpen={openSection === 'footer'} onToggle={() => setOpenSection(openSection === 'footer' ? null : 'footer')} icon="layout">
                        <div className="space-y-6">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Date</span>
                                    <input 
                                        type="checkbox" 
                                        checked={editedKit.masterElements.date.visible} 
                                        onChange={(e) => handleUpdateKit({ masterElements: { ...editedKit.masterElements, date: { ...editedKit.masterElements.date, visible: e.target.checked } } })}
                                        className="h-5 w-5 rounded text-violet-600 focus:ring-violet-500 border-gray-300 bg-gray-100 dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>
                                {editedKit.masterElements.date.visible && (
                                    <PositionGrid label="Date Position" value={editedKit.masterElements.date.position} onChange={(p) => handleUpdateKit({ masterElements: { ...editedKit.masterElements, date: { ...editedKit.masterElements.date, position: p } } })} />
                                )}
                            </div>
                            
                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                                <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Show Slide #</span>
                                    <input 
                                        type="checkbox" 
                                        checked={editedKit.masterElements.slideNumber.visible} 
                                        onChange={(e) => handleUpdateKit({ masterElements: { ...editedKit.masterElements, slideNumber: { ...editedKit.masterElements.slideNumber, visible: e.target.checked } } })}
                                        className="h-5 w-5 rounded text-violet-600 focus:ring-violet-500 border-gray-300 bg-gray-100 dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>
                                 {editedKit.masterElements.slideNumber.visible && (
                                    <PositionGrid label="Number Position" value={editedKit.masterElements.slideNumber.position} onChange={(p) => handleUpdateKit({ masterElements: { ...editedKit.masterElements, slideNumber: { ...editedKit.masterElements.slideNumber, position: p } } })} />
                                )}
                            </div>
                            
                            {/* Custom Footer Text */}
                            <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
                                 <div className="flex items-center justify-between mb-3">
                                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Custom Text</span>
                                    <input 
                                        type="checkbox" 
                                        checked={editedKit.masterElements.customFooter?.visible || false} 
                                        onChange={(e) => handleUpdateKit({ 
                                            masterElements: { 
                                                ...editedKit.masterElements, 
                                                customFooter: { 
                                                    ...(editedKit.masterElements.customFooter || { position: 'bottom-left', text: '' }), 
                                                    visible: e.target.checked 
                                                } 
                                            } 
                                        })}
                                        className="h-5 w-5 rounded text-violet-600 focus:ring-violet-500 border-gray-300 bg-gray-100 dark:bg-gray-700 dark:border-gray-600"
                                    />
                                </div>
                                {editedKit.masterElements.customFooter?.visible && (
                                    <div className="space-y-4">
                                        <input 
                                            type="text"
                                            value={editedKit.masterElements.customFooter.text || ''}
                                            onChange={(e) => handleUpdateKit({
                                                masterElements: {
                                                    ...editedKit.masterElements,
                                                    customFooter: { ...editedKit.masterElements.customFooter!, text: e.target.value }
                                                }
                                            })}
                                            placeholder="e.g. Confidential"
                                            className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-violet-500 outline-none"
                                        />
                                        <PositionGrid 
                                            label="Text Position" 
                                            value={editedKit.masterElements.customFooter.position || 'bottom-left'} 
                                            onChange={(p) => handleUpdateKit({ 
                                                masterElements: { 
                                                    ...editedKit.masterElements, 
                                                    customFooter: { ...editedKit.masterElements.customFooter!, position: p } 
                                                } 
                                            })} 
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </SmoothAccordion>
                    
                </div>

                {/* 3. AI Commander (Bottom Sticky) */}
                <div className="p-6 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-[#111827]">
                    <div className="flex items-center gap-2 mb-3 text-violet-600 dark:text-violet-400">
                        <Icon name="sparkles" className="w-4 h-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">Theme AI</span>
                    </div>
                    <PromptInput
                        prompt={aiPrompt}
                        onPromptChange={setAiPrompt}
                        onSubmit={handleAiPrompt}
                        isLoading={isAiLoading}
                        placeholder="e.g. 'Use Stripe's logo and fonts', 'Make it dark mode with neon blue'..."
                        showAttachButton={false}
                        disabled={isCommunityKit}
                    />
                    {aiError && (
                        <div className="mt-2 text-xs text-red-500 bg-red-50 dark:bg-red-900/10 p-2 rounded border border-red-200 dark:border-red-900/30">
                            {aiError}
                        </div>
                    )}
                </div>
            </aside>

            {/* RIGHT PANEL: Live Stage */}
            <main className="flex-1 bg-gray-100 dark:bg-black/40 flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-6 right-6 z-20 flex bg-white/90 dark:bg-gray-800/90 backdrop-blur border border-gray-200 dark:border-gray-700 p-1 rounded-full shadow-lg">
                    <button onClick={() => setPreviewMode('light')} className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase transition-all ${previewMode === 'light' ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Light</button>
                    <button onClick={() => setPreviewMode('dark')} className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase transition-all ${previewMode === 'dark' ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'}`}>Dark</button>
                </div>
                
                 {/* Manual Name Edit - MOVED TO TOP */}
                <div className="absolute top-8 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
                     <input
                        type="text"
                        value={editedKit.name}
                        onChange={(e) => handleUpdateKit({ name: e.target.value }, true)}
                        onBlur={() => !isCommunityKit && onSave(editedKit)}
                        disabled={isCommunityKit}
                        className="text-2xl font-bold bg-transparent border-b-2 border-transparent hover:border-gray-300 focus:border-violet-500 focus:ring-0 text-center text-gray-700 dark:text-white transition-colors outline-none"
                    />
                    <div className="text-xs text-gray-400 font-medium">
                        {saveStatus === 'saving' && <span className="animate-pulse">Saving...</span>}
                        {saveStatus === 'saved' && <span className="text-green-500 flex items-center gap-1"><Icon name="check" className="w-3 h-3"/> Saved</span>}
                        {saveStatus === 'error' && <span className="text-red-500 flex items-center gap-1"><Icon name="x" className="w-3 h-3"/> Error</span>}
                    </div>
                </div>

                <div className="w-full max-w-[900px] animate-subtle-fade-in relative z-10 px-8">
                    <ThemePreview kit={editedKit} mode={previewMode} />
                </div>
                
            </main>
        </div>
    );
};
