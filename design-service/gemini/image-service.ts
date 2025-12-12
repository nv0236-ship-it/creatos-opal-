
import { Modality, Type, GoogleGenAI } from "@google/genai";
import { ai } from "./core";
import type { Asset, UnsplashImage } from "../types";
import { nanoid } from "nanoid";

// Helper for Nano Banana Pro API Key Check
const ensureApiKey = async (): Promise<string> => {
    // @ts-ignore - interacting with window.aistudio
    if (window.aistudio && window.aistudio.hasSelectedApiKey && window.aistudio.openSelectKey) {
        // @ts-ignore
        const hasKey = await window.aistudio.hasSelectedApiKey();
        if (!hasKey) {
             // @ts-ignore
             await window.aistudio.openSelectKey();
        }
        // We assume process.env.API_KEY is updated by the environment/platform after selection
        return process.env.API_KEY || '';
    }
    return process.env.API_KEY || '';
};

export async function generateImage(prompt: string): Promise<Asset> {
    // Per instructions: Use gemini-2.5-flash-image (Nano Banana) by default via generateContent
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { text: prompt },
            ],
        },
        config: {
            // Nano banana supports image output via generateContent
            // responseMimeType and responseSchema are NOT supported for this model
        }
    });

    let imageUrl: string | null = null;

    // Iterate through parts to find the image
    if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64EncodeString = part.inlineData.data;
                imageUrl = `data:${part.inlineData.mimeType};base64,${base64EncodeString}`;
                break;
            }
        }
    }

    if (!imageUrl) {
        // Fallback: If no image found in parts (rare), throw error
        throw new Error("Image generation failed: No image data returned from model.");
    }

    return {
        id: `gen-asset-${Date.now()}`,
        url: imageUrl,
        keywords: [prompt.substring(0, 50)],
    };
}

export async function generateInfographic(
    prompt: string, 
    aspectRatio: '1:1' | '3:4' | '4:3' | '16:9' = '3:4'
): Promise<{ base64: string; mimeType: string }> {
    // 1. Ensure API Key for Pro model
    const apiKey = await ensureApiKey();
    const proAI = new GoogleGenAI({ apiKey });

    // 2. Enhanced Prompt for Infographics
    const enhancedPrompt = `Create a high-quality, professional infographic about: "${prompt}". 
    Style: Vector art, clean lines, data visualization style. 
    Include clear headers, icons, and structured layout. 
    Use a modern color palette. 
    Make sure text placeholders are visually distinct.`;

    // 3. Call gemini-3-pro-image-preview
    const response = await proAI.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
            parts: [{ text: enhancedPrompt }],
        },
        config: {
            imageConfig: {
                aspectRatio: aspectRatio,
                imageSize: "1K" // High quality
            }
        },
    });

    // 4. Extract Image
    let imageResponse: { base64: string; mimeType: string } | null = null;

    // Iterate parts to find the image
    if (response.candidates && response.candidates[0].content.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                imageResponse = {
                    base64: part.inlineData.data,
                    mimeType: part.inlineData.mimeType,
                };
                break;
            }
        }
    }

    if (!imageResponse) {
        throw new Error("Infographic generation failed: No image returned.");
    }

    return imageResponse;
}

export async function generateIllustration(
    prompt: string,
    style: string,
    conversationHistory: { role: 'user' | 'model'; text: string }[]
): Promise<{ base64: string; mimeType: string }> {
    // Illustrations use Imagen for style control
    const stylePrompts: { [key: string]: string } = {
        'flat': "A minimalist flat 2D vector illustration of [prompt]. Clean lines, simple shapes, solid colors, on a pure white background.",
        '3d-render': "A cinematic 3D render of [prompt]. High detail, photorealistic lighting, trending on ArtStation, 4k.",
        'cartoon': "A playful, modern cartoon drawing of [prompt]. Bright, saturated colors, bold outlines, in the style of contemporary animation.",
        'retro': "A retro-style illustration of [prompt]. Grainy texture, vintage color palette (e.g., muted oranges, teals, browns), 1960s aesthetic, screen print look.",
        'geometric': "An abstract geometric illustration representing [prompt]. Composed of simple shapes like circles, squares, and triangles, with a limited, harmonious color palette.",
        'caricature': "A humorous, exaggerated caricature of [prompt]. Expressive lines, dynamic posing, focusing on key features.",
        'comic-book': "A dynamic American comic book panel illustration of [prompt]. Bold ink lines, dramatic shadows, halftone dot patterns for shading, vibrant colors, action-packed.",
    };

    let fullPrompt = stylePrompts[style] || stylePrompts['flat'];

    // Build a coherent prompt from history
    let combinedPrompt = prompt;
    if (conversationHistory.length > 1) {
        const initialPrompt = conversationHistory.find(m => m.role === 'user')?.text || prompt;
        const refinements = conversationHistory
            .slice(1) 
            .filter(m => m.role === 'user') 
            .map(msg => msg.text)
            .join('. ');
        
        combinedPrompt = `the initial subject was "${initialPrompt}". Now, apply these refinements: ${refinements}. The latest request is: "${prompt}"`;
    }

    fullPrompt = fullPrompt.replace('[prompt]', combinedPrompt);
    
    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: fullPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png', // Use PNG for transparency support
          aspectRatio: '1:1',
        },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
        throw new Error("Illustration generation failed or returned no images.");
    }
    
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    
    return {
        base64: base64ImageBytes,
        mimeType: 'image/png'
    };
}

