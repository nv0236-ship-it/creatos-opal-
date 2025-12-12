
import type { Presentation } from "./types";
import { SlideArchetype } from "./types";

export const AI_POWERED_BUSINESS_STRATEGY_DECK: Presentation = {
    id: "deck-ai-strategy-community",
    name: "AI-Powered Business Strategy",
    type: "deck",
    slides: [
        {
            id: "slide-ai-title",
            name: "Title Slide",
            palette: { background: "#111827", text: "#F9FAFB", primary: "#8B5CF6", secondary: "#9CA3AF" },
            backgroundImage: { url: "https://images.unsplash.com/photo-1511376777868-611b54f68947?q=80&w=2070", overlayOpacity: 0.5 },
            components: [
                { id: "comp-title-main", type: "textbox", position: { x: 10, y: 35 }, size: { width: 80, height: 20 }, header: "AI-Powered Business Strategy", fontSize: 48, textAlign: "center", color: "#FFFFFF", fontWeight: 800 },
                { id: "comp-title-sub", type: "textbox", position: { x: 15, y: 55 }, size: { width: 70, height: 10 }, paragraph: "Leveraging Artificial Intelligence for Market Leadership", fontSize: 20, textAlign: "center", color: "#D1D5DB" }
            ]
        },
        {
            id: "slide-ai-agenda",
            name: "Agenda",
            palette: { background: "#ffffff", text: "#1F2937", primary: "#8B5CF6", secondary: "#6B7280" },
            components: [
                { id: "comp-agenda-title", type: "textbox", position: { x: 8, y: 10 }, size: { width: 84, height: 10 }, header: "Agenda", fontSize: 36, textAlign: "left", color: "#111827", fontWeight: 700 },
                { id: "comp-agenda-list", type: "diagram", title: "Agenda", archetype: SlideArchetype.GROUPING, orientation: "vertical", position: { x: 8, y: 25 }, size: { width: 84, height: 65 }, content: {
                    grouping: [
                        { icon: "search", header: "Market Analysis", description: "Current AI trends and competitor landscape." },
                        { icon: "sparkles", header: "Strategic Initiatives", description: "Key AI projects for H1 2025." },
                        { icon: "chart", header: "Expected Outcomes", description: "KPIs and projected impact." },
                        { icon: "arrow-right", header: "Implementation Roadmap", description: "Timeline and next steps." }
                    ]
                }, fontSize: 16 }
            ]
        },
        {
            id: "slide-ai-swot",
            name: "SWOT Analysis",
            palette: { background: "#F9FAFB", text: "#1F2937", primary: "#8B5CF6", secondary: "#6B7280" },
            components: [
                { id: "comp-swot-title", type: "textbox", position: { x: 5, y: 5 }, size: { width: 90, height: 10 }, header: "SWOT Analysis: AI Integration", fontSize: 32, textAlign: "center", fontWeight: 700 },
                { id: "comp-swot-diagram", type: "diagram", title: "SWOT", archetype: SlideArchetype.SWOT, position: { x: 5, y: 20 }, size: { width: 90, height: 75 }, content: {
                    swot: {
                        strengths: { title: "Strengths", items: ["Proprietary dataset", "Skilled data science team", "Existing analytics infrastructure"] },
                        weaknesses: { title: "Weaknesses", items: ["High implementation cost", "Potential for skill gaps", "Legacy systems integration"] },
                        opportunities: { title: "Opportunities", items: ["Personalized customer experiences", "Operational efficiency gains", "New market entry"] },
                        threats: { title: "Threats", items: ["Rapidly evolving AI tech", "Data privacy regulations", "Competitor AI adoption"] }
                    }
                }, fontSize: 14 }
            ]
        },
        {
            id: "slide-ai-timeline",
            name: "Implementation Roadmap",
            palette: { background: "#ffffff", text: "#1F2937", primary: "#8B5CF6", secondary: "#6B7280" },
            components: [
                { id: "comp-timeline-title", type: "textbox", position: { x: 5, y: 8 }, size: { width: 90, height: 10 }, header: "Implementation Roadmap", fontSize: 36, textAlign: "center", fontWeight: 700 },
                { id: "comp-timeline-diagram", type: "diagram", title: "Roadmap", archetype: SlideArchetype.TIMELINE, orientation: "vertical", layoutVariant: "alternating", position: { x: 5, y: 25 }, size: { width: 90, height: 65 }, content: {
                    timeline: [
                        { date: "Q1 2025", title: "Phase 1: Foundation", description: "Infrastructure setup and team training." },
                        { date: "Q2 2025", title: "Phase 2: Pilot Program", description: "Launch AI-powered recommendation engine for select users." },
                        { date: "Q3 2025", title: "Phase 3: Full Rollout", description: "Deploy recommendation engine to all users and gather data." },
                        { date: "Q4 2025", title: "Phase 4: Optimization", description: "Analyze results and optimize AI models for performance." }
                    ]
                }, fontSize: 14, markerShape: "circle", markerSize: 16 }
            ]
        },
        {
            id: "slide-ai-kpis",
            name: "Key Performance Indicators",
            palette: { background: "#F9FAFB", text: "#1F2937", primary: "#8B5CF6", secondary: "#6B7280" },
            components: [
                { id: "comp-kpi-title", type: "textbox", position: { x: 5, y: 8 }, size: { width: 90, height: 10 }, header: "Measuring Success: KPIs", fontSize: 32, textAlign: "left", fontWeight: 700 },
                { id: "comp-kpi-chart", type: "graph", graphType: "bar", orientation: "vertical", position: { x: 5, y: 25 }, size: { width: 90, height: 65 }, title: "Projected KPI Improvement (YoY)", data: {
                    labels: ["Customer Engagement", "Conversion Rate", "Operational Cost", "NPS"],
                    datasets: [{ label: "Improvement", values: [25, 15, -10, 20], color: "#8B5CF6" }]
                }, fontSize: 12 }
            ]
        },
        {
            id: "slide-ai-thankyou",
            name: "Q&A / Thank You",
            palette: { background: "#111827", text: "#F9FAFB", primary: "#8B5CF6", secondary: "#9CA3AF" },
            components: [
                { id: "comp-q-main", type: "textbox", position: { x: 15, y: 30 }, size: { width: 70, height: 20 }, header: "Thank You", fontSize: 48, textAlign: "center", color: "#FFFFFF", fontWeight: 800 },
                { id: "comp-q-sub", type: "textbox", position: { x: 20, y: 50 }, size: { width: 60, height: 10 }, paragraph: "Questions & Discussion", fontSize: 24, textAlign: "center", color: "#D1D5DB" }
            ]
        }
    ],
    lastModified: new Date().toISOString(),
    isCollaborative: false,
    source: "internal",
    isPublic: true,
    createdAt: new Date().toISOString(),
    viewCount: 100,
    tags: ["AI", "Business", "Strategy", "Deck"],
};
