
import React from 'react';
import type { DiagramComponent, Palette, AccentProfile, QuadrantSection } from '../design-service';
import { SlideArchetype, getTextColorForBackground } from '../design-service';
import { Icon } from './icons';

type Props = { 
    component: DiagramComponent; 
    palette: Palette;
    onStartInlineEdit?: (e: React.MouseEvent, dataPath: string, styleProps: React.CSSProperties) => void;
    path: string;
    isEditable?: boolean;
    onDirectUpdate?: (path: string, value: any) => void;
};

// --- Accent Helpers ---

const getAccentStyle = (profile: AccentProfile): React.CSSProperties => {
    const { position, color, size, offsetX, offsetY } = profile;
    const style: React.CSSProperties = {
        position: 'absolute',
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 20,
        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
        transform: `translate(${offsetX}px, ${offsetY}px)`,
        overflow: 'hidden', // Clips image content
    };

    // Position logic
    if (position.includes('top')) style.top = 0;
    if (position.includes('bottom')) style.bottom = 0;
    if (position.includes('middle')) style.top = '50%';
    
    if (position.includes('left')) style.left = 0;
    if (position.includes('right')) style.right = 0;
    if (position.includes('center')) style.left = '50%';
    
    // Centering adjustments
    const transforms: string[] = [`translate(${offsetX}px, ${offsetY}px)`];
    if (position.includes('middle')) transforms.push('translateY(-50%)');
    if (position.includes('center')) transforms.push('translateX(-50%)');
    if (position.includes('top')) transforms.push('translateY(-50%)');
    if (position.includes('bottom')) transforms.push('translateY(50%)');
    if (position.includes('left')) transforms.push('translateX(-50%)');
    if (position.includes('right')) transforms.push('translateX(50%)');
    
    style.transform = transforms.join(' ');

    // Shape logic
    if (profile.shape === 'circle') style.borderRadius = '50%';
    else if (profile.shape === 'square') style.borderRadius = '2px';
    else if (profile.shape === 'diamond') style.transform += ' rotate(45deg)';
    
    return style;
};

const HtmlNodeAccent: React.FC<{ index: number, profile?: AccentProfile }> = ({ index, profile }) => {
    if (!profile || !profile.visible) return null;

    const style = getAccentStyle(profile);
    const contentRotation = profile.shape === 'diamond' ? 'rotate(-45deg)' : undefined;

    return (
        <div style={style}>
            {profile.contentMode === 'number' && (
                <span style={{ color: profile.contentColor, fontSize: `${profile.size * 0.6}px`, fontWeight: 'bold', transform: contentRotation }}>
                    {index + 1}
                </span>
            )}
            {profile.contentMode === 'icon' && (
                <div style={{ transform: contentRotation, width: '60%', height: '60%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                     <Icon name={profile.icon || 'star'} className="w-full h-full" style={{ color: profile.contentColor }} />
                </div>
            )}
             {profile.contentMode === 'image' && profile.image && (
                <img 
                    src={profile.image} 
                    alt="accent" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', transform: contentRotation }} 
                />
            )}
            {/* SVG shape fallback for complex shapes like star/triangle if needed, for now pure CSS shapes + clip-path */}
            {profile.shape === 'triangle' && (
                <div style={{...style, backgroundColor: 'transparent', width: 0, height: 0, borderLeft: `${profile.size/2}px solid transparent`, borderRight: `${profile.size/2}px solid transparent`, borderBottom: `${profile.size}px solid ${profile.color}`, boxShadow: 'none'}} />
            )}
        </div>
    );
};

// SVG version returns props to be spread onto an svg group or element
const SvgNodeAccent: React.FC<{ index: number, profile?: AccentProfile, parentX: number, parentY: number, parentW: number, parentH: number }> = ({ index, profile, parentX, parentY, parentW, parentH }) => {
    if (!profile || !profile.visible) return null;

    let x = parentX;
    let y = parentY;
    
    // Base position
    if (profile.position.includes('center')) x += parentW / 2;
    if (profile.position.includes('right')) x += parentW;
    
    if (profile.position.includes('middle')) y += parentH / 2;
    if (profile.position.includes('bottom')) y += parentH;

    // Offsets
    x += profile.offsetX;
    y += profile.offsetY;

    const size = profile.size;
    const halfSize = size / 2;
    
    // Unique ID for patterns/masks
    const uniqueId = `accent-pattern-${index}-${Math.random().toString(36).substr(2, 9)}`;

    return (
        <g transform={`translate(${x}, ${y})`}>
            {/* Define Image Pattern if needed */}
            {profile.contentMode === 'image' && profile.image && (
                <defs>
                     <pattern id={uniqueId} x="0" y="0" width="1" height="1" patternContentUnits="objectBoundingBox">
                        <image href={profile.image} x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice" />
                     </pattern>
                </defs>
            )}

            {/* Shape */}
            {profile.shape === 'circle' && (
                <circle 
                    r={halfSize} 
                    fill={profile.contentMode === 'image' && profile.image ? `url(#${uniqueId})` : profile.color} 
                />
            )}
            {profile.shape === 'square' && (
                <rect 
                    x={-halfSize} y={-halfSize} width={size} height={size} 
                    fill={profile.contentMode === 'image' && profile.image ? `url(#${uniqueId})` : profile.color} 
                />
            )}
            {profile.shape === 'diamond' && (
                <polygon 
                    points={`0,${-halfSize} ${halfSize},0 0,${halfSize} ${-halfSize},0`}
                    fill={profile.contentMode === 'image' && profile.image ? `url(#${uniqueId})` : profile.color} 
                />
            )}
            
            {/* Content: Number */}
            {profile.contentMode === 'number' && (
                <text 
                    textAnchor="middle" 
                    dominantBaseline="central" 
                    fill={profile.contentColor} 
                    fontSize={size * 0.6}
                    fontWeight="bold"
                    pointerEvents="none"
                >
                    {index + 1}
                </text>
            )}

            {/* Content: Icon */}
            {profile.contentMode === 'icon' && (
                <g transform={`translate(${-size*0.3}, ${-size*0.3})`}>
                    <foreignObject width={size*0.6} height={size*0.6}>
                        <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                            <Icon name={profile.icon || 'star'} className="w-full h-full" style={{color: profile.contentColor}} />
                        </div>
                    </foreignObject>
                </g>
            )}
        </g>
    );
};


// --- Component Renderers ---

const renderQuote = (props: Props, effectivePalette: Palette) => {
    const { component, onStartInlineEdit, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 24 } = component;
    if (!content.quote) return null;

    const textColor = component.textColor || effectivePalette.text;

    const quoteStyle: React.CSSProperties = { fontSize: `${fontSize}px`, fontStyle: 'italic', color: textColor };
    const authorStyle: React.CSSProperties = { fontSize: `${fontSize * 0.7}px`, color: component.textColor || effectivePalette.secondary, marginTop: '1rem' };
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        let newText = e.currentTarget.innerText;
        // The renderer adds quotes and dashes, so we strip them before updating the state
        if (fieldPath.endsWith('.text')) {
             newText = newText.replace(/^“|”$/g, '');
        }
        if (fieldPath.endsWith('.author')) {
             newText = newText.replace(/^— /g, '');
        }
        onDirectUpdate(fieldPath, newText);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center relative">
            <HtmlNodeAccent index={0} profile={component.accentProfile} />
            <p
                className={isEditable ? 'direct-editable' : ''}
                style={quoteStyle}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={(e) => handleBlur(e, `${path}.content.quote.text`)}
                onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.content.quote.text`, quoteStyle) : undefined) : undefined}
            >
                “{content.quote.text}”
            </p>
            <p
                className={isEditable ? 'direct-editable' : ''}
                style={authorStyle}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={(e) => handleBlur(e, `${path}.content.quote.author`)}
                onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.content.quote.author`, authorStyle) : undefined) : undefined}
            >
                — {content.quote.author}
            </p>
        </div>
    );
};

