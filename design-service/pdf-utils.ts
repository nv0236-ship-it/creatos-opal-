
// This utility relies on pdf.js being available in the window scope.
// It is loaded via CDN in index.html.

declare const pdfjsLib: any;

const initPdfWorker = () => {
    if (typeof window !== 'undefined' && (window as any).pdfjsLib) {
        // Must match the version of the main script in index.html
        (window as any).pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
};

export const loadPdfDocument = async (file: File): Promise<any> => {
    initPdfWorker();
    const arrayBuffer = await file.arrayBuffer();
    // pdfjsLib.getDocument returns a task which has a .promise property
    const loadingTask = (window as any).pdfjsLib.getDocument({ data: arrayBuffer });
    return await loadingTask.promise;
};

export const renderPdfPageToBase64 = async (pdfDoc: any, pageIndex: number): Promise<string> => {
    // 1-based index in PDF.js for getPage
    const page = await pdfDoc.getPage(pageIndex + 1);

    // Scale 1.5 usually gives good enough quality for OCR/Analysis without being huge
    const viewport = page.getViewport({ scale: 1.5 });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    if (!context) {
        throw new Error("Could not create canvas context for PDF rendering.");
    }

    const renderContext = {
        canvasContext: context,
        viewport: viewport
    };

    await page.render(renderContext).promise;

    // Convert to base64 JPEG
    const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
    // Remove "data:image/jpeg;base64," prefix
    return dataUrl.split(',')[1];
};

export const extractTextFromPdf = async (file: File): Promise<string> => {
    const pdf = await loadPdfDocument(file);
    let fullText = '';
    
    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += `--- Page ${i} ---\n${pageText}\n\n`;
    }
    
    return fullText;
};
