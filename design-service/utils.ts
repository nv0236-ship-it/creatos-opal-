
import { nanoid } from 'nanoid';
import { SlideArchetype } from './types';
import type { 
    SlideData, Presentation, SlideComponent, ContainerComponent, 
    DiagramComponent, TextBoxComponent, Palette, FlattenedComponent,
    GraphComponent, TableComponent, ShapeComponent, ImageComponent,
    ClassifiedSlide, RankedLayoutSuggestion, Asset, LayoutProfile
} from './types';
import { ASSET_LIBRARY } from './assets';
import { classifySlide, selectLayouts } from './layout-agent';

// --- Type Guards ---

export function isDeck(item: SlideData | Presentation): item is Presentation {
    return 'slides' in item && Array.isArray(item.slides);
}

export function isSlide(item: SlideData | Presentation): item is SlideData {
    return !isDeck(item);
}

// --- Basic Utilities ---

export const downloadJson = (data: any, filename: string) => {
    const dataStr = JSON.stringify(data, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', filename);
    document.body.appendChild(linkElement);
    linkElement.click();
    linkElement.remove();
};

export const getSlideTitle = (slide: SlideData): string => {
    const titleComp = slide.components.find(c => 
        c.type === 'textbox' && (c as TextBoxComponent).header
    ) as TextBoxComponent;
    return titleComp?.header || slide.name || 'Untitled Slide';
};

export const stringifyTextbox = (comp: TextBoxComponent): string => {
    return [comp.header, comp.paragraph, ...(comp.bulletPoints || [])].filter(Boolean).join('\n');
};

export const parseTextboxString = (text: string): Partial<TextBoxComponent> => {
    const lines = text.split('\n');
    if (lines.length === 1) return { paragraph: lines[0] };
    return { header: lines[0], paragraph: lines.slice(1).join('\n') };
};

export const getNestedProperty = (obj: any, path: string): any => {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    return keys.reduce((prev, curr) => prev ? prev[curr] : undefined, obj);
};

export const setNestedProperty = <T>(obj: T, path: string, value: any): T => {
    const keys = path.replace(/\[(\d+)\]/g, '.$1').split('.');
    const newObj = JSON.parse(JSON.stringify(obj));
    let current = newObj;
    for (let i = 0; i < keys.length - 1; i++) {
        const key = keys[i];
        if (!current[key]) current[key] = {};
        current = current[key];
    }
    current[keys[keys.length - 1]] = value;
    return newObj;
};

export const deepMerge = (target: any, source: any): any => {
    for (const key in source) {
        if (source[key] instanceof Object && key in target) {
            Object.assign(source[key], deepMerge(target[key], source[key]));
        }
    }
    Object.assign(target || {}, source);
    return target;
};

// --- Color Utilities ---

export const isColorDark = (color: string): boolean => {
    if (!color) return false;
    const hex = color.replace('#', '');
    // Handle short hex
    const fullHex = hex.length === 3 ? hex.split('').map(c => c + c).join('') : hex;
    
    const r = parseInt(fullHex.substring(0, 2), 16);
    const g = parseInt(fullHex.substring(2, 4), 16);
    const b = parseInt(fullHex.substring(4, 6), 16);
    
    if (isNaN(r) || isNaN(g) || isNaN(b)) return false; // Default to light if invalid

    const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
    return yiq < 128;
};

export const getTextColorForBackground = (bgColor: string, palette?: Palette): string => {
    // If no palette provided, return absolute black/white
    if (!palette) {
        return isColorDark(bgColor) ? '#FFFFFF' : '#000000';
    }
    // If palette provided, try to use palette colors if they offer enough contrast
    return isColorDark(bgColor) ? '#FFFFFF' : '#111827'; // Fallback to safe defaults
};

export const getOpacityFromColor = (color?: string): number => {
    if (!color) return 1;
    if (color.startsWith('#') && color.length === 9) {
        return parseInt(color.substring(7, 9), 16) / 255;
    }
    if (color.startsWith('rgba')) {
        const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/);
        if (match && match[4]) return parseFloat(match[4]);
    }
    return 1;
};

export const applyOpacityToColor = (color: string, opacity: number): string => {
    let hex = color;
    if (color.startsWith('rgb')) {
        // Convert to hex or keep as rgba
        return color.replace('rgb(', 'rgba(').replace(')', `, ${opacity})`);
    }
    if (color.startsWith('#')) {
        hex = color.substring(0, 7); // Strip existing alpha
    }
    const alpha = Math.round(opacity * 255).toString(16).padStart(2, '0');
    return `${hex}${alpha}`;
};

export const getBaseColor = (color?: string): string => {
    if (!color) return '#000000';
    if (color.startsWith('#')) return color.substring(0, 7);
    // Simple fallback for other formats
    return color;
};

