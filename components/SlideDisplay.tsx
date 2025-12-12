
import React, { useRef, useLayoutEffect, useMemo, useState } from 'react';
import type { SlideData, SlideComponent, TextBoxComponent, ImageComponent, GraphComponent, DiagramComponent, TableComponent, Palette, ShapeComponent, ContainerComponent, UserProfile, FlattenedComponent } from '../design-service';
import { GraphRenderer } from './GraphRenderer';
import { EChartsRenderer } from './EChartsRenderer';
import { TableRenderer } from './TableRenderer';
import { DiagramRenderer } from './DiagramRenderer';
import { MermaidRenderer } from './MermaidRenderer';
import { GanttRenderer } from './GanttRenderer';
import { processAndScaleSvgForEditor, getFlattenedComponentsWithAbsolutePositions, getTextColorForBackground } from '../design-service';
import { Icon } from './icons';

// --- Sub-Renderers ---

const TextBoxRenderer: React.FC<{
    component: TextBoxComponent;
    onStartInlineEdit?: (e: React.MouseEvent, dataPath: string, styleProps: React.CSSProperties) => void;
    path: string;
    isEditable?: boolean;
    onDirectUpdate?: (path: string, value: any) => void;
    palette: Palette;
    effectiveBackgroundColor?: string;
}> = ({ component, onStartInlineEdit, path, isEditable, onDirectUpdate, palette, effectiveBackgroundColor }) => {
    const { header, paragraph, bulletPoints, fontSize = 16, textAlign = 'left', color, backgroundColor, fontFamily, fontWeight, fontStyle } = component;
    
    const lineHeight = Math.round(fontSize * 1.3);
    const localEffectiveBg = backgroundColor && backgroundColor !== 'transparent' ? backgroundColor : (effectiveBackgroundColor || palette.background);
    const defaultTextColor = getTextColorForBackground(localEffectiveBg, palette);
    const finalTextColor = color || defaultTextColor;

    const textStyle: React.CSSProperties = {
        fontSize: `${fontSize}px`,
        lineHeight: `${lineHeight}px`,
        textAlign: textAlign as any,
        color: finalTextColor,
        fontFamily: fontFamily,
        fontWeight: fontWeight,
        fontStyle: fontStyle,
        overflowWrap: 'break-word',
        whiteSpace: 'pre-wrap',
    };

    const containerStyle: React.CSSProperties = {
        ...textStyle,
        backgroundColor: backgroundColor,
        boxSizing: 'border-box', 
    };

    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        const newText = e.currentTarget.innerText;
        onDirectUpdate(fieldPath, newText);
    };
    
    return (
        <div 
            className="p-1 w-full h-full flex flex-col justify-center" 
            style={containerStyle}
            onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, path, textStyle) : undefined) : undefined}
        >
            {header && <h2 
                className={`font-bold mb-1 ${isEditable ? 'direct-editable' : ''}`}
                style={{ fontSize: `${Math.round(fontSize * 1.5)}px` }}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={e => handleBlur(e, `${path}.header`)}
            >{header}</h2>}
            {paragraph && <p
                className={isEditable ? 'direct-editable' : ''}
                style={textStyle}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={e => handleBlur(e, `${path}.paragraph`)}
            >{paragraph}</p>}
            {bulletPoints && bulletPoints.length > 0 && (
                <ul className="list-disc list-inside mt-1 space-y-0.5">
                    {bulletPoints.map((item, index) => <li 
                        key={index}
                        className={isEditable ? 'direct-editable' : ''}
                        style={textStyle}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={e => handleBlur(e, `${path}.bulletPoints[${index}]`)}
                    >{item}</li>)}
                </ul>
            )}
        </div>
    );
};

const ImageRenderer: React.FC<{ component: ImageComponent }> = ({ component }) => {
    const { src, alt, clipPath, objectFit, effects } = component;
    const style: React.CSSProperties = {
        clipPath: clipPath || 'none',
        objectFit: objectFit || 'cover',
        opacity: effects?.opacity ?? 1,
        filter: effects?.blur ? `blur(${effects.blur}px)` : 'none',
        boxSizing: 'border-box',
    };
    return <img src={src} alt={alt} className="w-full h-full" style={style} />;
};