const renderBulletedList = (props: Props, effectivePalette: Palette) => {
    const { component, onStartInlineEdit, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 16 } = component;
    if (!content.bulletedList) return null;

    const textColor = component.textColor || effectivePalette.text;

    const headerStyle: React.CSSProperties = { fontSize: `${fontSize * 1.5}px`, fontWeight: 'bold', color: textColor, marginBottom: '1rem' };
    const itemStyle: React.CSSProperties = { fontSize: `${fontSize}px`, color: textColor };
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className="w-full h-full p-8 relative">
            <HtmlNodeAccent index={0} profile={component.accentProfile} />
            {content.bulletedList.header && (
                <h3
                    className={isEditable ? 'direct-editable' : ''}
                    style={headerStyle}
                    contentEditable={isEditable}
                    suppressContentEditableWarning={true}
                    onBlur={(e) => handleBlur(e, `${path}.content.bulletedList.header`)}
                    onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.content.bulletedList.header`, headerStyle) : undefined) : undefined}
                >
                    {content.bulletedList.header}
                </h3>
            )}
            <ul className="list-disc list-inside space-y-2">
                {content.bulletedList.items.map((item, index) => (
                    <li
                        key={index}
                        className={isEditable ? 'direct-editable' : ''}
                        style={itemStyle}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => handleBlur(e, `${path}.content.bulletedList.items[${index}]`)}
                        onDoubleClick={!isEditable ? (onStartInlineEdit ? (e) => onStartInlineEdit(e, `${path}.content.bulletedList.items[${index}]`, itemStyle) : undefined) : undefined}
                    >
                        {item}
                    </li>
                ))}
            </ul>
        </div>
    );
};

const renderFlowChart = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 12 } = component;
    const { nodes, edges } = content.flowChart || {};
    if (!nodes || !edges) return null;

    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className="w-full h-full relative">
            <svg width="100%" height="100%" style={{ position: 'absolute', top: 0, left: 0 }}>
                <defs>
                    <marker id="flow-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                        <path d="M 0 0 L 10 5 L 0 10 z" fill={effectivePalette.secondary} />
                    </marker>
                </defs>
                {edges.map((edge, index) => {
                    const fromNode = nodes.find(n => n.id === edge.from);
                    const toNode = nodes.find(n => n.id === edge.to);
                    if (!fromNode || !toNode) return null;

                    const x1 = fromNode.position.left + fromNode.size.width / 2;
                    const y1 = fromNode.position.top + fromNode.size.height / 2;
                    const x2 = toNode.position.left + toNode.size.width / 2;
                    const y2 = toNode.position.top + toNode.size.height / 2;

                    return (
                        <g key={index}>
                           <line x1={`${x1}%`} y1={`${y1}%`} x2={`${x2}%`} y2={`${y2}%`} stroke={effectivePalette.secondary} strokeWidth="2" markerEnd="url(#flow-arrow)" />
                           {edge.label && <text x={`${(x1+x2)/2}%`} y={`${(y1+y2)/2}%`} fill={component.textColor || effectivePalette.text} fontSize={fontSize*0.8} textAnchor="middle">{edge.label}</text>}
                        </g>
                    );
                })}
            </svg>
            {nodes.map((node, index) => {
                 const nodeColor = (node as any).color || effectivePalette.primary;
                 return (
                    <div
                        key={node.id}
                        className={`absolute flex items-center justify-center text-center p-2 rounded-md ${isEditable ? 'direct-editable' : ''}`}
                        style={{
                            left: `${node.position.left}%`,
                            top: `${node.position.top}%`,
                            width: `${node.size.width}%`,
                            height: `${node.size.height}%`,
                            backgroundColor: nodeColor,
                            color: component.textColor || getTextColorForBackground(nodeColor, effectivePalette),
                            fontSize: `${fontSize}px`
                        }}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => handleBlur(e, `${path}.content.flowChart.nodes[${index}].label`)}
                    >
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        {node.label}
                    </div>
                 )
            })}
        </div>
    );
};

const renderOrgChart = (props: Props, effectivePalette: Palette) => {
    const { component, palette, path, isEditable, onDirectUpdate } = props;
    const { fontSize = 12 } = component;
    const { nodes } = component.content.orgChart || {};
    if (!nodes) return null;

    const baseFillColor = component.primaryColor ? component.primaryColor : palette.primary + '20';
    
    const nodesByParent: Record<string, any[]> = { 'root': [] };
    nodes.forEach(node => {
        const parentId = node.parentId || 'root';
        if (!nodesByParent[parentId]) nodesByParent[parentId] = [];
        nodesByParent[parentId].push(node);
    });
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    const renderNode = (node: any, index: number) => {
        const nodeColor = node.color || baseFillColor;
        const textColor = component.textColor || getTextColorForBackground(nodeColor, effectivePalette);

        return (
            <li key={node.id} className="my-2 relative pl-8 before:absolute before:left-2 before:top-4 before:w-4 before:h-px before:bg-gray-500 last:before:h-0 after:absolute after:left-2 after:top-0 after:bottom-4 after:w-px after:bg-gray-500">
                <div className="p-2 rounded inline-block relative" style={{backgroundColor: nodeColor}}>
                    <HtmlNodeAccent index={index} profile={component.accentProfile} />
                    <p 
                        className={`font-bold ${isEditable ? 'direct-editable' : ''}`} 
                        style={{fontSize: `${fontSize}px`, color: textColor}}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => handleBlur(e, `${path}.content.orgChart.nodes[${nodes.findIndex(n => n.id === node.id)}].name`)}
                    >{node.name}</p>
                    <p 
                        className={isEditable ? 'direct-editable' : ''} 
                        style={{fontSize: `${fontSize * 0.9}px`, color: textColor, opacity: 0.8}}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => handleBlur(e, `${path}.content.orgChart.nodes[${nodes.findIndex(n => n.id === node.id)}].title`)}
                    >{node.title}</p>
                </div>
                {nodesByParent[node.id] && <ul className="pl-4">{nodesByParent[node.id].map(renderNode)}</ul>}
            </li>
        );
    };

    return <ul className="p-4">{nodesByParent['root'].map(renderNode)}</ul>;
};

const renderVenn = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { fontSize = 12 } = component;
    const { sets } = component.content.venn || {};
    if (!sets) return null;
    const colors = [effectivePalette.primary, effectivePalette.secondary, '#34D399', '#F59E0B'];
    
    const positions = [
        { cx: '35%', cy: '50%' },
        { cx: '65%', cy: '50%' },
        { cx: '50%', cy: '35%' },
        { cx: '50%', cy: '65%' },
    ];
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };
    
    const handleListBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        const items = e.currentTarget.innerText.split('\n').map(item => item.replace(/^- /, '')).filter(Boolean);
        onDirectUpdate(fieldPath, items);
    };

    return (
        <div className="w-full h-full relative p-4">
            <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
                {sets.slice(0, 4).map((set, index) => (
                    <g key={`svg-${index}`}>
                        <circle
                            cx={positions[index].cx.replace('%','')}
                            cy={positions[index].cy.replace('%','')}
                            r="30"
                            fill={colors[index % colors.length]}
                            opacity="0.5"
                        />
                         {/* Inject SVG Accent */}
                         <SvgNodeAccent 
                            index={index} 
                            profile={component.accentProfile} 
                            parentX={parseFloat(positions[index].cx)} 
                            parentY={parseFloat(positions[index].cy)}
                            parentW={60} // approx diameter in coordinate space
                            parentH={60}
                        />
                    </g>
                ))}
            </svg>
            <div className="absolute inset-0">
                {sets.slice(0, 4).map((set, index) => (
                    <div
                        key={set.id}
                        className="absolute p-2"
                        style={{
                            left: positions[index].cx,
                            top: positions[index].cy,
                            transform: 'translate(-50%, -50%)',
                            color: component.textColor || effectivePalette.text,
                            fontSize: `${fontSize}px`,
                            textAlign: 'center'
                        }}
                    >
                        <p 
                            className={`font-bold ${isEditable ? 'direct-editable' : ''}`}
                            contentEditable={isEditable}
                            suppressContentEditableWarning={true}
                            onBlur={(e) => handleBlur(e, `${path}.content.venn.sets[${index}].label`)}
                        >{set.label}</p>
                        <ul 
                            className={`list-disc list-inside text-left mt-1 ${isEditable ? 'direct-editable' : ''}`}
                            contentEditable={isEditable}
                            suppressContentEditableWarning={true}
                            onBlur={(e) => handleListBlur(e, `${path}.content.venn.sets[${index}].items`)}
                        >
                            {set.items.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                    </div>
                ))}
            </div>
        </div>
    );
};

const renderSequentialFlow = (props: Props, effectivePalette: Palette) => {
    const { component, path, palette, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 12, orientation = 'horizontal', size } = component;
    const items = content.sequentialFlow;
    if (!items || items.length === 0) return null;

    const WRAP_THRESHOLD = 6;
    const itemCount = items.length;
    const shouldWrap = itemCount > WRAP_THRESHOLD;
    
    // Grid calculation for wrapping
    // Horizontal wrap -> multiple rows
    // Vertical wrap -> multiple columns
    let rows = 1;
    let cols = itemCount;

    if (shouldWrap) {
        if (orientation === 'horizontal') {
             cols = Math.ceil(itemCount / 2); // Default to roughly 2 balanced rows
             rows = Math.ceil(itemCount / cols);
        } else {
             rows = Math.ceil(itemCount / 2);
             cols = Math.ceil(itemCount / rows);
        }
    }

    const gap = 8; // Unit gap
    
    const aspectRatio = (size && size.width && size.height && size.height > 0) ? size.width / size.height : 2;
    const viewBoxHeight = 100;
    const viewBoxWidth = viewBoxHeight * aspectRatio;
    
    const baseFillColor = component.primaryColor ? component.primaryColor : palette.primary + '20';
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    const renderShape = (shape: string, props: any, overlayOpacity?: number) => {
        const ShapeComponent = {
            'rectangle': <rect {...props} />,
            'rounded-rectangle': <rect {...props} rx={8} />,
            'circle': <ellipse {...props} />,
            'pill': <rect {...props} rx={props.height / 2} />,
            'diamond': <polygon points={`${props.x + props.width/2},${props.y} ${props.x + props.width},${props.y + props.height/2} ${props.x + props.width/2},${props.y + props.height} ${props.x},${props.y + props.height/2}`} {...props} />,
            'chevron': <polygon points={`${props.x},${props.y} ${props.x+props.width*0.75},${props.y} ${props.x+props.width},${props.y+props.height/2} ${props.x+props.width*0.75},${props.y+props.height} ${props.x},${props.y+props.height} ${props.x+props.width*0.25},${props.y+props.height/2}`} {...props} />,
        }[shape] || <rect {...props} />;
        
        if (overlayOpacity && overlayOpacity > 0) {
            const overlayProps = {...props, fill: 'black', opacity: overlayOpacity, stroke: 'none'};
             const OverlayComponent = {
                'rectangle': <rect {...overlayProps} />,
                'rounded-rectangle': <rect {...overlayProps} rx={8} />,
                'circle': <ellipse {...overlayProps} />,
                'pill': <rect {...overlayProps} rx={overlayProps.height / 2} />,
                'diamond': <polygon points={`${overlayProps.x + overlayProps.width/2},${overlayProps.y} ${overlayProps.x + overlayProps.width},${overlayProps.y + overlayProps.height/2} ${overlayProps.x + overlayProps.width/2},${overlayProps.y + overlayProps.height} ${overlayProps.x},${overlayProps.y + overlayProps.height/2}`} {...overlayProps} />,
                'chevron': <polygon points={`${overlayProps.x},${overlayProps.y} ${overlayProps.x+overlayProps.width*0.75},${overlayProps.y} ${props.x+props.width},${overlayProps.y+props.height/2} ${overlayProps.x+props.width*0.75},${overlayProps.y+props.height} ${overlayProps.x},${overlayProps.y+props.height} ${overlayProps.x+props.width*0.25},${overlayProps.y+props.height/2}`} {...overlayProps} />,
            }[shape] || <rect {...overlayProps} />;
            return <>{ShapeComponent}{OverlayComponent}</>
        }
        return ShapeComponent;
    };

    return (
        <svg width="100%" height="100%" viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`} preserveAspectRatio="xMidYMid meet" style={{ overflow: 'visible' }}>
            <defs>
                {items.map((item, index) => (
                    item.imageUrl && (
                        <pattern key={`pat-${index}`} id={`img-fill-${path}-${index}`} patternUnits="objectBoundingBox" width="1" height="1">
                            <image href={item.imageUrl} x="0" y="0" width="1" height="1" preserveAspectRatio="xMidYMid slice" />
                        </pattern>
                    )
                ))}
            </defs>
            {orientation === 'horizontal' ? (
                (() => {
                    const totalGapX = gap * (cols - 1);
                    const totalGapY = shouldWrap ? gap * (rows - 1) : 0;
                    
                    const itemWidth = (viewBoxWidth - totalGapX) / cols;
                    
                    const descHeight = 20; 
                    const contentH = (viewBoxHeight - totalGapY) / rows;
                    const shapeHeight = contentH - descHeight;

                    return items.map((item, index) => {
                        const col = index % cols;
                        const row = Math.floor(index / cols);
                        
                        const x = col * (itemWidth + gap);
                        const yBase = row * (contentH + gap);
                        const shapeY = yBase;
                        const descY = yBase + shapeHeight;
                        
                        const shape = item.shape || 'rectangle';
                        
                        const titleFontSize = Math.min(fontSize * 1.1, itemWidth * 0.18, shapeHeight * 0.25);
                        const descFontSize = Math.min(fontSize * 0.9, itemWidth * 0.15, descHeight * 0.8);
                        
                        const itemColor = (item as any).color || baseFillColor;

                        const shapeBaseProps = {
                            fill: item.imageUrl ? `url(#img-fill-${path}-${index})` : itemColor,
                            stroke: item.imageUrl ? 'none' : effectivePalette.secondary,
                            strokeWidth: "0.5"
                        };

                        const shapeSpecificProps = shape === 'circle' ? 
                            { cx: x + itemWidth / 2, cy: shapeY + shapeHeight / 2, rx: itemWidth / 2, ry: shapeHeight / 2 } :
                            { x, y: shapeY, width: itemWidth, height: shapeHeight };
                        
                        // Dynamic text color based on the specific item color
                        const titleColor = item.imageUrl ? '#FFFFFF' : (component.textColor || getTextColorForBackground(itemColor, effectivePalette));
                        
                        return (
                            <g key={index}>
                                {renderShape(shape, { ...shapeBaseProps, ...shapeSpecificProps }, item.imageUrl ? item.imageUrlOverlayOpacity : undefined)}
                                
                                <foreignObject x={x} y={shapeY} width={itemWidth} height={shapeHeight}>
                                    <div className="w-full h-full flex flex-col items-center justify-center text-center p-2" style={{ color: titleColor }}>
                                        {item.icon && !item.imageUrl && <Icon name={item.icon as any} className="w-1/3 h-1/3" style={{ maxHeight: '40px', color: titleColor }} />}
                                        <h4 className={isEditable ? 'direct-editable' : ''} style={{ fontSize: `${titleFontSize}px`, fontWeight: 'bold', wordWrap: 'break-word', marginTop: (item.icon && !item.imageUrl) ? '0.25rem' : '0' }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.sequentialFlow[${index}].title`)}>{item.title}</h4>
                                    </div>
                                </foreignObject>

                                <foreignObject x={x} y={descY} width={itemWidth} height={descHeight}>
                                    <div className="w-full h-full text-center flex items-start justify-center pt-1" style={{ color: component.textColor || effectivePalette.text, opacity: 0.8, fontSize: `${descFontSize}px` }}>
                                        <p className={isEditable ? 'direct-editable' : ''} style={{ wordWrap: 'break-word' }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.sequentialFlow[${index}].description`)}>{item.description}</p>
                                    </div>
                                </foreignObject>

                                {/* SVG Node Accent Injection - Moved to end to be on top */}
                                <SvgNodeAccent 
                                    index={index} 
                                    profile={component.accentProfile} 
                                    parentX={x} 
                                    parentY={shapeY} 
                                    parentW={itemWidth} 
                                    parentH={shapeHeight} 
                                />
                            </g>
                        );
                    });
                })()
            ) : ( // Vertical
                (() => {
                    const totalGapY = gap * (rows - 1);
                    const totalGapX = shouldWrap ? gap * (cols - 1) : 0;
                    
                    const itemHeight = (viewBoxHeight - totalGapY) / rows;
                    const itemWidth = (viewBoxWidth - totalGapX) / cols;
                    
                    const shapeSize = Math.min(itemWidth * 0.3, itemHeight * 0.8);
                    
                    return items.map((item, index) => {
                        const col = index % cols;
                        const row = Math.floor(index / cols);

                        const xBase = col * (itemWidth + gap);
                        const y = row * (itemHeight + gap);
                        
                        const textX = xBase + shapeSize + 5;
                        const textWidth = itemWidth - shapeSize - 5;

                        const shape = item.shape || 'rectangle';
                        
                        const itemColor = (item as any).color || baseFillColor;

                        const shapeBaseProps = {
                            fill: item.imageUrl ? `url(#img-fill-${path}-${index})` : itemColor,
                            stroke: item.imageUrl ? 'none' : effectivePalette.secondary,
                            strokeWidth: "0.5"
                        };
                        const titleFontSize = Math.min(fontSize * 1.1, textWidth * 0.2, itemHeight * 0.3);
                        const descFontSize = Math.min(fontSize * 0.9, textWidth * 0.2, itemHeight * 0.2);
                        
                        const y_pos = y + (itemHeight - shapeSize) / 2;

                        const shapeSpecificProps = shape === 'circle' ? 
                            { cx: xBase + shapeSize / 2, cy: y + itemHeight / 2, rx: shapeSize/2, ry: shapeSize/2 } :
                            { x: xBase, y: y_pos, width: shapeSize, height: shapeSize };

                        const textColorForShape = component.textColor || getTextColorForBackground(itemColor, effectivePalette);

                        return (
                             <g key={index}>
                                {renderShape(shape, { ...shapeBaseProps, ...shapeSpecificProps }, item.imageUrl ? item.imageUrlOverlayOpacity : undefined)}
                                
                                {!item.imageUrl && item.icon && shape !== 'none' && (
                                    <foreignObject x={xBase} y={y + (itemHeight - shapeSize) / 2} width={shapeSize} height={shapeSize}>
                                        <div className="w-full h-full flex items-center justify-center" style={{ color: textColorForShape }}>
                                            <Icon name={item.icon as any} className="w-1/2 h-1/2" />
                                        </div>
                                    </foreignObject>
                                )}

                                <foreignObject x={textX} y={y} width={textWidth} height={itemHeight}>
                                    <div className="w-full h-full flex flex-col justify-center p-1" style={{ color: component.textColor || effectivePalette.text }}>
                                        <h4 className={`font-bold ${isEditable ? 'direct-editable' : ''}`} style={{ fontSize: `${titleFontSize}px`, wordWrap: 'break-word' }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.sequentialFlow[${index}].title`)}>{item.title}</h4>
                                        <p className={`mt-1 ${isEditable ? 'direct-editable' : ''}`} style={{ opacity: 0.8, fontSize: `${descFontSize}px`, wordWrap: 'break-word' }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.sequentialFlow[${index}].description`)}>{item.description}</p>
                                    </div>
                                </foreignObject>

                                {/* SVG Node Accent Injection for vertical layout - Moved to end */}
                                <SvgNodeAccent 
                                    index={index} 
                                    profile={component.accentProfile} 
                                    parentX={xBase} 
                                    parentY={y_pos} 
                                    parentW={shapeSize} 
                                    parentH={shapeSize} 
                                />
                            </g>
                        )
                    });
                })()
            )}
        </svg>
    );
};

