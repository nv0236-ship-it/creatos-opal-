
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { 
    type Presentation, type SlideData, type SlideComponent, 
    type DiagramComponent, type GraphComponent, type TextBoxComponent,
    type ShapeComponent, type ContainerComponent, type ImageComponent,
    SlideArchetype, findComponentAndParent, getFlattenedComponentsWithAbsolutePositions,
    applyLayoutToSlide, shuffleSlideLayout, removeComponentFromTree, getNestedProperty, isColorDark,
    isDeck, setNestedProperty, getSlideTitle, stringifyTextbox, getSlideCapacity, getSlideContentCount,
    getLayoutNeighborhood, parseTextboxString, enforceSlideContrast, downloadJson, AVAILABLE_ICONS
} from '../../design-service';
import { smartPortContent } from '../../design-service/gemini/layout-service';
import { SlideThumbnailSidebar } from './components/SlideThumbnailSidebar';
import { RightPanel } from './components/RightPanel';
import { SlideDisplay } from '../../components/SlideDisplay';
import { AddComponentToolbar, type TouchupConfig, type TweakConfig } from '../../components/AddComponentToolbar';
import { usePresentationContext } from '../../context/PresentationContext';
import { useLibraryContext } from '../../context/LibraryContext';
import { useUIContext } from '../../context/UIContext';
import { useInteractiveSlide } from '../../components/useInteractiveSlide';
import { ContextMenu, ContextMenuItem } from '../../components/ContextMenu';
import { LayoutBrowserModal } from '../../components/LayoutBrowserModal';
import { AddToKitModal } from '../../components/AddToKitModal';
import { AddSlideModal } from '../../components/AddSlideModal';
import { ClipPathModal } from '../../components/ClipPathModal';
import { CustomSvgModal } from '../../components/CustomSvgModal';
import { SaveSvgPresetModal } from '../../components/SaveSvgPresetModal';
import { MermaidEditorModal } from '../../components/MermaidEditorModal';
import { TemplateIdeasModal } from '../../components/TemplateIdeasModal';
import { LayoutInspectorModal } from '../../components/LayoutInspectorModal';
import { Icon } from '../../components/icons';
import { InsertHubModal } from '../../components/InsertHubModal';
import { ThemeSelectorFab } from '../../components/ThemeSelectorFab';

interface SlideEditorProps {
    presentation: Presentation;
    onViewStoryClick?: () => void;
    showSidebar?: boolean;
    selectedComponentIds: string[];
    setSelectedComponentIds: React.Dispatch<React.SetStateAction<string[]>>;
}

