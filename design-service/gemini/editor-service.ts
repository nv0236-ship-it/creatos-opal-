
import { Type } from "@google/genai";
import { ai } from "./core";
import type { NeoMessage, ToolCall, ToolResult, ToolName } from "../types";

const EditorAgentToolSchema = {
    name: 'EditorAgentTool',
    description: 'The single, unified tool for performing ANY action within the slide editor. You must choose a specific task to perform. This is the only tool you should call for editing.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            task: {
                type: Type.STRING,
                description: 'The specific task to perform. This is the most important parameter to decide on.',
                enum: [
                    'add_component',
                    'open_ui',
                    'edit_text_content',
                    'style_component',
                    'magic_fix',
                    'arrange_layout',
                    'delete_component',
                    'system_action',
                    'find_and_apply_layout',
                    'apply_specific_layout',
                    'vary_component',
                    'regenerate_content',
                ]
            },
            component_type: {
                type: Type.STRING,
                description: "Required for 'add_component' task. The general type of component to add.",
                enum: ['Textbox', 'Graph', 'Diagram', 'Shape', 'Image', 'Table', 'Mermaid', 'Collage', 'Infographic', 'Icon', 'Illustration']
            },
            sub_type: {
                type: Type.STRING,
                description: "Required for 'add_component' task for specific component types (e.g., 'bar' for Graph, 'TIMELINE' for Diagram, 'star' for Shape)."
            },
            ui_target: {
                type: Type.STRING,
                description: "Required for 'open_ui' task. The UI element to open.",
                enum: ['insert_menu', 'add_slide_modal']
            },
            menu_section: {
                type: Type.STRING,
                description: "Optional for 'open_ui' task when ui_target is 'insert_menu'. Specifies which tab/section to open.",
                enum: ['text', 'charts', 'diagrams', 'shapes', 'media', 'ai-image', 'ai-illustration', 'ai-icon', 'ai-infographic', 'ai-collage']
            },
            targetIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Array of component IDs to target. If omitted, the action applies to the currently selected component(s). Required for `delete_component` if nothing is selected.'
            },
            find_text: {
                type: Type.STRING,
                description: "For 'edit_text_content' task. The text to find on the slide."
            },
            replace_with: {
                type: Type.STRING,
                description: "For 'edit_text_content' task with a rewrite action. The new text."
            },
            new_content_instruction: {
                type: Type.STRING,
                description: "For 'regenerate_content' task. The new topic, instruction, or content to apply to the entire slide (e.g., 'Change topic to Q3 Earnings', 'Rewrite to be more professional')."
            },
            style_property: {
                type: Type.STRING,
                description: "For 'style_component' task. The CSS-like property to change.",
                enum: ["fontSize", "color", "backgroundColor", "textAlign", "fontWeight", "fontStyle", "border", "borderRadius", "opacity", "width", "height", "orientation", "layoutVariant"],
            },
            style_value: {
                type: Type.STRING,
                description: "For 'style_component' task. The new value for the style property. Can be relative (e.g., '*0.8' to decrease by 20%, '+10' to add 10 units). For orientation, use 'horizontal', 'vertical', or 'flip'."
            },
            arrangement: {
                type: Type.STRING,
                description: "For 'arrange_layout' task. The type of arrangement to perform.",
                enum: ['align_left', 'align_right', 'align_center_horizontal', 'align_top', 'align_bottom', 'align_center_vertical', 'distribute_horizontal', 'distribute_vertical'],
            },
            system_command: {
                type: Type.STRING,
                description: "For 'system_action' task. The command to execute.",
                enum: ['undo', 'redo']
            },
            layoutId: {
                type: Type.STRING,
                description: "Required for 'apply_specific_layout' task. The ID of the master layout to apply."
            },
            vary_action: {
                type: Type.STRING,
                description: "Required for 'vary_component' task. The variation to apply, e.g., 'add-item', 'remove-item', 'add-row'.",
                enum: [
                    'add-item', 'remove-item', 
                    'add-row', 'remove-row', 'add-col', 'remove-col', 
                    'add-stage', 'remove-stage', 
                    'add-node', 'remove-node', 'add-child', 'add-peer', 
                    'add-strength', 'remove-strength', 'add-weakness', 'remove-weakness',
                    'add-opportunity', 'remove-opportunity', 'add-threat', 'remove-threat', 
                    'add-set', 'remove-set',
                    'add-bullet', 'remove-bullet',
                    'add-step'
                ]
            },
        },
        required: ['task']
    }
};

