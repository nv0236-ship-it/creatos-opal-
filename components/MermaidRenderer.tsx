
import React, { useEffect, useRef } from 'react';
import type { MermaidComponent, Palette } from '../design-service';
import { sanitizeSvg } from '../design-service';

// To avoid TS errors for the global mermaid object from the CDN
declare const mermaid: any;

export const MermaidRenderer: React.FC<{ component: MermaidComponent, palette: Palette }> = ({ component, palette }) => {
    const ref = useRef<HTMLDivElement>(null);

    // Helper to determine if the slide background is light or dark for theming
    const isBgLight = () => {
        const bg = palette.background;
        if (!bg || !bg.startsWith('#')) return true;
        let hex = bg.replace('#', '');
        // Handle shorthand hex (e.g., "03F")
        if (hex.length === 3) {
            hex = hex.split('').map(char => char + char).join('');
        }
        if (hex.length < 6) return true;
        try {
            const r = parseInt(hex.substring(0, 2), 16);
            const g = parseInt(hex.substring(2, 4), 16);
            const b = parseInt(hex.substring(4, 6), 16);
            if (isNaN(r) || isNaN(g) || isNaN(b)) return true;
            const yiq = ((r * 299) + (g * 587) + (b * 114)) / 1000;
            return yiq >= 128;
        } catch(e) {
            return true;
        }
    };

    useEffect(() => {
        if (ref.current && typeof mermaid !== 'undefined' && component.mermaidCode) {
            const isLight = isBgLight();
            
            const darkThemeVariables = {
                background: '#1F2937',
                mainBkg: '#1F2937',
                primaryColor: '#374151',
                primaryBorderColor: palette.primary,
                primaryTextColor: '#FFFFFF',
                textColor: palette.text,
                lineColor: palette.secondary,
            };

            try {
                mermaid.initialize({
                    startOnLoad: false,
                    theme: isLight ? 'default' : 'dark',
                    themeVariables: isLight ? {} : darkThemeVariables,
                    securityLevel: 'strict',
                });
            } catch(e) {
                console.error("Mermaid initialize error:", e);
            }

            const id = `mermaid-render-${component.id || Date.now()}`;

            const renderDiagram = async () => {
                try {
                    // V10 API: render returns a promise resolving to { svg, bindFunctions }
                    const { svg } = await mermaid.render(id, component.mermaidCode);
                    if (ref.current) {
                        ref.current.innerHTML = sanitizeSvg(svg);
                    }
                } catch (e: any) {
                     if (ref.current) {
                         const errorMessage = (e && e.message) ? String(e.message) : `Error: ${String(e)}`;
                         ref.current.innerHTML = `<pre style="color: #f87171; white-space: pre-wrap; word-break: break-all; font-size: 10px;">Mermaid Error:\n${errorMessage}</pre>`;
                     }
                }
            };

            renderDiagram();
        }
    }, [component.id, component.mermaidCode, palette]);

    return <div ref={ref} className="w-full h-full flex items-center justify-center p-2" />;
};
