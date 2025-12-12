
import { Type } from "@google/genai";
import { ai } from "./core";
import type { GraphComponent, DiagramComponent, SlideComponent } from "../types";
import { SlideArchetype } from "../types";
import { stringifyTextbox } from "../utils";

export async function generateChartData(
    input: { text?: string; image?: { base64: string; mimeType: string } }
): Promise<GraphComponent['data']> {
    let parts: any[] = [
        { text: "Analyze the following data and convert it into a valid JSON object suitable for a chart. The JSON should have 'labels' (an array of strings) and 'datasets' (an array of objects, each with a 'label' string and a 'values' array of numbers). Infer appropriate labels if not provided." }
    ];

    if (input.text) {
        parts.push({ text: `\nData:\n${input.text}` });
    }
    if (input.image) {
        parts.push({
            inlineData: {
                mimeType: input.image.mimeType,
                data: input.image.base64
            }
        });
    }
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    labels: { type: Type.ARRAY, items: { type: Type.STRING } },
                    datasets: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                label: { type: Type.STRING },
                                values: { type: Type.ARRAY, items: { type: Type.NUMBER } },
                            },
                        },
                    },
                },
            },
        }
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
}

export async function recognizeDiagramFromComponents(components: SlideComponent[]): Promise<DiagramComponent | null> {
    const simplifiedComponents = components.map(c => {
        if (c.type === 'textbox') {
            return { type: 'text', content: stringifyTextbox(c) };
        }
        if (c.type === 'shape') {
            return { type: 'shape', shape: c.shapeType };
        }
        return null;
    }).filter(Boolean);
    
    if (simplifiedComponents.length < 2) return null;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analyze the following components and their spatial relationships to determine if they form a known diagram type. If they do, return a JSON object for a DiagramComponent. If not, return null.
Components: ${JSON.stringify(simplifiedComponents, null, 2)}`,
        config: {
            responseMimeType: "application/json",
        }
    });
    
    const jsonText = response.text.trim();
    if (jsonText === 'null') return null;
    return JSON.parse(jsonText);
}

export async function repeatDiagramNode(diagram: DiagramComponent, allComponents: SlideComponent[]): Promise<SlideComponent | null> {
    // Simplified: This would be a complex geometric and contextual task for a model.
    // For now, we'll just duplicate the last element in a flow.
    if (diagram.archetype === SlideArchetype.SEQUENTIAL_FLOW && diagram.content.sequentialFlow) {
        const lastNode = diagram.content.sequentialFlow[diagram.content.sequentialFlow.length - 1];
        const newText = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `This is a step in a process: "${lastNode.title}: ${lastNode.description}". What is the logical next step? Provide a title and description.`,
        });
        // Simplified parsing
        const [newTitle, newDescription] = newText.text.split(':');
        const newNode = { title: newTitle.trim(), description: newDescription.trim(), icon: lastNode.icon };
        
        // This is where a proper layout engine or another AI call would be needed
        // to place the new component correctly. For now, we'll just add it to the diagram content.
        diagram.content.sequentialFlow.push(newNode);
        return { ...diagram }; // Return the mutated diagram
    }
    return null;
}

export async function generateSequenceContent(prompt: string): Promise<{ items: { title: string; description: string; date?: string }[] }> {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Analyze the user's prompt to identify a sequence of items (like a timeline, process, agenda, or list). Extract between 3 and 5 items. For each item, provide a short title, a one-sentence description, and an optional "date" field which can be a date, a step number, or a time.
        
        **User Prompt:** "${prompt}"
        `,
        config: {
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                required: ['items'],
                properties: {
                    items: {
                        type: Type.ARRAY,
                        description: "An array of 3 to 5 sequential items.",
                        items: {
                            type: Type.OBJECT,
                            required: ['title', 'description'],
                            properties: {
                                date: { type: Type.STRING, description: "The date, step, or time for the item (e.g., 'Q1 2024', 'Step 1', '9:00 AM'). Optional." },
                                title: { type: Type.STRING, description: "A short, concise title for the item." },
                                description: { type: Type.STRING, description: "A brief one-sentence description of the item." }
                            }
                        }
                    }
                }
            }
        }
    });

    const jsonText = response.text.trim();
    try {
        const parsedJson = JSON.parse(jsonText);
        if (parsedJson.items && Array.isArray(parsedJson.items)) {
            return parsedJson;
        }
        throw new Error("Parsed JSON does not have the expected 'items' array.");
    } catch (e) {
        console.error("Failed to parse sequence content from Gemini:", jsonText, e);
        throw new Error("The AI returned an invalid format for the sequence content.");
    }
}

