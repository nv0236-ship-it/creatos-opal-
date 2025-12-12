
export type IconName = 'sparkles' | 'plus' | 'upload' | 'collection' | 'download' | 'image' | 'play' | 'home' | 'book-open' | 'puzzle-piece' | 'chevron-right' | 'chevron-left' | 'ellipsis-vertical' | 'layout' | 'text-size' | 'star' | 'chart' | 'share' | 'view-columns' | 'check' | 'search' | 'x' | 'trash' | 'star-solid' | 'arrows-right-left' | 'chevron-down' | 'chevron-up' | 'crown' | 'undo' | 'redo' | 'history' | 'chat-bubble-left-right' | 'sun' | 'moon' | 'paper-clip' | 'globe-alt' | 'arrow-up' | 'plus-circle' | 'arrow-right' | 'gear' | 'lightbulb' | 'arrow-path' | 'list-bullet' | 'pencil' | 'lock-closed' | 'device' | 'question-mark-circle' | 'user' | 'check-circle' | 'scissors' | 'arrow-down' | 'eye' | 'eye-slash' | 'minus' | 'microphone' | 'rocket' | 'dice' | 'sliders' | 'cloud-arrow-up' | 'paint-brush' | 'copy' | 'information-circle' | 'envelope' | 'phone' | 'bell' | 'calendar' | 'video-camera' | 'chat-bubble-oval-left' | 'hashtag' | 'briefcase' | 'presentation-chart-bar' | 'currency-dollar' | 'credit-card' | 'document-text' | 'folder' | 'archive-box' | 'clipboard' | 'printer' | 'calculator' | 'server' | 'database' | 'desktop-computer' | 'code-bracket' | 'terminal' | 'wifi' | 'cpu-chip' | 'filter' | 'sort-ascending' | 'sort-descending' | 'menu' | 'refresh' | 'external-link' | 'link' | 'flag' | 'bookmark' | 'thumb-up' | 'thumb-down' | 'heart' | 'map-pin' | 'clock' | 'fire' | 'truck' | 'gift' | 'shield-check' | 'exclamation-triangle' | 'exclamation-circle' | 'cursor-arrow-rays';

export type View = 'HOME' | 'MY_PROJECTS' | 'TEMPLATE_LIBRARY' | 'BRAND_HUB' | 'EDITOR' | 'INTEGRATIONS' | 'TOOLS' | 'KNOWLEDGE_BASE';

export interface BaseComponent {
    id: string;
    parentId?: string;
    position: { x: number; y: number };
    size: { width: number; height: number };
    rotation?: number;
    transform?: { rotation: number };
}

export interface TextBoxComponent extends BaseComponent {
    type: 'textbox';
    header?: string;
    paragraph?: string;
    bulletPoints?: string[];
    fontSize?: number;
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    color?: string;
    backgroundColor?: string;
    fontFamily?: string;
    fontWeight?: number | string;
    fontStyle?: string;
    constraints?: {
        maxCharacters?: number;
        maxLines?: number;
        recommendedLimit?: number;
    };
}

export interface ImageComponent extends BaseComponent {
    type: 'image';
    src: string;
    alt: string;
    clipPath?: string;
    objectFit?: 'contain' | 'cover';
    effects?: { opacity?: number; blur?: number };
    contentScale?: { x: number; y: number };
}

export interface GraphComponent extends BaseComponent {
    type: 'graph';
    graphType: 'bar' | 'line' | 'pie' | 'funnel' | 'scatter' | 'radar' | 'treemap' | 'sunburst' | 'gauge' | 'heatmap' | 'candlestick' | 'pictorialBar';
    title?: string;
    data: {
        labels: string[];
        datasets: { label: string; values: (number | any)[]; color?: string }[];
        indicator?: { name: string; max: number }[];
    };
    orientation?: 'vertical' | 'horizontal';
    stacking?: 'none' | 'stacked' | 'percent';
    variant?: 'pie' | 'donut';
    colors?: string[];
    fontSize?: number;
    border?: { width: number; style: 'solid' | 'dashed' | 'dotted'; color: string };
    labelDisplay?: 'value' | 'percentage' | 'none';
}

