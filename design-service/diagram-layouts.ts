import type { DiagramComponent, Palette, TextBoxComponent, ShapeComponent } from './types';

/**
 * "Headless" layout function for a QUOTE diagram.
 * It takes the abstract diagram data and returns a concrete array of primitive components
 * that can be used by both the React renderer and the PPTX deconstructor.
 * This is the single source of truth for this diagram's layout.
 */
export const calculateQuoteLayout = (component: DiagramComponent, palette: Palette): (TextBoxComponent | ShapeComponent)[] => {
    const { id, position, size, content, fontSize = 24 } = component;
    if (!content.quote) return [];

    const effectivePalette = {
        ...palette,
        primary: component.primaryColor || palette.primary,
        secondary: component.secondaryColor || palette.secondary,
        text: palette.text,
    };

    const quotePos = { x: position.x, y: position.y };
    const quoteSize = { width: size.width, height: size.height * 0.8 };
    const authorPos = { x: position.x, y: position.y + size.height * 0.8 };
    const authorSize = { width: size.width, height: size.height * 0.2 };

    const quoteComponent: TextBoxComponent = {
        id: `decon-text-${id}-quote`,
        type: 'textbox',
        position: quotePos,
        size: quoteSize,
        paragraph: `“${content.quote.text}”`,
        fontSize: fontSize,
        textAlign: 'center',
        color: effectivePalette.text
    };

    const authorComponent: TextBoxComponent = {
        id: `decon-text-${id}-author`,
        type: 'textbox',
        position: authorPos,
        size: authorSize,
        paragraph: `— ${content.quote.author}`,
        fontSize: fontSize * 0.7,
        textAlign: 'center',
        color: effectivePalette.secondary
    };

    return [quoteComponent, authorComponent];
};
