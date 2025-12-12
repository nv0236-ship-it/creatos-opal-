
import { Type } from "@google/genai";
import { ai } from "./core";
import type { 
    SlideData, StorylineItem, SlideComponent, Asset, Palette, 
    AllowedComponentType, AgentRuleSet
} from "../types";
import { setNestedProperty, enrichTemplateWithConstraints, isColorDark, getNestedProperty } from "../utils";

export async function generateSlide(
    prompt: string,
    slideTemplate: SlideData | null,
    storylineItem: StorylineItem | undefined,
    assets: Asset[],
    palette?: Palette,
    isMaster?: boolean,
    masterElements?: any,
    componentRules?: { mode: 'allow' | 'deny'; components: string[], allowedDiagrams?: string[] }
): Promise<SlideData> {
    
    // Construct System Instruction based on rules
    const systemInstruction = `You are a professional presentation designer.
    Create a JSON object representing a single presentation slide based on the user's prompt.
    The output must strictly follow the SlideData interface.
    
    Important:
    - Use "components" array to place items.
    - Coordinates (x, y) and size (width, height) are in percentages (0-100).
    - Ensure high contrast for text.
    - If "palette" is provided, use those colors.
    - If "assets" are provided, you may use their URLs in image components.
    
    ${componentRules ? `Component Rules: ${componentRules.mode === 'allow' ? 'Only use: ' + componentRules.components.join(', ') : 'Do NOT use: ' + componentRules.components.join(', ')}` : ''}
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Create a slide for: "${prompt}"`,
        config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            // Schema definition omitted for brevity, but would ideally match SlideData structure
        }
    });

    try {
        const slide = JSON.parse(response.text.trim());
        // Post-processing to ensure IDs and defaults
        if (!slide.id) slide.id = `gen-slide-${Date.now()}`;
        if (!slide.palette && palette) slide.palette = palette;
        return enrichTemplateWithConstraints(slide);
    } catch (e) {
        console.error("Failed to generate slide", e);
        throw new Error("Failed to generate slide JSON");
    }
}

