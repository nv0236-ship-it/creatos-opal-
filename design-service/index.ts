// Export types first to avoid circular dependency issues
export * from './types';

// Export constants and assets
export { 
    INITIAL_SLIDE_DATA, SLIDE_CATEGORY_CORPUS, BRAND_KIT_EDITOR_POSITIONS, BRAND_KIT_EDITOR_SHAPE_RADII, 
    BRAND_KIT_EDITOR_SHAPE_SHADOWS, BRAND_KIT_EDITOR_COLOR_LABELS, BRAND_KIT_EDITOR_BG_LABELS, FONT_OPTIONS,
    STATIC_COMPONENT_SUGGESTIONS, AVAILABLE_ICONS, CATEGORY_SYNONYMS
} from './constants';
export * from './assets';

// Export Utils
export { 
    getSlideTitle, isDeck, isSlide, mergeSlideContentWithTemplate, categorizePresentation, 
    determineStructuralArchetype, stringifyTextbox, parseTextboxString, setNestedProperty, 
    getNestedProperty, convertSlideToSemanticColors, rehydrateSlideWithTheme, findComponentAndParent, 
    removeComponentFromTree, getFlattenedComponentsWithAbsolutePositions, rebalanceContainerChildren, 
    rethemeContainers, convertSlideToLayout, duplicateComponentRecursively, inferSlideCount, 
    neutralizeTextContent, getTextColorForBackground, processDataUrl, getStructuralHash, 
    getSlideStructuralInfo, deepMerge, getOpacityFromColor, applyOpacityToColor, getBaseColor,
    getSearchableContentSummary, applyLayoutToSlide, shuffleSlideLayout, isColorDark, checkAndFixPalette,
    enforceSlideContrast, enrichTemplateWithConstraints, calculateTextCapacity,
    getSlideCapacity, getSlideContentCount, analyzeLayoutStructure, getLayoutNeighborhood, explainLayoutRanking,
    identifySourceLayout, generateLayoutProfile, downloadJson
} from './utils';

// Export Services - Use wildcard to avoid named export maintenance errors
export * from './geminiService';

// Export Templates & Layouts
export * from './inspiration-prompts';
export * from './public-templates';
export * from './internal-community-templates';
export * from './external-community-templates';
export * from './community-templates';
export * from './master-layouts';
export * from './layout-agent';

// Export SVG Logic
export { 
    sanitizeSvg, processSvgForTheme, makeSvgScalable, processAndScaleSvgForEditor 
} from './sanitizer';

export * from './svg-presets';
export * from './ppt-export';
export * from './ppt-export-utils';
export * from './diagram-layouts';
export * from './default-templates';
export * from './ai-powered-deck';
export * from './pdf-utils';
export * from './pptx-utils';