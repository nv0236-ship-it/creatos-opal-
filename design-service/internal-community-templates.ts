
import type { SlideData } from "./types";
import { SlideArchetype } from "./types";

export const INTERNAL_COMMUNITY_TEMPLATES: SlideData[] = [
  {
    id: "internal-template-sales-process",
    name: "Strategic Sales Process",
    categories: ["Business", "Diagrams"],
    source: "internal",
    palette: {
      background: "#111827",
      text: "#E5E7EB",
      primary: "#A78BFA",
      secondary: "#9CA3AF",
    },
    components: [
      {
        id: "t-main-title-ssp",
        type: "textbox",
        position: { x: 5, y: 8 },
        size: { width: 90, height: 10 },
        header: "Accelerating Sales Growth Through Strategic Planning",
        fontSize: 28,
        textAlign: "left",
        color: "#FFFFFF",
        fontWeight: 700,
      },
      {
        id: "d-sales-process-ssp",
        type: "diagram",
        title: "Sales Process",
        archetype: SlideArchetype.SEQUENTIAL_FLOW,
        position: { x: 5, y: 22 },
        size: { width: 90, height: 38 },
        layoutVariant: "circles-horizontal",
        fontSize: 16,
        content: {
          sequentialFlow: [
            {
              title: "Prospecting",
              description: "Identify potential leads and target customers.",
              icon: "user",
            },
            {
              title: "Qualification",
              description: "Assess lead suitability and needs.",
              icon: "check-circle",
            },
            {
              title: "Proposal",
              description: "Present tailored solutions and value propositions.",
              icon: "lightbulb",
            },
            {
              title: "Closing",
              description: "Negotiate terms and finalize the deal.",
              icon: "arrow-right",
            },
          ],
        },
      },
      {
        id: "t-key-initiatives-ssp",
        type: "textbox",
        position: { x: 5, y: 65 },
        size: { width: 42.5, height: 30 },
        header: "Key Initiatives",
        fontSize: 16,
        bulletPoints: [
          "Optimize lead generation channels",
          "Enhance sales team training programs",
          "Implement new CRM functionalities",
          "Develop compelling sales collateral",
        ],
      },
      {
        id: "t-our-objectives-ssp",
        type: "textbox",
        position: { x: 52.5, y: 65 },
        size: { width: 42.5, height: 30 },
        header: "Our Objectives",
        fontSize: 16,
        bulletPoints: [
          "Increase quarterly revenue by 15%",
          "Expand market share in key regions",
          "Improve customer retention rates",
          "Streamline the sales cycle efficiency",
        ],
      },
    ],
  },
];