export async function generateIcon(options: {
    prompt: string;
    style: string;
    shape: string;
    iconColor: string;
    backgroundColor: string;
    borderWidth: number;
    borderColor: string;
    duotone?: { shadow: string; highlight: string };
}): Promise<{ base64: string; mimeType: string }> {
    const { prompt, style, shape, iconColor, backgroundColor, borderWidth, borderColor, duotone } = options;
    let fullPrompt = `A single, centered icon of ${prompt}.`;

    const styleMap: { [key: string]: string } = {
        flat: 'Flat design, 2D, solid colors, no gradients or shadows.',
        outline: 'Outline style, line art, single consistent stroke weight, no fill.',
        thin: 'Thin outline style, delicate line art, single consistent thin stroke weight, no fill.',
        minimalistic: 'Minimalistic and abstract, using simple geometric shapes or a single continuous line.',
        filled: 'Filled, solid icon, single color body.',
        duotone: 'Duotone style.',
    };

    fullPrompt += ` Style: ${styleMap[style] || styleMap['flat']}`;
    
    if (style === 'duotone' && duotone) {
        fullPrompt += ` Use exactly two colors: a shadow color of ${duotone.shadow} and a highlight color of ${duotone.highlight}.`;
    } else {
        fullPrompt += ` The icon's primary color is ${iconColor}.`;
    }

    if (shape !== 'none') {
        fullPrompt += ` The icon is perfectly centered inside a ${shape}.`;
    }

    if (shape !== 'none' && backgroundColor !== 'transparent') {
        fullPrompt += ` The background shape's color is ${backgroundColor}.`;
    } else if (shape !== 'none') {
        fullPrompt += ` The background shape is transparent.`;
    }
    
    if (shape !== 'none' && borderWidth > 0 && borderColor !== 'transparent') {
        fullPrompt += ` The background shape has a ${borderWidth}px solid border with the color ${borderColor}.`;
    }

    fullPrompt += ` The final image must be a high-resolution square PNG. Crucially, the area outside of the main icon and its optional shape background must be fully transparent. Do not write the names or hex codes of the colors as text anywhere in the image.`;


    const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: fullPrompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: '1:1',
        },
    });

    if (!response.generatedImages || response.generatedImages.length === 0) {
        throw new Error("Icon generation failed or returned no images.");
    }
    
    const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
    
    return {
        base64: base64ImageBytes,
        mimeType: 'image/png'
    };
}

export async function editImage(
    base64ImageData: string,
    mimeType: string,
    prompt: string
): Promise<{ text: string | null; image: { base64: string; mimeType: string } | null }> {
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
            parts: [
                { inlineData: { data: base64ImageData, mimeType: mimeType } },
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    let textResponse: string | null = null;
    let imageResponse: { base64: string; mimeType: string } | null = null;

    for (const part of response.candidates[0].content.parts) {
        if (part.text) {
            textResponse = part.text;
        } else if (part.inlineData) {
            imageResponse = {
                base64: part.inlineData.data,
                mimeType: part.inlineData.mimeType,
            };
        }
    }
    return { text: textResponse, image: imageResponse };
}

export async function categorizeImagePrompt(base64: string, mimeType: string, filename: string): Promise<{ category: string, keywords: string[] }> {
     const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                {
                    inlineData: {
                        data: base64,
                        mimeType: mimeType
                    }
                },
                {
                    text: `Analyze this image (original filename: ${filename}). Provide a primary category (e.g., 'Nature', 'Business', 'Abstract', 'Technology', 'People', 'Food', 'Travel') and a short, comma-separated list of 5-7 relevant keywords.`
                }
            ]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    category: { type: Type.STRING },
                    keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
            },
        }
    });
    const jsonText = response.text.trim();
    return JSON.parse(jsonText);
}

export async function searchUnsplash(query: string): Promise<UnsplashImage[]> {
  // Use gemini-2.5-flash-image for image generation fallback per instructions
  if (query && query.trim().length > 0) {
      try {
           const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: query }]
            },
            // Note: imageConfig is not supported here, just simple generation
        });
        
        // Extract images from parts
        const generatedImages: UnsplashImage[] = [];
        if (response.candidates && response.candidates[0].content.parts) {
             let index = 0;
             for (const part of response.candidates[0].content.parts) {
                 if (part.inlineData) {
                     generatedImages.push({
                         id: `ai-gen-nano-${index}-${Date.now()}`,
                         urls: {
                             regular: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`,
                             thumb: `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`
                         },
                         alt_description: `AI generated: ${query}`
                     });
                     index++;
                 }
             }
        }
        
        if (generatedImages.length > 0) {
            return generatedImages;
        }

      } catch (e) {
          console.warn("AI Image Search fallback failed:", e);
      }
  }

  // Final Fallback if AI fails or query is empty
  return [
      {
          id: '1',
          urls: {
              regular: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800',
              thumb: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=200',
          },
          alt_description: 'Office environment',
      },
       {
          id: '2',
          urls: {
              regular: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800',
              thumb: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=200',
          },
          alt_description: 'Team collaboration',
      },
       {
          id: '3',
          urls: {
              regular: 'https://images.unsplash.com/photo-1661956602116-aa6865609028?auto=format&fit=crop&w=800',
              thumb: 'https://images.unsplash.com/photo-1661956602116-aa6865609028?auto=format&fit=crop&w=200',
          },
          alt_description: 'Abstract design',
      },
  ];
}