const ShapeRenderer: React.FC<{ component: ShapeComponent; palette: Palette }> = ({ component, palette }) => {
    const { shapeType, primitiveShape, svgData, color, border, borderRadius, icon, iconColor } = component;

    if (shapeType === 'customSvg' && svgData) {
        const processedSvg = processAndScaleSvgForEditor(svgData, !!component.preserveFills);
        return <div className="w-full h-full" style={{ color: color || 'currentColor' }} dangerouslySetInnerHTML={{ __html: processedSvg }} />;
    }
    
    if (primitiveShape === 'line') {
        const lineColor = border?.color || palette.primary;
        const lineWidth = border?.width || 2;
        const lineStyle = border?.style || 'solid';
        const getDashArray = () => {
            switch (lineStyle) {
                case 'dashed': return '5,5';
                case 'dotted': return `${lineWidth}, ${lineWidth * 2}`;
                default: return 'none';
            }
        };
        return (
            <svg width="100%" height="100%" preserveAspectRatio="none" style={{ overflow: 'visible' }}>
                <line x1="0" y1="50%" x2="100%" y2="50%" stroke={lineColor} strokeWidth={lineWidth} strokeDasharray={getDashArray()} strokeLinecap="round"/>
            </svg>
        );
    }

    const style: React.CSSProperties = {
        backgroundColor: color,
        border: border ? `${border.width}px ${border.style} ${border.color}` : 'none',
        borderRadius: borderRadius,
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxSizing: 'border-box',
    };

    if (primitiveShape === 'oval') style.borderRadius = '50%';
    if (primitiveShape === 'pill') style.borderRadius = '9999px';

    const clipPaths: Record<string, string> = {
        rhombus: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
        star: 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)',
        triangle: 'polygon(50% 0%, 0% 100%, 100% 100%)',
        trapezium: 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)',
    };

    if (primitiveShape && clipPaths[primitiveShape]) {
        style.clipPath = clipPaths[primitiveShape];
    }
    
    return (
        <div className="w-full h-full" style={style}>
            {icon && <Icon name={icon} className="w-1/2 h-1/2" style={{ color: iconColor || palette.text }} />}
        </div>
    );
};

