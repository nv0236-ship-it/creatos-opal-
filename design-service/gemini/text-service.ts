
import { Type } from "@google/genai";
import { ai } from "./core";
import type { 
    Outline, StorylineSection, StorylineItem, GlobalIntent, UIPromptIntent
} from "../types";
import { nanoid } from "nanoid";

export async function proposeBrandColorChanges(
    prompt: string, 
    currentPalette: { colors: string[], backgrounds: string[] },
    image?: { base64: string; mimeType: string }
): Promise<{ explanation: string, changes: { colors: { index: number, from: string, to: string, label: string }[], backgrounds: { index: number, from: string, to: string, label: string }[] } }> {
    const systemInstruction = `You are a design assistant specializing in color palettes.
    Based on the user's request and the current palette, suggest changes to specific colors.
    If an image is provided, analyze it to extract a cohesive color palette that matches the user's intent or the image's vibe. Map these extracted colors to the existing slots (Primary, Accent, etc.) intelligently.
    Return a JSON object with 'explanation' and 'changes'.
    'changes' should contain arrays for 'colors' and 'backgrounds', detailing which index to change, the old value (from), the new value (to), and a label describing the slot (e.g. "Primary", "Accent 1").`;

    const textPart = { text: `User Request: "${prompt}"\nCurrent Palette: ${JSON.stringify(currentPalette)}` };
    
    const parts: any[] = [textPart];
    if (image) {
        parts.push({
            inlineData: {
                mimeType: image.mimeType,
                data: image.base64
            }
        });
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction,
            responseMimeType: 'application/json',
        }
    });
    return JSON.parse(response.text.trim());
}

export async function generateStoryline(
    prompt: string, 
    slideCount: number = 7, 
    image?: { base64: string; mimeType: string }
): Promise<StorylineSection[]> {
    const systemInstruction = `You are an expert presentation architect.
    Create a logical storyline (outline) for a presentation based on the user's prompt.
    The presentation should have approximately ${slideCount} slides.
    
    **MANDATORY STRUCTURAL RULES:**
    1. **SLIDE 1 (First Slide):** MUST be the 'Title slide'. Topic must be the presentation title.
    2. **SLIDE 2 (Agenda):** If the requested slide count is 5 or more, this slide MUST be an 'Agenda' overviewing the presentation structure.
    3. **MIDDLE SLIDES:** Use a mix of 'Content', 'Data' (for stats/charts), and 'Image' categories to tell the story.
    4. **LAST SLIDE:** MUST be a 'Conclusion' slide (e.g., "Thank You", "Q&A", or "Next Steps").

    Organize the slides into logical sections (e.g., "Introduction", "Market Analysis", "Strategy").
    
    Return a JSON object with a "sections" property, which is an array of objects.
    Each section object must have:
    - "sectionTitle": string
    - "slides": array of objects, each with:
        - "topic": string (The main title/topic of the slide)
        - "category": string (One of: 'Title slide', 'Agenda', 'Content', 'Data', 'Image', 'Conclusion')
        - "details": array of strings (3-5 key points or instructions for the content of this slide)
    `;

    const parts: any[] = [{ text: `Prompt: ${prompt}` }];
    if (image) {
        parts.push({ inlineData: { mimeType: image.mimeType, data: image.base64 } });
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction,
            responseMimeType: "application/json",
             responseSchema: {
                type: Type.OBJECT,
                properties: {
                    sections: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                sectionTitle: { type: Type.STRING },
                                slides: {
                                    type: Type.ARRAY,
                                    items: {
                                        type: Type.OBJECT,
                                        properties: {
                                            topic: { type: Type.STRING },
                                            category: { type: Type.STRING },
                                            details: { type: Type.ARRAY, items: { type: Type.STRING } }
                                        },
                                        required: ['topic', 'details']
                                    }
                                }
                            },
                            required: ['sectionTitle', 'slides']
                        }
                    }
                }
            }
        }
    });

    const result = JSON.parse(response.text.trim());
    // Post-process to add IDs
    return (result.sections || []).map((section: any) => ({
        ...section,
        id: `section-${nanoid()}`,
        slides: section.slides.map((slide: any) => ({
            ...slide,
            id: `story-item-${nanoid()}`
        }))
    }));
}

