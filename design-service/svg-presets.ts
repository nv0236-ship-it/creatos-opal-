
import type { SvgPreset } from './types';

export const SVG_PRESETS: SvgPreset[] = [
    {
        id: 'svg-preset-calendar',
        name: 'Calendar Month',
        preserveFills: true,
        svgCode: `<svg viewBox="0 0 960 740" width="960" height="740" xmlns="http://www.w3.org/2000/svg" aria-label="Calendar - Month View" style="fill:none; stroke:none; font-family: system-ui, sans-serif;">
  <rect x="0" y="0" width="960" height="740" rx="16" fill="#ffffff"/>
  <text x="40" y="48" font-size="28" font-weight="600" fill="#0f172a">September 2025</text>
  <text x="40" y="72" font-size="14" font-weight="500" fill="#64748b">Mon–Sun • 7 columns • 6 weeks</text>
  <g transform="translate(40,110)" font-size="14" font-weight="600" text-transform="uppercase" letter-spacing=".04em" fill="#64748b">
    <text x="60" y="0" text-anchor="middle">Mon</text>
    <text x="185" y="0" text-anchor="middle">Tue</text>
    <text x="310" y="0" text-anchor="middle">Wed</text>
    <text x="435" y="0" text-anchor="middle">Thu</text>
    <text x="560" y="0" text-anchor="middle">Fri</text>
    <text x="685" y="0" text-anchor="middle">Sat</text>
    <text x="810" y="0" text-anchor="middle">Sun</text>
  </g>
  <g transform="translate(40,130)" stroke="#e2e8f0" stroke-width="1">
    <rect x="0" y="0" width="880" height="540" rx="14" fill="none"/>
    <path d="M125 0v540M250 0v540M375 0v540M500 0v540M625 0v540M750 0v540"/>
    <path d="M0 90h880M0 180h880M0 270h880M0 360h880M0 450h880"/>
  </g>
  <g transform="translate(40,130)" font-size="16" font-weight="600" fill="#0f172a">
    <rect x="375" y="270" width="125" height="90" fill="#fef3c7" rx="10"/>
    <text x="115" y="26" text-anchor="end">1</text>
    <text x="240" y="26" text-anchor="end">2</text>
    <text x="365" y="26" text-anchor="end">3</text>
    <g transform="translate(0,0)">
      <rect x="8" y="34" width="109" height="20" fill="#dbeafe" rx="10"/>
      <text x="14" y="48" font-size="14" font-weight="500" fill="#64748b">Kickoff</text>
    </g>
  </g>
</svg>`
    }
];