export const convertSlideToSemanticColors = (slide: SlideData): SlideData => {
    // This function would map hardcoded hex codes to 'primary', 'secondary' tokens
    // For now, it's a placeholder identity function or simple mapping
    return slide;
};

export const rehydrateSlideWithTheme = (slide: SlideData, theme: any): SlideData => {
    // Apply theme colors to semantic tokens
    return slide;
};

export const checkAndFixPalette = (palette: Palette): Palette => {
    const p = { ...palette };
    const bgIsDark = isColorDark(p.background);

    // Fix Text
    if (isColorDark(p.text) === bgIsDark) {
        p.text = bgIsDark ? '#FFFFFF' : '#111827';
    }
    
    // Fix Secondary: If secondary matches background polarity, it might be invisible if used for text/lines.
    // We enforce a high-contrast gray as a safe fallback.
    if (isColorDark(p.secondary) === bgIsDark) {
         p.secondary = bgIsDark ? '#E5E7EB' : '#374151'; // Light Gray vs Dark Gray
    }

    return p;
};

export const enforceSlideContrast = (slide: SlideData): SlideData => {
    const newSlide = JSON.parse(JSON.stringify(slide));
    
    // 1. Ensure global palette is sane
    newSlide.palette = checkAndFixPalette(newSlide.palette);
    const globalBg = newSlide.palette.background;

    // 2. Recursive function to fix components
    const fixComponents = (components: SlideComponent[], parentBg: string) => {
        components.forEach(comp => {
            // Determine the effective background of this component
            let effectiveBg = parentBg;
            if ((comp as any).backgroundColor && (comp as any).backgroundColor !== 'transparent') {
                effectiveBg = (comp as any).backgroundColor;
            }

            // Fix Textboxes
            if (comp.type === 'textbox') {
                const tb = comp as TextBoxComponent;
                // If the text color has poor contrast against its background, flip it.
                // We assume if background is dark, text should be light, and vice versa.
                const bgIsDark = isColorDark(effectiveBg);
                const currentTextIsDark = isColorDark(tb.color || newSlide.palette.text);
                
                // Conflict: Dark on Dark OR Light on Light
                if (bgIsDark === currentTextIsDark) {
                     tb.color = bgIsDark ? '#FFFFFF' : '#111827';
                }
            }

            // Fix Diagrams
            if (comp.type === 'diagram') {
                const diag = comp as DiagramComponent;
                const bgIsDark = isColorDark(effectiveBg);

                // Case A: Text is on top of shapes (Timeline, Sequential Flow, Grouping)
                // or just general text visibility
                if (['TIMELINE', 'SEQUENTIAL_FLOW', 'GROUPING', 'SWOT'].includes(diag.archetype)) {
                     diag.textColor = bgIsDark ? '#FFFFFF' : '#111827';
                }
                
                // Check component-level overrides for secondaryColor
                if (diag.secondaryColor && isColorDark(diag.secondaryColor) === bgIsDark) {
                    // If explicit secondary color clashes with BG, flip it to safe gray
                    diag.secondaryColor = bgIsDark ? '#E5E7EB' : '#374151';
                }
            }
            
            // Recurse for containers
            if (comp.type === 'container' && comp.children) {
                fixComponents(comp.children, effectiveBg);
            }
        });
    };

    fixComponents(newSlide.components, globalBg);
    return newSlide;
};

// --- Component Tree Utilities ---

export const findComponentAndParent = (
    components: SlideComponent[],
    id: string
): { component: SlideComponent | null, parent: ContainerComponent | null } => {
    for (const comp of components) {
        if (comp.id === id) return { component: comp, parent: null };
        if (comp.type === 'container') {
            const found = findComponentAndParent(comp.children, id);
            if (found.component) {
                return { component: found.component, parent: found.parent || comp };
            }
        }
    }
    return { component: null, parent: null };
};

export const removeComponentFromTree = (components: SlideComponent[], id: string): SlideComponent[] => {
    return components.filter(c => c.id !== id).map(c => {
        if (c.type === 'container') {
            return { ...c, children: removeComponentFromTree(c.children, id) };
        }
        return c;
    });
};

