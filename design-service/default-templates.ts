
import type { SlideData } from "./types";
import { SlideArchetype } from "./types";

// Standard color palette for defaults
const DEFAULT_PALETTE = {
    background: "#ffffff",
    text: "#1f2937",
    primary: "#4f46e5",
    secondary: "#94a3b8",
};

export const DEFAULT_TEMPLATES: SlideData[] = [
    {
        id: "default-slide-pitch-intro",
        name: "Startup Pitch - Intro",
        categories: ["Business", "Pitch Deck"],
        source: "internal",
        isPublic: true,
        palette: DEFAULT_PALETTE,
        components: [
            {
                id: "title",
                type: "textbox",
                position: { x: 10, y: 35 },
                size: { width: 80, height: 15 },
                header: "The Next Big Thing",
                fontSize: 48,
                textAlign: "center",
                color: "#111827",
                fontWeight: 800
            },
            {
                id: "subtitle",
                type: "textbox",
                position: { x: 20, y: 55 },
                size: { width: 60, height: 10 },
                paragraph: "Solving tomorrow's problems, today.",
                fontSize: 24,
                textAlign: "center",
                color: "#6b7280"
            }
        ]
    },
    {
        id: "default-slide-team",
        name: "Meet the Team",
        categories: ["Business", "Team"],
        source: "internal",
        isPublic: true,
        palette: DEFAULT_PALETTE,
        components: [
             {
                id: "team-title",
                type: "textbox",
                position: { x: 10, y: 10 },
                size: { width: 80, height: 10 },
                header: "Our Leadership Team",
                fontSize: 32,
                textAlign: "center"
             },
             {
                 id: "team-grid",
                 type: "diagram",
                 archetype: SlideArchetype.GROUPING,
                 title: "Team",
                 position: { x: 5, y: 25 },
                 size: { width: 90, height: 60 },
                 content: {
                     grouping: [
                         { header: "CEO", description: "Visionary Leader", icon: "user" },
                         { header: "CTO", description: "Tech Architect", icon: "gear" },
                         { header: "COO", description: "Operations Expert", icon: "chart" }
                     ]
                 },
                 fontSize: 16
             }
        ]
    },
    {
        id: "default-slide-timeline",
        name: "Project Roadmap",
        categories: ["Project Management", "Timeline"],
        source: "internal",
        isPublic: true,
        palette: DEFAULT_PALETTE,
        components: [
             {
                id: "timeline-title",
                type: "textbox",
                position: { x: 10, y: 8 },
                size: { width: 80, height: 10 },
                header: "Q4 Launch Roadmap",
                fontSize: 32,
                textAlign: "center"
             },
             {
                 id: "timeline-diag",
                 type: "diagram",
                 archetype: SlideArchetype.TIMELINE,
                 title: "Timeline",
                 position: { x: 5, y: 25 },
                 size: { width: 90, height: 60 },
                 content: {
                     timeline: [
                         { date: "Oct 1", title: "Kickoff", description: "Initial planning phase." },
                         { date: "Nov 15", title: "Beta Launch", description: "Testing with pilot users." },
                         { date: "Dec 31", title: "Public Release", description: "Global marketing campaign." }
                     ]
                 },
                 orientation: 'horizontal',
                 fontSize: 14
             }
        ]
    }
];
