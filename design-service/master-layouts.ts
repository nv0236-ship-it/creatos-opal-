

import type { SlideData, ContainerComponent } from './types';

const PADDING = 4;
const GAP = 2;
const HEADER_H = 15;
const FOOTER_H = 10;

/**
 * A procedural generator for creating grid-based layouts.
 * It can create uniform grids or grids with specific column/row proportions.
 */
const generateGridLayout = (
    id: string,
    name: string,
    categories: string[],
    rows: number,
    cols: number,
    colWidths?: number[],
    rowHeights?: number[]
): SlideData => {
    const components: ContainerComponent[] = [];
    const totalGapX = (cols - 1) * GAP;
    const totalGapY = (rows - 1) * GAP;
    
    const effectiveRowHeights = rowHeights 
        ? rowHeights 
        : Array(rows).fill((100 - (2 * PADDING) - totalGapY) / rows);
        
    const effectiveColWidths = colWidths
        ? colWidths
        : Array(cols).fill((100 - (2 * PADDING) - totalGapX) / cols);

    let currentY = PADDING;
    for (let r = 0; r < rows; r++) {
        let currentX = PADDING;
        for (let c = 0; c < cols; c++) {
            const cellId = `cell-${r * cols + c + 1}`;
            components.push({
                id: `${id}-${cellId}`,
                cellId: cellId,
                type: 'container',
                position: { x: currentX, y: currentY },
                size: { width: effectiveColWidths[c], height: effectiveRowHeights[r] },
                children: [],
                layoutConfig: { type: 'vertical' },
                border: { width: 2, style: 'dashed', color: '#cbd5e1' },
            });
            currentX += effectiveColWidths[c] + GAP;
        }
        currentY += effectiveRowHeights[r] + GAP;
    }

    return {
        id,
        name,
        isMaster: true,
        categories: ['Layouts', ...categories],
        palette: { background: "#f1f5f9", text: "#0f172a", primary: "#4f46e5", secondary: "#64748b" },
        components,
    };
};

/**
 * A new, more advanced generator for creating composite layouts with varying column structures per row.
 */
const generateComplexLayout = (
    id: string,
    name: string,
    categories: string[],
    structure: { h: number; cells: { w: number }[] }[]
): SlideData => {
    const components: ContainerComponent[] = [];
    const totalHeightProportion = structure.reduce((sum, row) => sum + row.h, 0);
    const rows = structure.length;
    const totalGapY = (rows - 1) * GAP;
    const availableHeight = 100 - (2 * PADDING) - totalGapY;

    let currentY = PADDING;
    let cellCounter = 1;

    for (let r = 0; r < rows; r++) {
        const rowDef = structure[r];
        const rowHeight = (rowDef.h / totalHeightProportion) * availableHeight;
        const colsInRow = rowDef.cells.length;
        const totalGapX = (colsInRow - 1) * GAP;
        const availableWidth = 100 - (2 * PADDING) - totalGapX;
        
        let currentX = PADDING;
        for (let c = 0; c < colsInRow; c++) {
            const cellDef = rowDef.cells[c];
            const cellWidth = cellDef.w * availableWidth;
            const cellId = `cell-${cellCounter++}`;

            const container: ContainerComponent = {
                id: `${id}-${cellId}`,
                cellId: cellId,
                type: 'container',
                position: { x: currentX, y: currentY },
                size: { width: cellWidth, height: rowHeight },
                children: [],
                layoutConfig: { type: 'vertical' },
                border: { width: 2, style: 'dashed', color: '#cbd5e1' },
            };
            components.push(container);
            currentX += cellWidth + GAP;
        }
        currentY += rowHeight + GAP;
    }

    return {
        id,
        name,
        isMaster: true,
        categories: ['Layouts', ...categories],
        palette: { background: "#f1f5f9", text: "#0f172a", primary: "#4f46e5", secondary: "#64748b" },
        components,
    };
};