// Recursive Component Renderer
const RecursiveComponentRenderer: React.FC<{
    component: SlideComponent;
    palette: Palette;
    path: string;
    parentBg: string;
    // Props passed down
    onStartInlineEdit?: any;
    isEditable?: boolean;
    onDirectUpdate?: any;
    layoutGridStyle?: UserProfile['layoutGridStyle'];
    onEmptyContainerClick?: (id: string) => void;
}> = ({ component, palette, path, parentBg, onStartInlineEdit, isEditable, onDirectUpdate, layoutGridStyle, onEmptyContainerClick }) => {
    
    // Safety check for missing layout properties to prevent crashes
    if (!component.position || !component.size) return null;

    // Calculate effective background for this component context
    let effectiveBg = parentBg;
    if ((component as any).backgroundColor && (component as any).backgroundColor !== 'transparent') {
        effectiveBg = (component as any).backgroundColor;
    }

    // Wrapper Styles (Positioning)
    const wrapperStyle: React.CSSProperties = {
        position: 'absolute',
        left: `${component.position.x}%`,
        top: `${component.position.y}%`,
        width: `${component.size.width}%`,
        height: `${component.size.height}%`,
        transform: component.transform ? `rotate(${component.transform.rotation || 0}deg)` : undefined,
        boxSizing: 'border-box', // Ensure sizing includes padding/border
    };

    if (component.type === 'container') {
        const { children, border, backgroundColor, borderRadius, backgroundImage, shape } = component;
        
        const containerStyle: React.CSSProperties = {
            backgroundColor: backgroundColor || 'transparent',
            position: 'relative',
            overflow: 'hidden', // Key fix: clip children that overflow
            width: '100%',
            height: '100%',
            boxSizing: 'border-box', // Explicitly set border-box
        };

        if (backgroundImage?.url) {
            containerStyle.backgroundImage = `url(${backgroundImage.url})`;
            containerStyle.backgroundSize = 'cover';
            containerStyle.backgroundPosition = 'center';
        }

        let borderElement: React.ReactNode = null;
        if (shape) {
            switch (shape) {
                case 'oval': containerStyle.borderRadius = '50%'; break;
                case 'diamond': containerStyle.clipPath = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'; break;
                case 'chevron-horizontal': containerStyle.clipPath = 'polygon(0% 0%, 75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%)'; break;
                case 'chevron-vertical': containerStyle.clipPath = 'polygon(0% 0%, 50% 20%, 100% 0%, 100% 80%, 50% 100%, 0% 80%)'; break;
                case 'rectangle': default: containerStyle.borderRadius = borderRadius; break;
            }
        } else {
            containerStyle.borderRadius = borderRadius;
        }

        const borderToApply = (border && layoutGridStyle) ? layoutGridStyle : border;
        if (borderToApply) {
             const isClipPathShape = shape && ['diamond', 'chevron-horizontal', 'chevron-vertical'].includes(shape);
             if (isClipPathShape) {
                 // SVG Overlay for complex shapes
                  const svgPathData = {
                    diamond: 'M 50 1 L 99 50 L 50 99 L 1 50 Z',
                    'chevron-horizontal': 'M 1 1 L 75 1 L 99 50 L 75 99 L 1 99 L 25 50 Z',
                    'chevron-vertical': 'M 1 1 L 50 21 L 99 1 L 99 79 L 50 99 L 1 79 Z',
                }[shape!];
                if (svgPathData) {
                    borderElement = (
                        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible pointer-events-none" style={{zIndex: 10}}>
                            <path d={svgPathData} fill="none" stroke={borderToApply.color} strokeWidth="0.5" strokeDasharray={borderToApply.style === 'dashed' ? '2 2' : undefined} vectorEffect="non-scaling-stroke"/>
                        </svg>
                    );
                }
             } else {
                 containerStyle.border = `${borderToApply.width}px ${borderToApply.style} ${borderToApply.color}`;
             }
        }

        return (
            <div style={wrapperStyle} className="group">
                 <div style={containerStyle}>
                    {backgroundImage?.url && backgroundImage.overlayOpacity && (
                        <div className="absolute inset-0" style={{ backgroundColor: `rgba(0,0,0, ${backgroundImage.overlayOpacity})`, zIndex: 0 }} />
                    )}
                    
                    {/* Render Children Recursively */}
                    {children && children.map((child, idx) => (
                        <RecursiveComponentRenderer
                            key={child.id}
                            component={child}
                            palette={palette}
                            path={`${path}.children[${idx}]`}
                            parentBg={effectiveBg}
                            onStartInlineEdit={onStartInlineEdit}
                            isEditable={isEditable}
                            onDirectUpdate={onDirectUpdate}
                            layoutGridStyle={layoutGridStyle}
                            onEmptyContainerClick={onEmptyContainerClick}
                        />
                    ))}

                    {borderElement}
                 </div>
            </div>
        );
    }

    // Leaf Components
    return (
        <div style={wrapperStyle}>
             {(() => {
                switch (component.type) {
                    case 'textbox': return <TextBoxRenderer component={component} onStartInlineEdit={onStartInlineEdit} path={path} isEditable={isEditable} onDirectUpdate={onDirectUpdate} palette={palette} effectiveBackgroundColor={effectiveBg} />;
                    case 'image': return <ImageRenderer component={component} />;
                    case 'graph':
                        const isEChartsType = ['scatter', 'radar', 'treemap', 'sunburst', 'gauge', 'heatmap', 'candlestick', 'pictorialBar'].includes(component.graphType);
                        return isEChartsType ? <EChartsRenderer component={component} palette={palette} /> : <GraphRenderer component={component} palette={palette} onStartInlineEdit={onStartInlineEdit} path={path} isEditable={isEditable} onDirectUpdate={onDirectUpdate} />;
                    case 'diagram': return <DiagramRenderer component={component} palette={palette} onStartInlineEdit={onStartInlineEdit} path={path} isEditable={isEditable} onDirectUpdate={onDirectUpdate} />;
                    case 'table': return <TableRenderer component={component} palette={palette} onStartInlineEdit={onStartInlineEdit} path={path} isEditable={isEditable} onDirectUpdate={onDirectUpdate} />;
                    case 'shape': return <ShapeRenderer component={component} palette={palette} />;
                    case 'mermaid': return <MermaidRenderer component={component} palette={palette} />;
                    case 'gantt': return <GanttRenderer component={component} palette={palette} />;
                    default: return null;
                }
             })()}
        </div>
    );
};


