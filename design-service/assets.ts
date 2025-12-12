
import type { Asset } from "./types";

export const ASSET_LIBRARY: Asset[] = [
    {
        id: "asset-office-1",
        url: "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1200&q=80",
        keywords: ["office", "modern", "interior", "business", "workplace"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    },
    {
        id: "asset-team-1",
        url: "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
        keywords: ["team", "collaboration", "meeting", "people", "group"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    },
    {
        id: "asset-tech-1",
        url: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1200&q=80",
        keywords: ["technology", "computer", "code", "developer", "laptop"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    },
    {
        id: "asset-abstract-1",
        url: "https://images.unsplash.com/photo-1541701494587-e68df2ba6296?auto=format&fit=crop&w=1200&q=80",
        keywords: ["abstract", "background", "geometric", "pattern", "modern"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    },
    {
        id: "asset-nature-1",
        url: "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?auto=format&fit=crop&w=1200&q=80",
        keywords: ["nature", "forest", "calm", "green", "landscape"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    },
    {
        id: "asset-city-1",
        url: "https://images.unsplash.com/photo-1449824913929-79a9f27828f1?auto=format&fit=crop&w=1200&q=80",
        keywords: ["city", "urban", "architecture", "skyscraper", "view"],
        type: "image",
        source: "stock",
        createdAt: new Date().toISOString()
    }
];

export const DEFAULT_AVATAR = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0iI2NkY2RjZCI+CiAgPHBhdGggZD0iTTEyIDJDNi40OCAyIDIgNi40OCAyIDEyczQuNDggMTAgMTAgMTAgMTAtNC40OCAxMC0xMFMxNy41MiAyIDEyIDJ6bTAgM2MxLjY2IDAgMyAxLjM0IDMgMyAwIDEuNjYtMS4zNCAzLTMgMy0xLjY2IDAtMy0xLjM0LTMtMyAwLTEuNjYgMS4zNC0zIDMtM3ptMCAxNC4yYy0yLjUgMC00LjcxLTEuMjgtNi0zLjIyLjAzLTEuOTggNC0zLjA4IDYtMy4wOHM1Ljk3IDEuMSA2IDMuMDhjLTEuMjkgMS45NC0zLjUgMy4yMi02IDMuMjJ6Ii8+Cjwvc3ZnPg==';