const createLayoutVariant = (baseLayout: SlideData, config: { header?: boolean, footer?: boolean }): SlideData => {
    const newLayout = JSON.parse(JSON.stringify(baseLayout));
    const newComponents: ContainerComponent[] = [];
    
    let suffix = '';
    let category = '';
    
    const MAIN_Y_START = PADDING;
    const MAIN_X_START = PADDING;
    const MAIN_W = 100 - (2 * PADDING);
    const MAIN_H_ORIGINAL = 100 - (2 * PADDING);

    let contentY = MAIN_Y_START;
    let contentH = MAIN_H_ORIGINAL;

    if (config.header) {
        suffix += ' + Header';
        category = 'Header Layouts';
        const headerComp: ContainerComponent = {
            id: `header-${baseLayout.id}`,
            cellId: 'header',
            type: 'container',
            position: { x: MAIN_X_START, y: MAIN_Y_START },
            size: { width: MAIN_W, height: HEADER_H },
            children: [],
            layoutConfig: { type: 'vertical' },
            border: { width: 2, style: 'dashed', color: '#cbd5e1' },
            placeholderText: 'Header Text\nSubtitle',
        };
        newComponents.push(headerComp);
        contentY = MAIN_Y_START + HEADER_H + GAP;
        contentH -= (HEADER_H + GAP);
    }

    if (config.footer) {
        suffix += config.header ? ' & Footer' : ' + Footer';
        category = config.header ? 'Header & Footer Layouts' : 'Footer Layouts';
        const footerComp: ContainerComponent = {
            id: `footer-${baseLayout.id}`,
            cellId: 'footer',
            type: 'container',
            position: { x: MAIN_X_START, y: 100 - PADDING - FOOTER_H },
            size: { width: MAIN_W, height: FOOTER_H },
            children: [],
            layoutConfig: { type: 'vertical' },
            border: { width: 2, style: 'dashed', color: '#cbd5e1' },
            placeholderText: 'Footer Text',
        };
        newComponents.push(footerComp);
        contentH -= (FOOTER_H + GAP);
    }
    
    baseLayout.components.forEach(comp => {
        const originalComp = comp as ContainerComponent;
        const newComp = JSON.parse(JSON.stringify(originalComp));
        const scaleY = contentH / MAIN_H_ORIGINAL;
        const originalRelativeY = originalComp.position.y - MAIN_Y_START;

        newComp.position.y = contentY + (originalRelativeY * scaleY);
        newComp.size.height = originalComp.size.height * scaleY;
        
        newComponents.push(newComp);
    });

    newLayout.id = `${baseLayout.id}${suffix.toLowerCase().replace(/ & /g, '-').replace(/\s/g, '-')}`;
    newLayout.name = `${baseLayout.name}${suffix}`;
    newLayout.components = newComponents;
    newLayout.categories = [...(baseLayout.categories || []), category];

    return newLayout;
};

// --- BASE LAYOUT GENERATION ---

const BASE_LAYOUTS: SlideData[] = [];

// 1. Generate Uniform Grids (1x1 up to 5x5)
for (let r = 1; r <= 5; r++) {
    for (let c = 1; c <= 5; c++) {
        if (r === 1 && c === 1) continue;
        BASE_LAYOUTS.push(generateGridLayout(`master-layout-${r}x${c}`, `${r}x${c} Grid`, ['Grids'], r, c));
    }
}

// 2. Generate Proportional Column Layouts
const PROPORTIONS_COLS = [
    { name: '50/50 Columns', values: [45, 45] }, { name: '33/67 Columns', values: [30, 60] },
    { name: '67/33 Columns', values: [60, 30] }, { name: '25/75 Columns', values: [22, 68] },
    { name: '75/25 Columns', values: [68, 22] }, { name: 'Thirds Columns', values: [29.33, 29.33, 29.33] },
    { name: 'Quarters Columns', values: [21.5, 21.5, 21.5, 21.5] },
];
PROPORTIONS_COLS.forEach(p => {
    const id = `master-layout-proportional-${p.name.toLowerCase().replace(/[/ ]/g, '-')}`;
    BASE_LAYOUTS.push(generateGridLayout(id, p.name, ['Columns'], 1, p.values.length, p.values));
});

// 3. Generate Proportional Row Layouts
const PROPORTIONS_ROWS = [
    { name: '50/50 Rows', values: [45, 45] }, { name: '25/75 Rows', values: [22, 68] },
    { name: '75/25 Rows', values: [68, 22] }, { name: '33/67 Rows', values: [30, 60] },
    { name: '67/33 Rows', values: [60, 30] },
];
PROPORTIONS_ROWS.forEach(p => {
    const id = `master-layout-proportional-${p.name.toLowerCase().replace(/[/ ]/g, '-')}`;
    BASE_LAYOUTS.push(generateGridLayout(id, p.name, ['Rows'], p.values.length, 1, undefined, p.values));
});

// 4. Add specific important layouts manually
BASE_LAYOUTS.unshift(generateGridLayout('master-layout-full', 'Full Bleed', ['Full Bleed'], 1, 1));

// 5. Generate Asymmetric grid layouts
const ASYMMETRIC_GRID_LAYOUTS: SlideData[] = [];
const availableContentWidth = 100 - (2 * PADDING) - GAP;
for (let rows = 2; rows <= 5; rows++) {
    const totalRowGap = (rows - 1) * GAP;
    const availableContentHeight = 100 - (2 * PADDING) - totalRowGap;
    const rowHeights = Array(rows).fill(availableContentHeight / rows);
    const proportions = [{ p: '33/67', v: [0.33, 0.67] }, { p: '67/33', v: [0.67, 0.33] }, { p: '25/75', v: [0.25, 0.75] }, { p: '75/25', v: [0.75, 0.25] }];
    proportions.forEach(({ p, v }) => {
        ASYMMETRIC_GRID_LAYOUTS.push(generateGridLayout(
            `master-layout-${p.replace('/','-')}-${rows}x2-grid`, `${p} Column Grid (${rows}x2)`, ['Asymmetric'],
            rows, 2, [availableContentWidth * v[0], availableContentWidth * v[1]], rowHeights
        ));
    });
}
BASE_LAYOUTS.push(...ASYMMETRIC_GRID_LAYOUTS);