const SlideDisplayComponent: React.FC<{ 
    slideData?: SlideData; 
    brandKit?: any;
    onStartInlineEdit?: (e: React.MouseEvent, dataPath: string, styleProps: React.CSSProperties) => void;
    layoutGridStyle?: UserProfile['layoutGridStyle'];
    isEditable?: boolean;
    onDirectUpdate?: (path: string, value: any) => void;
    onEmptyContainerClick?: (containerId: string) => void;
    children?: React.ReactNode;
    innerRef?: React.Ref<HTMLDivElement>;
}> = ({ slideData, brandKit, onStartInlineEdit, layoutGridStyle, isEditable, onDirectUpdate, onEmptyContainerClick, children, innerRef }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scale, setScale] = useState(1);

    useLayoutEffect(() => {
        const element = containerRef.current;
        if (!element) return;

        const calculateScale = () => {
            const logicalWidth = 1280;
            const logicalHeight = 720;
            const { offsetWidth: w, offsetHeight: h } = element;
            
            if (w > 0 && h > 0) {
                 const scaleX = w / logicalWidth;
                 const scaleY = h / logicalHeight;
                 setScale(Math.min(scaleX, scaleY));
            } else if (w > 0) {
                setScale(w / logicalWidth);
            }
        };

        calculateScale();
        const resizeObserver = new ResizeObserver(() => requestAnimationFrame(calculateScale));
        resizeObserver.observe(element);
        return () => resizeObserver.disconnect();
    }, [slideData]);

    if (!slideData) {
        return (
            <div className="w-full h-full bg-gray-100 flex items-center justify-center text-gray-500">
                <p>Slide Unavailable</p>
            </div>
        );
    }
    
    const { palette, backgroundImage } = slideData;

    const slideStyle: React.CSSProperties = {
        backgroundColor: palette.background,
        color: palette.text,
        width: '1280px',
        height: '720px',
        position: 'relative',
        transform: `scale(${scale})`,
        transformOrigin: 'center',
        flexShrink: 0,
        boxSizing: 'border-box',
    };

    const bgImageStyle: React.CSSProperties = {
        backgroundImage: `url(${backgroundImage?.url})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
    };
    
    // --- Master Elements Overlay ---
    const MasterElementsOverlay: React.FC<{ kit: any }> = ({ kit }) => {
        if (!kit || !kit.masterElements) return null;
        const { logo, date, slideNumber } = kit.masterElements;
        const logoUrl = palette.background === kit.backgrounds[1] ? (kit.logoLightUrl || kit.logoUrl) : kit.logoUrl;
        
        const getPositionStyles = (position: string): React.CSSProperties => {
            const styles: React.CSSProperties = {};
            if (position.includes('top')) styles.top = '1rem';
            if (position.includes('bottom')) styles.bottom = '1rem';
            if (position.includes('left')) styles.left = '1rem';
            if (position.includes('right')) styles.right = '1rem';
            if (position.includes('center')) {
                if (position.includes('top') || position.includes('bottom')) {
                    styles.left = '50%'; styles.transform = 'translateX(-50%)';
                } else {
                    styles.top = '50%'; styles.transform = 'translateY(-50%)';
                }
            }
            return styles;
        };

        return (
            <div className="absolute inset-0 pointer-events-none text-xs" style={{ color: palette.text, opacity: 0.7, zIndex: 100 }}>
                {logo.visible && logoUrl && <div className="absolute" style={getPositionStyles(logo.position)}><img src={logoUrl} alt="logo" className="h-5" /></div>}
                {date.visible && <div className="absolute" style={getPositionStyles(date.position)}><span>{new Date().toLocaleDateString()}</span></div>}
                {slideNumber.visible && <div className="absolute" style={getPositionStyles(slideNumber.position)}><span>1</span></div>}
            </div>
        );
    };

    return (
        <div className="w-full h-full pointer-events-none flex items-center justify-center" ref={containerRef}>
            <div style={slideStyle} className="pointer-events-auto" ref={innerRef}>
                {/* 1. Content Layer - Clipped */}
                <div className="absolute inset-0 overflow-hidden">
                    {backgroundImage?.url && <div className="absolute inset-0" style={bgImageStyle} />}
                    {backgroundImage?.overlayOpacity && (
                        <div className="absolute inset-0" style={{ backgroundColor: `rgba(0,0,0, ${backgroundImage.overlayOpacity})`, zIndex: 0 }} />
                    )}
                    
                    {/* Render Components Recursively */}
                    {slideData.components.map((component, idx) => (
                        <RecursiveComponentRenderer 
                            key={component.id}
                            component={component}
                            palette={palette}
                            path={`components[${idx}]`}
                            parentBg={palette.background}
                            onStartInlineEdit={onStartInlineEdit}
                            isEditable={isEditable}
                            onDirectUpdate={onDirectUpdate}
                            layoutGridStyle={layoutGridStyle}
                            onEmptyContainerClick={onEmptyContainerClick}
                        />
                    ))}

                    {slideData.components.length === 0 && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center opacity-30 p-10 text-center">
                             <h1 style={{ fontSize: '4rem', fontWeight: 800, color: palette.text, lineHeight: 1.1, marginBottom: '1.5rem' }}>
                                {slideData.name || 'New Slide'}
                            </h1>
                             <div className="flex items-center gap-3 text-xl font-medium" style={{color: palette.secondary}}>
                                <Icon name="sparkles" className="w-6 h-6" />
                                <span>Ready for content</span>
                            </div>
                        </div>
                    )}
                    
                    {brandKit && <MasterElementsOverlay kit={brandKit} />}
                </div>

                {/* 2. Interaction Layer - Not clipped (Handles can float outside) */}
                {children}
            </div>
        </div>
    );
};

export const SlideDisplay = React.memo(SlideDisplayComponent);
