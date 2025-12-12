import type { Presentation, SlideData, SlideComponent, DiagramComponent, TableComponent, GraphComponent, Palette } from './types';
import { deconstructDiagram } from './ppt-export-utils';


export const exportPresentationToPPT = async (presentation: Presentation): Promise<void> => {
    // Deep copy to avoid mutating state
    const presentationToExport = JSON.parse(JSON.stringify(presentation));

    // Deconstruct complex components
    presentationToExport.slides.forEach((slide: SlideData) => {
        const flattenedComponents: SlideComponent[] = [];
        slide.components.forEach((component: SlideComponent) => {
          console.log(JSON.stringify(component));
            if (component.type === 'diagram' || component.type === 'table' || component.type === 'graph') {
                const deconstructed = deconstructDiagram(component as DiagramComponent | TableComponent | GraphComponent, slide.palette);
                flattenedComponents.push(...deconstructed);
            } else {
                flattenedComponents.push(component);
            }
        });
        slide.components = flattenedComponents;
    });
    console.log(JSON.stringify((presentationToExport)));
    // API call
    const response = await fetch('https://kamaiipro.in/export', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(presentationToExport),
    });

    if (!response.ok) {
        throw new Error(`Export failed with status: ${response.status}`);
    }

    // Blob handling and download
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = `${presentation.name || 'presentation'}.pptx`;
    document.body.appendChild(a);
    a.click();
    
    window.URL.revokeObjectURL(url);
    a.remove();
};