// 6. Generate new Composite Asymmetric Layouts
const COMPOSITE_STRUCTURES: { name: string; structure: { h: number; c: number[] }[] }[] = [
    { name: 'Headline over Halves', structure: [{ h: 0.3, c: [1] }, { h: 0.7, c: [0.5, 0.5] }] },
    { name: 'Halves over Full', structure: [{ h: 0.5, c: [0.5, 0.5] }, { h: 0.5, c: [1] }] },
    { name: 'Headline over 33/67', structure: [{ h: 0.3, c: [1] }, { h: 0.7, c: [0.33, 0.67] }] },
    { name: 'Headline over 67/33', structure: [{ h: 0.3, c: [1] }, { h: 0.7, c: [0.67, 0.33] }] },
    { name: '33/67 over Full', structure: [{ h: 0.5, c: [0.33, 0.67] }, { h: 0.5, c: [1] }] },
    { name: '67/33 over Full', structure: [{ h: 0.5, c: [0.67, 0.33] }, { h: 0.5, c: [1] }] },
    { name: 'Headline over Thirds', structure: [{ h: 0.3, c: [1] }, { h: 0.7, c: [1 / 3, 1 / 3, 1 / 3] }] },
    { name: 'Thirds over Full', structure: [{ h: 0.5, c: [1 / 3, 1 / 3, 1 / 3] }, { h: 0.5, c: [1] }] },
    { name: 'Halves over Asymmetric (33/67)', structure: [{ h: 0.5, c: [0.5, 0.5] }, { h: 0.5, c: [0.33, 0.67] }] },
    { name: 'Asymmetric (33/67) over Halves', structure: [{ h: 0.5, c: [0.33, 0.67] }, { h: 0.5, c: [0.5, 0.5] }] },
    { name: 'Headline over Quarters', structure: [{ h: 0.3, c: [1] }, { h: 0.7, c: [0.25, 0.25, 0.25, 0.25] }] },
    { name: 'Quarters over Full', structure: [{ h: 0.5, c: [0.25, 0.25, 0.25, 0.25] }, { h: 0.5, c: [1] }] },
    { name: 'Halves over Thirds', structure: [{ h: 0.5, c: [0.5, 0.5] }, { h: 0.5, c: [1 / 3, 1 / 3, 1 / 3] }] },
    { name: 'Thirds over Halves', structure: [{ h: 0.5, c: [1 / 3, 1 / 3, 1 / 3] }, { h: 0.5, c: [0.5, 0.5] }] },
    { name: 'Two Headlines over Halves', structure: [{ h: 0.2, c: [1] }, { h: 0.2, c: [1] }, { h: 0.6, c: [0.5, 0.5] }] },
    { name: 'Halves between Headlines', structure: [{ h: 0.2, c: [1] }, { h: 0.6, c: [0.5, 0.5] }, { h: 0.2, c: [1] }] },
    { name: 'Full, Halves, Full', structure: [{ h: 1 / 3, c: [1] }, { h: 1 / 3, c: [0.5, 0.5] }, { h: 1 / 3, c: [1] }] },
];

COMPOSITE_STRUCTURES.forEach(({ name, structure }) => {
    const id = `master-layout-composite-${name.toLowerCase().replace(/[ /(),]/g, '-')}`;
    BASE_LAYOUTS.push(generateComplexLayout(id, name, ['Asymmetric'], structure.map(row => ({ h: row.h, cells: row.c.map(w => ({ w })) }))));
});

// --- VARIATION GENERATION ---
const generatedVariations: SlideData[] = [];
BASE_LAYOUTS.forEach(layout => {
    if (layout.id !== 'master-layout-full') {
        generatedVariations.push(createLayoutVariant(layout, { header: true }));
        generatedVariations.push(createLayoutVariant(layout, { footer: true }));
        generatedVariations.push(createLayoutVariant(layout, { header: true, footer: true }));
    }
});


export const MASTER_LAYOUTS: SlideData[] = [
    ...BASE_LAYOUTS,
    ...generatedVariations,
].map(layout => {
    const classification = { dimension: 'Unknown' as const, hero: { type: 'generic' as const } };
    layout.fit = [classification.dimension];
    layout.heroTypes = [classification.hero.type];
    return layout;
});
