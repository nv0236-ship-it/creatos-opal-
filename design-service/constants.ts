
import type { SlideData, Asset, Palette, MasterElementPosition, BrandKit, AISuggestion, SlideArchetype, IconName } from './types';
import { ASSET_LIBRARY } from './assets';

export const SYSTEM_CATEGORIES = [
    'Title Slide', 
    'Agenda', 
    'Section Header', 
    'Content', 
    'Three Column', 
    'Image Heavy', 
    'Data', 
    'Conclusion'
];

export const CATEGORY_SYNONYMS: Record<string, string> = {
    'title': 'Title Slide',
    'cover': 'Title Slide',
    'cover slide': 'Title Slide',
    'intro': 'Title Slide',
    'introduction': 'Title Slide',
    'agenda': 'Agenda',
    'table of contents': 'Agenda',
    'toc': 'Agenda',
    'section': 'Section Header',
    'separator': 'Section Header',
    'divider': 'Section Header',
    'topic': 'Content',
    'body': 'Content',
    'standard': 'Content',
    'conclusion': 'Conclusion',
    'thank you': 'Conclusion',
    'end': 'Conclusion',
    'summary': 'Conclusion',
    'chart': 'Data',
    'graph': 'Data',
    'photo': 'Image Heavy',
    'gallery': 'Image Heavy'
};

export const SLIDE_CATEGORY_CORPUS = [
    ...SYSTEM_CATEGORIES,
    'Timeline', 'Roadmap', 'Executive Summary', 'Process', 
    'Charter', 'RACI', 'Dashboard', 'Quotation', 'Comparison', 
    'Methodology', 'Next Steps', 'Pricing', 'Our Approach', 'Vision/Mission', 
    'About Us', 'Why Us', 'About Team'
];

export const INITIAL_SLIDE_DATA: SlideData = {
  palette: {
    background: "#ffffff",
    text: "#0f172a",
    primary: "#4f46e5",
    secondary: "#64748b",
  },
  components: [
    {
      id: 't-welcome-header',
      type: 'textbox',
      position: { x: 10, y: 38 },
      size: { width: 80, height: 15 },
      header: 'Your presentation.',
      fontSize: 48,
      fontWeight: 700,
      textAlign: 'center',
      color: "#0f172a"
    },
    {
      id: 't-welcome-paragraph',
      type: 'textbox',
      position: { x: 15, y: 55 },
      size: { width: 70, height: 10 },
      paragraph: 'Make a beautiful presentation using the power of AI',
      fontSize: 20,
      textAlign: 'center',
      color: "#475569"
    }
  ],
};

export const FONT_OPTIONS = [
    'Inter', 'Roboto', 'Lato', 'Montserrat', 'Oswald', 'Source Sans Pro', 'Poppins', 'Nunito', 'Merriweather', 'Playfair Display',
    'Open Sans', 'Raleway', 'Ubuntu', 'Lora', 'Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana'
];

export const AVAILABLE_ICONS: IconName[] = [
    'sparkles', 'plus', 'upload', 'collection', 'download', 'image', 'play', 'home', 
    'book-open', 'puzzle-piece', 'layout', 'text-size', 'star', 'chart', 'share', 
    'view-columns', 'check', 'search', 'trash', 'star-solid', 'arrows-right-left', 
    'crown', 'chat-bubble-left-right', 'sun', 'moon', 'paper-clip', 'globe-alt', 
    'arrow-up', 'plus-circle', 'arrow-right', 'gear', 'lightbulb', 'arrow-path', 
    'list-bullet', 'pencil', 'lock-closed', 'device', 'question-mark-circle', 'user', 
    'check-circle', 'scissors', 'arrow-down', 'eye', 'eye-slash', 'minus', 'microphone', 
    'rocket', 'dice', 'sliders', 'cloud-arrow-up', 'paint-brush', 'copy', 'information-circle',
    'envelope', 'phone', 'bell', 'calendar', 'video-camera', 'chat-bubble-oval-left', 'hashtag',
    'briefcase', 'presentation-chart-bar', 'currency-dollar', 'credit-card', 'document-text', 
    'folder', 'archive-box', 'clipboard', 'printer', 'calculator', 'server', 'database', 
    'desktop-computer', 'code-bracket', 'terminal', 'wifi', 'cpu-chip', 'filter', 
    'sort-ascending', 'sort-descending', 'menu', 'refresh', 'external-link', 'link', 
    'flag', 'bookmark', 'thumb-up', 'thumb-down', 'heart', 'map-pin', 'clock', 'fire', 
    'truck', 'gift', 'shield-check', 'exclamation-triangle', 'exclamation-circle', 'cursor-arrow-rays'
];