export interface AccentProfile {
    visible: boolean;
    shape: 'circle' | 'square' | 'diamond' | 'star' | 'triangle' | 'hexagon';
    position: 'top-left' | 'top-center' | 'top-right' | 'middle-left' | 'middle-center' | 'middle-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    size: number;
    color: string;
    offsetX: number;
    offsetY: number;
    contentMode: 'none' | 'number' | 'icon' | 'image';
    contentColor: string;
    icon?: IconName;
    image?: string;
}

export interface DiagramComponent extends BaseComponent {
    type: 'diagram';
    archetype: string;
    title: string;
    content: any;
    primaryColor?: string;
    secondaryColor?: string;
    textColor?: string;
    fontSize?: number;
    orientation?: 'vertical' | 'horizontal';
    layoutVariant?: string;
    markerShape?: string;
    markerSize?: number;
    markerOffset?: number;
    contentScale?: { x: number; y: number };
    accentProfile?: AccentProfile;
}

export interface TableComponent extends BaseComponent {
    type: 'table';
    title?: string;
    rows: { cells: { text: string; bold?: boolean; italic?: boolean; align?: string; colSpan?: number; rowSpan?: number }[] }[];
    headerRowCount?: number;
    fontSize?: number;
    zebra?: boolean;
    border?: { width: number; style: 'solid' | 'dashed' | 'dotted'; color: string };
}

export interface GanttChartComponent extends BaseComponent {
    type: 'gantt';
    title?: string;
    tasks: { id: string; name: string; start: string; end: string; progress: number }[];
    fontSize?: number;
}

export interface ShapeComponent extends BaseComponent {
    type: 'shape';
    shapeType: 'primitive' | 'customSvg';
    primitiveShape?: 'rectangle' | 'rounded-rectangle' | 'circle' | 'pill' | 'diamond' | 'chevron' | 'triangle' | 'trapezium' | 'oval' | 'line' | 'star' | 'rhombus';
    svgData?: string;
    color?: string;
    border?: { width: number; style: 'solid' | 'dashed' | 'dotted'; color: string };
    borderRadius?: string;
    preserveFills?: boolean;
    icon?: IconName;
    iconColor?: string;
}

export interface MermaidComponent extends BaseComponent {
    type: 'mermaid';
    mermaidCode: string;
}

export interface ContainerComponent extends BaseComponent {
    type: 'container';
    cellId?: string;
    children: SlideComponent[];
    layoutConfig?: { type: 'vertical' | 'horizontal' | 'grid'; gap?: number };
    border?: { width: number; style: 'solid' | 'dashed'; color: string };
    backgroundColor?: string;
    borderRadius?: string;
    backgroundImage?: { url: string; overlayOpacity?: number };
    shape?: 'rectangle' | 'oval' | 'diamond' | 'chevron-horizontal' | 'chevron-vertical';
    placeholderText?: string;
}

export type SlideComponent = TextBoxComponent | ImageComponent | GraphComponent | DiagramComponent | TableComponent | GanttChartComponent | ShapeComponent | MermaidComponent | ContainerComponent;

export interface Palette {
    background: string;
    text: string;
    primary: string;
    secondary: string;
    accent1?: string;
    accent2?: string;
}

export interface Comment {
    id: string;
    text: string;
    author: string;
    avatarUrl: string;
    isResolved: boolean;
}

export interface LayoutProfile {
    slotCount: number;
    orientation: 'horizontal' | 'vertical' | 'grid';
    hasHeader: boolean;
    hasFooter: boolean;
    isDiagram: boolean;
    diagramArchetype?: string;
}

