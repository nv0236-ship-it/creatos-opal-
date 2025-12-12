
import { Type } from "@google/genai";
import { ai } from "./core";
import type { SlideData } from "../types";
import { nanoid } from "nanoid";
import { enrichTemplateWithConstraints } from "../utils";

export async function extractSlideFromImage(image: { base64: string; mimeType: string }, filename?: string): Promise<SlideData> {
  const systemInstruction = `
    You are a professional presentation deconstruction engine.
    Your task is to analyze an image of a presentation slide and reverse-engineer it into a structured JSON object.
    
    The JSON output must strictly match the following 'SlideData' schema structure:
    {
      "palette": { "background": string, "text": string, "primary": string, "secondary": string },
      "components": [
         { "type": "textbox", "position": { "x": number, "y": number }, "size": { "width": number, "height": number }, "header": string, "paragraph": string, "bulletPoints": string[], "color": string, "fontSize": number },
         { "type": "image", "position": { "x": number, "y": number }, "size": { "width": number, "height": number }, "src": string, "alt": string },
         { "type": "graph", "position": { "x": number, "y": number }, "size": { "width": number, "height": number }, "graphType": "bar" | "pie" | "line", "title": string, "data": { "labels": string[], "datasets": [{ "label": string, "values": number[] }] } }
      ]
    }

    **Guidelines:**
    1. **Accurate Layout**: Estimate positions (x, y) and sizes (width, height) as percentages (0-100) based on the image.
    2. **Content Extraction**: Extract all visible text accurately. If it's a title, put it in 'header'. If body text, use 'paragraph' or 'bulletPoints'.
    3. **Colors**: Extract the dominant background color and text colors.
    4. **Images**: If there is an image in the slide, create an 'image' component. For the 'src', use a placeholder string like "placeholder://image-description".
    5. **Charts**: If you see a chart, approximate its data values and labels into a 'graph' component.
  `;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: {
      parts: [
        { text: `Deconstruct this slide image. Original filename: ${filename || 'slide.png'}` },
        { inlineData: { data: image.base64, mimeType: image.mimeType } }
      ]
    },
    config: {
      systemInstruction: systemInstruction,
      responseMimeType: "application/json",
    }
  });

  try {
    const rawData = JSON.parse(response.text.trim());
    
    // Post-processing to ensure validity
    const slide: SlideData = {
        id: `ingested-slide-${nanoid()}`,
        name: rawData.name || `Imported Slide ${nanoid().slice(0,4)}`,
        palette: rawData.palette || { background: "#ffffff", text: "#000000", primary: "#000000", secondary: "#888888" },
        components: rawData.components || [],
        source: 'external'
    };
    
    // Ensure IDs on components
    slide.components = slide.components.map((c: any) => ({
        ...c,
        id: c.id || `${c.type}-${nanoid()}`
    }));

    return enrichTemplateWithConstraints(slide);
  } catch (e) {
    console.error("Failed to parse extracted slide JSON:", e);
    throw new Error("Failed to deconstruct slide image.");
  }
}
