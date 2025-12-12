
// This utility relies on JSZip being available in the window scope (via CDN).
declare const JSZip: any;

export interface PptxLoader {
    slideCount: number;
    getSlideText: (index: number) => Promise<string>;
}

export const loadPptxDocument = async (file: File): Promise<PptxLoader> => {
    if (typeof JSZip === 'undefined') {
        throw new Error("JSZip library not loaded. Cannot parse PPTX.");
    }

    try {
        const zip = await new JSZip().loadAsync(file);
        
        // Find all slide XML files
        const slideFiles = Object.keys(zip.files).filter(name => name.match(/^ppt\/slides\/slide\d+\.xml$/));
        
        // Sort them numerically to maintain order (slide1, slide2, ..., slide10)
        slideFiles.sort((a, b) => {
            const numAMatch = a.match(/slide(\d+)\.xml/);
            const numBMatch = b.match(/slide(\d+)\.xml/);
            const numA = numAMatch ? parseInt(numAMatch[1]) : 0;
            const numB = numBMatch ? parseInt(numBMatch[1]) : 0;
            return numA - numB;
        });

        return {
            slideCount: slideFiles.length,
            getSlideText: async (index: number): Promise<string> => {
                if (index < 0 || index >= slideFiles.length) return "";
                
                const filename = slideFiles[index];
                const xmlText = await zip.file(filename).async("string");
                
                // Parse XML to extract text from <a:t> elements
                const parser = new DOMParser();
                const xmlDoc = parser.parseFromString(xmlText, "text/xml");
                
                // PowerPoint text is usually in <a:t> tags
                const textNodes = xmlDoc.getElementsByTagName("a:t");
                
                let extractedText = "";
                for (let i = 0; i < textNodes.length; i++) {
                    const text = textNodes[i].textContent;
                    if (text) {
                        extractedText += text + "\n";
                    }
                }
                
                return extractedText.trim();
            }
        };
    } catch (e) {
        console.error("Failed to load PPTX:", e);
        throw new Error("Could not parse PowerPoint file. It might be corrupted or password protected.");
    }
};