export async function generateOutline(prompt: string, count: number): Promise<Outline> {
    const systemInstruction = `Create a presentation outline for: "${prompt}".
    Target length: ${count} slides.
    Return JSON: { "title": "Presentation Title", "slides": [ { "title": "Slide Title", "content": "Summary of content" } ] }`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        }
    });

    return JSON.parse(response.text.trim());
}

export async function refineOutline(prompt: string, currentOutline: Outline): Promise<Outline> {
    const systemInstruction = `Refine the following presentation outline based on the user's request.
    Current Outline: ${JSON.stringify(currentOutline)}
    User Request: "${prompt}"
    Return the updated JSON outline structure.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        }
    });

    return JSON.parse(response.text.trim());
}

export async function refineStoryline(prompt: string, currentStoryline: StorylineSection[]): Promise<StorylineSection[]> {
    const systemInstruction = `Refine the presentation storyline based on the user's request.
    Current Storyline: ${JSON.stringify(currentStoryline)}
    User Request: "${prompt}"
    Return a JSON object with a "sections" property containing the updated storyline.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        }
    });

    const result = JSON.parse(response.text.trim());
    return (result.sections || []).map((section: any) => ({
        ...section,
        id: section.id || `section-${nanoid()}`,
        slides: section.slides.map((slide: any) => ({
            ...slide,
            id: slide.id || `story-item-${nanoid()}`
        }))
    }));
}

export async function generatePresentationFromPrompt(prompt: string): Promise<any> {
    // Deprecated legacy function, mapping to outline generation for compatibility
    const outline = await generateOutline(prompt, 5);
    return outline;
}

export async function disambiguateUIPrompt(prompt: string): Promise<UIPromptIntent> {
     // Not used in new flow but kept for type signature compatibility if needed
     return { type: 'GENERAL_CHAT' };
}

export async function classifyGlobalIntent(prompt: string): Promise<GlobalIntent> {
    const systemInstruction = `Classify the user's intent based on their prompt.
    Categories:
    - CREATE_DECK: User wants to create a full new presentation (e.g., "Make a deck about...", "Presentation on X").
    - ADD_SLIDE: User wants to add a specific slide to the current deck (e.g., "Add a slide about...", "Create a timeline slide").
    - EDIT_CONTENT: User wants to change existing content (e.g., "Rewrite this", "Change the image").
    - GENERAL: General question or chat.
    
    Return JSON: { "intent": "CATEGORY", "topic": "Extracted Topic (optional)" }`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        }
    });
    
    return JSON.parse(response.text.trim());
}

export async function getStorylineItemRecommendations(item: StorylineItem): Promise<Partial<StorylineItem>> {
    const systemInstruction = `Analyze the slide topic and details.
    Suggest the best "contentType" ('Text', 'Image', 'Chart', 'Diagram'), "layout", and "diagramArchetype" (if contentType is Diagram).
    Layout options: 'Standard', 'Full Bleed', 'Two Column', 'Three Column', 'Featured Left', 'Featured Right', 'Headline'.
    Diagram options: 'TIMELINE', 'SEQUENTIAL_FLOW', 'GROUPING', 'COMPARISON', 'SWOT', 'MATRIX', 'FUNNEL', 'PYRAMID', 'VENN', 'ORGANIZATION_CHART', 'FLOW_CHART'.
    
    Return JSON with the suggested properties.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: JSON.stringify(item),
        config: {
            systemInstruction,
            responseMimeType: "application/json",
        }
    });

    return JSON.parse(response.text.trim());
}