export const getFlattenedComponentsWithAbsolutePositions = (
    components: SlideComponent[],
    pathPrefix = '',
    parentX = 0,
    parentY = 0,
    parentW = 100,
    parentH = 100,
    parentBg = '#ffffff'
): FlattenedComponent[] => {
    let result: FlattenedComponent[] = [];

    components.forEach((comp, index) => {
        // Guard against corrupt data where position/size might be missing
        if (!comp.position || !comp.size) return;

        const currentPath = pathPrefix ? `${pathPrefix}[${index}]` : `[${index}]`;
        
        const absX = parentX + (comp.position.x / 100) * parentW;
        const absY = parentY + (comp.position.y / 100) * parentH;
        const absW = (comp.size.width / 100) * parentW;
        const absH = (comp.size.height / 100) * parentH;

        let effectiveBg = parentBg;
        if ((comp as any).backgroundColor && (comp as any).backgroundColor !== 'transparent') {
            effectiveBg = (comp as any).backgroundColor;
        }

        result.push({
            component: comp,
            path: currentPath,
            absolutePosition: { x: absX, y: absY },
            absoluteSize: { width: absW, height: absH },
            effectiveBackgroundColor: effectiveBg
        });

        if (comp.type === 'container') {
            result = result.concat(
                getFlattenedComponentsWithAbsolutePositions(
                    comp.children || [],
                    `${currentPath}.children`,
                    absX, absY, absW, absH,
                    effectiveBg
                )
            );
        }
    });

    return result;
};

export const duplicateComponentRecursively = (comp: SlideComponent): SlideComponent => {
    const newComp = JSON.parse(JSON.stringify(comp));
    newComp.id = `${newComp.type}-${nanoid()}`;
    if (newComp.type === 'container' && newComp.children) {
        newComp.children = newComp.children.map((child: SlideComponent) => duplicateComponentRecursively(child));
    }
    return newComp;
};

// --- Template & Layout Utilities ---

export const getStructuralHash = (slide: SlideData): string => {
    // Filter out malformed components to prevent sorting crash
    const validComponents = slide.components.filter(c => c.position && c.size);
    const sortedComponents = [...validComponents].sort((a, b) => (a.position.y - b.position.y) || (a.position.x - b.position.x));
    const simplified = sortedComponents.map(c => 
        `${c.type}:${Math.round(c.position.x)}:${Math.round(c.position.y)}:${Math.round(c.size.width)}:${Math.round(c.size.height)}`
    ).join('|');
    return simplified;
};

export const getSlideStructuralInfo = (slide: SlideData) => {
    const textboxes = slide.components.filter(c => c.type === 'textbox');
    const images = slide.components.filter(c => c.type === 'image');
    const diagrams = slide.components.filter(c => c.type === 'diagram');
    return {
        textCount: textboxes.length,
        imageCount: images.length,
        diagramCount: diagrams.length,
        hasTitle: textboxes.some(t => (t as TextBoxComponent).header && (t as TextBoxComponent).fontSize && (t as TextBoxComponent).fontSize! > 24),
    };
};

export const determineStructuralArchetype = (slide: SlideData): string => {
    const info = getSlideStructuralInfo(slide);
    if (info.diagramCount > 0) return 'Diagram';
    if (info.imageCount > 2) return 'Gallery';
    if (info.textCount > 3) return 'Text Heavy';
    if (info.hasTitle && info.textCount === 1) return 'Title Slide';
    return 'General';
};

export const calculateTextCapacity = (widthPercent: number, heightPercent: number, fontSize: number = 16, isHeader: boolean = false, fontWeight: string | number = 400): number => {
    const SLIDE_WIDTH = 1280;
    const SLIDE_HEIGHT = 720;
    
    const widthPx = (widthPercent / 100) * SLIDE_WIDTH;
    const heightPx = (heightPercent / 100) * SLIDE_HEIGHT;
    
    const charWidth = fontSize * 0.6; 
    const lineHeight = fontSize * 1.2;

    const charsPerLine = Math.floor(widthPx / charWidth);
    const lines = Math.floor(heightPx / lineHeight);
    
    return Math.floor(charsPerLine * lines * 0.85); 
};

export const generateLayoutProfile = (slide: SlideData): LayoutProfile => {
    const structure = analyzeLayoutStructure(slide);
    const capacity = getSlideCapacity(slide);
    const orientation = structure.isGrid 
        ? 'grid' 
        : (structure.columnCount > structure.rowCount ? 'horizontal' : 'vertical');
    
    const diagram = slide.components.find(c => c.type === 'diagram') as DiagramComponent | undefined;

    return {
        slotCount: capacity,
        orientation: orientation,
        hasHeader: structure.hasHeader,
        hasFooter: structure.hasFooter,
        isDiagram: !!diagram,
        diagramArchetype: diagram?.archetype
    };
};

export const matchTemplateToLayout = (template: SlideData, layouts: SlideData[]): string | undefined => {
    const ranked = layouts.map(layout => ({
        id: layout.id,
        ...calculateLayoutScore(template, layout)
    })).sort((a, b) => b.score - a.score);
    
    if (ranked.length > 0 && ranked[0].score >= 3000) { 
        return ranked[0].id;
    }
    return undefined;
};

