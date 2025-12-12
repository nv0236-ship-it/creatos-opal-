
// Keep this VERY focused: only the primitives we render with.
const ALLOWED_TAGS = new Set<string>([
  'svg','g',
  'rect','line','polyline','polygon','path',
  'circle','ellipse',
  'text','tspan',
  'style', // Allow style blocks for complex AI-generated SVGs
  'defs', 'linearGradient', 'radialGradient', 'stop', 'mask', 'clipPath', 'pattern', 'image', 'filter', 'feGaussianBlur', 'feColorMatrix', 'feMerge', 'feMergeNode', 'feOffset', 'feComposite'
]);

// Presentation + layout attributes we actually use.
const ALLOWED_ATTR = new Set<string>([
  // sizing / viewbox
  'width','height','viewBox','preserveAspectRatio',
  // geometry
  'x','y','x1','y1','x2','y2','cx','cy','r','rx','ry','d','points',
  // transforms
  'transform',
  // paint
  'fill','stroke','stroke-width','stroke-linecap','stroke-linejoin',
  'stroke-dasharray','stroke-dashoffset','fill-opacity','stroke-opacity','opacity',
  'color','vector-effect','shape-rendering','paint-order',
  // text
  'font-family','font-size','font-weight','text-anchor','dominant-baseline',
  // a11y + ns
  'aria-label','role','xmlns',
  // Allow inline styles and classes
  'style',
  'class',
  // gradients & effects
  'id', 'gradientUnits', 'offset', 'stop-color', 'stop-opacity', 'patternUnits', 'maskUnits', 'stdDeviation', 'in', 'in2', 'mode', 'dx', 'dy', 'result'
]);

// Strict disallows (security)
const DISALLOWED_TAGS = new Set<string>([
  'script','foreignObject','iframe','embed','audio','video','canvas','link'
]);

// Any attribute starting with "on" is an event handler => drop
const isEventAttr = (name: string) => /^on/i.test(name);

// We also disallow external references (xlink:href/href, clip-path:url(...), filter:url(...))
const URL_ATTRS = new Set<string>(['href','xlink:href','clip-path','mask','filter']);
const hasUrlFunc = (v: string) => /url\s*\(/i.test(v);

// Error fallback SVG
const ERROR_SVG = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><rect width="100" height="100" fill="#fee2e2" stroke="#ef4444" stroke-width="2"/><text x="50" y="50" text-anchor="middle" dominant-baseline="middle" fill="#ef4444" font-size="10">Invalid SVG</text></svg>`;

export function sanitizeSvg(input: string): string {
    if (!input || typeof input !== 'string') return '';
    try {
        let doc = new DOMParser().parseFromString(input, 'image/svg+xml');
        // FIX: Explicitly type `root` as Element to accommodate different parser results
        let root: Element = doc.documentElement;

        // Handle wrapped SVGs or parsing errors
        if (root.tagName.toLowerCase() !== 'svg' || root.querySelector('parsererror')) {
            const htmlDoc = new DOMParser().parseFromString(input, 'text/html');
            const svgInHtml = htmlDoc.querySelector('svg');
            if (svgInHtml) {
                root = svgInHtml;
            } else {
                 // If no SVG tag found, assume it's a fragment (e.g. <circle.../>) and wrap it
                 // This handles the case where a user pastes just the shape code.
                 return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${input.replace(/"/g, "'")}</svg>`;
            }
        }


        const visit = (node: Element) => {
            const tag = node.tagName.toLowerCase();

            if (DISALLOWED_TAGS.has(tag)) {
                node.remove();
                return;
            }
            // Allow style tags but don't check for them in the main allowed list
            if (tag !== 'style' && !ALLOWED_TAGS.has(tag)) {
                node.remove();
                return;
            }


            [...node.attributes].forEach(attr => {
                const name = attr.name.toLowerCase();
                const value = attr.value;

                if (isEventAttr(attr.name)) { node.removeAttribute(attr.name); return; }
                // Allow internal ID references (e.g. url(#gradient)) but block external URLs
                if (URL_ATTRS.has(name) && hasUrlFunc(value)) { 
                    if (value.includes('http') || value.includes('data:')) {
                         node.removeAttribute(attr.name); 
                         return; 
                    }
                }
                if (!ALLOWED_ATTR.has(name)) { node.removeAttribute(attr.name); return; }
            });

            for (const child of Array.from(node.children)) visit(child as Element);
        };

        visit(root);
        return new XMLSerializer().serializeToString(root);
    } catch (e) {
        console.error("SVG sanitization failed:", e);
        return ERROR_SVG;
    }
}

