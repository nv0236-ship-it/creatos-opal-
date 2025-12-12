

import { useState, useCallback } from 'react';
import { nanoid } from 'nanoid';
import { 
    SlideArchetype, duplicateComponentRecursively, findComponentAndParent, rebalanceContainerChildren
} from '../../design-service';
import type { 
    Presentation, SlideData, BrandKit, SvgPreset, SlideComponent, 
    DiagramComponent, TableComponent, GraphComponent, TextBoxComponent, ShapeComponent, ContainerComponent,
    VaryDiagramAction, VaryTableAction, VaryGraphAction
} from '../../design-service';

interface UsePresentationEditActionsProps {
    activePresentation: Presentation | null;
    brandKits: BrandKit[];
    userSvgPresets: SvgPreset[];
    updateCurrentPresentationSlides: (updater: SlideData[] | ((prevSlides: SlideData[]) => SlideData[]), skipHistory?: boolean) => void;
}

export const usePresentationEditActions = ({
    activePresentation,
    brandKits,
    userSvgPresets,
    updateCurrentPresentationSlides
}: UsePresentationEditActionsProps) => {
    const [clipboard, setClipboard] = useState<SlideComponent[] | null>(null);

    const handleCopy = useCallback((components: SlideComponent[]) => {
        setClipboard(components);
    }, []);

    const handlePaste = useCallback((slideIndex: number) => {
        if (!clipboard || !activePresentation) return [];
        const newIds: string[] = [];

        updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            // Deep clone to ensure we don't mutate nested structures
            const slide = JSON.parse(JSON.stringify(newSlides[slideIndex]));
            
            clipboard.forEach(comp => {
                const pastedComp = duplicateComponentRecursively(comp);
                // Offset position to make it visible
                pastedComp.position = { 
                    x: Math.min(pastedComp.position.x + 5, 90), 
                    y: Math.min(pastedComp.position.y + 5, 90) 
                };
                // If it was copied from a container, reset parentId on paste to root unless we implement deep paste later
                delete pastedComp.parentId; 
                
                newIds.push(pastedComp.id);
                slide.components.push(pastedComp);
            });
            
            newSlides[slideIndex] = slide;
            return newSlides;
        });
        return newIds;
    }, [clipboard, activePresentation, updateCurrentPresentationSlides]);

    const handleDuplicateSlide = useCallback((slideIndex: number) => {
        updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            const slideToCopy = newSlides[slideIndex];
            const newSlide = JSON.parse(JSON.stringify(slideToCopy));
            newSlide.id = `slide-${nanoid()}`;
            newSlide.name = `${newSlide.name} (Copy)`;
             // Regenerate IDs for components
             newSlide.components = newSlide.components.map((c: SlideComponent) => duplicateComponentRecursively(c));
            newSlides.splice(slideIndex + 1, 0, newSlide);
            return newSlides;
        });
    }, [updateCurrentPresentationSlides]);

    const handleDuplicateComponent = useCallback((slideIndex: number, componentId: string) => {
        updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            const slide = JSON.parse(JSON.stringify(newSlides[slideIndex]));
            const { component, parent } = findComponentAndParent(slide.components, componentId);
            
            if (component) {
                const newComp = duplicateComponentRecursively(component);
                newComp.position = { 
                    x: Math.min(newComp.position.x + 2, 95), 
                    y: Math.min(newComp.position.y + 2, 95) 
                };
                
                if (parent) {
                    newComp.parentId = parent.id;
                    parent.children.push(newComp);
                    // Rebalance container if it's a layout container
                    rebalanceContainerChildren(parent);
                } else {
                    delete newComp.parentId;
                    slide.components.push(newComp);
                }
            }
            newSlides[slideIndex] = slide;
            return newSlides;
        });
    }, [updateCurrentPresentationSlides]);
    
    const handleLayerComponent = useCallback((slideIndex: number, componentId: string, action: 'front' | 'back' | 'forward' | 'backward') => {
         updateCurrentPresentationSlides(prevSlides => {
            const newSlides = JSON.parse(JSON.stringify(prevSlides)); // Deep clone to be safe
            const slide = newSlides[slideIndex];
             const { component: compRef, parent: parentRef } = findComponentAndParent(slide.components, componentId);
             
             if (!compRef) return newSlides;

             const containerList = parentRef ? parentRef.children : slide.components;
             const idx = containerList.findIndex((c: any) => c.id === componentId);
             if (idx === -1) return newSlides;

             const [movedComp] = containerList.splice(idx, 1);
             
            if (action === 'front') containerList.push(movedComp);
            else if (action === 'back') containerList.unshift(movedComp);
            else if (action === 'forward') containerList.splice(Math.min(idx + 1, containerList.length), 0, movedComp);
            else if (action === 'backward') containerList.splice(Math.max(idx - 1, 0), 0, movedComp);

            return newSlides;
         });
    }, [updateCurrentPresentationSlides]);

    const handleAddComponent = useCallback((
        type: 'textbox' | 'shape' | 'image' | 'graph' | 'gantt' | 'diagram' | 'table' | 'mermaid' | 'layout' | 'container',
        subType?: string,
        targetContainerId?: string,
        slideIndex?: number
    ) => {
        if (!activePresentation) return;
        const targetIndex = slideIndex !== undefined ? slideIndex : 0; 
        
        // Create the component outside the updater to ensure we can use its ID for selection
        // Use the current active presentation state for palette
        const currentSlide = activePresentation.slides[targetIndex];
        if (!currentSlide) return;

        let newComponent: SlideComponent;
        const id = `${type}-${nanoid()}`;
        const defaultPos = { x: 10, y: 10 };
        
        // Component Factory Logic
        if (type === 'textbox') {
            newComponent = {
                id, type: 'textbox', position: defaultPos, size: { width: 40, height: 20 },
                paragraph: 'New Text', fontSize: 16, textAlign: 'left', color: currentSlide.palette.text
            } as TextBoxComponent;
        } else if (type === 'container') {
                newComponent = {
                id, type: 'container', position: defaultPos, size: { width: 50, height: 50 },
                children: [],
                border: { width: 2, style: 'dashed', color: currentSlide.palette.secondary },
                backgroundColor: 'rgba(255,255,255,0.05)',
                layoutConfig: { type: 'vertical', gap: 4 } // Default to vertical layout for new containers
            } as ContainerComponent;
        } else if (type === 'diagram') {
            let archetype = (subType as SlideArchetype) || SlideArchetype.BULLETED_LIST;
            let orientation: 'vertical' | 'horizontal' = 'vertical'; 

            if (subType === 'SEQUENTIAL_FLOW_horizontal') {
                archetype = SlideArchetype.SEQUENTIAL_FLOW;
                orientation = 'horizontal';
            }

            const content: any = {};
            
                if (archetype === SlideArchetype.QUOTE) {
                content.quote = { text: "Insert quote here.", author: "Author Name" };
            } else if (archetype === SlideArchetype.BULLETED_LIST || archetype === SlideArchetype.BULLETED_LIST_WITHOUT_HEADER) {
                content.bulletedList = { 
                    header: archetype === SlideArchetype.BULLETED_LIST ? "List Header" : undefined, 
                    items: ["Item 1", "Item 2", "Item 3"] 
                };
            } else if (archetype === SlideArchetype.VENN) {
                content.venn = { sets: [ { id: '1', label: 'Set A', items: ['Item A'] }, { id: '2', label: 'Set B', items: ['Item B'] } ] };
            } else if (archetype === SlideArchetype.TIMELINE) {
                    content.timeline = [{date: '2023', title: 'Event 1', description: 'Description'}];
            } else if (archetype === SlideArchetype.SEQUENTIAL_FLOW) {
                    content.sequentialFlow = [{title: 'Step 1', description: 'Description'}, {title: 'Step 2', description: 'Description'}];
            } else if (archetype === SlideArchetype.GROUPING) {
                    content.grouping = [{header: 'Group 1', description: 'Description'}];
            } else if (archetype === SlideArchetype.COMPARISON) {
                    content.comparison = { columnA: { title: 'A', items: [{text: 'Item 1'}]}, columnB: { title: 'B', items: [{text: 'Item 1'}]} };
            } else if (archetype === SlideArchetype.SWOT) {
                    content.swot = { strengths: { title: 'Strengths', items: ['Item 1'] }, weaknesses: { title: 'Weaknesses', items: ['Item 1'] }, opportunities: { title: 'Opportunities', items: ['Item 1'] }, threats: { title: 'Threats', items: ['Item 1'] } };
            } else if (archetype === SlideArchetype.MATRIX) {
                    content.matrix = { rowHeaders: ['Row 1'], columnHeaders: ['Col 1'], cells: [['Cell']] };
            } else if (archetype === SlideArchetype.ORGANIZATION_CHART) {
                    content.orgChart = { nodes: [{id: '1', name: 'CEO', title: 'Chief Executive'}] };
            } else if (archetype === SlideArchetype.FLOW_CHART) {
                    content.flowChart = { nodes: [{id: '1', label: 'Start', position: {left: 50, top: 10}, size: {width: 20, height: 10}}], edges: [] };
            } else if (archetype === SlideArchetype.FUNNEL) {
                content.funnel = { stages: [{ label: 'Awareness', value: 100 }, { label: 'Interest', value: 60 }, { label: 'Decision', value: 30 }] };
            } else if (archetype === SlideArchetype.PYRAMID) {
                content.pyramid = [{ level: 'Level 1', description: 'Base' }, { level: 'Level 2', description: 'Mid' }, { level: 'Level 3', description: 'Top' }];
            }
            
            const diagramProps: Partial<DiagramComponent> = { primaryColor: currentSlide.palette.primary, fontSize: 12, orientation };
            if (archetype === SlideArchetype.QUOTE) diagramProps.fontSize = 20;
            if (archetype.includes('BULLETED')) diagramProps.fontSize = 14;

            newComponent = {
                id, type: 'diagram', position: defaultPos, size: { width: 80, height: 40 },
                archetype, title: 'New Diagram', content, ...diagramProps
            } as DiagramComponent;
        } else if (type === 'graph') {
            newComponent = {
                id, type: 'graph', position: defaultPos, size: { width: 60, height: 40 },
                graphType: (subType as any) || 'bar', title: 'New Chart',
                data: { labels: ['A', 'B', 'C'], datasets: [{ label: 'Data', values: [10, 20, 15] }] },
                colors: [currentSlide.palette.primary, currentSlide.palette.secondary],
                fontSize: 12
            } as GraphComponent;
        } else if (type === 'table') {
                newComponent = {
                id, type: 'table', position: defaultPos, size: { width: 70, height: 30 },
                rows: [{ cells: [{ text: 'Header 1' }, { text: 'Header 2' }] }, { cells: [{ text: 'Cell 1' }, { text: 'Cell 2' }] }], 
                headerRowCount: 1, fontSize: 14
            } as TableComponent;
        } else if (type === 'image') {
                newComponent = {
                    id, type: 'image', position: defaultPos, size: { width: 40, height: 30 },
                    src: subType || 'https://via.placeholder.com/300', alt: 'New Image'
                } as any;
        } else if (type === 'shape') {
            const isCustom = subType === 'customSvg';
            newComponent = {
                id, type: 'shape', position: defaultPos, size: { width: 30, height: 20 },
                shapeType: isCustom ? 'customSvg' : 'primitive',
                primitiveShape: !isCustom ? (subType as any) : undefined,
                color: currentSlide.palette.primary
            } as ShapeComponent;
            if (isCustom) {
                    (newComponent as any).svgData = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="currentColor" /></svg>';
            }
        } else if (type === 'mermaid') {
                newComponent = {
                    id, type: 'mermaid', position: defaultPos, size: { width: 60, height: 40 },
                    mermaidCode: 'graph TD;\n    A-->B;\n    A-->C;\n    B-->D;\n    C-->D;'
                } as any;
        } else if (type === 'gantt') {
                newComponent = {
                    id, type: 'gantt', position: defaultPos, size: { width: 60, height: 40 },
                    tasks: [], title: 'Gantt Chart'
                } as any;
        } else {
            return; // Unknown type
        }

        const finalComponent = newComponent;

        updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            const slide = JSON.parse(JSON.stringify(newSlides[targetIndex]));

            if (targetContainerId) {
                // If inserting into a container, set parentId immediately
                finalComponent.parentId = targetContainerId;

                // Adjust properties for nested context
                if (finalComponent.type === 'textbox' && (finalComponent as TextBoxComponent).fontSize && (finalComponent as TextBoxComponent).fontSize! > 14) {
                     (finalComponent as TextBoxComponent).fontSize = 14;
                } else if (['graph', 'diagram', 'table'].includes(finalComponent.type)) {
                    if ((finalComponent as any).fontSize) (finalComponent as any).fontSize = 12;
                }

                let containerFound = false;
                
                // Recursive traversal to find container, insert child, AND rebalance layout
                const findAndAddAndRebalance = (components: SlideComponent[]): SlideComponent[] => {
                    return components.map(c => {
                        if (c.id === targetContainerId && c.type === 'container') {
                            containerFound = true;
                            const container = c as ContainerComponent;
                            const containerWithNewChild: ContainerComponent = {
                                ...container,
                                children: [...container.children, finalComponent]
                            };
                            // CRITICAL: Rebalance children to ensure they fit
                            return rebalanceContainerChildren(containerWithNewChild);
                        }
                        if (c.type === 'container' && c.children) {
                            return { ...c, children: findAndAddAndRebalance(c.children) };
                        }
                        return c;
                    });
                };

                slide.components = findAndAddAndRebalance(slide.components);

                // Fallback if container not found (should be rare)
                if (!containerFound) {
                    delete finalComponent.parentId;
                    slide.components.push(finalComponent);
                }
            } else {
                delete finalComponent.parentId;
                slide.components.push(finalComponent);
            }

            newSlides[targetIndex] = slide;
            return newSlides;
        });
        
    }, [activePresentation, updateCurrentPresentationSlides, userSvgPresets]);

    const handleVaryDiagram = useCallback((slideIndex: number, componentId: string, action: VaryDiagramAction) => {
         updateCurrentPresentationSlides(prev => {
            const newSlides = JSON.parse(JSON.stringify(prev));
            const slide = newSlides[slideIndex];
            const { component } = findComponentAndParent(slide.components, componentId);
            if (component && component.type === 'diagram') {
                 const d = component as DiagramComponent;
                 // Basic implementations of variations
                 if (action === 'add-item' || action === 'add-step') {
                     if (d.content.sequentialFlow) d.content.sequentialFlow.push({ title: 'New Step', description: 'Description' });
                     if (d.content.timeline) d.content.timeline.push({ date: 'Date', title: 'Event', description: 'Description' });
                     if (d.content.grouping) d.content.grouping.push({ header: 'New Group', description: 'Description' });
                 }
                 if (action === 'remove-item' || action === 'remove-step') {
                     if (d.content.sequentialFlow) d.content.sequentialFlow.pop();
                     if (d.content.timeline) d.content.timeline.pop();
                     if (d.content.grouping) d.content.grouping.pop();
                 }
                 
                 if (action === 'add-row') {
                     if (d.content.matrix) d.content.matrix.rowHeaders.push('New Row');
                     if (d.content.matrix) d.content.matrix.cells.push(Array(d.content.matrix.columnHeaders.length).fill(''));
                     
                     if (d.content.comparison) {
                         // Add items to all columns
                         ['columnA', 'columnB', 'columnC', 'columnD'].forEach(col => {
                             if (d.content.comparison[col]) d.content.comparison[col].items.push({text: 'New Item'});
                         });
                     }
                 }
                 
                 if (action === 'add-node') {
                     if (d.content.flowChart) {
                         d.content.flowChart.nodes.push({id: `node-${Date.now()}`, label: 'New Node', position: {top: 50, left: 50}, size: {width: 15, height: 10}});
                     }
                 }
                 
                 if (action === 'add-child') {
                     if (d.content.orgChart && d.content.orgChart.nodes.length > 0) {
                         const parentId = d.content.orgChart.nodes[d.content.orgChart.nodes.length - 1].id;
                         d.content.orgChart.nodes.push({ id: `node-${Date.now()}`, parentId, name: 'New Role', title: 'Title' });
                     }
                 }
            }
            return newSlides;
        });
    }, [updateCurrentPresentationSlides]);

    const handleVaryTable = useCallback((slideIndex: number, componentId: string, action: VaryTableAction) => {
         updateCurrentPresentationSlides(prev => {
            const newSlides = JSON.parse(JSON.stringify(prev));
            const slide = newSlides[slideIndex];
            const { component } = findComponentAndParent(slide.components, componentId);
            if (component && component.type === 'table') {
                const t = component as TableComponent;
                if (action === 'add-row') {
                    const cols = t.rows[0]?.cells.length || 1;
                    t.rows.push({ cells: Array(cols).fill({ text: '' }) });
                }
                if (action === 'remove-row') {
                    if (t.rows.length > 1) t.rows.pop();
                }
                if (action === 'add-col') {
                    t.rows.forEach(row => row.cells.push({ text: '' }));
                }
                if (action === 'remove-col') {
                    t.rows.forEach(row => { if (row.cells.length > 1) row.cells.pop(); });
                }
            }
            return newSlides;
         });
    }, [updateCurrentPresentationSlides]);

    const handleVaryGraph = useCallback((slideIndex: number, componentId: string, action: VaryGraphAction) => {
        updateCurrentPresentationSlides(prev => {
            const newSlides = JSON.parse(JSON.stringify(prev));
            const slide = newSlides[slideIndex];
            const { component } = findComponentAndParent(slide.components, componentId);
            if (component && component.type === 'graph') {
                const g = component as GraphComponent;
                if (action === 'add-item') {
                    // Add data point
                    g.data.labels?.push('New Label');
                    g.data.datasets.forEach(ds => ds.values.push(10));
                }
                if (action === 'remove-item') {
                    if (g.data.labels && g.data.labels.length > 1) {
                        g.data.labels.pop();
                        g.data.datasets.forEach(ds => ds.values.pop());
                    }
                }
                if (action === 'add-stage' && g.graphType === 'funnel') {
                     g.data.labels?.push('New Stage');
                     g.data.datasets.forEach(ds => ds.values.push(10));
                }
                if (action === 'remove-stage' && g.graphType === 'funnel') {
                     if (g.data.labels && g.data.labels.length > 1) {
                        g.data.labels.pop();
                        g.data.datasets.forEach(ds => ds.values.pop());
                    }
                }
            }
            return newSlides;
         });
    }, [updateCurrentPresentationSlides]);


    return {
        clipboard,
        handleCopy,
        handlePaste,
        handleDuplicateSlide,
        handleDuplicateComponent,
        handleLayerComponent,
        handleAddComponent,
        handleVaryDiagram,
        handleVaryTable,
        handleVaryGraph
    };
};