export const enrichTemplateWithConstraints = (slide: SlideData, masterLayouts?: SlideData[]): SlideData => {
    const newSlide = JSON.parse(JSON.stringify(slide));
    newSlide.layoutProfile = generateLayoutProfile(newSlide);

    if (masterLayouts && !newSlide.matchedLayoutId) {
        newSlide.matchedLayoutId = matchTemplateToLayout(newSlide, masterLayouts);
    }

    const traverse = (components: SlideComponent[]) => {
        components.forEach(comp => {
            if (comp.type === 'textbox') {
                const tb = comp as TextBoxComponent;
                const capacity = calculateTextCapacity(
                    comp.size.width, 
                    comp.size.height, 
                    tb.fontSize || 16, 
                    !!tb.header,
                    tb.fontWeight
                );
                
                if (!comp.constraints) comp.constraints = {};
                
                if (!comp.constraints.recommendedLimit) {
                    const contentLen = (tb.header?.length || 0) + (tb.paragraph?.length || 0) + (tb.bulletPoints?.join('').length || 0);
                    comp.constraints.recommendedLimit = contentLen > 0 ? contentLen : capacity;
                }
                
                if (!comp.constraints.maxCharacters) {
                    comp.constraints.maxCharacters = Math.floor(capacity * 1.2); 
                }
            } else if (comp.type === 'container' && comp.children) {
                traverse(comp.children);
            }
        });
    };
    
    traverse(newSlide.components);
    return newSlide;
};

// --- Search & Import Utilities ---

export const getSearchableContentSummary = (item: SlideData | Presentation): string => {
    if (isDeck(item)) {
        return `${item.name} ${item.categories?.join(' ')} ${item.slides.length} slides`;
    }
    const slide = item as SlideData;
    const textContent = slide.components
        .filter(c => c.type === 'textbox')
        .map(c => (c as TextBoxComponent).header || (c as TextBoxComponent).paragraph)
        .join(' ');
    return `${slide.name} ${slide.categories?.join(' ')} ${textContent}`;
};

export const processDataUrl = async (dataUrl: string): Promise<{ dataUrl: string, size: number }> => {
    return { dataUrl, size: dataUrl.length };
};

export const inferSlideCount = (prompt: string): number | undefined => {
    const match = prompt.match(/(\d+)\s*slides?/i);
    if (match) return parseInt(match[1], 10);
    return undefined;
};

export const categorizePresentation = (prompt: string): string[] => {
    const categories: string[] = [];
    const lower = prompt.toLowerCase();
    if (lower.includes('business') || lower.includes('strategy') || lower.includes('pitch')) categories.push('Business');
    if (lower.includes('education') || lower.includes('school') || lower.includes('lecture')) categories.push('Education');
    if (lower.includes('tech') || lower.includes('software') || lower.includes('code')) categories.push('Technology');
    if (lower.includes('marketing') || lower.includes('social media')) categories.push('Marketing');
    return categories;
};

export const neutralizeTextContent = (text: string): string => {
    return text.replace(/[A-Z][a-z]+/g, "Noun");
};

// --- Layout Engine (Core) ---

export const analyzeLayoutStructure = (slide: SlideData) => {
    const containers = slide.components.filter(c => c.type === 'container');
    const flatComponents = getFlattenedComponentsWithAbsolutePositions(slide.components);
    
    const columns = containers.filter(c => Math.abs(c.size.height - 80) < 10 || Math.abs(c.size.height - 100) < 10);
    const rows = containers.filter(c => Math.abs(c.size.width - 90) < 10 || Math.abs(c.size.width - 100) < 10);
    
    return {
        columnCount: columns.length,
        rowCount: rows.length,
        isGrid: columns.length > 0 && rows.length > 0,
        hasHeader: flatComponents.some(c => c.absolutePosition.y < 15 && c.absoluteSize.height < 20),
        hasFooter: flatComponents.some(c => c.absolutePosition.y > 85 && c.absoluteSize.height < 15),
    };
};

const getLayoutProportionsSignature = (slide: SlideData): string => {
    const containers = slide.components.filter((c): c is ContainerComponent => c.type === 'container');
    // Guard: Ensure position and size exist before filtering/sorting
    const mainContainers = containers.filter(c => 
        c.position && c.size &&
        !(c.cellId === 'header' || (c.position.y < 20 && c.size.height < 30)) && 
        !(c.cellId === 'footer' || (c.position.y > 80 && c.size.height < 20))
    );
    
    if (mainContainers.length === 0) return 'empty';
    
    const signature = mainContainers
        .sort((a, b) => (a.position.y - b.position.y) || (a.position.x - b.position.x))
        .map(c => `${Math.round(c.size.width)}x${Math.round(c.size.height)}`)
        .join('|');
        
    return signature;
};

const getLayoutOrientation = (slide: SlideData): 'horizontal' | 'vertical' | 'grid' => {
    const { columnCount, rowCount } = analyzeLayoutStructure(slide);
    if (columnCount > rowCount) return 'horizontal'; 
    if (rowCount > columnCount) return 'vertical'; 
    return 'grid';
};

