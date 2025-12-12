
import type { SlideData, SlideComponent, TextBoxComponent, GraphComponent, DiagramComponent, TableComponent, ClassifiedSlide, RankedLayoutSuggestion, BrandKit, Dimension, HeroType, AgentRuleSet } from './types';

// --- Core Concepts & Types ---

// --- Detection Pipeline ---

function identifyHero(components: SlideComponent[]): { type: HeroType, confidence: number } {
    if (components.length === 0) return { type: 'none', confidence: 1.0 };

    const diagram = components.find(c => c.type === 'diagram') as DiagramComponent;
    if (diagram) {
        const typeMap: Record<string, HeroType> = {
            'TIMELINE': 'timeline', 'GANTT': 'gantt', 'SEQUENTIAL_FLOW': 'process',
            'COMPARISON': 'comparison', 'SWOT': 'swot', 'MATRIX': 'matrix',
        };
        return { type: typeMap[diagram.archetype] || 'generic', confidence: 0.8 };
    }

    const graph = components.find(c => c.type === 'graph') as GraphComponent;
    if (graph) return { type: 'chart', confidence: 0.75 };

    const table = components.find(c => c.type === 'table') as TableComponent;
    if (table) return { type: 'table', confidence: 0.7 };

    // Simple text-based hero detection
    const textboxes = components.filter(c => c.type === 'textbox') as TextBoxComponent[];
    if (textboxes.length === 2) {
        const t1 = textboxes[0];
        const t2 = textboxes[1];
        if (Math.abs(t1.position.y - t2.position.y) < 10 && Math.abs((t1.position.x + t1.size.width) - t2.position.x) < 10 || Math.abs((t2.position.x + t2.size.width) - t1.position.x) < 10) {
            return { type: 'comparison', confidence: 0.6 };
        }
    }
    
    return { type: 'generic', confidence: 0.5 };
}

function scoreDimensionality(components: SlideComponent[], hero: HeroType): Dimension {
    if (['timeline', 'gantt', 'process'].includes(hero)) return '1D';
    if (['comparison'].includes(hero)) return '2D';
    if (['swot', 'matrix'].includes(hero)) return '>2D';
    if (['chart', 'table'].includes(hero)) return '2D'; // Can be >2D, but 2D is a safe bet

    const textboxes = components.filter(c => c.type === 'textbox') as TextBoxComponent[];
    const headers = textboxes.filter(t => t.header && (!t.paragraph && !t.bulletPoints));
    
    if (headers.length === 2) return '2D';
    if (headers.length >= 3) return '>2D';
    
    if (textboxes.length > 2) return 'Hybrid';

    return 'Unknown';
}

export function classifySlide(slide: SlideData): ClassifiedSlide {
    const hero = identifyHero(slide.components);
    const dimension = scoreDimensionality(slide.components, hero.type);
    return { dimension, hero };
}

export function selectLayouts(
    classification: ClassifiedSlide,
    masterLayouts: SlideData[],
    currentTheme?: BrandKit,
    currentSlideId?: string,
    currentTemplateId?: string,
): RankedLayoutSuggestion[] {
    const scoredLayouts = masterLayouts
        .filter(layout => layout.id !== currentSlideId && layout.id !== currentTemplateId)
        .map(layout => {
            let score = 0;
            let rationale: string[] = [];

            // Dimension scoring
            if (layout.fit?.includes(classification.dimension)) {
                score += 3;
                rationale.push(`Matches dimension '${classification.dimension}'`);
            }

            // Hero scoring
            if (layout.heroTypes?.includes(classification.hero.type)) {
                score += 5 * classification.hero.confidence;
                rationale.push(`Matches hero type '${classification.hero.type}' with confidence.`);
            }

            // Bonus for generic layouts that are always applicable
            if (layout.heroTypes?.includes('generic')) {
                score += 1;
                rationale.push('Is a versatile generic layout.');
            }
            
            return { layout, score, rationale: rationale.join(', ') };
        })
        .filter(item => item.score > 0)
        .sort((a, b) => b.score - a.score);

    if (scoredLayouts.length === 0) return [];
    
    const maxScore = scoredLayouts[0].score;

    return scoredLayouts.slice(0, 10).map((item, index) => {
        let category: 'primary' | 'alternative' | 'fallback' = 'fallback';
        if (item.score >= maxScore * 0.8) {
            category = 'primary';
        } else if (item.score >= maxScore * 0.5) {
            category = 'alternative';
        }
        return { ...item, rank: index + 1, category };
    });
}

export function filterLayoutsByRule(layouts: SlideData[], rule: AgentRuleSet): SlideData[] {
    if (rule.layoutMode === 'allow') {
        return layouts.filter(l => rule.layoutIds.includes(l.id!));
    } else {
        return layouts.filter(l => !rule.layoutIds.includes(l.id!));
    }
}
