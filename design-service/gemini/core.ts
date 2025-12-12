
import { GoogleGenAI } from "@google/genai";

// aggressive sanitization of the API key to prevent common copy-paste errors
let apiKey = process.env.API_KEY || "";

// 1. Remove whitespace
apiKey = apiKey.trim();

// 2. Remove wrapping quotes if the user added them in the .env file (e.g. API_KEY="xyz")
if ((apiKey.startsWith('"') && apiKey.endsWith('"')) || (apiKey.startsWith("'") && apiKey.endsWith("'"))) {
    apiKey = apiKey.substring(1, apiKey.length - 1);
}

// 3. Remove trailing semicolons (common if copied from JS code)
apiKey = apiKey.replace(/;$/, '');

const isPlaceholder = apiKey === "YOUR_GEMINI_API_KEY_HERE" || apiKey === "MISSING_API_KEY" || !apiKey;

if (isPlaceholder) {
    console.error("CRITICAL: API_KEY is missing or invalid. AI features will not work.");
    console.warn("Please create a .env file in the root directory with: API_KEY=your_actual_api_key_from_google");
} else {
    // Log partially masked key to help debugging without leaking the full key
    console.log(`[Gemini] API Key loaded. Length: ${apiKey.length}. Starts with: ${apiKey.substring(0, 4)}...`);
}

// We initialize with a dummy key if missing to prevent immediate app crash on import.
// Requests will fail gracefully later if the key is still missing.
export const ai = new GoogleGenAI({ apiKey: apiKey || "MISSING_API_KEY" });