const calculateLayoutScore = (sourceSlide: SlideData, targetLayout: SlideData) => {
    const sourceCapacity = getSlideCapacity(sourceSlide);
    const targetCapacity = getSlideCapacity(targetLayout);
    const delta = targetCapacity - sourceCapacity;

    const sourceOrientation = getLayoutOrientation(sourceSlide);
    const targetOrientation = getLayoutOrientation(targetLayout);
    
    const sourceProps = getLayoutProportionsSignature(sourceSlide);
    const targetProps = getLayoutProportionsSignature(targetLayout);
    
    const sourceInfo = analyzeLayoutStructure(sourceSlide);
    const targetInfo = analyzeLayoutStructure(targetLayout);
    
    let score = 0;
    let reasons: string[] = [];
    let tier = 4;

    if (delta < 0) {
        return { score: 0, reasons: ['Insufficient capacity'], tier: 0, sourceCapacity, targetCapacity };
    }

    if (delta === 0) {
        if (targetOrientation === sourceOrientation) {
            if (targetProps === sourceProps) {
                score = 4000;
                tier = 1;
                reasons.push('Tier 1: Same Layout');
                
                if (sourceInfo.hasHeader === targetInfo.hasHeader) { score += 100; reasons.push('Header Match'); }
                if (sourceInfo.hasFooter === targetInfo.hasFooter) { score += 100; reasons.push('Footer Match'); }
            } else {
                score = 3000;
                tier = 2;
                reasons.push('Tier 2: Proportion Shift');
            }
        } else {
            score = 2000;
            tier = 3;
            reasons.push('Tier 3: Orientation Flip');
        }
    } else {
        score = 1000 - (delta * 100);
        tier = 4;
        reasons.push(`Tier 4: Expansion (+${delta} slots)`);
    }

    if (score < 100 && delta > 0) score = 100;

    return { score, reasons, tier, sourceCapacity, targetCapacity, sourceOrientation, targetOrientation, sourceProps, targetProps };
}

export const getLayoutNeighborhood = (
    sourceSlide: SlideData,
    layoutPool: SlideData[]
): SlideData[] => {
    const candidates = layoutPool.map(layout => {
        const { score, reasons } = calculateLayoutScore(sourceSlide, layout);
        return { layout, score, reasons };
    });
    
    return candidates
        .filter(c => c.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(c => c.layout)
        .slice(0, 25);
};

export const explainLayoutRanking = (slide: SlideData, layoutPool: SlideData[]) => {
    const analysis = calculateLayoutScore(slide, slide);

    const ranked = layoutPool.map(layout => {
        const { score, reasons, tier, targetCapacity, targetOrientation, targetProps } = calculateLayoutScore(slide, layout);
        
        return { 
            layout, 
            score, 
            tier,
            reason: reasons.join(', '),
            dna: {
                slots: targetCapacity,
                orientation: targetOrientation,
                proportions: targetProps
            }
        };
    })
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);

    const sourceInfo = analyzeLayoutStructure(slide);

    return {
        sourceDNA: {
            count: analysis.sourceCapacity,
            orientation: analysis.sourceOrientation,
            proportions: analysis.sourceProps,
            hasHeader: sourceInfo.hasHeader,
            hasFooter: sourceInfo.hasFooter
        },
        ranked
    };
};

export const identifySourceLayout = (slide: SlideData, layoutPool: SlideData[]): SlideData | null => {
    if (slide.matchedLayoutId) {
        const directMatch = layoutPool.find(l => l.id === slide.matchedLayoutId);
        if (directMatch) return directMatch;
    }
    if (slide.sourceTemplateId) {
        const directMatch = layoutPool.find(l => l.id === slide.sourceTemplateId);
        if (directMatch) return directMatch;
    }

    const targetHash = getStructuralHash(slide);
    const hashMatch = layoutPool.find(l => getStructuralHash(l) === targetHash);
    if (hashMatch) return hashMatch;

    const matchedId = matchTemplateToLayout(slide, layoutPool);
    if (matchedId) {
        return layoutPool.find(l => l.id === matchedId) || null;
    }

    return null;
};

