
import { Type } from "@google/genai";
import { ai } from "./core";

export async function categorizeSlidePrompt(prompt: string): Promise<string> {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Categorize the following slide prompt into one of these categories: Title, Content, Data, Diagram, Quote, Image-Heavy. Prompt: "${prompt}"`,
    });
    return response.text.trim();
}

export async function performSemanticSearch(query: string, items: { id: string; name?: string; summary: string }[]): Promise<string[]> {
    const systemInstruction = `You are a semantic search engine for a presentation slide library. You will be given a user's natural language search query and a list of items (slides or decks) with their summaries. Your task is to analyze the user's query (which may describe content, structure, or purpose) and rank the items based on how well they match that query. Return a JSON object containing a single key "rankedIds", which is an array of the item IDs sorted from most to least relevant. Only include IDs of items that are relevant to the query.`;

    const contents = `User Query: "${query}"

Available Items (JSON):
${JSON.stringify(items, null, 2)}`;
    
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents,
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    rankedIds: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                    }
                },
                required: ['rankedIds']
            }
        }
    });
    
    try {
        const result = JSON.parse(response.text.trim());
        return result.rankedIds || [];
    } catch (e) {
        console.error("Failed to parse semantic search results:", e);
        return [];
    }
}

export async function findBestTemplateForContent(
    content: { topic: string; details: string[] },
    templates: { id: string; name?: string; categories?: string[] }[],
    intent?: { contentType?: string; layout?: string; diagramArchetype?: string },
    excludeIds?: string[]
): Promise<{ templateIds: string[] }> {
    
    const availableTemplates = excludeIds ? templates.filter(t => !excludeIds.includes(t.id)) : templates;
    if (availableTemplates.length === 0) return { templateIds: [] };

    const systemInstruction = `You are an expert layout matcher. Match the user's content (topic + details) to the best available presentation templates.
    - Consider the content's structure (list, process, timeline, data) and volume.
    - Use the 'intent' hint if provided.
    - Return a ranked list of template IDs.`;

    const inputData = {
        content,
        intent,
        templates: availableTemplates.map(t => ({ id: t.id, name: t.name, categories: t.categories }))
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: JSON.stringify(inputData),
        config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    templateIds: { type: Type.ARRAY, items: { type: Type.STRING } }
                },
                required: ['templateIds']
            }
        }
    });

    try {
        return JSON.parse(response.text.trim());
    } catch {
        return { templateIds: [] };
    }
}
