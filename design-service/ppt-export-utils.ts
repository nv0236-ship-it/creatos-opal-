
import type { SlideComponent, DiagramComponent, TableComponent, GraphComponent, TextBoxComponent, ShapeComponent, QuadrantSection, Palette, IconName } from './types';
import { SlideArchetype } from './types';
import { calculateQuoteLayout } from './diagram-layouts';

// This map contains the raw SVG string for icons used in diagrams.
// It's a pragmatic solution to avoid a large refactor of the Icon component system.
// NOTE: If the icons in `components/icons.tsx` are updated, this map MUST be updated as well.
const ICON_SVG_STRINGS: Partial<Record<IconName, string>> = {
    'sparkles': `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.898 20.562L16.25 22.5l-.648-1.938a3.375 3.375 0 00-2.684-2.684L11.25 18l1.938-.648a3.375 3.375 0 002.684-2.684L16.25 13.5l.648 1.938a3.375 3.375 0 002.684 2.684L21.75 18l-1.938.648a3.375 3.375 0 00-2.684 2.684z" /></svg>`,
    'check-circle': `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`,
    'lightbulb': `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-11.628a6.01 6.01 0 00-1.5 11.628zM12 18a2.25 2.25 0 00-2.25 2.25H12v-2.25zM12 18a2.25 2.25 0 012.25 2.25H12v-2.25zM12 6.75A2.25 2.25 0 009.75 9H12v-2.25zM12 6.75A2.25 2.25 0 0114.25 9H12v-2.25z" /></svg>`,
    'arrow-right': `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" /></svg>`,
    'user': `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" /></svg>`,
};