export const SlideEditor: React.FC<SlideEditorProps> = ({ 
    presentation, 
    onViewStoryClick, 
    showSidebar = true,
    selectedComponentIds,
    setSelectedComponentIds
}) => {
    const { 
        updateCurrentPresentationSlides,
        handleDuplicateSlide,
        handleDuplicateComponent,
        handleLayerComponent,
        handleCopy,
        handlePaste,
        handleVaryDiagram,
        handleVaryTable,
        handleVaryGraph,
        handleAddComponent,
        handleGenerateDesignSuggestions,
        isGeneratingIdeas,
        designIdeas,
        clearDesignIdeas,
        handleGenerateSlideSuggestions,
        activePresentationId,
        setActivePresentationId,
        handleUndo,
        handleRedo,
        templateIdeasError,
        handleApplyBrandKitToPresentation
    } = usePresentationContext();

    const { 
        brandKits, 
        handleSaveSvgPreset, 
        masterTemplates, 
        userAssets, 
        communityAssets 
    } = useLibraryContext();

    const {
        setIsInsertHubOpen,
        isInsertHubOpen,
        insertHubInitialSection,
        insertHubInitialSearchTerm,
        isAddSlideModalOpen,
        setIsAddSlideModalOpen,
        setAddToKitState,
    } = useUIContext();

    const [selectedSlideIndex, setSelectedSlideIndex] = useState(0);
    const [isLayoutBrowserOpen, setIsLayoutBrowserOpen] = useState(false);
    const [isLayoutInspectorOpen, setIsLayoutInspectorOpen] = useState(false);
    const [clipPathModalState, setClipPathModalState] = useState<{ isOpen: boolean, componentId: string, initialValue: string }>({ isOpen: false, componentId: '', initialValue: '' });
    const [customSvgModalState, setCustomSvgModalState] = useState<{ isOpen: boolean, componentId: string, svgData: string, preserveFills: boolean }>({ isOpen: false, componentId: '', svgData: '', preserveFills: false });
    const [saveSvgPresetState, setSaveSvgPresetState] = useState<{ isOpen: boolean, svgCode: string, preserveFills: boolean }>({ isOpen: false, svgCode: '', preserveFills: false });
    const [mermaidEditorState, setMermaidEditorState] = useState<{ isOpen: boolean, componentId: string }>({ isOpen: false, componentId: '' });
    const [isDesignPanelOpen, setIsDesignPanelOpen] = useState(true);
    const [isApplyingLayout, setIsApplyingLayout] = useState(false);
    const [isAdaptingContent, setIsAdaptingContent] = useState(false);
    
    // Layout Shuffle State
    const [layoutQueue, setLayoutQueue] = useState<SlideData[]>([]);
    const [layoutQueueIndex, setLayoutQueueIndex] = useState(0);
    
    // Variation Steps
    const [touchupStep, setTouchupStep] = useState(0);
    const [tweakStep, setTweakStep] = useState(0);
    
    const slideContentRef = useRef<HTMLDivElement>(null);
    
    const activeSlide = presentation.slides[selectedSlideIndex];
    const activeBrandKit = useMemo(() => brandKits.find(k => k.id === presentation.brandKitId) || brandKits[0], [brandKits, presentation.brandKitId]);

    const selectedComponents = useMemo(() => {
        if (!activeSlide || selectedComponentIds.length === 0) return [];
        return selectedComponentIds
            .map(id => findComponentAndParent(activeSlide.components, id).component)
            .filter((c): c is SlideComponent => !!c);
    }, [activeSlide, selectedComponentIds]);

    // Handle slide change event for external listeners
    useEffect(() => {
        const event = new CustomEvent('slideChanged', { detail: { index: selectedSlideIndex } });
        window.dispatchEvent(event);
        setLayoutQueue([]);
        setLayoutQueueIndex(0);
        setTouchupStep(0);
        setTweakStep(0);
    }, [selectedSlideIndex]);

    useEffect(() => {
        if (selectedSlideIndex >= presentation.slides.length) {
            setSelectedSlideIndex(Math.max(0, presentation.slides.length - 1));
        }
    }, [presentation.slides.length, selectedSlideIndex]);

    // Detect if a container is selected to act as the parent for new components
    const targetContainerId = useMemo(() => {
        if (selectedComponentIds.length !== 1 || !activeSlide) return undefined;
        const { component } = findComponentAndParent(activeSlide.components, selectedComponentIds[0]);
        // Only target if it's explicitly a container type
        return component && component.type === 'container' ? component.id : undefined;
    }, [selectedComponentIds, activeSlide]);

    // --- Interactive Slide Hook ---
    const {
        contextMenu,
        setContextMenu,
        marqueeRect,
        handleComponentMouseDown,
        handleResizeHandleMouseDown,
        handleComponentDoubleClick,
        handleCanvasMouseDown,
        handleComponentContextMenu,
        editingComponentId,
        setEditingComponentId
    } = useInteractiveSlide(
        slideContentRef,
        activeSlide,
        (updates, skipHistory) => {
             updateCurrentPresentationSlides(prev => {
                return prev.map((slide, index) => {
                    if (index !== selectedSlideIndex) return slide;
                    
                    const newSlide = { ...slide };
                    const newComponents = [...newSlide.components];
                    
                    const updateRecursive = (comps: SlideComponent[]) => {
                        return comps.map(c => {
                             const directUpdate = updates.find(u => u.id === c.id);
                             let updatedC = directUpdate ? { ...c, ...directUpdate.updates } as SlideComponent : c;
                             
                             if (updatedC.type === 'container' && updatedC.children) {
                                 const updatedChildren = updateRecursive(updatedC.children);
                                 if (updatedChildren !== updatedC.children) {
                                     updatedC = { ...updatedC, children: updatedChildren };
                                 }
                             }
                             return updatedC;
                        });
                    };

                    newSlide.components = updateRecursive(newComponents);
                    return newSlide;
                });
             }, skipHistory);
        },
        (updateFn, skipHistory) => {
             updateCurrentPresentationSlides(prev => {
                 return prev.map((slide, index) => {
                     if (index !== selectedSlideIndex) return slide;
                     return updateFn(slide);
                 });
             }, skipHistory);
        },
        'designer',
        selectedComponentIds,
        setSelectedComponentIds
    );

    const handleUpdateSelectedComponentProperty = useCallback((path: string, value: any, skipHistory = false) => {
        if (selectedComponentIds.length === 0) return;
        
        updateCurrentPresentationSlides(prev => {
            return prev.map((slide, index) => {
                if (index !== selectedSlideIndex) return slide;

                const updateRecursive = (components: SlideComponent[]): SlideComponent[] => {
                    return components.map(comp => {
                        let updatedComp = comp;
                        if (comp.type === 'container' && comp.children) {
                            const updatedChildren = updateRecursive(comp.children);
                            if (updatedChildren !== comp.children) {
                                updatedComp = { ...comp, children: updatedChildren };
                            }
                        }

                        if (selectedComponentIds.includes(updatedComp.id)) {
                           updatedComp = setNestedProperty(updatedComp, path, value);
                        }
                        
                        return updatedComp;
                    });
                };
                
                const newComponents = updateRecursive(slide.components);
                return { ...slide, components: newComponents };
            });
        }, skipHistory);
    }, [selectedComponentIds, selectedSlideIndex, updateCurrentPresentationSlides]);
    
    const handleAdaptContent = useCallback(async () => {
        if (!activeSlide || !activeSlide.contentSource || isAdaptingContent) return;
        setIsAdaptingContent(true);

        try {
            const adaptedSlide = await smartPortContent(activeSlide.contentSource, activeSlide);
            // After adaptation, clear the contentSource so the button disappears
            delete adaptedSlide.contentSource;
            
            updateCurrentPresentationSlides(prev => {
                const newSlides = [...prev];
                newSlides[selectedSlideIndex] = adaptedSlide;
                return newSlides;
            });
        } catch (e) {
            console.error("Adaptation failed:", e);
            alert("Sorry, AI adaptation failed. Please try again.");
        } finally {
            setIsAdaptingContent(false);
        }
    }, [activeSlide, isAdaptingContent, selectedSlideIndex, updateCurrentPresentationSlides]);
    
    // --- Touchup: Styling Details (Images, Shapes, Markers, Icons) ---
    const handleTouchup = useCallback((config: TouchupConfig) => {
        const allAssets = [...userAssets, ...communityAssets];
        updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            const slide = JSON.parse(JSON.stringify(newSlides[selectedSlideIndex]));
            
            let applied = false;
            let currentStep = touchupStep;
            const TOTAL_STEPS = 4;
            let attempts = 0;

             while (!applied && attempts < TOTAL_STEPS) {
                const step = currentStep % TOTAL_STEPS;
                
                switch (step) {
                    case 0: // Change Images & Visuals (Diagrams & Markers)
                        if (!config.images) break;
                        
                        const flattenedComps = getFlattenedComponentsWithAbsolutePositions(slide.components);
                        const hasImages = flattenedComps.some(c => c.component.type === 'image') || !!slide.backgroundImage;
                        const hasDiagrams = flattenedComps.some(c => c.component.type === 'diagram');
                         
                        if ((hasImages || hasDiagrams) && allAssets.length > 0) {
                            const updateVisuals = (comps: SlideComponent[]) => {
                                comps.forEach(comp => {
                                    if (comp.type === 'image') {
                                        (comp as ImageComponent).src = allAssets[Math.floor(Math.random() * allAssets.length)].url;
                                    }
                                    if (comp.type === 'diagram') {
                                         const d = comp as DiagramComponent;
                                         // Timeline Markers: Inject image into markers
                                         if (d.archetype === SlideArchetype.TIMELINE && d.content.timeline) {
                                             d.content.timeline.forEach((item: any) => {
                                                 item.markerImage = allAssets[Math.floor(Math.random() * allAssets.length)].url;
                                                 item.markerImageOverlayOpacity = 0.2; // Ensure marker text/icon is somewhat visible if stacked, though timeline markers usually just show image
                                             });
                                         }
                                         // Process/Grouping: Inject image backgrounds into shapes
                                         if (d.archetype === SlideArchetype.SEQUENTIAL_FLOW && d.content.sequentialFlow) {
                                             d.content.sequentialFlow.forEach((item: any) => {
                                                 item.imageUrl = allAssets[Math.floor(Math.random() * allAssets.length)].url;
                                                 item.imageUrlOverlayOpacity = 0.5; // Darken for text readability
                                             });
                                         }
                                         if (d.archetype === SlideArchetype.GROUPING && d.content.grouping) {
                                             d.content.grouping.forEach((item: any) => {
                                                 item.imageUrl = allAssets[Math.floor(Math.random() * allAssets.length)].url;
                                                 item.imageUrlOverlayOpacity = 0.5;
                                             });
                                         }
                                    }
                                    if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                        updateVisuals((comp as ContainerComponent).children);
                                    }
                                });
                            };
                            updateVisuals(slide.components);
                            if (slide.backgroundImage) slide.backgroundImage.url = allAssets[Math.floor(Math.random() * allAssets.length)].url;
                            applied = true;
                        }
                        break;
                    
                    case 1: // Group/Process Shape Styles
                         if (!config.shapes) break;

                         const flattenedGroups = getFlattenedComponentsWithAbsolutePositions(slide.components).filter(c => c.component.type === 'diagram');
                         const hasGroupable = flattenedGroups.some(c => ['SEQUENTIAL_FLOW','GROUPING'].includes((c.component as DiagramComponent).archetype));
                         
                         if (hasGroupable) {
                             const shapes = ['rectangle', 'rounded-rectangle', 'circle', 'pill', 'diamond', 'chevron'];
                             const updateGroups = (comps: SlideComponent[]) => {
                                 comps.forEach(comp => {
                                     if(comp.type === 'diagram') {
                                         const d = comp as DiagramComponent;
                                         const list = d.content.sequentialFlow || d.content.grouping;
                                         if (list) {
                                             const currentShape = list[0]?.shape || 'rectangle';
                                             const nextShapeIdx = (shapes.indexOf(currentShape) + 1) % shapes.length;
                                             const nextShape = shapes[nextShapeIdx];
                                             list.forEach((item: any) => item.shape = nextShape);
                                         }
                                     }
                                     if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                         updateGroups((comp as ContainerComponent).children);
                                     }
                                 });
                             };
                             updateGroups(slide.components);
                             applied = true;
                         }
                        break;

                    case 2: // Timeline Markers (Shape, Size, Offset)
                        if (!config.markers) break;

                        const flattenedTimelines = getFlattenedComponentsWithAbsolutePositions(slide.components).filter(c => c.component.type === 'diagram' && (c.component as DiagramComponent).archetype === SlideArchetype.TIMELINE);
                         
                        if (flattenedTimelines.length > 0) {
                             const updateTimelineMarkers = (comps: SlideComponent[]) => {
                                 comps.forEach(comp => {
                                     if (comp.type === 'diagram' && (comp as DiagramComponent).archetype === SlideArchetype.TIMELINE) {
                                         const d = comp as DiagramComponent;
                                         const markers = ['circle', 'square', 'diamond', 'chevron'];
                                         const mIdx = markers.indexOf(d.markerShape || 'circle');
                                         d.markerShape = markers[(mIdx + 1) % markers.length];
                                         
                                         // Vary size slightly to feel different
                                         const sizes = [16, 24, 32];
                                         const sIdx = sizes.indexOf(d.markerSize || 16);
                                         d.markerSize = sizes[(sIdx + 1) % sizes.length];
                                     }
                                     if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                         updateTimelineMarkers((comp as ContainerComponent).children);
                                     }
                                 });
                             };
                             updateTimelineMarkers(slide.components);
                             applied = true;
                         }
                        break;
                    
                    case 3: // Iconography: Cycle icons
                        if (!config.icons) break;

                        const iconPool = AVAILABLE_ICONS;
                        const updateIcons = (comps: SlideComponent[]) => {
                            comps.forEach(comp => {
                                // Shape Icons
                                if (comp.type === 'shape' && (comp as ShapeComponent).shapeType === 'primitive' && (comp as ShapeComponent).icon) {
                                     (comp as ShapeComponent).icon = iconPool[Math.floor(Math.random() * iconPool.length)];
                                }
                                // Diagram Icons
                                if (comp.type === 'diagram') {
                                    const d = comp as DiagramComponent;
                                    const updateListIcons = (list: any[]) => {
                                        if (list) {
                                            list.forEach(item => {
                                                if (item.icon) {
                                                     item.icon = iconPool[Math.floor(Math.random() * iconPool.length)];
                                                }
                                            });
                                        }
                                    };
                                    
                                    if (d.archetype === SlideArchetype.SEQUENTIAL_FLOW) updateListIcons(d.content.sequentialFlow);
                                    if (d.archetype === SlideArchetype.GROUPING) updateListIcons(d.content.grouping);
                                    if (d.archetype === SlideArchetype.TIMELINE) updateListIcons(d.content.timeline); // Some timeline items have icons
                                    if (d.archetype === SlideArchetype.VALUE_PROPOSITION) updateListIcons(d.content.valueProposition?.bulletPoints);
                                }
                                if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                    updateIcons((comp as ContainerComponent).children);
                                }
                            });
                        };
                        updateIcons(slide.components);
                        applied = true;
                        break;
                }
                currentStep++;
                if (!applied) attempts++;
             }
             
             setTouchupStep(currentStep);
             if (applied) newSlides[selectedSlideIndex] = slide;
             return newSlides;
        });
    }, [touchupStep, userAssets, communityAssets, selectedSlideIndex, updateCurrentPresentationSlides]);

    // --- Tweak: Structure & Layout Variations ---
    const handleTweak = useCallback((config: TweakConfig) => {
         updateCurrentPresentationSlides(prevSlides => {
            const newSlides = [...prevSlides];
            const slide = JSON.parse(JSON.stringify(newSlides[selectedSlideIndex]));
            
            let applied = false;
            let currentStep = tweakStep;
            const TOTAL_STEPS = 4;
            let attempts = 0;

            while (!applied && attempts < TOTAL_STEPS) {
                const step = currentStep % TOTAL_STEPS;
                
                switch (step) {
                    case 0: // Orientation
                         if (!config.orientation) break;

                         const flattenedDiags = getFlattenedComponentsWithAbsolutePositions(slide.components).filter(c => c.component.type === 'diagram');
                         const hasOrientable = flattenedDiags.some(c => ['SEQUENTIAL_FLOW','TIMELINE'].includes((c.component as DiagramComponent).archetype));
                         
                         if (hasOrientable) {
                             const flipOrientation = (comps: SlideComponent[]) => {
                                 comps.forEach(comp => {
                                     if (comp.type === 'diagram') {
                                         const d = comp as DiagramComponent;
                                         if (['SEQUENTIAL_FLOW','TIMELINE'].includes(d.archetype)) {
                                             d.orientation = d.orientation === 'vertical' ? 'horizontal' : 'vertical';
                                         }
                                     }
                                     if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                         flipOrientation((comp as ContainerComponent).children);
                                     }
                                 });
                             };
                             flipOrientation(slide.components);
                             applied = true;
                         }
                        break;
                    
                    case 1: // Diagram Archetype
                        if (!config.archetype) break;

                        const flattenedDiagsForSwap = getFlattenedComponentsWithAbsolutePositions(slide.components).filter(c => c.component.type === 'diagram');
                         const swapCandidates = flattenedDiagsForSwap.filter(c => ['SEQUENTIAL_FLOW', 'TIMELINE', 'GROUPING'].includes((c.component as DiagramComponent).archetype));
                         
                         if (swapCandidates.length > 0) {
                             const updateDiagrams = (comps: SlideComponent[]) => {
                                 comps.forEach(comp => {
                                     if (comp.type === 'diagram') {
                                         const d = comp as DiagramComponent;
                                         const currentArch = d.archetype;
                                         
                                         if (currentArch === SlideArchetype.SEQUENTIAL_FLOW && d.content.sequentialFlow) {
                                             d.archetype = SlideArchetype.TIMELINE;
                                             d.content.timeline = d.content.sequentialFlow.map((item: any, i: number) => ({
                                                 date: `Step ${i + 1}`,
                                                 title: item.title,
                                                 description: item.description,
                                                 icon: item.icon
                                             }));
                                             delete d.content.sequentialFlow;
                                         }
                                         else if (currentArch === SlideArchetype.TIMELINE && d.content.timeline) {
                                             d.archetype = SlideArchetype.GROUPING;
                                             d.content.grouping = d.content.timeline.map((item: any) => ({
                                                 header: item.title,
                                                 description: item.description,
                                                 icon: item.icon || 'star'
                                             }));
                                             delete d.content.timeline;
                                         }
                                         else if (currentArch === SlideArchetype.GROUPING && d.content.grouping) {
                                             d.archetype = SlideArchetype.SEQUENTIAL_FLOW;
                                             d.content.sequentialFlow = d.content.grouping.map((item: any) => ({
                                                 title: item.header,
                                                 description: item.description,
                                                 icon: item.icon
                                             }));
                                             delete d.content.grouping;
                                         }
                                     }
                                     if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                         updateDiagrams((comp as ContainerComponent).children);
                                     }
                                 });
                             };
                             updateDiagrams(slide.components);
                             applied = true;
                         }
                        break;
                        
                    case 2: // Timeline Layout Variant
                         if (!config.timelineStyle) break;

                         const flattenedTimelines = getFlattenedComponentsWithAbsolutePositions(slide.components).filter(c => c.component.type === 'diagram' && (c.component as DiagramComponent).archetype === SlideArchetype.TIMELINE);
                         
                         if (flattenedTimelines.length > 0) {
                             const updateTimelineLayout = (comps: SlideComponent[]) => {
                                 comps.forEach(comp => {
                                     if (comp.type === 'diagram' && (comp as DiagramComponent).archetype === SlideArchetype.TIMELINE) {
                                         const d = comp as DiagramComponent;
                                         const variants = ['default', 'alternating', 'cards', 'metro', 'detailed'];
                                         const vIdx = variants.indexOf(d.layoutVariant || 'default');
                                         d.layoutVariant = variants[(vIdx + 1) % variants.length];
                                     }
                                     if (comp.type === 'container' && (comp as ContainerComponent).children) {
                                         updateTimelineLayout((comp as ContainerComponent).children);
                                     }
                                 });
                             };
                             updateTimelineLayout(slide.components);
                             applied = true;
                         }
                        break;
                        
                    case 3: // Theme (Preserved functionality)
                        if (!config.theme) break;

                        if (brandKits.length > 1) {
                             const currentKitIdx = brandKits.findIndex(k => k.colors[0] === slide.palette.primary);
                             const nextKit = brandKits[(currentKitIdx + 1) % brandKits.length];
                             
                             slide.palette = {
                                 background: nextKit.backgrounds[0], 
                                 text: nextKit.colors[4],
                                 primary: nextKit.colors[0],
                                 secondary: nextKit.colors[1],
                                 accent1: nextKit.colors[2],
                                 accent2: nextKit.colors[3]
                             };
                             
                             const contrasted = enforceSlideContrast(slide);
                             slide.palette = contrasted.palette;
                             slide.components = contrasted.components;
                             applied = true;
                         }
                        break;
                }
                currentStep++;
                if (!applied) attempts++;
            }
            
            setTweakStep(currentStep);
            if (applied) newSlides[selectedSlideIndex] = slide;
            return newSlides;
         });
    }, [tweakStep, brandKits, selectedSlideIndex, updateCurrentPresentationSlides]);

    const handleTransform = useCallback(() => {
        if (!activeSlide) return;

        let currentQueue = layoutQueue;
        let nextIndex = layoutQueueIndex;

        // If queue is empty, generate a ranked neighborhood of layout candidates
        if (currentQueue.length === 0) {
            const neighbors = getLayoutNeighborhood(activeSlide, masterTemplates);
            
            if (neighbors.length === 0) {
                 // Fallback to naive shuffle if no structural matches found
                 updateCurrentPresentationSlides(prev => {
                    const newSlides = [...prev];
                    newSlides[selectedSlideIndex] = shuffleSlideLayout(newSlides[selectedSlideIndex]);
                    return newSlides;
                });
                return;
            }
            currentQueue = neighbors;
            setLayoutQueue(neighbors);
            nextIndex = 0;
        } else {
            // Cycle through existing queue
            nextIndex = (layoutQueueIndex + 1) % currentQueue.length;
        }

        setLayoutQueueIndex(nextIndex);
        const targetLayout = currentQueue[nextIndex];

        updateCurrentPresentationSlides(prev => {
            const newSlides = [...prev];
            const currentSlide = newSlides[selectedSlideIndex];
            // Apply the layout to the current slide content
            newSlides[selectedSlideIndex] = applyLayoutToSlide(currentSlide, targetLayout, [...userAssets, ...communityAssets]);
            return newSlides;
        });

    }, [activeSlide, layoutQueue, layoutQueueIndex, masterTemplates, selectedSlideIndex, updateCurrentPresentationSlides, userAssets, communityAssets]);

    const handleRevamp = useCallback(() => {
        if (activeSlide) {
            handleGenerateDesignSuggestions(activeSlide);
        }
    }, [activeSlide, handleGenerateDesignSuggestions]);

    const combinedDesignSuggestions = useMemo(() => {
         return designIdeas.map(d => ({
             template: d.layout,
             templateId: d.layout.id || `ai-${Date.now()}-${Math.random()}`,
             rationale: d.rationale
         }));
    }, [designIdeas]);

    const handleApplyLayout = useCallback((layoutId: string) => {
        const layout = masterTemplates.find(l => l.id === layoutId);
        if (!layout) return;
        updateCurrentPresentationSlides(prev => {
            const currentSlide = prev[selectedSlideIndex];
            // Capture old content for optional adaptation
            const { contentSource, ...oldContent } = currentSlide;
            
            // STRICT REPLACEMENT: Replaces slide with template layout, preserving ID and Palette.
            // Old content is saved to contentSource to enable the "Adapt Content" button.
            const newSlide = { 
                ...layout, 
                id: currentSlide.id, 
                palette: currentSlide.palette,
                contentSource: oldContent
            };
            
            return prev.map((s, i) => i === selectedSlideIndex ? newSlide : s);
        });
        setIsLayoutBrowserOpen(false);
    }, [masterTemplates, selectedSlideIndex, updateCurrentPresentationSlides, userAssets]);

    const handleContextMenuAction = useCallback((action: string) => {
        if (selectedComponentIds.length === 0) return;
        
        switch (action) {
            case 'duplicate':
                handleDuplicateComponent(selectedSlideIndex, selectedComponentIds[0]);
                break;
            case 'copy':
                if (activeSlide) {
                    const componentsToCopy = selectedComponentIds.map(id => findComponentAndParent(activeSlide.components, id).component).filter(Boolean) as SlideComponent[];
                    handleCopy(componentsToCopy);
                }
                break;
            case 'delete':
                updateCurrentPresentationSlides(prev => {
                    const newSlides = [...prev];
                    const slide = { ...newSlides[selectedSlideIndex] };
                    let components = slide.components;
                    
                    let parentIdToSelect: string | undefined = undefined;

                    selectedComponentIds.forEach(id => {
                        // Find parent before deleting
                        const { parent } = findComponentAndParent(components, id);
                        if (parent) parentIdToSelect = parent.id;
                        components = removeComponentFromTree(components, id);
                    });
                    
                    slide.components = components;
                    newSlides[selectedSlideIndex] = slide;
                    
                    if (parentIdToSelect) {
                        setSelectedComponentIds([parentIdToSelect]);
                    } else {
                        setSelectedComponentIds([]);
                    }

                    return newSlides;
                });
                break;
            case 'front': handleLayerComponent(selectedSlideIndex, selectedComponentIds[0], 'front'); break;
            case 'back': handleLayerComponent(selectedSlideIndex, selectedComponentIds[0], 'back'); break;
            case 'forward': handleLayerComponent(selectedSlideIndex, selectedComponentIds[0], 'forward'); break;
            case 'backward': handleLayerComponent(selectedSlideIndex, selectedComponentIds[0], 'backward'); break;
            
            case 'clip-path':
                setClipPathModalState({ isOpen: true, componentId: selectedComponentIds[0], initialValue: (findComponentAndParent(activeSlide.components, selectedComponentIds[0]).component as any)?.clipPath || '' });
                break;
            case 'edit-svg':
                const comp = findComponentAndParent(activeSlide.components, selectedComponentIds[0]).component as ShapeComponent;
                setCustomSvgModalState({ isOpen: true, componentId: selectedComponentIds[0], svgData: comp.svgData || '', preserveFills: !!comp.preserveFills });
                break;
            case 'save-preset':
                 const shape = findComponentAndParent(activeSlide.components, selectedComponentIds[0]).component as ShapeComponent;
                 if (shape.shapeType === 'customSvg' && shape.svgData) {
                    setSaveSvgPresetState({ isOpen: true, svgCode: shape.svgData, preserveFills: !!shape.preserveFills });
                 }
                break;
            case 'edit-mermaid':
                setMermaidEditorState({ isOpen: true, componentId: selectedComponentIds[0] });
                break;
            case 'add-to-kit':
                setAddToKitState({ templateId: activeSlide.id! });
                break;
        }
        setContextMenu(null);
    }, [selectedComponentIds, selectedSlideIndex, activeSlide, updateCurrentPresentationSlides, handleDuplicateComponent, handleCopy, handleLayerComponent, setSelectedComponentIds, setClipPathModalState, setCustomSvgModalState, setSaveSvgPresetState, setMermaidEditorState, setAddToKitState, setContextMenu]);

    const handleCloseDesignIdeas = () => clearDesignIdeas();
    
    const handleThemeSelect = (kit: any) => {
        if (!activePresentationId) return;
        const isDark = isColorDark(activeSlide.palette.background);
        handleApplyBrandKitToPresentation(activePresentationId, kit.id, isDark ? 'dark' : 'light');
    };

    return (
        <div className="flex h-full bg-gray-50 dark:bg-gray-900">
            {showSidebar && (
                <SlideThumbnailSidebar
                    slides={presentation.slides}
                    selectedSlideIndex={selectedSlideIndex}
                    setSelectedSlideIndex={setSelectedSlideIndex}
                    onAddSlideClick={() => setIsAddSlideModalOpen(true)}
                    onDeleteSlide={(index) => {
                         updateCurrentPresentationSlides(prev => prev.filter((_, i) => i !== index));
                         if (selectedSlideIndex >= index && selectedSlideIndex > 0) setSelectedSlideIndex(prev => prev - 1);
                    }}
                    onDuplicateSlide={(index) => {
                        handleDuplicateSlide(index);
                        setSelectedSlideIndex(index + 1);
                    }}
                    onReorderSlides={(newSlides, newIndex) => {
                         updateCurrentPresentationSlides(newSlides);
                         setSelectedSlideIndex(newIndex);
                    }}
                    onUpdateSlideTitle={() => {}}
                    onFindTemplates={() => {}}
                    onSaveSlideAsTemplate={() => {}}
                    onOpenSaveAsLayoutModal={() => {}} 
                    onModifyDesign={(idx) => { setSelectedSlideIndex(idx); handleGenerateDesignSuggestions(presentation.slides[idx]); }}
                    onViewStoryClick={() => onViewStoryClick && onViewStoryClick()}
                    onDownloadSlide={(index) => downloadJson(presentation.slides[index], `slide-${index + 1}.json`)}
                    storyline={null}
                    width={200}
                />
            )}

            <div className="flex-1 flex flex-col relative overflow-hidden">
                <div 
                    className="flex-1 overflow-hidden relative bg-gray-200 dark:bg-gray-800 flex items-center justify-center p-8"
                    onMouseDown={handleCanvasMouseDown}
                >
                    <SlideDisplay
                        slideData={activeSlide}
                        brandKit={activeBrandKit}
                        isEditable={true}
                        onDirectUpdate={(path, value) => handleUpdateSelectedComponentProperty(path, value, true)}
                        innerRef={slideContentRef}
                        onEmptyContainerClick={(containerId) => {
                            setSelectedComponentIds([containerId]);
                            setIsInsertHubOpen(true);
                        }}
                    >
                         {/* Content Adapt Button Overlay */}
                         {activeSlide && activeSlide.contentSource && (
                            <div className="absolute top-6 right-6 z-50 animate-subtle-fade-in">
                                <button
                                    onClick={handleAdaptContent}
                                    disabled={isAdaptingContent}
                                    className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full shadow-lg shadow-indigo-500/30 font-bold text-sm transition-all transform hover:scale-105 active:scale-95 border border-white/20 backdrop-blur-md"
                                >
                                    {isAdaptingContent ? (
                                        <>
                                            <Icon name="arrow-path" className="w-4 h-4 animate-spin" />
                                            <span>Adapting...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Icon name="sparkles" className="w-4 h-4 text-yellow-300" />
                                            <span>Adapt Content to Layout</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        )}

                         {marqueeRect && (
                            <div 
                                className="absolute border border-violet-500 bg-violet-500/20 pointer-events-none z-50"
                                style={{
                                    left: `${Math.min(marqueeRect.startX, marqueeRect.endX)}%`,
                                    top: `${Math.min(marqueeRect.startY, marqueeRect.endY)}%`,
                                    width: `${Math.abs(marqueeRect.endX - marqueeRect.startX)}%`,
                                    height: `${Math.abs(marqueeRect.endY - marqueeRect.startY)}%`
                                }}
                            />
                        )}
                        
                         {activeSlide && getFlattenedComponentsWithAbsolutePositions(activeSlide.components).map(({ component, path, absolutePosition, absoluteSize }) => {
                            const isSelected = selectedComponentIds.includes(component.id);
                            const isNested = path.includes('.children');

                            if (!isSelected) {
                                return (
                                    <div 
                                        key={component.id}
                                        className="absolute hover:outline hover:outline-1 hover:outline-violet-400 hover:outline-dashed cursor-pointer z-10"
                                        style={{
                                            left: `${absolutePosition.x}%`,
                                            top: `${absolutePosition.y}%`,
                                            width: `${absoluteSize.width}%`,
                                            height: `${absoluteSize.height}%`,
                                            transform: component.transform ? `rotate(${component.transform.rotation || 0}deg)` : undefined
                                        }}
                                        onMouseDown={(e) => handleComponentMouseDown(e, component.id)}
                                        onDoubleClick={(e) => handleComponentDoubleClick(e, component.id)}
                                        onContextMenu={(e) => handleComponentContextMenu(e, component.id)}
                                    />
                                );
                            }

                            return (
                                <div 
                                    key={component.id}
                                    className="absolute outline outline-2 outline-violet-500 z-20"
                                    style={{
                                        left: `${absolutePosition.x}%`,
                                        top: `${absolutePosition.y}%`,
                                        width: `${absoluteSize.width}%`,
                                        height: `${absoluteSize.height}%`,
                                        transform: component.transform ? `rotate(${component.transform.rotation || 0}deg)` : undefined,
                                        cursor: isNested ? 'default' : 'move'
                                    }}
                                    onMouseDown={(e) => handleComponentMouseDown(e, component.id)}
                                    onContextMenu={(e) => handleComponentContextMenu(e, component.id)}
                                >
                                    {!isNested && ['tl', 't', 'tr', 'r', 'br', 'b', 'bl', 'l'].map(h => (
                                        <div
                                            key={h}
                                            className="absolute w-2.5 h-2.5 bg-white border border-violet-500 rounded-full z-30"
                                            style={{
                                                top: h.includes('t') ? '-5px' : h.includes('b') ? 'calc(100% - 5px)' : 'calc(50% - 5px)',
                                                left: h.includes('l') ? '-5px' : h.includes('r') ? 'calc(100% - 5px)' : 'calc(50% - 5px)',
                                                cursor: `${h}-resize`
                                            }}
                                            onMouseDown={(e) => handleResizeHandleMouseDown(e, component.id, h)}
                                        />
                                    ))}
                                </div>
                            );
                        })}
                    </SlideDisplay>

                    <AddComponentToolbar
                        onOpenLayoutBrowser={() => setIsLayoutBrowserOpen(true)}
                        onOpenThemePicker={() => {}}
                        onApplyLayout={handleApplyLayout}
                        onApplyTheme={() => {}}
                        onOpenDesignIdeas={handleRevamp}
                        onOpenInsertHub={() => setIsInsertHubOpen(true)}
                        isDesignIdeasLoading={isGeneratingIdeas}
                        onTransform={handleTransform}
                        onTouchup={handleTouchup}
                        onTweak={handleTweak}
                        onToggleDesignPanel={() => setIsDesignPanelOpen(!isDesignPanelOpen)}
                        isDesignPanelOpen={isDesignPanelOpen}
                        onInspectLayouts={() => setIsLayoutInspectorOpen(true)}
                    />
                    
                    <ThemeSelectorFab 
                        brandKits={brandKits} 
                        onSelect={handleThemeSelect} 
                        currentKitId={presentation.brandKitId} 
                    />
                </div>
            </div>

            {isDesignPanelOpen && (
                <div className="w-80 bg-[#111827] border-l border-white/10 flex-shrink-0 flex flex-col">
                     <RightPanel
                        activeSlide={activeSlide || { palette: { background: '#fff', text: '#000', primary: '#000', secondary: '#000' }, components: [] } as any}
                        activeBrandKit={activeBrandKit}
                        selectedComponents={selectedComponents}
                        onUpdateSelectedComponentText={(text) => {
                             const parsed = parseTextboxString(text);
                             if (parsed.header !== undefined) handleUpdateSelectedComponentProperty('header', parsed.header, true);
                             if (parsed.paragraph !== undefined) handleUpdateSelectedComponentProperty('paragraph', parsed.paragraph, true);
                        }}
                        onUpdateSelectedComponentData={(data) => handleUpdateSelectedComponentProperty('data', data)}
                        onUpdateSelectedComponentStyle={(prop, val) => handleUpdateSelectedComponentProperty(prop, val)}
                        onUpdateSelectedComponentProperty={handleUpdateSelectedComponentProperty}
                        onVaryComponent={(id, action) => {
                             const comp = selectedComponents.find(c => c.id === id);
                             if (comp) {
                                 if (comp.type === 'diagram') handleVaryDiagram(selectedSlideIndex, id, action as any);
                                 if (comp.type === 'table') handleVaryTable(selectedSlideIndex, id, action as any);
                                 if (comp.type === 'graph') handleVaryGraph(selectedSlideIndex, id, action as any);
                             }
                        }}
                        onUpdateSlideProperty={(path, value) => {
                            updateCurrentPresentationSlides(prev => {
                                return prev.map((slide, i) => {
                                    if (i !== selectedSlideIndex) return slide;
                                    return setNestedProperty(slide, path, value);
                                });
                            });
                        }}
                        onOpenAssetPicker={() => setIsInsertHubOpen(true, 'media')}
                        onOpenComponentImagePicker={() => setIsInsertHubOpen(true, 'media')}
                        onOpenTimelineItemImagePicker={() => setIsInsertHubOpen(true, 'media')}
                        onOpenProcessItemImagePicker={() => setIsInsertHubOpen(true, 'media')}
                        onOpenGroupItemImagePicker={() => setIsInsertHubOpen(true, 'media')}
                        onOpenSaveSvgPresetModal={(svgCode, preserveFills) => setSaveSvgPresetState({ isOpen: true, svgCode, preserveFills })}
                        onEditCustomSvg={() => {
                            const comp = findComponentAndParent(activeSlide.components, selectedComponentIds[0]).component as ShapeComponent;
                            setCustomSvgModalState({ isOpen: true, componentId: selectedComponentIds[0], svgData: comp.svgData || '', preserveFills: !!comp.preserveFills });
                        }}
                        onOpenLayoutBrowser={() => setIsLayoutBrowserOpen(true)}
                        onShuffleLayout={handleTransform}
                     />
                </div>
            )}
            
            {/* Global Modals */}
             {isInsertHubOpen && presentation && (
                <InsertHubModal
                    isOpen={isInsertHubOpen}
                    onClose={() => setIsInsertHubOpen(false)}
                    // Pass the calculated targetContainerId so insertion happens inside the selected container
                    onAddComponent={(type, subType) => handleAddComponent(type, subType, targetContainerId, selectedSlideIndex)}
                    onAddSlides={(slides) => {
                         updateCurrentPresentationSlides(prev => {
                             const newSlides = [...prev];
                             const insertIndex = selectedSlideIndex + 1;
                             newSlides.splice(insertIndex, 0, ...slides);
                             return newSlides;
                         });
                         setIsInsertHubOpen(false);
                    }}
                    onAddBlankSlide={() => {
                         const newSlide = { ...activeSlide, id: `slide-${Date.now()}`, components: [] };
                         updateCurrentPresentationSlides(prev => {
                             const newSlides = [...prev];
                             const insertIndex = selectedSlideIndex + 1;
                             newSlides.splice(insertIndex, 0, newSlide);
                             return newSlides;
                         });
                         setIsInsertHubOpen(false);
                    }}
                    presentation={presentation}
                    initialSection={insertHubInitialSection}
                    initialSearchTerm={insertHubInitialSearchTerm}
                />
            )}

            {contextMenu && (
                <ContextMenu x={contextMenu.x} y={contextMenu.y} onClose={() => setContextMenu(null)}>
                    {selectedComponentIds.length === 1 && (
                        <>
                            <ContextMenuItem onClick={() => handleContextMenuAction('front')} icon="arrow-up">Bring to Front</ContextMenuItem>
                            <ContextMenuItem onClick={() => handleContextMenuAction('forward')} icon="chevron-up">Bring Forward</ContextMenuItem>
                            <ContextMenuItem onClick={() => handleContextMenuAction('backward')} icon="chevron-down">Send Backward</ContextMenuItem>
                            <ContextMenuItem onClick={() => handleContextMenuAction('back')} icon="arrow-down">Send to Back</ContextMenuItem>
                            <div className="my-1 border-t border-white/10" />
                            {selectedComponents[0].type === 'image' && (
                                <ContextMenuItem onClick={() => handleContextMenuAction('clip-path')} icon="scissors">Clip Path</ContextMenuItem>
                            )}
                             {selectedComponents[0].type === 'shape' && (selectedComponents[0] as ShapeComponent).shapeType === 'customSvg' && (
                                <>
                                    <ContextMenuItem onClick={() => handleContextMenuAction('edit-svg')} icon="pencil">Edit SVG Code</ContextMenuItem>
                                    <ContextMenuItem onClick={() => handleContextMenuAction('save-preset')} icon="star">Save as Preset</ContextMenuItem>
                                </>
                            )}
                            {selectedComponents[0].type === 'mermaid' && (
                                <ContextMenuItem onClick={() => handleContextMenuAction('edit-mermaid')} icon="share">Edit Diagram</ContextMenuItem>
                            )}
                             <div className="my-1 border-t border-white/10" />
                        </>
                    )}
                    <ContextMenuItem onClick={() => handleContextMenuAction('duplicate')} icon="plus-circle">Duplicate</ContextMenuItem>
                    <ContextMenuItem onClick={() => handleContextMenuAction('copy')} icon="paper-clip">Copy</ContextMenuItem>
                    <ContextMenuItem onClick={() => handleContextMenuAction('delete')} isDestructive icon="trash">Delete</ContextMenuItem>
                </ContextMenu>
            )}

            <LayoutBrowserModal 
                isOpen={isLayoutBrowserOpen} 
                onClose={() => setIsLayoutBrowserOpen(false)} 
                onSelectLayout={handleApplyLayout} 
            />
            {activeSlide && (
                <LayoutInspectorModal 
                    isOpen={isLayoutInspectorOpen}
                    onClose={() => setIsLayoutInspectorOpen(false)}
                    activeSlide={activeSlide}
                />
            )}
            <AddSlideModal 
                isOpen={isAddSlideModalOpen}
                onClose={() => setIsAddSlideModalOpen(false)}
                presentation={presentation}
                onAddSlides={(slides) => {
                    const newIndex = presentation.slides.length;
                    updateCurrentPresentationSlides(prev => [...prev, ...slides]);
                    setSelectedSlideIndex(newIndex);
                }}
                onAddBlankSlide={() => {
                    if (activeSlide) {
                        const newIndex = presentation.slides.length;
                        updateCurrentPresentationSlides(prev => [...prev, {id: `slide-${Date.now()}`, name: 'New Slide', palette: activeSlide.palette, components: []}]);
                        setSelectedSlideIndex(newIndex);
                    }
                }}
            />
            <AddToKitModal />
            
            {clipPathModalState.isOpen && (
                <ClipPathModal 
                    isOpen={clipPathModalState.isOpen} 
                    onClose={() => setClipPathModalState({ isOpen: false, componentId: '', initialValue: '' })}
                    initialValue={clipPathModalState.initialValue}
                    onSave={(val) => handleUpdateSelectedComponentProperty('clipPath', val)}
                />
            )}
            
            {customSvgModalState.isOpen && (
                <CustomSvgModal
                    isOpen={customSvgModalState.isOpen}
                    onClose={() => setCustomSvgModalState({ ...customSvgModalState, isOpen: false })}
                    initialSvg={customSvgModalState.svgData}
                    initialPreserveFills={customSvgModalState.preserveFills}
                    onSave={(svgData, preserveFills) => {
                         handleUpdateSelectedComponentProperty('svgData', svgData);
                         handleUpdateSelectedComponentProperty('preserveFills', preserveFills);
                    }}
                    onSavePreset={(name, svgCode, preserveFills) => {
                         handleSaveSvgPreset(name, svgCode, preserveFills);
                    }}
                />
            )}
            
            {saveSvgPresetState.isOpen && (
                <SaveSvgPresetModal
                    isOpen={saveSvgPresetState.isOpen}
                    onClose={() => setSaveSvgPresetState({ ...saveSvgPresetState, isOpen: false })}
                    onSave={(name) => handleSaveSvgPreset(name, saveSvgPresetState.svgCode, saveSvgPresetState.preserveFills)}
                />
            )}
            
             {mermaidEditorState.isOpen && (
                <MermaidEditorModal
                    isOpen={mermaidEditorState.isOpen}
                    onClose={() => setMermaidEditorState({ isOpen: false, componentId: '' })}
                    component={findComponentAndParent(activeSlide.components, mermaidEditorState.componentId).component as any}
                    onSave={(code) => handleUpdateSelectedComponentProperty('mermaidCode', code)}
                    palette={activeSlide.palette}
                />
            )}
             
             {templateIdeasError && (
                <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-red-600 text-white px-4 py-2 rounded-lg shadow-lg z-50 animate-subtle-fade-in">
                    {templateIdeasError}
                </div>
             )}

            {isGeneratingIdeas && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
                    <div className="bg-white dark:bg-[#1F2437] p-6 rounded-lg shadow-xl flex flex-col items-center">
                        <div className="w-12 h-12 border-4 border-t-transparent border-violet-500 rounded-full animate-spin mb-4"></div>
                        <p className="text-gray-800 dark:text-gray-200 font-semibold">Generating Design Ideas...</p>
                    </div>
                </div>
            )}
            
            {/* Design Ideas Modal */}
            <TemplateIdeasModal
                isOpen={designIdeas.length > 0}
                onClose={handleCloseDesignIdeas}
                suggestions={combinedDesignSuggestions}
                onApply={(template) => {
                    try {
                        const layout = isDeck(template) ? template.slides[0] : template;
                        
                        updateCurrentPresentationSlides(prev => {
                            const currentSlide = prev[selectedSlideIndex];
                            
                            // Capture old content for optional adaptation
                            const { contentSource, ...oldContent } = currentSlide;
                            
                            // STRICT REPLACEMENT: Use template directly, preserve ID and Palette.
                            // Old content is saved to contentSource to enable the "Adapt Content" button.
                            const newSlide = {
                                ...layout,
                                id: currentSlide.id,
                                palette: currentSlide.palette,
                                contentSource: oldContent
                            };
                            return prev.map((s, i) => i === selectedSlideIndex ? newSlide : s);
                        });
                    } catch (error) {
                        console.error("Failed to apply layout:", error);
                    } finally {
                        handleCloseDesignIdeas();
                    }
                }}
                onRefresh={handleRevamp}
                isLoading={isGeneratingIdeas}
                isApplying={isApplyingLayout}
                error={templateIdeasError}
                slide={activeSlide}
            />
        </div>
    );
};
