
// --- CONFIGURATION ---
// 1. For Local Development: Use "http://localhost:5173"
// 2. For Production (Vercel): Replace with your actual URL, e.g., "https://your-app-name.vercel.app"
const APP_URL = "http://localhost:5173"; 

const ICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" /></svg>`;

function injectButtons() {
    // Select all response containers.
    // We look for copy buttons because they are reliably placed at the bottom of every response.
    const copyButtons = document.querySelectorAll('button[aria-label="Copy"], button[data-test-id="copy-button"], mat-icon[data-mat-icon-name="content_copy"]');

    copyButtons.forEach(copyBtn => {
        // Find the toolbar container (the parent of the copy button)
        // We traverse up until we find a block element that likely holds the buttons
        const toolbar = copyBtn.closest('.response-container-footer') || copyBtn.parentElement;

        if (!toolbar || toolbar.querySelector('.creatos-deck-btn')) return;

        const btn = document.createElement('button');
        btn.className = 'creatos-deck-btn';
        btn.innerHTML = `${ICON_SVG} To Deck`;
        btn.title = "Turn this response into a presentation";
        
        btn.onclick = () => {
            let text = "";
            
            // STRATEGY: Climb up the DOM to find the message container, then search down for text.
            
            // 1. Find the 'Message Block' (the container holding both text and buttons)
            // usually <message-content> or has specific classes
            let messageBlock = copyBtn.closest('message-content');
            
            // Fallback 1: Try climbing up 5 levels if message-content isn't found
            if (!messageBlock) {
                let current = copyBtn;
                for (let i = 0; i < 6; i++) {
                    if (!current.parentElement) break;
                    current = current.parentElement;
                    // Check if this parent contains the specific text class
                    if (current.querySelector('.model-response-text') || current.querySelector('.markdown')) {
                        messageBlock = current;
                        break;
                    }
                }
            }

            if (messageBlock) {
                // 2. Find the specific text element within that block
                // Gemini uses .model-response-text or .markdown class usually
                const textElement = messageBlock.querySelector('.model-response-text') || 
                                    messageBlock.querySelector('.markdown') || 
                                    messageBlock.querySelector('[data-test-id="model-response-text"]');

                if (textElement) {
                    text = textElement.innerText;
                } else {
                    // 3. Last Resort: Clone the block, remove the toolbar to avoid copying button text, and grab remaining text
                    const clone = messageBlock.cloneNode(true);
                    const toolbars = clone.querySelectorAll('.response-container-footer, button'); 
                    toolbars.forEach(t => t.remove()); // Remove buttons/toolbars from clone
                    text = clone.innerText;
                }
            }

            // Cleanup text
            text = text.trim();

            if (text && text.length > 0) {
                const targetUrl = `${APP_URL}/?action=create&prompt=${encodeURIComponent(text)}`;
                console.log("[Creatos Extension] Opening URL:", targetUrl);
                window.open(targetUrl, '_blank');
            } else {
                console.error("Creatos: Failed to extract text. Message Block found:", !!messageBlock);
                alert("Could not extract text from this response. Google might have changed their UI code. Please check the console for details.");
            }
        };

        // Insert the button into the toolbar
        // Try to insert before the "More" menu or at the end
        const moreButton = toolbar.querySelector('button[aria-label*="More"]');
        if (moreButton) {
            toolbar.insertBefore(btn, moreButton);
        } else {
            toolbar.appendChild(btn);
        }
    });
}

// Observe DOM for new messages (Gemini streams responses)
const observer = new MutationObserver((mutations) => {
    injectButtons();
});

observer.observe(document.body, { childList: true, subtree: true });

// Initial run
injectButtons();