export interface SlideData {
    id?: string;
    name?: string;
    description?: string;
    categories?: string[];
    sourceTemplateId?: string;
    source?: 'user' | 'community' | 'internal' | 'external';
    isPublic?: boolean;
    isMaster?: boolean;
    isFavorite?: boolean;
    isPremium?: boolean;
    palette: Palette;
    backgroundImage?: { url?: string; overlayOpacity?: number };
    components: SlideComponent[];
    createdAt?: string;
    viewCount?: number;
    tags?: string[];
    componentSummary?: string;
    comments?: Comment[];
    
    // For layouts and matching
    layoutProfile?: LayoutProfile; // Pre-calculated structural info
    matchedLayoutId?: string; // The ID of the master layout this template structurally matches
    fit?: string[];
    heroTypes?: string[];
    
    // For Content Porting
    contentSource?: SlideData; // Snapshot of the slide content before the last layout application
}

export interface Version {
    id: string;
    name: string;
    createdAt: number;
    slides: SlideData[];
}

export interface StorylineSection {
    id?: string;
    sectionTitle: string;
    slides: StorylineItem[];
}

export interface StorylineItem {
    id?: string;
    topic: string;
    details: string[];
    category: string;
    contentType?: 'Text' | 'Image' | 'Chart' | 'Diagram';
    layout?: 'Standard' | 'Full Bleed' | 'Two Column' | 'Three Column' | 'Featured Left' | 'Featured Right' | 'Headline';
    diagramArchetype?: string;
}

export interface Presentation {
    id: string;
    name: string;
    slides: SlideData[];
    lastModified: string;
    type: 'presentation' | 'deck';
    isCollaborative: boolean;
    neoConversation?: NeoMessage[];
    brandKitId?: string;
    sourceTemplateId?: string;
    history?: Version[];
    isFavorite?: boolean;
    categories?: string[];
    source?: 'user' | 'community' | 'internal' | 'external';
    isPublic?: boolean;
    isPremium?: boolean;
    createdAt?: string;
    viewCount?: number;
    tags?: string[];
    componentSummary?: string;
    storyline?: StorylineSection[];
}

export interface Asset {
    id?: string;
    url: string;
    keywords: string[];
    category?: string;
    type?: 'image' | 'video' | 'icon';
    source?: 'user' | 'community' | 'stock';
    createdAt?: string;
    viewCount?: number;
    isFavorite?: boolean;
    isPublic?: boolean;
}

export interface SourceDocument {
    id: string;
    name: string;
    type: 'pdf' | 'ppt' | 'image';
    originalAssetId: string;
    extractedSlides: SlideData[];
    createdAt: string;
    status: 'processing' | 'ready' | 'error';
    thumbnailUrl?: string;
    totalPages?: number;
    processedPages?: number;
}

export interface MasterElementPosition {
    visible: boolean;
    position: 'top-left' | 'top-center' | 'top-right' | 'bottom-left' | 'bottom-center' | 'bottom-right';
    text?: string;
}

export interface BrandKit {
    id: string;
    name: string;
    colors: string[];
    backgrounds: string[];
    typography: { heading: string; body: string };
    logoUrl: string | null;
    logoLightUrl: string | null;
    masterLayouts: string[];
    masterElements: {
        logo: MasterElementPosition;
        date: MasterElementPosition;
        slideNumber: MasterElementPosition;
        customFooter?: MasterElementPosition;
    };
    shapeStyle: { borderRadius: string; shadow: 'shadow-none' | 'shadow-sm' | 'shadow-md' | 'shadow-lg' | 'shadow-xl' };
    iconography: { style: 'outline' | 'solid'; color: 'primary' | 'secondary' | 'text' };
    owner_id?: string;
    is_public?: boolean;
}

export interface UserProfile {
    id?: string;
    name: string;
    email?: string;
    jobRole?: string;
    avatarUrl: string;
    theme: 'light' | 'dark';
    communityScope?: 'public' | 'organization';
    showThirdPartyTemplates?: boolean;
    teamMembers?: string[];
    plan: 'free' | 'pro' | 'enterprise';
    aiCredits: number;
    layoutGridStyle?: { color: string; width: number; style: 'solid' | 'dashed' };
    developerMode?: boolean;
    isAdmin?: boolean;
    dataSource?: 'local' | 'cloud';
}