export async function generateMermaidCode(prompt: string, existingCode?: string): Promise<string> {
    const fullPrompt = `You are an expert Mermaid.js code generator.
User prompt: "${prompt}"
${existingCode ? `\nThis is the existing Mermaid code to modify:\n${existingCode}` : ''}
Based on the user's request, generate or modify the Mermaid code. Output ONLY the raw Mermaid code. Do not include markdown fences (like \`\`\`mermaid) or any explanations.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: fullPrompt,
    });
    
    let code = response.text.trim();
    
    const mermaidBlockRegex = /```(?:mermaid)?\s*([\s\S]*?)\s*```/;
    const match = code.match(mermaidBlockRegex);
    
    if (match && match[1]) {
        return match[1].trim();
    } else {
        return code;
    }
};

export const generateSvgCode = async (
    prompt: string, 
    existingCode?: string,
    image?: { base64: string; mimeType: string }
): Promise<string> => {
    const systemInstruction = `You are an expert SVG code generator. Your task is to create or modify SVG code based on a user's prompt.

    **CRITICAL RULES:**
    1.  **Output SVG Only:** Your entire response MUST be only the raw SVG code, placed inside the 'svgCode' property of the JSON response. Do NOT include markdown fences (like \`\`\`svg), explanations, or any other text.
    2.  **Image as Reference:** If an image is provided, use it as the primary visual reference for your SVG output. Analyze its structure, shapes, and colors to create a faithful vector representation.
    3.  **Inline All Attributes:** Always inline all visual attributes. Do not use CSS classes, variables, or <style> blocks. Use attributes like \`fill\`, \`stroke\`, \`stroke-width\`, \`font-family\`, \`font-size\`.
    4.  **Explicit Fills:** Every shape that should be filled MUST have an explicit \`fill\` attribute (e.g., \`fill="#ff0000"\`). Never leave it undefined.
        - For background rectangles, explicitly set \`fill="#ffffff"\` (white).
        - For frames or grid rectangles that are only borders, explicitly set \`fill="none"\`.
    5.  **Root Reset:** The root <svg> tag MUST include \`style="fill:none; stroke:none"\` to prevent unwanted defaults.
    6.  **ViewBox:** The SVG should be designed for a \`viewBox="0 0 100 100"\`. All coordinates and sizes should be relative to this 100x100 canvas.
    7.  **Outlines:** Use <line> elements for simple borders instead of large <rect> frames where the rect is only meant as an outline.
    `;
    
    const fullPrompt = `User prompt: "${prompt}"
    ${existingCode ? `\nThis is the existing SVG code to modify:\n${existingCode}` : ''}
    Based on the user's request, generate or modify the SVG code, adhering strictly to the system instructions.`;
    
    const parts: any[] = [{ text: fullPrompt }];
    if (image) {
        parts.push({
            inlineData: {
                data: image.base64,
                mimeType: image.mimeType
            }
        });
    }
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts },
        config: {
            systemInstruction: systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    svgCode: {
                        type: Type.STRING,
                        description: 'The raw SVG code string.'
                    }
                }
            }
        }
    });

    const rawResponse = response.text.trim();

    // 1. Attempt to extract and parse JSON
    try {
        const jsonStartIndex = rawResponse.indexOf('{');
        const jsonEndIndex = rawResponse.lastIndexOf('}');

        if (jsonStartIndex !== -1 && jsonEndIndex > jsonStartIndex) {
            const jsonStr = rawResponse.substring(jsonStartIndex, jsonEndIndex + 1);
            const json = JSON.parse(jsonStr);
            if (json.svgCode && typeof json.svgCode === 'string' && json.svgCode.trim()) {
                let code = json.svgCode.trim();
                // Even within the JSON, the model might include markdown fences
                const svgBlockRegex = /```(?:svg)?\s*([\s\S]*?)\s*```/;
                const match = code.match(svgBlockRegex);
                if (match && match[1]) {
                    code = match[1].trim();
                }
                if (code) return code;
            }
        }
    } catch (e) {
        console.warn("Could not parse JSON from response, will check for raw SVG.", e);
    }

    // 2. If JSON fails or is empty, fall back to looking for raw SVG in the response.
    const svgBlockRegex = /```(?:svg)?\s*([\s\S]*?)\s*```/;
    const match = rawResponse.match(svgBlockRegex);
    if (match && match[1]) {
        return match[1].trim();
    }

    const svgTagRegex = /(<svg[\s\S]*?<\/svg>)/;
    const svgMatch = rawResponse.match(svgTagRegex);
    if (svgMatch && svgMatch[1]) {
        return svgMatch[1].trim();
    }
    
    const pathRegex = /(<path[\s\S]*?\/>)/;
    const pathMatch = rawResponse.match(pathRegex);
    if (pathMatch && pathMatch[1]) {
        return `<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">${pathMatch[1]}</svg>`;
    }
    
    // 3. If nothing is found, throw an error.
    console.error("No valid SVG code could be extracted from the AI response:", rawResponse);
    throw new Error("AI did not return a valid SVG string.");
}