export const applyLayoutToSlide = (currentSlide: SlideData, targetLayout: SlideData, assets: Asset[] = []): SlideData => {
    const content = {
        title: getSlideTitle(currentSlide),
        textboxes: [] as TextBoxComponent[],
        images: [] as ImageComponent[],
        charts: [] as GraphComponent[],
        diagrams: [] as DiagramComponent[],
        tables: [] as TableComponent[],
        bodyChunks: [] as { type: 'para' | 'bullets', text: string }[]
    };

    const extractContent = (comps: SlideComponent[]) => {
        comps.forEach(c => {
            if (c.type === 'textbox') {
                const tb = c as TextBoxComponent;
                const isTitle = tb.header && tb.header === content.title;
                
                if (!isTitle) {
                     if (tb.header) content.bodyChunks.push({ type: 'para', text: tb.header });
                     if (tb.paragraph) content.bodyChunks.push({ type: 'para', text: tb.paragraph });
                     if (tb.bulletPoints) tb.bulletPoints.forEach(b => content.bodyChunks.push({ type: 'bullets', text: b }));
                }
                content.textboxes.push(tb);
            } else if (c.type === 'image') content.images.push(c as ImageComponent);
            else if (c.type === 'graph') content.charts.push(c as GraphComponent);
            else if (c.type === 'diagram') content.diagrams.push(c as DiagramComponent);
            else if (c.type === 'table') content.tables.push(c as TableComponent);
            
            if (c.type === 'container' && c.children) {
                extractContent(c.children);
            }
        });
    };
    extractContent(currentSlide.components);

    const newSlide = JSON.parse(JSON.stringify(targetLayout));
    newSlide.id = currentSlide.id;
    newSlide.name = currentSlide.name;
    newSlide.palette = currentSlide.palette;
    newSlide.sourceTemplateId = targetLayout.id;
    
    // ATTACH SOURCE FOR AI PORTING
    const { contentSource, ...cleanSource } = currentSlide;
    newSlide.contentSource = cleanSource;

    let bodyIdx = 0;
    let imgIdx = 0;
    let chartIdx = 0;
    let diagramIdx = 0;
    let tableIdx = 0;
    let imagesPlaced = 0;
    let titlePlaced = false;

    const createBalancedPlaceholder = (allowImage: boolean, effectiveBg: string): SlideComponent => {
        if (allowImage && Math.random() > 0.6) {
             const asset = assets[Math.floor(Math.random() * assets.length)] || ASSET_LIBRARY[0];
             return { type: 'image', id: `ph-img-${nanoid()}`, position: {x:0, y:0}, size: {width:100, height:100}, src: asset.url, alt: 'Placeholder' } as ImageComponent;
        }
        return { 
            type: 'textbox', 
            id: `ph-txt-${nanoid()}`, 
            position: { x: 5, y: 5 }, size: { width: 90, height: 90 }, 
            header: "New Section", 
            paragraph: "Add details here.", 
            fontSize: 16,
            // Ensure placeholder text is visible
            color: getTextColorForBackground(effectiveBg, currentSlide.palette)
        } as TextBoxComponent;
    }

    const fillContainer = (container: ContainerComponent, effectiveBg: string) => {
         const isHeader = container.cellId === 'header' || (container.position.y < 15 && container.size.height < 30);
         const isFooter = container.cellId === 'footer' || (container.position.y > 80 && container.size.height < 20);
         const isRestrictedZone = isHeader || isFooter;

         let newComp: SlideComponent | null = null;
         
         if (!isRestrictedZone && chartIdx < content.charts.length) {
              const src = content.charts[chartIdx++];
              newComp = { ...src, id: `pasted-chart-${Date.now()}-${Math.random()}`, position: {x: 5, y: 5}, size: {width: 90, height: 90} };
         } else if (!isRestrictedZone && diagramIdx < content.diagrams.length) {
              const src = content.diagrams[diagramIdx++];
              newComp = { ...src, id: `pasted-diag-${Date.now()}-${Math.random()}`, position: {x: 5, y: 5}, size: {width: 90, height: 90} };
         } else if (!isRestrictedZone && tableIdx < content.tables.length) {
              const src = content.tables[tableIdx++];
              newComp = { ...src, id: `pasted-table-${Date.now()}-${Math.random()}`, position: {x: 5, y: 5}, size: {width: 90, height: 90} };
         }
         else if (!isRestrictedZone && imgIdx < content.images.length && imagesPlaced < 1) {
              const src = content.images[imgIdx++];
              newComp = { ...src, id: `pasted-img-${Date.now()}-${Math.random()}`, position: {x: 0, y: 0}, size: {width: 100, height: 100} };
              imagesPlaced++;
         } 
         else if (bodyIdx < content.bodyChunks.length) {
              const chunk = content.bodyChunks[bodyIdx++];
              const isBullets = chunk.type === 'bullets';
              const bullets = isBullets ? [chunk.text] : undefined;
              if (isBullets) {
                  while(bodyIdx < content.bodyChunks.length && content.bodyChunks[bodyIdx].type === 'bullets') {
                      bullets!.push(content.bodyChunks[bodyIdx++].text);
                  }
              }

              newComp = { 
                  type: 'textbox', 
                  id: `pasted-text-${Date.now()}-${Math.random()}`,
                  position: { x: 5, y: 5 }, 
                  size: { width: 90, height: 90 },
                  paragraph: !isBullets ? chunk.text : undefined,
                  bulletPoints: bullets,
                  fontSize: 16,
                  color: getTextColorForBackground(effectiveBg, currentSlide.palette)
              } as TextBoxComponent;
         } 
         
         if (newComp) {
             container.children = [newComp];
         } else if ((!container.children || container.children.length === 0) && !isRestrictedZone) {
             // Use robust placeholder creation
             const fallbackComp = createBalancedPlaceholder(imagesPlaced < 1, effectiveBg);
             if (fallbackComp.type === 'image') imagesPlaced++;
             container.children = [fallbackComp];
         }
         // Else: preserve existing template placeholder (container.children)
    };

    const traverseAndFill = (comps: SlideComponent[], parentBg: string) => {
        comps.forEach(comp => {
            // Determine effective background for this component's context
            let effectiveBg = parentBg;
            if ((comp as any).backgroundColor && (comp as any).backgroundColor !== 'transparent') {
                effectiveBg = (comp as any).backgroundColor;
            }

            if (comp.type === 'container') {
                if (comp.placeholderText) {
                    if ((comp.placeholderText.includes('Header') || comp.placeholderText.includes('Title')) && !titlePlaced) {
                         const titleComp: TextBoxComponent = {
                            type: 'textbox', id: `header-title-${nanoid()}`, position: {x:0,y:0}, size: {width: 100, height: 100},
                            header: content.title, fontSize: 32, fontWeight: 700, 
                            color: getTextColorForBackground(effectiveBg, currentSlide.palette), 
                            textAlign: 'left'
                        };
                        comp.children = [titleComp];
                        titlePlaced = true;
                    } else if (comp.placeholderText.includes('Footer')) {
                         const footerComp: TextBoxComponent = {
                            type: 'textbox', id: `footer-text-${nanoid()}`, position: {x:0,y:0}, size: {width: 100, height: 100},
                            paragraph: `Generated ${new Date().toLocaleDateString()}`, fontSize: 10, color: currentSlide.palette.secondary, textAlign: 'right'
                        };
                        comp.children = [footerComp];
                    } else {
                        fillContainer(comp, effectiveBg);
                    }
                } else {
                    fillContainer(comp, effectiveBg);
                }
            } else {
                // Leaf Nodes Handling - Robust Fallback
                if (comp.type === 'textbox') {
                    const tb = comp as TextBoxComponent;
                    
                    // Force text visibility
                    tb.color = getTextColorForBackground(effectiveBg, currentSlide.palette);
                    
                    if (!titlePlaced && tb.position.y < 30 && (tb.fontSize || 16) > 24) {
                        tb.header = content.title;
                        tb.paragraph = undefined; 
                        tb.bulletPoints = undefined;
                        titlePlaced = true;
                    } else if (bodyIdx < content.bodyChunks.length) {
                        const chunk = content.bodyChunks[bodyIdx++];
                        const isBullets = chunk.type === 'bullets';
                        const bullets = isBullets ? [chunk.text] : undefined;
                        if (isBullets) {
                            while(bodyIdx < content.bodyChunks.length && content.bodyChunks[bodyIdx].type === 'bullets') {
                                bullets!.push(content.bodyChunks[bodyIdx++].text);
                            }
                        }
                        tb.paragraph = !isBullets ? chunk.text : undefined;
                        tb.bulletPoints = bullets;
                        tb.header = undefined;
                    } else {
                         // No more content chunks? Fill with a generic placeholder if empty
                         // or preserve template default if it looks like a meaningful placeholder
                         if (!tb.header && !tb.paragraph && (!tb.bulletPoints || tb.bulletPoints.length === 0)) {
                              tb.paragraph = "Add text here";
                         }
                    }
                } else if (comp.type === 'image') {
                    if (imgIdx < content.images.length) {
                        const src = content.images[imgIdx++];
                        (comp as ImageComponent).src = src.src;
                        (comp as ImageComponent).alt = src.alt;
                    }
                } else if (comp.type === 'graph') {
                    if (chartIdx < content.charts.length) {
                        const src = content.charts[chartIdx++];
                        (comp as GraphComponent).data = src.data;
                        (comp as GraphComponent).title = src.title;
                    }
                } else if (comp.type === 'diagram') {
                    if (diagramIdx < content.diagrams.length) {
                        const src = content.diagrams[diagramIdx++];
                        (comp as DiagramComponent).content = src.content;
                        (comp as DiagramComponent).title = src.title;
                    }
                } else if (comp.type === 'table') {
                     if (tableIdx < content.tables.length) {
                        const src = content.tables[tableIdx++];
                        (comp as TableComponent).rows = src.rows;
                        (comp as TableComponent).title = src.title;
                    }
                }
            }
        });
    };
    
    // Start traversal with the slide's main background color
    traverseAndFill(newSlide.components, newSlide.palette.background);
    
    return newSlide;
};

