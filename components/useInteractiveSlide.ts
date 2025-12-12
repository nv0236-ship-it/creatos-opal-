
import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { SlideData, SlideComponent, DiagramComponent, ContainerComponent, TextBoxComponent, TableComponent, GanttChartComponent } from '../design-service';
import { findComponentAndParent, removeComponentFromTree, getFlattenedComponentsWithAbsolutePositions, SlideArchetype } from '../design-service';

export const useInteractiveSlide = (
    slideContainerRef: React.RefObject<HTMLDivElement>,
    slideData: SlideData | null,
    onUpdateMultipleComponents: (updates: Array<{ id: string, updates: Partial<SlideComponent> }>, skipHistory?: boolean) => void,
    onUpdateSlide: (updateFn: (slide: SlideData) => SlideData, skipHistory?: boolean) => void,
    editorMode: 'designer' | 'user',
    selectedComponentIds: string[],
    setSelectedComponentIds: React.Dispatch<React.SetStateAction<string[]>>
) => {
    const [editingComponentId, setEditingComponentId] = useState<string | null>(null);
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);
    const [marqueeRect, setMarqueeRect] = useState<{ startX: number; startY: number; endX: number; endY: number } | null>(null);

    const [interactionState, setInteractionState] = useState<{
        type: 'drag' | 'resize' | 'marquee';
        componentIds?: string[];
        handle?: string;
        startMouse: { x: number; y: number };
        startRects?: Array<{ id: string, x: number; y: number; width: number; height: number; fontSize?: number, contentScale?: { x: number, y: number } }>;
        initialSelection?: string[];
        // Stores the absolute size (in slide %) of the parent container for relative movement calc
        parentSize?: { width: number; height: number };
    } | null>(null);

    const dragStartInfo = useRef<{
        componentId: string;
        e: React.MouseEvent;
        type: 'drag' | 'resize';
        handle?: string;
    } | null>(null);


    const startInteraction = useCallback((e: React.MouseEvent, componentId: string, type: 'drag' | 'resize', handle?: string) => {
        let currentSlideData = slideData;
        if (!currentSlideData) return;

        const { component, parent } = findComponentAndParent(currentSlideData.components, componentId);
        if (!component || !component.position || !component.size) return;
        
        // --- REMOVED DETACHMENT LOGIC ---
        // Components now stay inside their parents during interaction.
        // We calculate movement relative to the parent's coordinate space.
        
        let selectionToUse: string[];
        if (type === 'drag') {
            if (e.shiftKey) {
                selectionToUse = selectedComponentIds.includes(componentId)
                    ? selectedComponentIds
                    : [...selectedComponentIds, componentId];
            } else {
                selectionToUse = selectedComponentIds.includes(componentId) ? selectedComponentIds : [componentId];
            }
        } else { // resize
            selectionToUse = [componentId];
        }

        const selectedComponents = selectionToUse
            .map(id => (id === component.id) ? component : findComponentAndParent(currentSlideData!.components, id).component)
            .filter(Boolean) as SlideComponent[];

        // Filter out components that are somehow missing critical layout data to prevent crashes
        const validComponents = selectedComponents.filter(c => c && c.position && c.size);
        if (validComponents.length === 0) return;
        
        // Calculate Parent Dimensions for Relative Movement
        // Default to 100% (root slide size) if no parent
        let parentWidthPct = 100;
        let parentHeightPct = 100;

        if (parent) {
            const flattened = getFlattenedComponentsWithAbsolutePositions(currentSlideData.components);
            const flatParent = flattened.find(f => f.component.id === parent.id);
            if (flatParent) {
                parentWidthPct = flatParent.absoluteSize.width;
                parentHeightPct = flatParent.absoluteSize.height;
            }
        }
        
        setInteractionState({
            type,
            handle,
            componentIds: selectionToUse,
            startMouse: { x: e.clientX, y: e.clientY },
            parentSize: { width: parentWidthPct, height: parentHeightPct },
            startRects: validComponents.map(c => {
                let fontSize: number | undefined;
                if (['textbox', 'table', 'gantt', 'diagram'].includes(c.type)) {
                    fontSize = (c as any).fontSize;
                }
        
                return {
                    id: c.id,
                    x: c.position!.x,
                    y: c.position!.y,
                    width: c.size.width,
                    height: c.size.height,
                    fontSize: fontSize,
                    contentScale: (c as DiagramComponent).contentScale ?? { x: 1, y: 1 }
                };
            })
        });
    }, [slideData, selectedComponentIds, onUpdateSlide]);


    const handleComponentMouseDown = useCallback((e: React.MouseEvent, componentId: string) => {
        if (editorMode === 'user' || e.button === 2) return;
        e.preventDefault();
        e.stopPropagation();

        const { shiftKey } = e;
        if (shiftKey) {
            setSelectedComponentIds(prev =>
                prev.includes(componentId)
                    ? prev.filter(id => id !== componentId)
                    : [...prev, componentId]
            );
        } else {
            if (!selectedComponentIds.includes(componentId)) {
                setSelectedComponentIds([componentId]);
            }
        }
        setContextMenu(null);

        dragStartInfo.current = { componentId, e, type: 'drag' };
    }, [editorMode, selectedComponentIds, setSelectedComponentIds]);

    const handleResizeHandleMouseDown = useCallback((e: React.MouseEvent, componentId: string, handle: string) => {
        if (editorMode === 'user' || e.button === 2) return;
        e.preventDefault();
        e.stopPropagation();

        setSelectedComponentIds([componentId]);
        setContextMenu(null);
        
        dragStartInfo.current = { componentId, e, type: 'resize', handle };
    }, [editorMode, setSelectedComponentIds]);
    
    const handleComponentDoubleClick = useCallback((e: React.MouseEvent, componentId: string) => {
        if (editorMode === 'user') return;
        e.stopPropagation();
        const { component } = findComponentAndParent(slideData?.components || [], componentId);
        if (component && component.type === 'textbox') {
            setEditingComponentId(componentId);
            setSelectedComponentIds([]);
        }
    }, [slideData, editorMode, setSelectedComponentIds]);

    const handleComponentContextMenu = useCallback((e: React.MouseEvent, componentId: string) => {
        if (editorMode === 'user') {
            e.preventDefault();
            return;
        }
        e.preventDefault();
        e.stopPropagation();
        if (!selectedComponentIds.includes(componentId)) {
            setSelectedComponentIds([componentId]);
        }
        setContextMenu({ x: e.clientX, y: e.clientY });
    }, [selectedComponentIds, editorMode, setSelectedComponentIds]);


    const handleCanvasMouseDown = useCallback((e: React.MouseEvent) => {
        if (editorMode === 'user' || e.button === 2) return;
        const slideRect = slideContainerRef.current?.getBoundingClientRect();
        if (!slideRect || e.target !== e.currentTarget) {
            if (e.target === e.currentTarget) {
                setSelectedComponentIds([]);
            }
            setContextMenu(null);
            setEditingComponentId(null);
            return;
        }
        
        const startX = ((e.clientX - slideRect.left) / slideRect.width) * 100;
        const startY = ((e.clientY - slideRect.top) / slideRect.height) * 100;

        setInteractionState({
            type: 'marquee',
            startMouse: { x: e.clientX, y: e.clientY },
            initialSelection: e.shiftKey ? [...selectedComponentIds] : []
        });
        setMarqueeRect({ startX, startY, endX: startX, endY: startY });

        if (!e.shiftKey) {
            setSelectedComponentIds([]);
        }
        setContextMenu(null);
        setEditingComponentId(null);
    }, [editorMode, selectedComponentIds, slideContainerRef, setSelectedComponentIds]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (interactionState) {
                const slideRect = slideContainerRef.current!.getBoundingClientRect();
                const dx = e.clientX - interactionState.startMouse.x;
                const dy = e.clientY - interactionState.startMouse.y;
                
                // --- RELATIVE MOVEMENT CALCULATION ---
                // If moving inside a container (parentSize < 100), the same pixel distance (dx)
                // corresponds to a larger percentage change relative to that parent.
                // Formula: dxPercent = (dx / (slidePixelWidth * (parentWidthPct/100))) * 100
                // Simplified: dxPercent = (dx / slidePixelWidth) * 100 * (100 / parentWidthPct)
                
                const parentWidthPct = interactionState.parentSize?.width || 100;
                const parentHeightPct = interactionState.parentSize?.height || 100;

                // Avoid divide by zero
                const scaleX = parentWidthPct > 0 ? (100 / parentWidthPct) : 1;
                const scaleY = parentHeightPct > 0 ? (100 / parentHeightPct) : 1;

                const dxPercent = ((dx / slideRect.width) * 100) * scaleX;
                const dyPercent = ((dy / slideRect.height) * 100) * scaleY;
                
                const minSize = 5; // Minimum size in relative units

                if (interactionState.type === 'drag') {
                    const updates = interactionState.startRects!.map(startRect => {
                        // Clamp to 0-100 relative to parent container
                        const newX = Math.max(0, Math.min(startRect.x + dxPercent, 100 - startRect.width));
                        const newY = Math.max(0, Math.min(startRect.y + dyPercent, 100 - startRect.height));
                        return { id: startRect.id, updates: { position: { x: newX, y: newY } } };
                    });
                    onUpdateMultipleComponents(updates, true);
                } else if (interactionState.type === 'resize') {
                    const { handle } = interactionState;
                    const startRect = interactionState.startRects![0];
                    const component = findComponentAndParent(slideData!.components, startRect.id).component;
                    
                    const isScaleMode = e.shiftKey;

                    let newX = startRect.x;
                    let newY = startRect.y;
                    let newWidth = startRect.width;
                    let newHeight = startRect.height;

                    if (handle?.includes('r')) newWidth = Math.max(minSize, startRect.width + dxPercent);
                    if (handle?.includes('l')) {
                        const widthChange = Math.min(dxPercent, startRect.width - minSize);
                        newWidth = startRect.width - widthChange;
                        newX = startRect.x + widthChange;
                    }
                    if (handle?.includes('b')) newHeight = Math.max(minSize, startRect.height + dyPercent);
                    if (handle?.includes('t')) {
                        const heightChange = Math.min(dyPercent, startRect.height - minSize);
                        newHeight = startRect.height - heightChange;
                        newY = startRect.y + heightChange;
                    }
                    
                    if (isScaleMode && handle && handle.length > 1) {
                        const aspectRatio = startRect.width / startRect.height;
                        const widthChange = newWidth - startRect.width;
                        const heightChange = newHeight - startRect.height;
                        
                        if (Math.abs(widthChange) > Math.abs(heightChange)) {
                            const modifiedHeight = newWidth / aspectRatio;
                            if(handle.includes('t')) {
                                newY = startRect.y - (modifiedHeight - startRect.height);
                            }
                            newHeight = modifiedHeight;
                        } else {
                            const modifiedWidth = newHeight * aspectRatio;
                            if(handle.includes('l')) {
                                newX = startRect.x - (modifiedWidth - startRect.width);
                            }
                            newWidth = modifiedWidth;
                        }
                    }
                    
                    // Clamp to parent container bounds
                    newX = Math.max(0, Math.min(newX, 100 - newWidth));
                    newY = Math.max(0, Math.min(newY, 100 - newHeight));

                    const updates: Partial<SlideComponent> = { 
                        position: { x: newX, y: newY },
                        size: { width: newWidth, height: newHeight },
                    };
                    
                    const isScalableTextComponent = component?.type === 'textbox' || component?.type === 'table' || component?.type === 'gantt' || (component?.type === 'diagram' && (component as DiagramComponent).fontSize);
                    if (isScalableTextComponent && startRect.fontSize) {
                        const originalArea = startRect.width * startRect.height;
                        const newArea = newWidth * newHeight;
                        if (originalArea > 0) {
                            const scaleFactor = Math.sqrt(newArea / originalArea);
                            const newFontSize = Math.max(4, startRect.fontSize * scaleFactor);
                            (updates as any).fontSize = newFontSize;
                        }
                    }
                    onUpdateMultipleComponents([{ id: startRect.id, updates }], true);
                } else if (interactionState.type === 'marquee' && marqueeRect) {
                    const currentX = ((e.clientX - slideRect.left) / slideRect.width) * 100;
                    const currentY = ((e.clientY - slideRect.top) / slideRect.height) * 100;
                    
                    const newMarqueeRect = { ...marqueeRect, endX: currentX, endY: currentY };
                    setMarqueeRect(newMarqueeRect);

                    const x1 = Math.min(newMarqueeRect.startX, newMarqueeRect.endX);
                    const y1 = Math.min(newMarqueeRect.startY, newMarqueeRect.endY);
                    const x2 = Math.max(newMarqueeRect.startX, newMarqueeRect.endX);
                    const y2 = Math.max(newMarqueeRect.startY, newMarqueeRect.endY);
                    
                    const newlySelectedIds: string[] = [];
                    const flattened = getFlattenedComponentsWithAbsolutePositions(slideData?.components || []);

                    flattened.forEach(({ component, absolutePosition, absoluteSize }) => {
                        const compX1 = absolutePosition.x;
                        const compY1 = absolutePosition.y;
                        const compX2 = absolutePosition.x + absoluteSize.width;
                        const compY2 = absolutePosition.y + absoluteSize.height;

                        if (x1 < compX2 && x2 > compX1 && y1 < compY2 && y2 > compY1) {
                            newlySelectedIds.push(component.id);
                        }
                    });

                    setSelectedComponentIds([...new Set([...(interactionState.initialSelection || []), ...newlySelectedIds])]);
                }
                return;
            }

            if (dragStartInfo.current) {
                const { componentId, e: startEvent, type, handle } = dragStartInfo.current;
                startInteraction(startEvent, componentId, type, handle);
                dragStartInfo.current = null;
            }
        };

        const handleMouseUp = () => {
            if (interactionState) {
                if (interactionState.type === 'drag' || interactionState.type === 'resize') {
                    const finalUpdates = interactionState.componentIds!.map(id => {
                        const { component } = findComponentAndParent(slideData!.components, id);
                        if (!component) return null;

                        const updates: Partial<SlideComponent> = { position: component.position, size: component.size };
                        if ('fontSize' in component) (updates as any).fontSize = (component as any).fontSize;
                        if ('contentScale' in component) (updates as any).contentScale = (component as any).contentScale;

                        return { id, updates };
                    }).filter(Boolean);

                    if (finalUpdates.length > 0) {
                        onUpdateMultipleComponents(finalUpdates as any, false);
                    }
                }
                setInteractionState(null);
                setMarqueeRect(null);
            }
            dragStartInfo.current = null;
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [interactionState, startInteraction, onUpdateMultipleComponents, slideContainerRef, slideData, marqueeRect, setSelectedComponentIds]);

    return {
        editingComponentId,
        setEditingComponentId,
        contextMenu,
        setContextMenu,
        marqueeRect,
        handleComponentMouseDown,
        handleResizeHandleMouseDown,
        handleComponentDoubleClick,
        handleCanvasMouseDown,
        handleComponentContextMenu,
    };
};