export async function adaptSlideContent(template: SlideData, prompt: string, intent?: { contentType?: StorylineItem['contentType'], layout?: StorylineItem['layout'], diagramArchetype?: StorylineItem['diagramArchetype'] }): Promise<SlideData> {
    const contentToAdapt: Record<string, any> = {};

    const recurseExtract = (components: SlideComponent[], pathPrefix: string) => {
        components.forEach((comp, i) => {
            const path = `${pathPrefix}[${i}]`;
            if (comp.type === 'textbox') {
                const constraints = comp.constraints || {};
                
                // CRITICAL: Use the Design Intent limit (recommendedLimit) if available.
                // If not, fallback to 75% of physical max.
                const hardLimit = constraints.recommendedLimit !== undefined 
                    ? constraints.recommendedLimit 
                    : (constraints.maxCharacters ? Math.floor(constraints.maxCharacters * 0.75) : undefined);

                contentToAdapt[path] = {
                    header: comp.header,
                    paragraph: comp.paragraph,
                    bulletPoints: comp.bulletPoints || [], // Ensure this property exists for AI to target, even if empty
                    size: comp.size,
                    fontSize: comp.fontSize,
                    constraints: {
                        ...constraints,
                        // Explicitly name this target for the AI
                        recommendedCharacterTarget: hardLimit
                    }
                };
            } else if (comp.type === 'diagram') {
                contentToAdapt[path] = {
                    archetype: comp.archetype,
                    title: comp.title,
                    content: comp.content,
                    size: comp.size,
                };
            } else if (comp.type === 'table') {
                contentToAdapt[path] = {
                    title: comp.title,
                    rows: comp.rows,
                    size: comp.size,
                };
            } else if (comp.type === 'graph') {
                contentToAdapt[path] = {
                    title: comp.title,
                    data: comp.data,
                    size: comp.size,
                };
            }
            if (comp.type === 'container' && comp.children) {
                recurseExtract(comp.children, `${path}.children`);
            }
        });
    };

    recurseExtract(template.components, 'components');
    
    const systemInstruction = `You are an AI assistant that adapts the content of a presentation slide based on a user's prompt. You will be given the structure of the existing slide content and a prompt. Your task is to update the content fields to match the prompt, while preserving the overall structure. Return a JSON object containing an array of "updates", where each update specifies the "path" to the property to change and the "newValue".

- **CRITICAL: JSON STRINGIFICATION FOR NEWVALUE:** The 'newValue' property in your response MUST ALWAYS be a valid JSON string representing the value. 
  - If the value is a string "Hello World", newValue must be "\"Hello World\"" (quoted).
  - If it is an array ["a", "b"], newValue must be "[\"a\", \"b\"]".
  - If it is a number 42, newValue must be "42".
  - If it is an object, it must be stringified (e.g., "{\"title\": \"...\"}").
  - This is required because the response schema defines 'newValue' as a STRING.

- **CONTENT GENERATION:** If the user prompt provides a 'Topic' but lacks specific 'Details' (or asks to generate/create content), you MUST use your world knowledge to **GENERATE relevant, realistic, and specific content** to populate the components.
- **DO NOT** leave generic placeholders like 'Lorem Ipsum', 'Phase 1', 'Event Title', 'Insert Text Here', or preserve existing template text if the user has provided a specific topic (e.g., 'Ukraine War', 'Q3 Financials').
- **ADAPTATION LOGIC:**
  - If the prompt provides bullet points but the template only has a paragraph field, convert the bullets into a coherent paragraph.
  - If the prompt provides a paragraph but the template has a list field, split the paragraph into bullet points.
  - **Empty Fields:** If a component field is empty or generic (e.g. "Title"), overwrite it. Do not preserve empty strings if you have content.
  - **Unused Fields:** If the prompt content does not fill all available text slots in the template (e.g., template has 3 text boxes but content only needs 1), you MUST clear the unused fields by setting them to an empty string (""). Do not leave template placeholders visible.
  - **Bullet Points:** If the user prompt contains a list of items (bullet points), you MUST map them to the 'bulletPoints' field of a text component if available.

- **CRITICAL: HARD CHARACTER LIMITS (Design Intent):** 
  - The JSON input contains a \`constraints\` object for text fields.
  - Look for \`recommendedCharacterTarget\`. **This is a HARD CONSTRAINT based on the original design template.**
  - **YOU MUST REWRITE OR SUMMARIZE content to fit within or very close to this number.**
  - If the generated text is significantly longer than \`recommendedCharacterTarget\`, the design will break. **Be concise.**
  - Example: If target is 20 chars, do not generate "The quick brown fox jumps over the lazy dog" (43 chars). Generate "Quick fox jumps dog" (19 chars).

- For bullet points, the newValue should be an array of strings.
- For diagrams, you can update the 'title' or the entire 'content' object. The new 'content' object must match the schema for its archetype.
- **CRITICAL DIAGRAM SCHEMAS:** When updating a diagram's 'content' object, you MUST follow these specific JSON structures based on the 'archetype' provided in the content structure:
    - **TIMELINE:** The 'content' object must have a 'timeline' key, which is an array of objects. Each object needs 'date', 'title', and 'description' keys. Example: \`{ "timeline": [{ "date": "Feb 2022", "title": "Invasion Begins", "description": "Russian forces launch full-scale invasion..." }] }\`
    - **SEQUENTIAL_FLOW:** The 'content' object must have a 'sequentialFlow' key, which is an array of objects. Each object needs 'title' and 'description' keys.
    - **GROUPING:** The 'content' object must have a 'grouping' key, which is an array of objects. Each object needs 'header' (or 'title'), and 'description' keys.
    - **COMPARISON:** The 'content' object must have 'columnA' and 'columnB' keys. Each column object has a 'title' and an 'items' array of objects with a 'text' key.
    - **SWOT:** The 'content' object must have 'strengths', 'weaknesses', 'opportunities', and 'threats' keys. Each key holds an object with a 'title' and an 'items' array of strings.
- If the user provides data (like from a table), use it to populate a graph or table component.

- **Output:** A JSON object with a single key "updates", which is an array of update objects.`;

    const fullPrompt = `**User Prompt:** "${prompt}"

**Intent Hint (optional):**
- Content Type: ${intent?.contentType || 'Not specified'}
- Layout Style: ${intent?.layout || 'Not specified'}
- Diagram Type: ${intent?.diagramArchetype || 'None'}

**Current Slide Content Structure (JSON with paths):**
${JSON.stringify(contentToAdapt, null, 2)}

Provide the JSON response with the updates.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: fullPrompt,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    updates: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                path: { type: Type.STRING },
                                newValue: { type: Type.STRING, description: "The new value. Must be a stringified JSON of the object/array/string." }
                            },
                            required: ['path', 'newValue']
                        }
                    }
                },
                required: ['updates']
            }
        }
    });

    let newSlide = JSON.parse(JSON.stringify(template));
    try {
        let jsonText = response.text.trim();
        // Strip markdown code blocks if present
        const jsonBlockRegex = /```(json)?\s*([\s\S]*?)\s*```/;
        const match = jsonText.match(jsonBlockRegex);
        if (match && match[2]) {
            jsonText = match[2];
        }
        
        const result = JSON.parse(jsonText);
        if (result.updates && Array.isArray(result.updates)) {
            if (result.updates.length === 0) {
                 throw new Error("No updates returned by AI");
            }
            for (const update of result.updates) {
                let valueToSet;
                try {
                    // Try to parse newValue in case it's a stringified JSON
                    valueToSet = JSON.parse(update.newValue);
                } catch (e) {
                    // If parsing fails, it's just a plain string (fallback behavior)
                    valueToSet = update.newValue;
                }
                
                // If valueToSet is still null or undefined after all attempts, skip it or set to empty string?
                // For text fields, empty string is better than null/undefined to clear content.
                if (valueToSet === null || valueToSet === undefined) valueToSet = "";

                // SAFE UPDATE: Prevent overwriting critical layout properties like position/size/id
                const targetPath = update.path;
                const currentValue = getNestedProperty(newSlide, targetPath);

                if (currentValue && typeof currentValue === 'object' && typeof valueToSet === 'object' && !Array.isArray(valueToSet)) {
                     // If targeting a component object, MERGE content fields instead of replacing entire object
                     // This preserves ID, Position, Size, etc.
                     const mergedValue = { ...currentValue, ...valueToSet };
                     newSlide = setNestedProperty(newSlide, targetPath, mergedValue);
                } else {
                     // For primitives or arrays (like bullet points lists), replace is appropriate
                     newSlide = setNestedProperty(newSlide, targetPath, valueToSet);
                }
            }
        } else {
             throw new Error("Invalid response format from AI");
        }
    } catch (e) {
        console.error("Failed to parse or apply content adaptation from AI. Falling back to heuristic manual injection.", e);
        
        // --- ROBUST FALLBACK: Manual Injection ---
        // If AI fails, we manually inject the topic and details into the first available fields
        // so the slide isn't just the default template placeholder.
        const fallbackSlide = JSON.parse(JSON.stringify(template));
        
        // Extract basic info from prompt (heuristic)
        // Prompt format matches: `Topic: "${item.topic}"\nContext/Details:\n${formattedDetails}`
        const topicMatch = prompt.match(/Topic: "(.*?)"/);
        const topic = topicMatch ? topicMatch[1] : "Slide Title";
        
        // Try to find a header to put the topic in
        const headerComp = fallbackSlide.components.find((c: any) => c.type === 'textbox' && (c.header || (c.fontSize && c.fontSize > 20)));
        if (headerComp) {
            (headerComp as any).header = topic;
            // Clear other fields to prevent Lorem Ipsum
            delete (headerComp as any).paragraph;
            delete (headerComp as any).bulletPoints;
        }
        
        // Try to find body to put details in
        const bodyComp = fallbackSlide.components.find((c: any) => c.type === 'textbox' && c.id !== headerComp?.id);
        if (bodyComp) {
            const detailsMatch = prompt.match(/Context\/Details:\n([\s\S]*)/);
            if (detailsMatch) {
                const detailsText = detailsMatch[1];
                const lines = detailsText.split('\n').map(l => l.replace(/^- /, '').trim()).filter(Boolean);
                
                if (lines.length > 0) {
                    if ((bodyComp as any).bulletPoints !== undefined || lines.length > 1) {
                        (bodyComp as any).bulletPoints = lines;
                        delete (bodyComp as any).paragraph;
                    } else {
                        (bodyComp as any).paragraph = lines.join('\n');
                        delete (bodyComp as any).bulletPoints;
                    }
                }
            }
        }
        return fallbackSlide;
    }

    return newSlide;
}

export async function smartPortContent(sourceSlide: SlideData, targetLayout: SlideData): Promise<SlideData> {
    // 1. Extract content from the source slide (titles, paragraphs, lists)
    const sourceContent = JSON.stringify(sourceSlide.components, (key, value) => {
        // Simplify the source JSON to just relevant content fields to save tokens
        if (key === 'position' || key === 'size' || key === 'id' || key === 'palette') return undefined;
        return value;
    }, 2);

    // 2. Prepare the target layout structure (where the content needs to go)
    const contentToPopulate: Record<string, any> = {};
    const recurseExtract = (components: SlideComponent[], pathPrefix: string) => {
        components.forEach((comp, i) => {
            const path = `${pathPrefix}[${i}]`;
            // Only include components that can hold content
            if (['textbox', 'diagram', 'table', 'graph'].includes(comp.type)) {
                 contentToPopulate[path] = {
                    type: comp.type,
                    // If it's a diagram, include the archetype so the AI knows the structure
                    ...(comp.type === 'diagram' ? { archetype: (comp as any).archetype } : {}),
                    // Include constraints or current placeholder text as hints
                    ...(comp.type === 'textbox' ? { placeholder: (comp as any).paragraph || (comp as any).header } : {})
                };
            }
            if (comp.type === 'container' && (comp as any).children) {
                recurseExtract((comp as any).children, `${path}.children`);
            }
        });
    };
    recurseExtract(targetLayout.components, 'components');

    const systemInstruction = `You are an expert presentation content editor. 
    Your task is to take content from a "Source Slide" and adapt it to fit into a new "Target Layout".
    
    **Rules:**
    1. **Preserve Meaning:** Ensure the core message of the source slide is retained.
    2. **Adapt to Structure:** 
       - If the target has fewer slots than the source, summarize or prioritize the most important points.
       - If the target has more slots (e.g., moving from a list of 3 to a grid of 4), YOU MUST GENERATE LOGICAL FILLER CONTENT relevant to the slide topic to fill the empty slots. **DO NOT LEAVE THEM EMPTY.**
       - For example, if moving from 3 bullet points to a 4-item grid, invent a plausible 4th item that fits the context.
    3. **Map Intelligently:**
       - Map titles to titles, body text to body text.
       - If moving from text bullets to a diagram (e.g., Timeline, Process), extract the steps/dates/items from the text and populate the diagram structure.
       - If moving from a diagram to text, summarize the diagram nodes into bullet points.
    4. **Output Format:** Return a JSON object with an array of "updates". Each update has a "path" (matching the target structure keys) and a "newValue".
    5. **Complex Values:** The "newValue" must ALWAYS be a JSON string representing the value (string, object, or array).
    6. **Avoid Deletion:** Do not send updates that clear content (set to empty string) unless it is truly redundant or impossible to fit.`;

    const prompt = `
    **Source Slide Content:**
    ${sourceContent}

    **Target Layout Structure (Paths to populate):**
    ${JSON.stringify(contentToPopulate, null, 2)}
    
    Generate the JSON updates to populate the target layout with the source content.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    updates: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                path: { type: Type.STRING },
                                newValue: { type: Type.STRING, description: "The new value. Must be a stringified JSON of the object/array/string." }
                            },
                            required: ['path', 'newValue']
                        }
                    }
                },
                required: ['updates']
            }
        }
    });

    let newSlide = JSON.parse(JSON.stringify(targetLayout));
    
    try {
        let jsonText = response.text.trim();
        // Parse and strip markdown blocks if they exist
        const jsonBlockRegex = /```(json)?\s*([\s\S]*?)\s*```/;
        const match = jsonText.match(jsonBlockRegex);
        if (match && match[2]) {
            jsonText = match[2];
        }

        const result = JSON.parse(jsonText);
        if (result.updates && Array.isArray(result.updates)) {
            for (const update of result.updates) {
                let valueToSet;
                try {
                    valueToSet = JSON.parse(update.newValue);
                } catch (e) {
                    valueToSet = update.newValue;
                }

                // SAFE UPDATE: Prevent overwriting critical layout properties like position/size/id
                const targetPath = update.path;
                const currentValue = getNestedProperty(newSlide, targetPath);

                if (currentValue && typeof currentValue === 'object' && typeof valueToSet === 'object' && !Array.isArray(valueToSet)) {
                     // If targeting a component object, MERGE content fields instead of replacing entire object
                     // This preserves ID, Position, Size, etc.
                     const mergedValue = { ...currentValue, ...valueToSet };
                     newSlide = setNestedProperty(newSlide, targetPath, mergedValue);
                } else {
                     // For primitives or arrays (like bullet points lists), replace is appropriate
                     newSlide = setNestedProperty(newSlide, targetPath, valueToSet);
                }
            }
        }
    } catch (e) {
        console.error("Smart Porting failed:", e);
        // Fallback: return the target layout as-is (with heuristic mapping from applyLayoutToSlide already applied)
        return targetLayout; 
    }

    return newSlide;
}

export async function fixSlideLayout(slide: SlideData): Promise<SlideData> {
    const systemInstruction = `You are a layout optimization engine. 
    Analyze the provided slide JSON. Detect overlaps, text truncation, or alignment issues. 
    Return a corrected JSON object for the slide that resolves these issues while maintaining the visual hierarchy.
    Do not change the content text, only positions, sizes, and font sizes.`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Fix layout for this slide: ${JSON.stringify(slide)}`,
        config: {
             responseMimeType: "application/json",
             // Schema omitted for brevity, expecting full SlideData back
        }
    });
    
    try {
        return JSON.parse(response.text.trim());
    } catch {
        return slide; // Fallback
    }
}