export interface SvgPreset {
    id: string;
    name: string;
    svgCode: string;
    preserveFills: boolean;
}

export type AllowedComponentType = 'Textbox' | 'Image' | 'Graph' | 'Table' | 'Diagram' | 'Shape';

export interface AgentRuleSet {
    id: string;
    name: string;
    triggerKeywords: string[];
    componentMode: 'allow' | 'deny';
    allowedComponents: AllowedComponentType[];
    allowedDiagrams?: string[];
    layoutMode: 'allow' | 'deny';
    layoutIds: string[];
    templateIds: string[];
}

export interface AppState {
    presentations: Presentation[];
    userSlideTemplates: SlideData[];
    masterTemplates: SlideData[];
    userDeckTemplates: Presentation[];
    communitySlideTemplates: SlideData[];
    communityDeckTemplates: Presentation[];
    brandKits: BrandKit[];
    userAssets: Asset[];
    userProfile: UserProfile;
    userCategories: string[];
    userSvgPresets: SvgPreset[];
    agentRuleSets: AgentRuleSet[];
}

export interface TemplateSuggestion {
    template: SlideData | Presentation;
    templateId: string;
    rationale: string;
}

export interface RankedLayoutSuggestion {
    layout: SlideData;
    score: number;
    rationale: string;
    rank?: number;
    category?: 'primary' | 'alternative' | 'fallback';
}

export interface AISuggestion {
    id: string;
    text: string;
    icon: IconName;
    prompt: string;
}

export interface NeoMessage {
    id: string;
    role: 'user' | 'model';
    content: {
        text?: string;
        toolResults?: any[];
        ui?: { type: 'layoutSuggestions', layouts: SlideData[] } | any;
    };
    toolOutput?: any;
}

export type ToolName = 'EditorAgentTool';

export interface ToolCall {
    toolName: ToolName;
    args: any;
}

export interface ToolResult {
    toolName: ToolName;
    output: { success: boolean; message: string; [key: string]: any };
}

export enum SlideArchetype {
    QUOTE = 'QUOTE',
    BULLETED_LIST = 'BULLETED_LIST',
    BULLETED_LIST_WITHOUT_HEADER = 'BULLETED_LIST_WITHOUT_HEADER',
    SEQUENTIAL_FLOW = 'SEQUENTIAL_FLOW',
    GROUPING = 'GROUPING',
    COMPARISON = 'COMPARISON',
    SWOT = 'SWOT',
    MATRIX = 'MATRIX',
    TIMELINE = 'TIMELINE',
    FUNNEL = 'FUNNEL',
    PYRAMID = 'PYRAMID',
    VENN = 'VENN',
    ORGANIZATION_CHART = 'ORGANIZATION_CHART',
    FLOW_CHART = 'FLOW_CHART',
    CASE_STUDY = 'CASE_STUDY',
    VALUE_PROPOSITION = 'VALUE_PROPOSITION',
    PRODUCT_ROADMAP = 'PRODUCT_ROADMAP',
    GANTT = 'GANTT'
}

export const DIAGRAM_ARCHETYPE_NAMES: Record<string, string> = {
    [SlideArchetype.QUOTE]: 'Quote',
    [SlideArchetype.BULLETED_LIST]: 'Bulleted List',
    [SlideArchetype.SEQUENTIAL_FLOW]: 'Process Flow',
    [SlideArchetype.GROUPING]: 'Grouping',
    [SlideArchetype.COMPARISON]: 'Comparison',
    [SlideArchetype.SWOT]: 'SWOT',
    [SlideArchetype.MATRIX]: 'Matrix',
    [SlideArchetype.TIMELINE]: 'Timeline',
    [SlideArchetype.FUNNEL]: 'Funnel',
    [SlideArchetype.PYRAMID]: 'Pyramid',
    [SlideArchetype.VENN]: 'Venn',
    [SlideArchetype.ORGANIZATION_CHART]: 'Org Chart',
    [SlideArchetype.FLOW_CHART]: 'Flow Chart',
    [SlideArchetype.CASE_STUDY]: 'Case Study',
    [SlideArchetype.VALUE_PROPOSITION]: 'Value Prop',
    [SlideArchetype.PRODUCT_ROADMAP]: 'Roadmap',
    [SlideArchetype.GANTT]: 'Gantt'
};