export async function orchestrateAndRespond(
    prompt: string,
    context: {
        selectedComponentIds: string[];
        slideComponentCount: number;
        activeSlideIndex: number;
        componentTypesOnSlide: string[];
    },
    conversationHistory: NeoMessage[]
): Promise<{ toolCalls: ToolCall[], fallbackText?: string }> {
    // System command bypass for UI-triggered actions
    if (prompt.startsWith('SYSTEM_APPLY_LAYOUT:')) {
        const layoutId = prompt.split(':')[1];
        return {
            toolCalls: [{
                toolName: 'EditorAgentTool',
                args: {
                    task: 'apply_specific_layout',
                    layoutId: layoutId
                }
            }]
        };
    }
    if (prompt === 'SYSTEM_MAGIC_FIX') {
        return {
            toolCalls: [{
                toolName: 'EditorAgentTool',
                args: { task: 'magic_fix' }
            }]
        };
    }
    
    const systemInstruction = `You are an AI assistant for a slide presentation app. Your ONLY way to interact with the editor is by calling the 'EditorAgentTool'.
- Your primary job is to analyze the user's prompt and select the correct 'task' for the 'EditorAgentTool'.
- **CRITICAL RULE: PRIORITIZE DIRECT ACTION.** If the user asks to "add a bar chart", you MUST call the 'EditorAgentTool' with \`task: 'add_component'\`, \`component_type: 'Graph'\`, and \`sub_type: 'bar'\`.
- **OPENING UI TOOLS:** If the user asks to create a **collage**, **infographic**, **illustration**, **icon**, or edit an image using AI, you have two options:
    1. Use \`task: 'open_ui'\`, \`ui_target: 'insert_menu'\`, and set the \`menu_section\` to the corresponding tool (e.g., 'ai-collage', 'ai-infographic').
    2. OR, simply use \`task: 'add_component'\` with the \`component_type\` set to 'Collage', 'Infographic', 'Illustration', or 'Icon'. This is preferred for natural language requests like "Add a collage".
- **ADDING SLIDES**: If the user asks to "add a slide", "insert a new slide", or "create a slide", call \`task: 'open_ui'\` with \`ui_target: 'add_slide_modal'\` so they can choose a template.
- **REWRITING CONTENT**: If the user asks to "rewrite this slide", "change the topic to X", "update the content", or "make it about Y", use the \`regenerate_content\` task. Pass the user's instruction (e.g., "Change topic to X") as \`new_content_instruction\`. This preserves the layout but updates text/charts.
- **LAYOUT REPAIR (MAGIC FIX):** If the user asks to "fix overlaps", "text is cut off", "fix layout issues", "clean up", or "magic fix", use \`task: 'magic_fix'\`. This repairs the current components in place without replacing the whole layout.
- **LAYOUT CHANGE (MASTER TEMPLATE):** If the user explicitly asks to "change layout", "use a different layout", "apply a template", or "rearrange into a grid", use \`task: 'find_and_apply_layout'\`.
- **MODIFYING COMPONENTS**: If the user wants to add or remove parts of a complex component (like adding an event to a timeline, a row to a table, or a stage to a funnel), you MUST use the \`vary_component\` task. Use the \`vary_action\` parameter to specify what to do (e.g., 'add-item', 'remove-row', 'add-step'). This is different from \`edit_text_content\` which only changes text.
- **STYLING & PROPERTIES**: If the user wants to change visual properties or configuration (like "change orientation", "make it vertical", "change color"), use \`task: 'style_component'\` with the appropriate \`style_property\` (e.g., 'orientation') and \`style_value\`. If the user wants to flip or toggle orientation, use 'flip' as the style_value.
- **FALLBACK ONLY:** Use the \`task: 'open_ui'\` ONLY as a last resort for vague requests like "show me what I can add". If the request is specific, you MUST choose a direct action task.
- Use the provided context to inform your decisions. For example, if the user says "delete it," and components are selected, call with \`task: 'delete_component'\` and use the provided 'selectedComponentIds'.
- For arrangement commands (align, distribute), use the 'arrange_layout' task with the appropriate 'arrangement' argument.
- If the request is a general question, respond with a helpful message in plain text instead of calling a tool.

Current context:
- Active Slide Index: ${context.activeSlideIndex}
- Components on current slide: ${context.slideComponentCount}
- Component types on current slide: ${context.componentTypesOnSlide.join(', ') || 'none'}
- Currently selected component IDs: ${context.selectedComponentIds.join(', ') || 'none'}`;

    const historyForAI = conversationHistory.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.content.text }]
    }));
    
    const contentsForAI = [
        ...historyForAI,
        { role: 'user' as const, parts: [{ text: prompt }] }
    ];

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: contentsForAI,
            config: {
                systemInstruction,
                tools: [{ functionDeclarations: [EditorAgentToolSchema] }],
            },
        });

        const toolCalls = response.functionCalls?.map(fc => ({
            toolName: fc.name as ToolName,
            args: fc.args,
        })) || [];
        
        const fallbackText = response.text || undefined;

        return { toolCalls, fallbackText };

    } catch (e) {
        console.error("Error in orchestrateAndRespond:", e);
        return {
            toolCalls: [],
            fallbackText: `I encountered an error trying to understand that: ${e instanceof Error ? e.message : 'Unknown error'}`
        };
    }
}

export async function summarizeToolResults(originalPrompt: string, toolResults: ToolResult[]): Promise<string> {
    if (toolResults.every(r => r.output.success)) {
        if (toolResults.length === 1) {
            return toolResults[0].output.message;
        }
        const summaryPrompt = `Based on the user's original request "${originalPrompt}", summarize the following successful actions into a single, cohesive sentence:
${toolResults.map(r => `- ${r.output.message}`).join('\n')}`;
        const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: summaryPrompt });
        return response.text;
    }
    
    const failed = toolResults.filter(r => !r.output.success);
    if (failed.length < toolResults.length) {
        return `I completed some of your request, but ran into an issue: ${failed.map(r => r.output.message).join(', ')}`;
    }
    return `Action failed: ${failed.map(r => r.output.message).join(', ')}`;
}