export const deconstructDiagram = (component: DiagramComponent | TableComponent | GraphComponent, palette: Palette): SlideComponent[] => {
    const newComponents: SlideComponent[] = [];
    const { id, position, size } = component;
    
    const effectivePalette = {
        ...palette,
        primary: component.type === 'diagram' ? (component as DiagramComponent).primaryColor || palette.primary : palette.primary,
        secondary: component.type === 'diagram' ? (component as DiagramComponent).secondaryColor || palette.secondary : palette.secondary,
        text: palette.text,
    };
    
    const createTextbox = (subId: string, pos: {x:number, y:number}, sz: {width:number, height:number}, textContent: Partial<TextBoxComponent>): TextBoxComponent => ({
        id: `decon-text-${id}-${subId}`,
        type: 'textbox', position: pos, size: sz, header: textContent.header, paragraph: textContent.paragraph,
        bulletPoints: textContent.bulletPoints, textAlign: textContent.textAlign || 'center',
        fontSize: textContent.fontSize || 14, color: textContent.color || effectivePalette.text
    });

    const createShape = (subId: string, pos: {x:number, y:number}, sz: {width:number, height:number}, color?: string, primitiveShape: ShapeComponent['primitiveShape'] = 'rectangle'): ShapeComponent => ({
        id: `decon-shape-${id}-${subId}`, type: 'shape', shapeType: 'primitive', primitiveShape,
        position: pos, size: sz, color: color || effectivePalette.primary + '20', borderRadius: '12px'
    });
    
    if (component.type === 'table') {
        const { rows } = component;
        if (rows.length === 0) return [];
        const rowCount = rows.length;
        const colCount = rows[0]?.cells.length || 1;
        const cellHeight = size.height / rowCount;
        const cellWidth = size.width / colCount;

        rows.forEach((row, ri) => {
            row.cells.forEach((cell, ci) => {
                const shapePos = { x: position.x + ci * cellWidth, y: position.y + ri * cellHeight };
                const shapeSize = { width: cellWidth, height: cellHeight };

                const paddingX = shapeSize.width * 0.05; // 5% horizontal padding
                const paddingY = shapeSize.height * 0.05; // 5% vertical padding
                const textPos = { x: shapePos.x + paddingX, y: shapePos.y + paddingY };
                const textSize = { width: shapeSize.width - (2 * paddingX), height: shapeSize.height - (2 * paddingY) };

                newComponents.push(createShape(`cell-bg-${ri}-${ci}`, shapePos, shapeSize));
                newComponents.push(createTextbox(`cell-text-${ri}-${ci}`, textPos, textSize, { paragraph: cell.text, textAlign: 'left' }));
            });
        });
        return newComponents;
    }

    if (component.type === 'graph') {
        if (component.graphType === 'funnel') {
            const { data } = component;
            const values = data.datasets[0].values as number[];
            const labels = data.labels || [];
            if (values.length === 0) return [];
            const stageCount = values.length;
            const stageHeight = size.height / stageCount;
            
            values.forEach((value, index) => {
                const shapePos = { x: position.x, y: position.y + index * stageHeight };
                const shapeSize = { width: size.width, height: stageHeight };

                const paddingY = shapeSize.height * 0.1; // 10% vertical padding for centering
                const textPos = { x: shapePos.x, y: shapePos.y + paddingY };
                const textSize = { width: shapeSize.width, height: shapeSize.height - (2 * paddingY) };

                newComponents.push(createShape(`stage-bg-${index}`, shapePos, shapeSize, undefined, 'trapezium'));
                newComponents.push(createTextbox(`stage-text-${index}`, textPos, textSize, { paragraph: `${labels[index]}: ${value}` }));
            });
            return newComponents;
        }

        if (component.graphType === 'bar') {
            const { data, orientation = 'vertical' } = component as GraphComponent;
            const labels = data.labels || [];
            const dataset = data.datasets?.[0];
            if (labels.length === 0 || !dataset) return [];
        
            const values = dataset.values as number[];
            const maxValue = Math.max(...values, 0);
        
            if (orientation === 'vertical') {
                const groupWidth = size.width / labels.length;
                const barWidth = groupWidth * 0.6;
        
                labels.forEach((label, i) => {
                    const groupX = position.x + i * groupWidth;
                    const value = values[i];
                    const barHeight = maxValue > 0 ? (value / maxValue) * size.height : 0;
                    const barX = groupX + (groupWidth - barWidth) / 2;
                    const barY = position.y + size.height - barHeight;
        
                    newComponents.push(createShape(`bar-${i}`, { x: barX, y: barY }, { width: barWidth, height: barHeight }, dataset.color || effectivePalette.primary));
                    newComponents.push(createTextbox(`label-${i}`, { x: groupX, y: position.y + size.height }, { width: groupWidth, height: 5 }, { paragraph: label, fontSize: 10, textAlign: 'center' }));
                    newComponents.push(createTextbox(`value-${i}`, { x: barX, y: barY - 4 }, { width: barWidth, height: 3 }, { paragraph: String(value), fontSize: 8, textAlign: 'center' }));
                });
                return newComponents;
            } else { // horizontal
                const groupHeight = size.height / labels.length;
                const barHeight = groupHeight * 0.6;
        
                labels.forEach((label, i) => {
                    const groupY = position.y + i * groupHeight;
                    const value = values[i];
                    const barWidth = maxValue > 0 ? (value / maxValue) * size.width : 0;
                    const barY = groupY + (groupHeight - barHeight) / 2;
                    const barX = position.x;
        
                    newComponents.push(createShape(`bar-${i}`, { x: barX, y: barY }, { width: barWidth, height: barHeight }, dataset.color || effectivePalette.primary));
                    newComponents.push(createTextbox(`label-${i}`, { x: position.x - 22, y: groupY }, { width: 20, height: groupHeight }, { paragraph: label, fontSize: 10, textAlign: 'right' }));
                    newComponents.push(createTextbox(`value-${i}`, { x: barX + barWidth + 2, y: barY }, { width: 10, height: barHeight }, { paragraph: String(value), fontSize: 8, textAlign: 'left' }));
                });
                return newComponents;
            }
        }

        if (component.graphType === 'line') {
            const { data } = component as GraphComponent;
            const labels = data.labels || [];
            const dataset = data.datasets?.[0];
            if (labels.length === 0 || !dataset) return [];

            const values = dataset.values as number[];
            const maxValue = Math.max(...values, 0);
            const groupWidth = values.length > 1 ? size.width / (labels.length - 1) : size.width;

            labels.forEach((label, i) => {
                const value = values[i];
                const pointY = maxValue > 0 ? position.y + size.height - ((value / maxValue) * size.height) : position.y + size.height;
                const pointX = position.x + (values.length > 1 ? i * groupWidth : groupWidth / 2);
                
                // Add data point shape
                newComponents.push(createShape(`point-${i}`, { x: pointX - 0.5, y: pointY - 0.5 }, { width: 1, height: 1 }, dataset.color || effectivePalette.primary, 'oval'));
                
                // Add label
                const labelX = values.length > 1 ? pointX - (groupWidth / 2) : position.x;
                const labelWidth = values.length > 1 ? groupWidth : size.width;
                newComponents.push(createTextbox(`label-${i}`, { x: labelX, y: position.y + size.height }, { width: labelWidth, height: 5 }, { paragraph: label, fontSize: 10, textAlign: 'center' }));
            });
            return newComponents;
        }
    }

    if (component.type === 'diagram') {
        const { content, archetype, fontSize } = component;
        const baseFontSize = fontSize || 14;

        switch (archetype) {
            case SlideArchetype.QUOTE: {
                // The deconstruction logic is now handled by the headless layout function.
                return calculateQuoteLayout(component, palette);
            }

            case SlideArchetype.BULLETED_LIST:
            case SlideArchetype.BULLETED_LIST_WITHOUT_HEADER: {
                if (!content.bulletedList) break;
                newComponents.push(createTextbox(
                    'list', 
                    position, 
                    size, 
                    { 
                        header: content.bulletedList.header, 
                        bulletPoints: content.bulletedList.items,
                        textAlign: 'left',
                        fontSize: baseFontSize
                    }
                ));
                break;
            }

            case SlideArchetype.SEQUENTIAL_FLOW:
            case SlideArchetype.GROUPING: {
                const items = content.sequentialFlow || content.grouping;
                if (!items || items.length === 0) break;
                const itemCount = items.length;
                const gap = 5;
                const totalGap = gap * (itemCount - 1);
                const itemWidthPercent = (100 - totalGap) / itemCount;
            
                items.forEach((item, index) => {
                    const itemX = index * (itemWidthPercent + gap);
                    const shapePos = { x: position.x + (size.width * itemX / 100), y: position.y };
                    const shapeSize = { width: size.width * itemWidthPercent / 100, height: size.height };
            
                    // 1. Create background shape
                    newComponents.push(createShape(`${index}-bg`, shapePos, shapeSize));
            
                    const hasIcon = !!item.icon;
                    const paddingX = shapeSize.width * 0.05;
                    const paddingY = shapeSize.height * 0.05;
            
                    if (hasIcon) {
                        // Inner content area
                        const innerY = shapePos.y + paddingY;
                        const innerHeight = shapeSize.height - (2 * paddingY);
            
                        // Icon area (top 40% of inner space)
                        const iconAreaHeight = innerHeight * 0.4;
                        const iconSize = Math.min(shapeSize.width * 0.5 - (2 * paddingX), iconAreaHeight * 0.8);
            
                        const iconPos = {
                            x: shapePos.x + (shapeSize.width - iconSize) / 2,
                            y: innerY
                        };
                        
                        const iconName = item.icon as IconName;
                        const iconSvg = ICON_SVG_STRINGS[iconName];

                        if (iconSvg) {
                            const iconShape: ShapeComponent = {
                                id: `decon-icon-${id}-${index}`,
                                type: 'shape',
                                shapeType: 'customSvg',
                                svgData: iconSvg,
                                preserveFills: false, // This will make the SVG use `currentColor`
                                position: iconPos,
                                size: { width: iconSize, height: iconSize },
                                color: effectivePalette.primary, // This will become the `currentColor`
                            };
                            newComponents.push(iconShape);
                        } else {
                            // Fallback to oval if icon SVG is not defined
                            newComponents.push(createShape(
                                `${index}-icon-fallback`,
                                iconPos,
                                { width: iconSize, height: iconSize },
                                effectivePalette.primary,
                                'oval'
                            ));
                        }
            
                        // Text area (bottom 60% of inner space)
                        const textY = innerY + iconAreaHeight;
                        const textHeight = innerHeight - iconAreaHeight;
            
                        newComponents.push(createTextbox(
                            String(index),
                            { x: shapePos.x + paddingX, y: textY },
                            { width: shapeSize.width - (2 * paddingX), height: textHeight },
                            {
                                header: (item as any).header || (item as any).title,
                                paragraph: item.description,
                                fontSize: baseFontSize,
                                textAlign: 'center'
                            }
                        ));
                    } else {
                        // No icon, text takes whole inner space
                        const textPos = { x: shapePos.x + paddingX, y: shapePos.y + paddingY };
                        const textSize = { width: shapeSize.width - (2 * paddingX), height: shapeSize.height - (2 * paddingY) };
                        newComponents.push(createTextbox(
                            String(index),
                            textPos,
                            textSize,
                            {
                                header: (item as any).header || (item as any).title,
                                paragraph: item.description,
                                fontSize: baseFontSize,
                                textAlign: 'center'
                            }
                        ));
                    }
                });
                break;
            }

            case SlideArchetype.SWOT: {
                if (!content.swot) break;
                const sections = [
                    { data: content.swot.strengths, defaultTitle: 'Strengths' },
                    { data: content.swot.weaknesses, defaultTitle: 'Weaknesses' },
                    { data: content.swot.opportunities, defaultTitle: 'Opportunities' },
                    { data: content.swot.threats, defaultTitle: 'Threats' }
                ];
                const cellWidth = size.width / 2;
                const cellHeight = size.height / 2;
                sections.forEach((section, index) => {
                    const pos = { x: position.x + (index % 2) * cellWidth, y: position.y + Math.floor(index / 2) * cellHeight };
                    const sz = { width: cellWidth, height: cellHeight };
                    const textPos = { x: pos.x + 2, y: pos.y + 2 };
                    const textSz = { width: sz.width - 4, height: sz.height - 4 };

                    const title = Array.isArray(section.data) ? section.defaultTitle : section.data.title;
                    const bulletPoints = Array.isArray(section.data) ? section.data : section.data.items;

                    newComponents.push(createShape(String(index), pos, sz));
                    newComponents.push(createTextbox(String(index), textPos, textSz, { header: title, bulletPoints, textAlign: 'left', fontSize: baseFontSize * 0.9 }));
                });
                break;
            }
            
            case SlideArchetype.COMPARISON: {
                if (!content.comparison) break;
                const columns = [content.comparison.columnA, content.comparison.columnB, content.comparison.columnC, content.comparison.columnD].filter(Boolean);
                if (columns.length === 0) break;
                const colCount = columns.length;
                const gap = 2;
                const totalGap = gap * (colCount - 1);
                const colWidth = (size.width - totalGap) / colCount;

                columns.forEach((col, index) => {
                    const colX = position.x + index * (colWidth + gap);
                    
                    const titleHeight = size.height * 0.25;
                    const lineHeight = 0.2;
                    const listTopMargin = size.height * 0.05;
                    const listY = position.y + titleHeight + lineHeight + listTopMargin;
                    const listHeight = size.height - (titleHeight + lineHeight + listTopMargin);

                    newComponents.push(createTextbox(
                        `${index}-title`,
                        { x: colX, y: position.y },
                        { width: colWidth, height: titleHeight },
                        { header: col!.title, fontSize: (baseFontSize || 14) * 1.2, textAlign: 'left', color: effectivePalette.primary }
                    ));

                    newComponents.push(createShape(
                        `${index}-line`,
                        { x: colX, y: position.y + titleHeight },
                        { width: colWidth, height: lineHeight },
                        effectivePalette.primary
                    ));
                    
                    newComponents.push(createTextbox(
                        `${index}-bullets`,
                        { x: colX, y: listY },
                        { width: colWidth, height: listHeight },
                        { bulletPoints: col!.items.map(i => i.text), fontSize: baseFontSize || 14, textAlign: 'left' }
                    ));
                });
                break;
            }
            
            case SlideArchetype.TIMELINE: {
                if (!content.timeline || content.timeline.length === 0) break;
                const itemCount = content.timeline.length;
                const itemHeight = size.height / itemCount;
                content.timeline.forEach((item, index) => {
                    const pos = { x: position.x, y: position.y + index * itemHeight };
                    const sz = { width: size.width, height: itemHeight };
                    newComponents.push(createTextbox(String(index), pos, sz, { header: item.date, paragraph: item.title, textAlign: 'left', fontSize: baseFontSize }));
                });
                break;
            }
            
            case SlideArchetype.FLOW_CHART: {
                if (!content.flowChart) break;
                const { nodes, edges } = content.flowChart;
                if (!nodes || nodes.length === 0) break;

                const nodeMap = new Map(nodes.map((node: any) => [node.id, node]));

                // Deconstruct Nodes
                nodes.forEach((node: any) => {
                    const nodeAbsPos = {
                        x: position.x + (node.position.left / 100) * size.width,
                        y: position.y + (node.position.top / 100) * size.height
                    };
                    const nodeAbsSize = {
                        width: (node.size.width / 100) * size.width,
                        height: (node.size.height / 100) * size.height
                    };
                    
                    newComponents.push(createShape(node.id, nodeAbsPos, nodeAbsSize, effectivePalette.primary + '30'));
                    
                    const paddingX = nodeAbsSize.width * 0.05;
                    const paddingY = nodeAbsSize.height * 0.05;
                    const textPos = { x: nodeAbsPos.x + paddingX, y: nodeAbsPos.y + paddingY };
                    const textSize = { width: nodeAbsSize.width - (2 * paddingX), height: nodeAbsSize.height - (2 * paddingY) };
                    
                    newComponents.push(createTextbox(node.id, textPos, textSize, { paragraph: node.label, fontSize: baseFontSize * 0.8, textAlign: 'center' }));
                });

                // Deconstruct Edges
                edges.forEach((edge: any, index: number) => {
                    const fromNode = nodeMap.get(edge.from) as { position: { top: number, left: number }, size: { width: number, height: number } } | undefined;
                    const toNode = nodeMap.get(edge.to) as { position: { top: number, left: number }, size: { width: number, height: number } } | undefined;

                    if (!fromNode || !toNode) return;

                    const fromCenter = {
                        x: position.x + ((fromNode.position.left + fromNode.size.width / 2) / 100) * size.width,
                        y: position.y + ((fromNode.position.top + fromNode.size.height / 2) / 100) * size.height
                    };
                    const toCenter = {
                        x: position.x + ((toNode.position.left + toNode.size.width / 2) / 100) * size.width,
                        y: position.y + ((toNode.position.top + toNode.size.height / 2) / 100) * size.height
                    };

                    const dx = toCenter.x - fromCenter.x;
                    const dy = toCenter.y - fromCenter.y;
                    const length = Math.sqrt(dx * dx + dy * dy);
                    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
                    const lineWidth = 0.2;

                    const midPoint = {
                        x: (fromCenter.x + toCenter.x) / 2,
                        y: (fromCenter.y + toCenter.y) / 2
                    };

                    const lineShape: ShapeComponent = {
                        id: `decon-edge-${id}-${index}`,
                        type: 'shape',
                        shapeType: 'primitive',
                        primitiveShape: 'rectangle',
                        position: {
                            x: midPoint.x - length / 2,
                            y: midPoint.y - lineWidth / 2,
                        },
                        size: { width: length, height: lineWidth },
                        color: effectivePalette.secondary,
                        transform: { rotation: angle },
                    };
                    newComponents.push(lineShape);
                    
                    if (edge.label) {
                        const labelSize = { width: 10, height: 4 };
                        newComponents.push(createTextbox(
                            `edge-label-${index}`,
                            { x: midPoint.x - labelSize.width / 2, y: midPoint.y - labelSize.height / 2 },
                            labelSize,
                            { paragraph: edge.label, fontSize: baseFontSize * 0.7, textAlign: 'center' }
                        ));
                    }
                });

                break;
            }

            default: {
                const fallbackShape: ShapeComponent = {
                    id: `decon-fallback-shape-${id}`,
                    type: 'shape', shapeType: 'primitive', primitiveShape: 'rectangle', position, size,
                    color: 'rgba(255, 255, 255, 0.03)',
                    border: { width: 1, style: 'dashed', color: '#4B5563' }
                };
                newComponents.push(fallbackShape);
                
                const fallbackText: TextBoxComponent = {
                    id: `decon-fallback-text-${id}`,
                    type: 'textbox',
                    position: { x: position.x + 2, y: position.y + 2 },
                    size: { width: size.width - 4, height: size.height - 4 },
                    header: component.title || 'Deconstructed Diagram',
                    paragraph: `Archetype: ${archetype}\n\nThis diagram type doesn't support detailed deconstruction yet.`,
                    textAlign: 'left', fontSize: 12, fontFamily: 'Courier New, monospace', color: '#9CA3AF'
                };
                newComponents.push(fallbackText);
                break;
            }
        }
    }


    return newComponents;
};