export const ORDERED_DIAGRAM_ARCHETYPES = [
    SlideArchetype.TIMELINE,
    SlideArchetype.SEQUENTIAL_FLOW,
    SlideArchetype.GROUPING,
    SlideArchetype.COMPARISON,
    SlideArchetype.SWOT,
    SlideArchetype.MATRIX,
    SlideArchetype.FUNNEL,
    SlideArchetype.VENN,
    SlideArchetype.ORGANIZATION_CHART,
    SlideArchetype.FLOW_CHART,
    SlideArchetype.QUOTE,
    SlideArchetype.BULLETED_LIST
];

export interface QuadrantSection {
    title: string;
    items: string[];
}

export interface StorylineState {
    status: 'idle' | 'proposing' | 'confirming' | 'generating' | 'editing' | 'error';
    prompt: string | null;
    storyline: StorylineSection[] | null;
    currentIndex: number;
    editingItemIndex: number | null;
    error?: string;
}

export interface Outline {
    title: string;
    slides: { title: string; content: string }[];
}

export interface EditableField {
    path: string;
    question: string;
}

export interface ChatIntent {
    intent: string;
    action: string;
    details: string;
}

export interface GlobalIntent {
    intent: 'CREATE_DECK' | 'ADD_SLIDE' | 'EDIT_CONTENT' | 'GENERAL';
    topic?: string;
}

export interface UIPromptIntent {
    type: 'OPEN_INSERT_MENU' | 'ADD_SLIDE' | 'APPLY_THEME' | 'EDIT_CONTENT' | 'GENERAL_CHAT';
    args?: {
        targetSection?: string;
        searchTerm?: string;
    };
}

export interface DuplicateCheckState {
    newTemplate: SlideData | Presentation;
    existingTemplate: SlideData | Presentation;
    rationale: string;
    resolve: (action: 'keep' | 'replace' | 'discard') => void;
}

export interface UnsplashImage {
    id: string;
    urls: { regular: string; thumb: string };
    alt_description: string;
}

export interface FlattenedComponent {
    component: SlideComponent;
    path: string;
    absolutePosition: { x: number; y: number };
    absoluteSize: { width: number; height: number };
    effectiveBackgroundColor?: string;
}

export interface ConversationMessage {
    role: 'user' | 'model';
    text: string;
    toolOutput?: any;
}

export interface CommunityData {
    slideTemplates: SlideData[];
    deckTemplates: Presentation[];
    assets: Asset[];
    brandKits: BrandKit[];
}

export type VaryDiagramAction = 'add-item' | 'remove-item' | 'add-step' | 'remove-step' | 'add-row' | 'add-node' | 'add-child' | 'add-peer' | 'remove-node' | 'add-set' | 'remove-set' | 'add-bullet' | 'remove-bullet' | 'add-strength' | 'remove-strength' | 'add-weakness' | 'remove-weakness' | 'add-opportunity' | 'remove-opportunity' | 'add-threat' | 'remove-threat';
export type VaryTableAction = 'add-row' | 'remove-row' | 'add-col' | 'remove-col';
export type VaryGraphAction = 'add-item' | 'remove-item' | 'add-stage' | 'remove-stage';

export type Dimension = '1D' | '2D' | '>2D' | 'Hybrid' | 'Unknown';
export type HeroType = 'comparison' | 'timeline' | 'gantt' | 'process' | 'swot' | 'matrix' | 'chart' | 'table' | 'list' | 'generic' | 'none';

export interface ClassifiedSlide {
    dimension: Dimension;
    hero: {
        type: HeroType;
        confidence: number;
    };
}