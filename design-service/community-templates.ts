
import type { SlideData } from "./types";
import { SlideArchetype } from "./types";

export const DEFAULT_COMMUNITY_TEMPLATES: SlideData[] = [
  {
    id: "comm-template-1",
    name: "Modern Dark Title",
    categories: ["Title", "Dark"],
    source: "external",
    isPublic: true,
    palette: {
      background: "#1e1e2e",
      text: "#cdd6f4",
      primary: "#f5c2e7",
      secondary: "#9399b2",
    },
    components: [
      {
        id: "comm-1-title",
        type: "textbox",
        position: { x: 10, y: 30 },
        size: { width: 80, height: 20 },
        header: "Welcome to the Future",
        fontSize: 56,
        textAlign: "center",
        color: "#cdd6f4",
        fontWeight: 800
      },
      {
        id: "comm-1-subtitle",
        type: "textbox",
        position: { x: 20, y: 55 },
        size: { width: 60, height: 10 },
        paragraph: "A bold new way to present ideas.",
        fontSize: 24,
        textAlign: "center",
        color: "#a6adc8"
      }
    ]
  },
  {
    id: "comm-template-2",
    name: "Minimal Product Showcase",
    categories: ["Product", "Minimalist"],
    source: "external",
    isPublic: true,
    palette: {
      background: "#ffffff",
      text: "#333333",
      primary: "#007aff",
      secondary: "#888888",
    },
    components: [
        {
            id: "comm-2-image",
            type: "image",
            src: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
            alt: "Product Watch",
            position: { x: 5, y: 10 },
            size: { width: 40, height: 80 },
            objectFit: "cover"
        },
        {
            id: "comm-2-title",
            type: "textbox",
            position: { x: 50, y: 15 },
            size: { width: 45, height: 15 },
            header: "The New Standard",
            fontSize: 42,
            textAlign: "left",
            color: "#000000",
            fontWeight: 700
        },
        {
            id: "comm-2-desc",
            type: "textbox",
            position: { x: 50, y: 35 },
            size: { width: 45, height: 40 },
            paragraph: "Experience precision engineering combined with timeless design. Crafted for those who appreciate the finer details.",
            fontSize: 18,
            textAlign: "left",
            color: "#555555"
        }
    ]
  }
];