// Constants moved from BrandKitEditor
export const BRAND_KIT_EDITOR_POSITIONS: MasterElementPosition['position'][] = ['top-left', 'top-center', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'];
export const BRAND_KIT_EDITOR_SHAPE_RADII = [{label: "Sharp", value: "0px"}, {label: "Subtle", value: "0.25rem"}, {label: "Rounded", value: "0.5rem"}, {label: "Pill", value: "9999px"}];
export const BRAND_KIT_EDITOR_SHAPE_SHADOWS: { label: string; value: BrandKit['shapeStyle']['shadow'] }[] = [{label: "None", value: "shadow-none"}, {label: "SM", value: "shadow-sm"}, {label: "MD", value: "shadow-md"}, {label: "LG", value: "shadow-lg"}, {label: "XL", value: "shadow-xl"}];
export const BRAND_KIT_EDITOR_COLOR_LABELS = ["Primary", "Accent 1", "Accent 2", "Accent 3", "Text (Dark)", "Text (Light)"];
export const BRAND_KIT_EDITOR_BG_LABELS = ["BG (Light)", "BG (Dark)"];

export const STATIC_COMPONENT_SUGGESTIONS: Record<string, AISuggestion[]> = {
    'textbox': [
        { id: 'rewrite', text: 'Rewrite', icon: 'pencil', prompt: 'Rewrite this text to be more professional and concise.' },
        { id: 'shorten', text: 'Shorten', icon: 'minus', prompt: 'Shorten this text significantly while keeping the meaning.' },
        { id: 'bullets', text: 'Bulletize', icon: 'list-bullet', prompt: 'Convert this paragraph into a bulleted list.' },
        { id: 'color-primary', text: 'Make Primary', icon: 'sparkles', prompt: 'Change the text color to the brand primary color.' },
        { id: 'enlarge', text: 'Emphasize', icon: 'arrow-up', prompt: 'Increase the font size and make the text bold.' }
    ],
    'image': [
        { id: 'remove-bg', text: 'Remove BG', icon: 'scissors', prompt: 'Remove the background from this image.' },
        { id: 'round', text: 'Round Corners', icon: 'star', prompt: 'Apply a rounded border radius to this image.' },
        { id: 'caption', text: 'Add Caption', icon: 'text-size', prompt: 'Add a text caption below this image describing it.' },
        { id: 'shadow', text: 'Add Shadow', icon: 'sparkles', prompt: 'Add a subtle drop shadow to this image.' }
    ],
    'graph': [
        { id: 'change-bar', text: 'To Bar Chart', icon: 'chart', prompt: 'Change this chart type to a bar chart.' },
        { id: 'change-pie', text: 'To Pie Chart', icon: 'chart', prompt: 'Change this chart type to a pie chart.' },
        { id: 'add-data', text: 'Add Data', icon: 'plus', prompt: 'Add a new data point to this chart.' },
        { id: 'contrast', text: 'Fix Contrast', icon: 'eye', prompt: 'Adjust the chart colors to have higher contrast.' }
    ],
    'table': [
        { id: 'add-row', text: 'Add Row', icon: 'plus', prompt: 'Add a new row to the bottom of this table.' },
        { id: 'add-col', text: 'Add Column', icon: 'plus', prompt: 'Add a new column to the right of this table.' },
        { id: 'header', text: 'Style Header', icon: 'sparkles', prompt: 'Make the first row bold and give it a background color.' },
        { id: 'zebra', text: 'Zebra Stripe', icon: 'view-columns', prompt: 'Apply zebra striping to the table rows.' }
    ],
    'shape': [
        { id: 'color', text: 'Change Color', icon: 'sparkles', prompt: 'Change the shape color to the brand secondary color.' },
        { id: 'outline', text: 'Outline Only', icon: 'star', prompt: 'Remove the fill and add a thick border.' },
        { id: 'shadow', text: 'Add Shadow', icon: 'sparkles', prompt: 'Add a drop shadow to this shape.' }
    ],
    'diagram:TIMELINE': [
        { id: 'add-event', text: 'Add Event', icon: 'plus', prompt: 'Add a new event to the end of this timeline.' },
        { id: 'horizontal', text: 'Horizontal', icon: 'arrow-right', prompt: 'Change the timeline orientation to horizontal.' },
        { id: 'vertical', text: 'Vertical', icon: 'arrow-down', prompt: 'Change the timeline orientation to vertical.' },
        { id: 'style', text: 'Alt Style', icon: 'sparkles', prompt: 'Change the timeline layout variant.' }
    ],
    'diagram:SEQUENTIAL_FLOW': [
        { id: 'add-step', text: 'Add Step', icon: 'plus', prompt: 'Add a new step to this process flow.' },
        { id: 'icons', text: 'Add Icons', icon: 'star', prompt: 'Add relevant icons to each step of the process.' },
        { id: 'flip', text: 'Flip', icon: 'arrows-right-left', prompt: 'Change the orientation of the flow.' }
    ],
    'diagram:COMPARISON': [
        { id: 'add-row', text: 'Add Row', icon: 'plus', prompt: 'Add a new comparison row.' },
        { id: 'add-col', text: 'Add Column', icon: 'plus', prompt: 'Add a new comparison column.' },
        { id: 'summarize', text: 'Summarize', icon: 'sparkles', prompt: 'Summarize the comparison in a new textbox below.' }
    ],
    'diagram:SWOT': [
        { id: 'add-strength', text: 'Add Strength', icon: 'plus', prompt: 'Add a new item to the Strengths quadrant.' },
        { id: 'add-weakness', text: 'Add Weakness', icon: 'plus', prompt: 'Add a new item to the Weaknesses quadrant.' },
        { id: 'style', text: 'Restyle', icon: 'sparkles', prompt: 'Change the colors of the SWOT quadrants.' }
    ],
    'multiple': [
        { id: 'align-left', text: 'Align Left', icon: 'view-columns', prompt: 'Align the selected elements to the left.' },
        { id: 'distribute', text: 'Distribute', icon: 'view-columns', prompt: 'Distribute the selected elements evenly.' },
        { id: 'match-size', text: 'Match Size', icon: 'arrows-right-left', prompt: 'Make all selected elements the same size.' },
        { id: 'group', text: 'Group', icon: 'collection', prompt: 'Group these elements visually (place them in a container).' }
    ],
    'slide': [
        { id: 'theme', text: 'Remix Theme', icon: 'sparkles', prompt: 'Apply a different color palette from the brand kit to this slide.' },
        { id: 'layout', text: 'Fix Layout', icon: 'layout', prompt: 'Find a better layout for the current content.' },
        { id: 'add-image', text: 'Add Image', icon: 'image', prompt: 'Add a relevant image to this slide.' },
        { id: 'title', text: 'Suggest Title', icon: 'text-size', prompt: 'Suggest a better title for this slide based on its content.' }
    ]
};