export const shuffleSlideLayout = (slide: SlideData): SlideData => {
    const newSlide = JSON.parse(JSON.stringify(slide));
    // When shuffling, we are effectively applying a new layout state, so save the source
    const { contentSource, ...cleanSource } = slide;
    newSlide.contentSource = cleanSource;

    const moveableComponents = newSlide.components.filter((c: SlideComponent) => !['container'].includes(c.type));
    
    if (moveableComponents.length >= 2) {
        const idx1 = 0;
        const idx2 = 1;
        const pos1 = { ...moveableComponents[idx1].position };
        const size1 = { ...moveableComponents[idx1].size };
        
        moveableComponents[idx1].position = moveableComponents[idx2].position;
        moveableComponents[idx1].size = moveableComponents[idx2].size;
        
        moveableComponents[idx2].position = pos1;
        moveableComponents[idx2].size = size1;
    }
    
    return newSlide;
};

export const convertSlideToLayout = (slide: SlideData): SlideData => {
    const layout = JSON.parse(JSON.stringify(slide));
    layout.id = `layout-${nanoid()}`;
    layout.isMaster = true;
    layout.name = `${slide.name} (Layout)`;
    
    const stripContent = (comps: SlideComponent[]) => {
        comps.forEach(c => {
            if (c.type === 'textbox') {
                const tb = c as TextBoxComponent;
                if (tb.header) tb.header = 'Title Placeholder';
                if (tb.paragraph) tb.paragraph = 'Body text placeholder';
                if (tb.bulletPoints) tb.bulletPoints = ['Bullet placeholder'];
            }
            if (c.type === 'image') {
                const img = c as ImageComponent;
                img.src = 'https://via.placeholder.com/150';
            }
            if (c.type === 'container' && c.children) {
                stripContent(c.children);
            }
        });
    }
    stripContent(layout.components);
    return layout;
};