export function processSvgForTheme(svgString: string): string {
    if (!svgString) return '';
    const themingRegex = /(fill|stroke)="(?!(none|transparent|currentColor))[^"]*"/g;
    return svgString.replace(themingRegex, '$1="currentColor"');
}

export function makeSvgScalable(svgString: string): string {
    return processAndScaleSvgForEditor(svgString, true);
}

/**
 * A robust, single-pass function to process an SVG string for use in the editor.
 * It handles sanitization, theming, and scaling in one operation to avoid
 * issues with repeated string-to-DOM-to-string conversions.
 */
export function processAndScaleSvgForEditor(svgString: string, preserveFills: boolean): string {
    if (!svgString || typeof svgString !== 'string') return '';
    try {
        let doc = new DOMParser().parseFromString(svgString, 'image/svg+xml');
        let root = doc.documentElement as Element | null;

        // --- 1. Find the root SVG element, even if wrapped ---
        if (!root || root.tagName.toLowerCase() !== 'svg' || root.querySelector('parsererror')) {
            doc = new DOMParser().parseFromString(svgString, 'text/html');
            const svgInHtml = doc.querySelector('svg');
            if (svgInHtml) {
                root = svgInHtml;
            } else {
                // If no SVG tag, wrap the content. This is critical for user-pasted fragments.
                const wrapped = `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${svgString}</svg>`;
                doc = new DOMParser().parseFromString(wrapped, 'image/svg+xml');
                root = doc.documentElement;
                if (root.querySelector('parsererror')) {
                    // Return visible error instead of hidden comment
                    return ERROR_SVG;
                }
            }
        }

        // --- 2. Sanitize and Theme in a single traversal ---
        const visitAndProcess = (node: Element) => {
            const tag = node.tagName.toLowerCase();

            // Disallow insecure tags
            if (DISALLOWED_TAGS.has(tag)) {
                node.remove();
                return;
            }
            // Allow only specific tags
            if (tag !== 'style' && !ALLOWED_TAGS.has(tag)) {
                node.remove();
                return;
            }

            // Process attributes
            [...node.attributes].forEach(attr => {
                const name = attr.name.toLowerCase();
                const value = attr.value;

                // Security checks
                if (isEventAttr(attr.name)) { node.removeAttribute(attr.name); return; }
                if (URL_ATTRS.has(name) && hasUrlFunc(value)) { 
                     if (value.includes('http') || value.includes('data:')) {
                        node.removeAttribute(attr.name); 
                        return;
                     }
                }
                
                // Attribute whitelist check
                if (!ALLOWED_ATTR.has(name)) { 
                    node.removeAttribute(attr.name); 
                    return; 
                }

                // Theming logic
                if (!preserveFills && (name === 'fill' || name === 'stroke')) {
                    if (value !== 'none' && value !== 'transparent' && value !== 'currentColor') {
                        node.setAttribute(name, 'currentColor');
                    }
                }
            });

            for (const child of Array.from(node.children)) visitAndProcess(child as Element);
        };

        visitAndProcess(root);

        // --- 3. Make it scalable ---
        if (!root.hasAttribute('viewBox')) {
            const width = root.getAttribute('width');
            const height = root.getAttribute('height');
            if (width && height && !width.includes('%') && !height.includes('%') && !isNaN(parseFloat(width)) && !isNaN(parseFloat(height))) {
                root.setAttribute('viewBox', `0 0 ${parseFloat(width)} ${parseFloat(height)}`);
            } else {
                // Add a default viewBox if one is missing.
                root.setAttribute('viewBox', '0 0 100 100');
            }
        }
        
        root.removeAttribute('width');
        root.removeAttribute('height');
        root.setAttribute('preserveAspectRatio', 'none');

        const existingStyle = root.getAttribute('style') || '';
        const styleDecls = existingStyle.split(';').filter(s => s.trim() !== '');
        const newStyleDecls = styleDecls.filter(decl => {
            const prop = decl.split(':')[0].trim().toLowerCase();
            return prop !== 'width' && prop !== 'height';
        });
        newStyleDecls.push('width: 100%', 'height: 100%');
        root.setAttribute('style', newStyleDecls.join('; '));


        return new XMLSerializer().serializeToString(root);
    } catch (e) {
        console.error("SVG processing failed:", e);
        return ERROR_SVG;
    }
}