const renderGrouping = (props: Props, effectivePalette: Palette) => {
    const { component, palette, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 16, orientation = 'horizontal' } = component;
    const items = content.grouping;
    if (!items || items.length === 0) return null;
    
    const WRAP_THRESHOLD = 6;
    const shouldWrap = items.length > WRAP_THRESHOLD;
    
    // Grid calculations
    let cols = items.length;
    let gridTemplate = `repeat(${items.length}, 1fr)`;
    
    if (orientation === 'horizontal') {
        if (shouldWrap) {
             const rowCount = Math.ceil(items.length / 2); // Split into ~2 rows
             cols = Math.ceil(items.length / 2); // Columns = items / 2 rounded up
             gridTemplate = `repeat(${cols}, 1fr)`;
             // Actually, CSS grid handles wrapping if we set columns
             // If we want 2 rows, we want cols = ceil(n/2)
        }
    } else {
         // Vertical orientation: typically flex-col. If wrapped, it becomes grid with 2 cols?
         if (shouldWrap) {
             gridTemplate = 'repeat(2, 1fr)'; // 2 columns for vertical wrap
         } else {
             gridTemplate = '1fr'; // 1 column
         }
    }

    const baseFillColor = component.primaryColor ? component.primaryColor : palette.primary + '10';
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };
    
    // Determine Container Styles based on orientation & wrap
    let containerClass = `w-full h-full p-2 gap-4`;
    let containerStyle: React.CSSProperties = {};
    
    if (shouldWrap) {
        containerClass += ' grid';
        containerStyle.gridTemplateColumns = gridTemplate;
        // Implicitly creates rows
    } else {
        containerClass += ` flex ${orientation === 'horizontal' ? 'flex-row' : 'flex-col'}`;
    }

    return (
        <div className={containerClass} style={containerStyle}>
            {items.map((item, index) => {
                const itemColor = (item as any).color || baseFillColor;
                
                const itemStyle: React.CSSProperties = {
                    backgroundColor: itemColor,
                    display: 'flex',
                    flex: '1 1 0%', // Grow equally in flex
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    textAlign: 'center',
                    padding: '0.5rem',
                    position: 'relative',
                    overflow: 'visible', // Allow accents to protrude
                    minHeight: shouldWrap ? '0' : 'auto', // Prevent overflow in grid
                };

                const shape = item.shape || 'rectangle';

                switch (shape) {
                    case 'rectangle': itemStyle.borderRadius = '0.75rem'; break;
                    case 'rounded-rectangle': itemStyle.borderRadius = '1.5rem'; break;
                    case 'circle': itemStyle.borderRadius = '50%'; break;
                    case 'pill': itemStyle.borderRadius = '9999px'; break;
                    case 'diamond': itemStyle.clipPath = 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)'; break;
                    case 'chevron': itemStyle.clipPath = 'polygon(75% 0%, 100% 50%, 75% 100%, 0% 100%, 25% 50%, 0% 0%)'; break;
                }
                
                if (item.imageUrl) {
                    itemStyle.backgroundImage = `url(${item.imageUrl})`;
                    itemStyle.backgroundSize = 'cover';
                    itemStyle.backgroundPosition = 'center';
                    itemStyle.backgroundColor = 'transparent'; 
                }

                const textColor = item.imageUrl ? '#FFFFFF' : (component.textColor || getTextColorForBackground(itemColor, effectivePalette));

                return (
                    <div key={index} style={itemStyle}>
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        {item.imageUrl && item.imageUrlOverlayOpacity && item.imageUrlOverlayOpacity > 0 && (
                            <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.imageUrlOverlayOpacity, borderRadius: 'inherit' }} />
                        )}
                        <div className="relative z-10 flex flex-col items-center justify-center">
                            {item.icon && !item.imageUrl && (
                                <Icon name={item.icon as any} className="w-8 h-8 mb-2" style={{ color: textColor }} />
                            )}
                            <h4 className={`font-bold ${isEditable ? 'direct-editable' : ''}`} style={{ color: textColor, fontSize: `${fontSize * 1.1}px` }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.grouping[${index}].header`)}>
                                {item.header || (item as any).title}
                            </h4>
                            <p className={`text-sm mt-1 ${isEditable ? 'direct-editable' : ''}`} style={{ opacity: 0.8, color: textColor, fontSize: `${fontSize * 0.9}px` }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.grouping[${index}].description`)}>
                                {item.description}
                            </p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};