export const rethemeContainers = (slide: SlideData): SlideData => {
    return slide;
};

export const rebalanceContainerChildren = (container: ContainerComponent): ContainerComponent => {
    const { children, layoutConfig } = container;
    const n = children.length;
    if (n === 0) return container;

    const newChildren = children.map(c => JSON.parse(JSON.stringify(c)));
    
    const layoutType = layoutConfig?.type || 'vertical';
    const gap = layoutConfig?.gap !== undefined ? layoutConfig.gap : 2; 

    if (layoutType === 'horizontal') {
        const totalGap = (n - 1) * gap;
        const availableWidth = 100 - totalGap;
        const childWidth = availableWidth / n;
        const childHeight = 100;

        for (let i = 0; i < n; i++) {
            const childX = i * (childWidth + gap);
            newChildren[i].position = { x: childX, y: 0 };
            newChildren[i].size = { width: childWidth, height: childHeight };
        }
    } else { 
        const totalGap = (n - 1) * gap;
        const availableHeight = 100 - totalGap;
        const childHeight = availableHeight / n;
        const childWidth = 100;

        for (let i = 0; i < n; i++) {
            const childY = i * (childHeight + gap);
            newChildren[i].position = { x: 0, y: childY };
            newChildren[i].size = { width: childWidth, height: childHeight };
        }
    }
    
    return {
        ...container,
        children: newChildren
    };
};

export const mergeSlideContentWithTemplate = (contentSlide: SlideData, templateSlide: SlideData): SlideData => {
    return applyLayoutToSlide(contentSlide, templateSlide);
}

export const getSlideCapacity = (slide: SlideData): number => {
    let slots = 0;
    const countSlots = (comps: SlideComponent[]) => {
        const contentContainers = comps.filter((c): c is ContainerComponent => {
            if (c.type !== 'container') return false;
            const container = c as unknown as ContainerComponent;
            const cellId = container.cellId;
            const isHeader = cellId === 'header' || (container.position.y < 20 && container.size.height < 30);
            const isFooter = cellId === 'footer' || (container.position.y > 80 && container.size.height < 20);
            const isRectangular = !container.shape || container.shape === 'rectangle';
            return !isHeader && !isFooter && isRectangular;
        });
        
        if (contentContainers.length > 0) {
            slots += contentContainers.length;
        } else {
            comps.forEach(c => {
                if (c.type === 'textbox' || c.type === 'image' || c.type === 'diagram' || c.type === 'table' || c.type === 'graph') {
                     if (!slide.isMaster) {
                         const isTitle = c.type === 'textbox' && (
                             (c as TextBoxComponent).header || 
                             ((c as TextBoxComponent).fontSize ?? 16) > 24
                         ) && c.position.y < 25;

                         if (!isTitle) slots++;
                     }
                }
            });
        }
    };
    countSlots(slide.components);
    if (slots === 0 && slide.components.length > 0) return 1; 
    return slots;
};

export const getSlideContentCount = (slide: SlideData): number => {
    return slide.components.length; 
};