const renderSwot = (props: Props, effectivePalette: Palette) => {
    const { component, palette, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 14 } = component;
    if (!content.swot) return null;

    const baseFillColor = component.primaryColor ? component.primaryColor : palette.primary + '10';
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };
    
    const handleListBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        const items = e.currentTarget.innerText.split('\n').filter(Boolean);
        onDirectUpdate(fieldPath, items);
    };

    const migrateQuadrant = (quadrantData: QuadrantSection | string[], defaultTitle: string): QuadrantSection => {
        if (Array.isArray(quadrantData)) return { title: defaultTitle, items: quadrantData };
        return quadrantData;
    };
    
    const quadrants = [
        { key: 'strengths', data: migrateQuadrant(content.swot.strengths, 'Strengths') },
        { key: 'weaknesses', data: migrateQuadrant(content.swot.weaknesses, 'Weaknesses') },
        { key: 'opportunities', data: migrateQuadrant(content.swot.opportunities, 'Opportunities') },
        { key: 'threats', data: migrateQuadrant(content.swot.threats, 'Threats') }
    ];
    
    return (
        <div className="w-full h-full grid grid-cols-2 grid-rows-2 gap-2 p-2">
            {quadrants.map((quad, index) => {
                const itemColor = (quad.data as any).color || baseFillColor;
                const textColor = component.textColor || getTextColorForBackground(itemColor, effectivePalette);

                return (
                    <div key={index} className="p-4 rounded-lg relative" style={{ backgroundColor: itemColor }}>
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        <h4 className={`font-bold ${isEditable ? 'direct-editable' : ''}`} style={{ color: textColor, fontSize: `${fontSize * 1.1}px` }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.swot.${quad.key}.title`)}>{quad.data.title}</h4>
                        <ul className={`list-disc list-inside mt-2 space-y-1 ${isEditable ? 'direct-editable' : ''}`} style={{ color: textColor, fontSize: `${fontSize}px` }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleListBlur(e, `${path}.content.swot.${quad.key}.items`)}>
                            {quad.data.items.map((item, i) => <li key={i}>{item}</li>)}
                        </ul>
                    </div>
                )
            })}
        </div>
    );
};

const renderComparison = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 16 } = component;
    if (!content.comparison) return null;

    const columns = [
        { key: 'columnA', data: content.comparison.columnA },
        { key: 'columnB', data: content.comparison.columnB },
        { key: 'columnC', data: content.comparison.columnC },
        { key: 'columnD', data: content.comparison.columnD },
    ].filter(c => c.data);

    if (columns.length === 0) return null;
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className={`w-full h-full grid grid-cols-${columns.length} gap-4 p-4`}>
            {columns.map(({ key, data }, index) => {
                const itemColor = (data as any).color || 'transparent'; // Default transparent unless colored
                const hasColor = itemColor !== 'transparent';
                const headerColor = component.textColor || effectivePalette.primary;
                const bodyColor = component.textColor || effectivePalette.text;

                return (
                    <div key={index} className={`flex flex-col relative ${hasColor ? 'p-2 rounded-lg' : ''}`} style={{ backgroundColor: itemColor }}>
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        <h3 
                            className={`font-bold mb-3 pb-2 border-b-2 ${isEditable ? 'direct-editable' : ''}`} 
                            style={{ 
                                color: hasColor ? getTextColorForBackground(itemColor, effectivePalette) : headerColor, 
                                borderColor: hasColor ? getTextColorForBackground(itemColor, effectivePalette) : effectivePalette.primary, 
                                fontSize: `${fontSize * 1.25}px` 
                            }} 
                            contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.comparison.${key}.title`)}
                        >{data!.title}</h3>
                        <ul className="space-y-2">
                            {data!.items.map((item, i) => (
                                <li key={i} className="flex items-start gap-2">
                                    <Icon name="check-circle" className="w-5 h-5 mt-0.5 flex-shrink-0" style={{ color: hasColor ? getTextColorForBackground(itemColor, effectivePalette) : effectivePalette.secondary }} />
                                    <span className={isEditable ? 'direct-editable' : ''} style={{ color: hasColor ? getTextColorForBackground(itemColor, effectivePalette) : bodyColor, fontSize: `${fontSize}px` }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.comparison.${key}.items[${i}].text`)}>{item.text}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )
            })}
        </div>
    );
};

const renderTimeline = (props: Props, effectivePalette: Palette) => {
    const { component, onStartInlineEdit, path, palette, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 16, orientation = 'vertical', layoutVariant = 'default', markerShape = 'circle', markerOffset = 4, markerSize = 16 } = component;
    const items = content.timeline;
    if (!items || items.length === 0) return null;

    const dateStyle: React.CSSProperties = { fontSize: `${fontSize}px`, color: component.textColor || effectivePalette.primary, fontWeight: 'bold' };
    const titleStyle: React.CSSProperties = { fontSize: `${fontSize * 1.1}px`, color: component.textColor || effectivePalette.text, fontWeight: '600', marginTop: '0.25rem' };
    const descStyle: React.CSSProperties = { 
        opacity: 0.8, 
        fontSize: `${fontSize * 0.9}px`, 
        color: component.textColor || effectivePalette.text, 
        marginTop: '0.25rem',
        overflowWrap: 'break-word',
        whiteSpace: 'normal',
    };
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };
    
    const isChevron = markerShape === 'chevron';
    const isVertical = orientation === 'vertical';
    
    const baseFillColor = component.primaryColor ? component.primaryColor : palette.primary + '10';

    const getMarkerClasses = (shape: string = 'circle') => {
        const base = "absolute";
        switch (shape) {
            case 'square': case 'diamond': case 'chevron': return base;
            case 'circle': default: return `${base} rounded-full`;
        }
    };
    const baseMarkerClasses = getMarkerClasses(markerShape);
    const finalMarkerClasses = `${baseMarkerClasses} ${isChevron ? 'chevron-marker' : 'border-2'}`;
    
    const getCombinedTransform = (baseTransform: string) => {
        let rotation = '';
        if (markerShape === 'diamond') rotation = ' rotate(45deg)';
        else if (isChevron && isVertical) rotation = ' rotate(90deg)';
        return `${baseTransform}${rotation}`;
    };

    const getMarkerStyle = (baseTransform: string, positionStyle: React.CSSProperties, item?: typeof items[0]): React.CSSProperties => {
        const itemColor = (item as any)?.color;
        
        const style: React.CSSProperties = {
            width: `${markerSize}px`, height: `${markerSize}px`,
            borderColor: isChevron ? 'transparent' : effectivePalette.primary,
            transform: getCombinedTransform(baseTransform), ...positionStyle,
        };
    
        if (item?.markerImage) {
            style.backgroundImage = `url(${item.markerImage})`;
            style.backgroundSize = 'cover'; style.backgroundPosition = 'center';
            style.backgroundColor = 'transparent';
        } else {
            // Priority: Item Color > Chevron logic > Palette logic
            if (itemColor) {
                style.backgroundColor = itemColor;
                if (!isChevron) style.borderColor = itemColor;
            } else {
                style.backgroundColor = isChevron ? effectivePalette.primary : effectivePalette.background;
            }
        }
    
        return style;
    };


    if (orientation === 'vertical' && layoutVariant === 'alternating') {
        return (
            <div className="w-full h-full p-4 relative">
                <div className="absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-0.5" style={{ backgroundColor: effectivePalette.secondary }} />
                <div className="relative h-full w-full">
                    {items.map((item, index) => {
                        const isRightSide = index % 2 !== 0;
                        const topPosition = `${(index + 0.5) / items.length * 100}%`;
                        const baseTransform = 'translateY(-50%)';
                        
                        const centerOffset = markerOffset + (markerSize / 2);
                        const markerPositionStyle: React.CSSProperties = {
                            top: '50%',
                            left: isRightSide ? `calc(-2.5rem - ${markerSize/2}px + ${centerOffset}px)` : 'auto',
                            right: !isRightSide ? `calc(-2.5rem - ${markerSize/2}px + ${centerOffset}px)` : 'auto',
                        };

                        const markerStyle = getMarkerStyle(baseTransform, markerPositionStyle, item);

                        return (
                            <div key={index} className="absolute w-[calc(50%-2.5rem)]" style={{ top: topPosition, transform: 'translateY(-50%)', left: isRightSide ? 'calc(50% + 2.5rem)' : undefined, right: isRightSide ? undefined : 'calc(50% + 2.5rem)', textAlign: isRightSide ? 'left' : 'right' }}>
                                <div className={finalMarkerClasses} style={markerStyle}>
                                    {item.markerImage && item.markerImageOverlayOpacity && item.markerImageOverlayOpacity > 0 && (
                                        <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.markerImageOverlayOpacity, borderRadius: 'inherit' }} />
                                    )}
                                </div>
                                <div className="relative">
                                    <HtmlNodeAccent index={index} profile={component.accentProfile} />
                                    <p className={isEditable ? 'direct-editable' : ''} style={dateStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].date`)}>{item.date}</p>
                                    <h4 className={isEditable ? 'direct-editable' : ''} style={titleStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].title`)}>{item.title}</h4>
                                    <p className={isEditable ? 'direct-editable' : ''} style={descStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].description`)}>{item.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    if (orientation === 'vertical' && layoutVariant === 'cards') {
        const baseTransform = 'translateY(-50%)';
        const centerOffset = markerOffset + (markerSize / 2);
        const markerPositionStyle: React.CSSProperties = { top: '50%', left: `${32 - (markerSize/2) + centerOffset}px` };
        
        return (
            <div className="w-full h-full p-4 relative flex flex-col">
                <div className="absolute top-4 bottom-4 left-8 w-0.5" style={{ backgroundColor: effectivePalette.secondary }} />
                <div className="relative h-full w-full flex flex-col justify-around gap-2">
                    {items.map((item, index) => {
                         const cardColor = (item as any).color || baseFillColor;
                         const cardTextColor = getTextColorForBackground(cardColor, effectivePalette);

                         return (
                             <div key={index} className="relative pl-16">
                                <div className={finalMarkerClasses} style={getMarkerStyle(baseTransform, markerPositionStyle, item)}>
                                    {item.markerImage && item.markerImageOverlayOpacity && item.markerImageOverlayOpacity > 0 && (
                                        <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.markerImageOverlayOpacity, borderRadius: 'inherit' }} />
                                    )}
                                </div>
                                 <div className="p-3 rounded-lg relative" style={{backgroundColor: cardColor}}>
                                    <HtmlNodeAccent index={index} profile={component.accentProfile} />
                                    <p className={isEditable ? 'direct-editable' : ''} style={{...dateStyle, color: cardTextColor}} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].date`)}>{item.date}</p>
                                    <h4 className={isEditable ? 'direct-editable' : ''} style={{...titleStyle, color: cardTextColor}} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].title`)}>{item.title}</h4>
                                    <p className={isEditable ? 'direct-editable' : ''} style={{...descStyle, color: cardTextColor}} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].description`)}>{item.description}</p>
                                </div>
                            </div>
                         )
                    })}
                </div>
            </div>
        )
    }

    if (orientation === 'vertical' && layoutVariant === 'metro') {
        return (
            <div className="w-full h-full p-8 relative flex flex-col">
                <div className="absolute top-8 bottom-8 left-16 w-1" style={{ backgroundColor: effectivePalette.primary }} />
                
                <div className="relative h-full w-full flex flex-col justify-around">
                    {items.map((item, index) => (
                        <div key={index} className="relative flex items-center">
                            <div 
                                className="absolute left-16 -translate-x-1/2 w-16 h-16 rounded-full flex items-center justify-center border-4" 
                                style={{ 
                                    backgroundColor: (item as any).color || (item.markerImage ? 'transparent' : effectivePalette.background), 
                                    borderColor: effectivePalette.primary,
                                    backgroundImage: item.markerImage ? `url(${item.markerImage})` : undefined,
                                    backgroundSize: 'cover', backgroundPosition: 'center',
                                }}
                            >
                                {item.markerImage && item.markerImageOverlayOpacity && item.markerImageOverlayOpacity > 0 && (
                                    <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.markerImageOverlayOpacity, borderRadius: 'inherit' }} />
                                )}
                                {!item.markerImage && <span className={`font-bold text-center ${isEditable ? 'direct-editable' : ''}`} style={{ color: (item as any).color ? getTextColorForBackground((item as any).color, effectivePalette) : (component.textColor || effectivePalette.primary), fontSize: fontSize * 0.9 }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].date`)}>{item.date}</span>}
                            </div>
                            
                            <div className="absolute left-[calc(4rem+2rem)] w-8 h-0.5" style={{ backgroundColor: effectivePalette.secondary }}/>

                            <div className="pl-[calc(4rem+2rem+2rem)] relative">
                                <HtmlNodeAccent index={index} profile={component.accentProfile} />
                                <h4 className={isEditable ? 'direct-editable' : ''} style={titleStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].title`)}>{item.title}</h4>
                                <p className={isEditable ? 'direct-editable' : ''} style={descStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].description`)}>{item.description}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    if (orientation === 'horizontal' && layoutVariant === 'detailed') {
        return (
            <div className="w-full h-full p-4 relative">
                <div className="absolute left-4 right-4 top-1/2 -translate-y-1/2 h-0.5" style={{ backgroundColor: effectivePalette.secondary }} />
                <div className="relative h-full w-full">
                    {items.map((item, index) => {
                        const isUp = index % 2 === 0;
                        const leftPosition = `${(index + 0.5) / items.length * 100}%`;
                        const centerOffsetY = markerOffset + (markerSize/2);
                        const yOffset = isUp ? -centerOffsetY : centerOffsetY;

                        const baseTransform = `translate(-50%, calc(-50% + ${yOffset}px))`;
                        const markerStyle = getMarkerStyle(baseTransform, { top: 0 }, item);
                        return (
                            <div key={index} className="absolute" style={{ top: '50%', left: leftPosition }}>
                                <div className={finalMarkerClasses} style={markerStyle}>
                                    {item.markerImage && item.markerImageOverlayOpacity && item.markerImageOverlayOpacity > 0 && (
                                        <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.markerImageOverlayOpacity, borderRadius: 'inherit' }} />
                                    )}
                                </div>
                                <div className="absolute text-center" style={{ width: `200px`, transform: `translateX(-50%)`, bottom: isUp ? '1rem' : 'auto', top: isUp ? 'auto' : '1rem' }}>
                                    <HtmlNodeAccent index={index} profile={component.accentProfile} />
                                    <p className={isEditable ? 'direct-editable' : ''} style={dateStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].date`)}>{item.date}</p>
                                    <h4 className={isEditable ? 'direct-editable' : ''} style={titleStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].title`)}>{item.title}</h4>
                                    <p className={isEditable ? 'direct-editable' : ''} style={descStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].description`)}>{item.description}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }
    
    const baseTransform = 'translateX(-50%)';
    const centerOffset = markerOffset + (markerSize/2);

    const markerPositionStyle: React.CSSProperties = isVertical
      ? { top: '50%', left: `${32 - (markerSize/2) + centerOffset}px` }
      : { left: '50%', top: `${32 - (markerSize/2) + centerOffset}px` };

    return (
        <div className={`w-full h-full p-4 relative flex ${isVertical ? 'flex-col' : 'flex-row'}`}>
            <div className={`absolute ${isVertical ? 'top-4 bottom-4 left-8 w-0.5' : 'left-4 right-4 top-8 h-0.5'}`} style={{ backgroundColor: effectivePalette.secondary }} />
            <div className={`relative h-full w-full flex ${isVertical ? 'flex-col justify-around' : 'flex-row justify-around'}`}>
                {items.map((item, index) => (
                    <div key={index} className={`relative ${isVertical ? 'pl-16' : 'pt-16'}`}>
                        <div className={finalMarkerClasses} style={getMarkerStyle(baseTransform, markerPositionStyle, item)}>
                            {item.markerImage && item.markerImageOverlayOpacity && item.markerImageOverlayOpacity > 0 && (
                                <div className="absolute inset-0" style={{ backgroundColor: 'black', opacity: item.markerImageOverlayOpacity, borderRadius: 'inherit' }} />
                            )}
                        </div>
                        <div className={`relative ${isVertical ? '' : 'text-center'}`}>
                            <HtmlNodeAccent index={index} profile={component.accentProfile} />
                            <p className={isEditable ? 'direct-editable' : ''} style={dateStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].date`)}>{item.date}</p>
                            <h4 className={isEditable ? 'direct-editable' : ''} style={titleStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].title`)}>{item.title}</h4>
                            <p className={isEditable ? 'direct-editable' : ''} style={descStyle} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={(e) => handleBlur(e, `${path}.content.timeline[${index}].description`)}>{item.description}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const renderMatrix = (props: Props, effectivePalette: Palette) => {
    const { component, palette, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 16 } = component;
    const matrix = content.matrix;
    if (!matrix || matrix.rowHeaders.length === 0 || matrix.columnHeaders.length === 0) return null;

    const fillColor = component.primaryColor ? component.primaryColor : palette.primary + '10';
    const textColor = component.textColor || getTextColorForBackground(fillColor, effectivePalette);

    const gridTemplateColumns = `minmax(0, 1fr) repeat(${matrix.columnHeaders.length}, minmax(0, 2fr))`;
    const gridTemplateRows = `auto repeat(${matrix.rowHeaders.length}, minmax(0, 1fr))`;
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };
    
    let cellIndexCounter = 0;

    return (
        <div 
            className="w-full h-full p-4 grid gap-1"
            style={{
                gridTemplateColumns,
                gridTemplateRows,
                color: component.textColor || effectivePalette.text,
                fontSize: `${fontSize}px`
            }}
        >
            <div></div>
            {matrix.columnHeaders.map((header, index) => (
                <div key={`col-header-${index}`} className={`font-bold text-center flex items-center justify-center p-2 ${isEditable ? 'direct-editable' : ''}`} style={{ color: component.textColor || effectivePalette.primary }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.matrix.columnHeaders[${index}]`)}>
                    {header}
                </div>
            ))}
            {matrix.rowHeaders.map((rowHeader, rowIndex) => (
                <React.Fragment key={`row-${rowIndex}`}>
                    <div className={`font-bold flex items-center justify-center p-2 ${isEditable ? 'direct-editable' : ''}`} style={{ color: component.textColor || effectivePalette.primary }} contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.matrix.rowHeaders[${rowIndex}]`)}>
                        {rowHeader}
                    </div>
                    {matrix.cells[rowIndex].map((cell, colIndex) => {
                         const currentCellIndex = cellIndexCounter++;
                         return (
                            <div 
                                key={`cell-${rowIndex}-${colIndex}`}
                                className={`flex items-center justify-center text-center p-2 rounded relative ${isEditable ? 'direct-editable' : ''}`}
                                style={{ backgroundColor: fillColor, color: textColor }}
                                contentEditable={isEditable} suppressContentEditableWarning={true} onBlur={e => handleBlur(e, `${path}.content.matrix.cells[${rowIndex}][${colIndex}]`)}
                            >
                                <HtmlNodeAccent index={currentCellIndex} profile={component.accentProfile} />
                                {cell}
                            </div>
                         );
                    })}
                </React.Fragment>
            ))}
        </div>
    );
};

const renderPyramid = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 14 } = component;
    const levels = content.pyramid;
    if (!levels || levels.length === 0) return null;

    const levelCount = levels.length;
    const colors = [effectivePalette.primary, effectivePalette.secondary, '#34D399', '#F59E0B', '#EC4899'];
    
    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4">
            {levels.map((level, index) => {
                const widthPercent = 20 + ((index + 1) / levelCount) * 80;
                const bgColor = colors[index % colors.length];
                const textColor = getTextColorForBackground(bgColor, effectivePalette);
                
                return (
                    <div 
                        key={index} 
                        className="flex items-center justify-center text-center p-2 mb-1 relative"
                        style={{ 
                            width: `${widthPercent}%`, 
                            flex: 1,
                            backgroundColor: bgColor,
                            color: textColor,
                            clipPath: index === 0 ? 'polygon(50% 0%, 0% 100%, 100% 100%)' : 'polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%)' 
                            // Simplified trapezoid logic for CSS, ideal is SVG but this works for a quick renderer
                        }}
                    >
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        <div>
                             <p 
                                className={`font-bold ${isEditable ? 'direct-editable' : ''}`}
                                style={{ fontSize: `${fontSize}px` }}
                                contentEditable={isEditable}
                                suppressContentEditableWarning={true}
                                onBlur={(e) => handleBlur(e, `${path}.content.pyramid[${index}].level`)}
                            >{level.level}</p>
                            <p 
                                className={isEditable ? 'direct-editable' : ''}
                                style={{ fontSize: `${fontSize * 0.8}px`, opacity: 0.9 }}
                                contentEditable={isEditable}
                                suppressContentEditableWarning={true}
                                onBlur={(e) => handleBlur(e, `${path}.content.pyramid[${index}].description`)}
                            >{level.description}</p>
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const renderCaseStudy = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 14 } = component;
    const data = content.caseStudy;
    if (!data) return null;

    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    const sections = [
        { title: 'Problem', key: 'problem', bg: effectivePalette.primary + '20' },
        { title: 'Solution', key: 'solution', bg: effectivePalette.secondary + '20' },
        { title: 'Results', key: 'results', bg: '#22C55E20' },
    ];

    return (
        <div className="w-full h-full flex flex-col p-4 gap-4">
            <div className="text-center mb-2">
                 <h3 
                    className={`font-bold text-2xl ${isEditable ? 'direct-editable' : ''}`}
                    style={{ color: effectivePalette.primary }}
                    contentEditable={isEditable}
                    suppressContentEditableWarning={true}
                    onBlur={(e) => handleBlur(e, `${path}.content.caseStudy.title`)}
                >{data.title}</h3>
            </div>
            <div className="flex-1 grid grid-cols-3 gap-4">
                {sections.map((sec, index) => (
                    <div key={sec.key} className="p-4 rounded-lg flex flex-col relative" style={{ backgroundColor: sec.bg }}>
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        <h4 className="font-bold mb-2 uppercase text-xs tracking-wider" style={{ color: effectivePalette.text, opacity: 0.7 }}>{sec.title}</h4>
                         <div 
                            className={`flex-1 ${isEditable ? 'direct-editable' : ''}`}
                            style={{ fontSize: `${fontSize}px`, color: effectivePalette.text }}
                            contentEditable={isEditable}
                            suppressContentEditableWarning={true}
                            onBlur={(e) => handleBlur(e, `${path}.content.caseStudy.${sec.key}`)}
                        >
                            {data[sec.key as keyof typeof data]}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

const renderValueProposition = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 14 } = component;
    const data = content.valueProposition;
    if (!data) return null;

    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
             <h2 
                className={`font-extrabold mb-2 ${isEditable ? 'direct-editable' : ''}`}
                style={{ fontSize: `${fontSize * 2}px`, color: effectivePalette.primary }}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={(e) => handleBlur(e, `${path}.content.valueProposition.header`)}
            >{data.header}</h2>
             <p 
                className={`mb-8 max-w-2xl ${isEditable ? 'direct-editable' : ''}`}
                style={{ fontSize: `${fontSize * 1.2}px`, color: effectivePalette.text, opacity: 0.9 }}
                contentEditable={isEditable}
                suppressContentEditableWarning={true}
                onBlur={(e) => handleBlur(e, `${path}.content.valueProposition.subheader`)}
            >{data.subheader}</p>
            
            <div className="grid grid-cols-3 gap-8 w-full">
                {data.bulletPoints.map((point, index) => (
                    <div key={index} className="flex flex-col items-center relative">
                        <HtmlNodeAccent index={index} profile={component.accentProfile} />
                        <div className="w-12 h-12 rounded-full bg-violet-100 dark:bg-violet-900/50 flex items-center justify-center mb-3">
                            <Icon name={point.icon as any || 'check'} className="w-6 h-6 text-violet-600 dark:text-violet-300" />
                        </div>
                        <p 
                            className={isEditable ? 'direct-editable' : ''}
                            style={{ fontSize: `${fontSize}px`, color: effectivePalette.text }}
                            contentEditable={isEditable}
                            suppressContentEditableWarning={true}
                            onBlur={(e) => handleBlur(e, `${path}.content.valueProposition.bulletPoints[${index}].text`)}
                        >
                            {point.text}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    );
};

const renderProductRoadmap = (props: Props, effectivePalette: Palette) => {
    const { component, path, isEditable, onDirectUpdate } = props;
    const { content, fontSize = 12 } = component;
    const roadmap = content.productRoadmap;
    if (!roadmap || !roadmap.quarters) return null;

    const handleBlur = (e: React.FocusEvent<HTMLElement>, fieldPath: string) => {
        if (!isEditable || !onDirectUpdate) return;
        onDirectUpdate(fieldPath, e.currentTarget.innerText);
    };

    return (
        <div className="w-full h-full p-4 overflow-x-auto">
            <div className="flex gap-4 min-w-full h-full">
                {roadmap.quarters.map((quarter, qIdx) => (
                    <div key={qIdx} className="flex-1 min-w-[200px] flex flex-col bg-gray-100 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 relative">
                         <HtmlNodeAccent index={qIdx} profile={component.accentProfile} />
                         <div className="p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-200 dark:bg-gray-700/50 rounded-t-lg">
                            <h4 
                                className={`font-bold text-center ${isEditable ? 'direct-editable' : ''}`}
                                style={{ color: effectivePalette.text, fontSize: `${fontSize * 1.2}px` }}
                                contentEditable={isEditable}
                                suppressContentEditableWarning={true}
                                onBlur={(e) => handleBlur(e, `${path}.content.productRoadmap.quarters[${qIdx}].name`)}
                            >
                                {quarter.name}
                            </h4>
                        </div>
                        <div className="p-3 space-y-4 flex-1 overflow-y-auto">
                            {quarter.themes.map((theme, tIdx) => (
                                <div key={tIdx}>
                                    <h5 
                                        className={`font-semibold text-xs uppercase tracking-wider mb-2 ${isEditable ? 'direct-editable' : ''}`}
                                        style={{ color: effectivePalette.secondary }}
                                        contentEditable={isEditable}
                                        suppressContentEditableWarning={true}
                                        onBlur={(e) => handleBlur(e, `${path}.content.productRoadmap.quarters[${qIdx}].themes[${tIdx}].name`)}
                                    >
                                        {theme.name}
                                    </h5>
                                    <div className="space-y-2">
                                        {theme.features.map((feature, fIdx) => (
                                            <div key={fIdx} className={`p-2 rounded border-l-4 text-sm shadow-sm ${feature.status === 'launched' ? 'border-green-500 bg-green-50 dark:bg-green-900/20' : feature.status === 'in-progress' ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20' : 'border-gray-400 bg-white dark:bg-gray-700'}`}>
                                                 <p 
                                                    className={isEditable ? 'direct-editable' : ''}
                                                    style={{ color: effectivePalette.text }}
                                                    contentEditable={isEditable}
                                                    suppressContentEditableWarning={true}
                                                    onBlur={(e) => handleBlur(e, `${path}.content.productRoadmap.quarters[${qIdx}].themes[${tIdx}].features[${fIdx}].name`)}
                                                >
                                                    {feature.name}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};


const FallbackRenderer: React.FC<Props> = ({ component }) => {
    return (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-gray-100 dark:bg-gray-800/50 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
            <p className="font-semibold text-gray-800 dark:text-gray-200">Diagram Preview</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">Type: {component.archetype}</p>
        </div>
    );
};

export const DiagramRenderer: React.FC<Props> = (props) => {
    const { component, palette } = props;

    const effectivePalette = {
        ...palette,
        primary: component.primaryColor || palette.primary,
        secondary: component.secondaryColor || palette.secondary,
        text: palette.text
    };

    switch (component.archetype) {
        case SlideArchetype.QUOTE: return renderQuote(props, effectivePalette);
        case SlideArchetype.BULLETED_LIST: case SlideArchetype.BULLETED_LIST_WITHOUT_HEADER: return renderBulletedList(props, effectivePalette);
        case SlideArchetype.ORGANIZATION_CHART: return renderOrgChart(props, effectivePalette);
        case SlideArchetype.FLOW_CHART: return renderFlowChart(props, effectivePalette);
        case SlideArchetype.VENN: return renderVenn(props, effectivePalette);
        case SlideArchetype.SEQUENTIAL_FLOW: return renderSequentialFlow(props, effectivePalette);
        case SlideArchetype.GROUPING: return renderGrouping(props, effectivePalette);
        case SlideArchetype.SWOT: return renderSwot(props, effectivePalette);
        case SlideArchetype.MATRIX: return renderMatrix(props, effectivePalette);
        case SlideArchetype.COMPARISON: return renderComparison(props, effectivePalette);
        case SlideArchetype.TIMELINE: return renderTimeline(props, effectivePalette);
        case SlideArchetype.PYRAMID: return renderPyramid(props, effectivePalette);
        case SlideArchetype.CASE_STUDY: return renderCaseStudy(props, effectivePalette);
        case SlideArchetype.VALUE_PROPOSITION: return renderValueProposition(props, effectivePalette);
        case SlideArchetype.PRODUCT_ROADMAP: return renderProductRoadmap(props, effectivePalette);
        default: return <FallbackRenderer {...props} />;
    }
};
