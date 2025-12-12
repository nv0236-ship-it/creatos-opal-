import React, { useMemo } from "react";
// FIX: Corrected import for types
import type { GraphComponent, Palette } from "../design-service";

type Props = { 
    component: GraphComponent; 
    palette: Palette;
    onStartInlineEdit?: (e: React.MouseEvent, dataPath: string, styleProps: React.CSSProperties) => void;
    path: string;
    isEditable?: boolean;
    onDirectUpdate?: (path: string, value: any) => void;
};

const COLORS_FALLBACK = ["#2563eb", "#64748b", "#22c55e", "#f59e0b", "#ef4444", "#a855f7"];

function sum(arr: number[]) { return arr.reduce((a, b) => a + b, 0); }
function max(arr: number[]) { return arr.length > 0 ? Math.max(...arr.filter(v => typeof v === 'number' && isFinite(v))) : 0; }
function fmt(v: number) { return Number.isFinite(v) ? String(v) : ""; }

const asNumber = (v: any): number => {
    if (typeof v === 'number') return v;
    if (typeof v === 'object' && v !== null && !Array.isArray(v) && 'value' in v && typeof v.value === 'number') return v.value;
    return NaN; // Return NaN for unhandled types to be filtered out later
};

export const GraphRenderer: React.FC<Props> = ({ component, palette, onStartInlineEdit, path, isEditable, onDirectUpdate }) => {
  const { graphType, data, labelDisplay = "value", title, orientation = 'vertical', stacking = 'none', variant = 'pie', fontSize = 12 } = component;
  const width = 800; const height = 450;
  const margin = { top: 50, right: 24, bottom: 80, left: 64 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  // Base font size for the SVG coordinate system
  const baseSvgFontSize = 14; 
  const userFontSize = fontSize || 12;
  const finalFontSize = (userFontSize / 16) * baseSvgFontSize; // Normalize user font size to SVG scale

  if (!data || !Array.isArray(data.labels) || !Array.isArray(data.datasets) || data.labels.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-sm opacity-70" style={{color: palette.text}}>No chart data</div>;
  }
  
  const Placeholder: React.FC<{chartName: string}> = ({chartName}) => (
    <div className="w-full h-full flex items-center justify-center text-lg opacity-70" style={{color: palette.text}}>
        {chartName} Chart Preview
    </div>
  );
  if (graphType === 'radar') return <Placeholder chartName="Radar" />;

  const ds = data.datasets.filter(d => Array.isArray(d.values));
  if (ds.length === 0) {
    return <div className="w-full h-full flex items-center justify-center text-sm opacity-70" style={{color: palette.text}}>No datasets</div>;
  }

  const colors = useMemo(() => ds.map((d, i) => d.color || [palette.primary, palette.secondary, ...COLORS_FALLBACK][i % (2 + COLORS_FALLBACK.length)]), [ds, palette.primary, palette.secondary]);
  const perLabelTotals = useMemo(() => data.labels.map((_, li) => sum(ds.map(d => asNumber(d.values[li])).filter(v => !isNaN(v)))), [data.labels, ds]);


  const maxVal = useMemo(() => {
    if (stacking === 'stacked') {
      return max(perLabelTotals);
    }
    if (stacking === 'percent') {
        return 100;
    }
    const allValues = ds.flatMap(d => d.values).map(asNumber).filter(v => !isNaN(v));
    return max(allValues);
  }, [ds, stacking, perLabelTotals]);

  const renderAxes = () => {
    const isHorizontal = orientation === 'horizontal' && graphType === 'bar';

    return (
        <>
            {/* Axis Lines */}
            <line x1={margin.left} y1={height - margin.bottom} x2={width - margin.right} y2={height - margin.bottom} stroke={palette.secondary} strokeOpacity="0.3" />
            <line x1={margin.left} y1={margin.top} x2={margin.left} y2={height - margin.bottom} stroke={palette.secondary} strokeOpacity="0.3" />

            {/* Labels */}
            {data.labels.map((lab, li) => {
                if (isHorizontal) {
                    return (
                        <text key={li} x={margin.left - 8} y={margin.top + (innerH / data.labels.length) * (li + 0.5)} textAnchor="end" dominantBaseline="middle" fontSize={finalFontSize} fill={palette.text}>
                            {lab}
                        </text>
                    );
                }
                return (
                    <text key={li} x={margin.left + (innerW / data.labels.length) * (li + 0.5)} y={height - margin.bottom + 20} textAnchor="middle" fontSize={finalFontSize} fill={palette.text}>
                        {lab}
                    </text>
                );
            })}
            
            {/* Value Ticks */}
            {Array.from({ length: 5 }).map((_, i) => {
                const value = maxVal > 0 ? maxVal * (i / 4) : 0;
                if (isHorizontal) {
                    const x = margin.left + innerW * (i / 4);
                    return (
                        <g key={i}>
                            <text x={x} y={height - margin.bottom + 20} textAnchor="middle" fontSize={finalFontSize * 0.8} fill={palette.secondary}>{fmt(Math.round(value))}</text>
                            <line x1={x} y1={height - margin.bottom} x2={x} y2={height - margin.bottom + 5} stroke={palette.secondary} strokeOpacity="0.5" />
                        </g>
                    );
                }
                const y = height - margin.bottom - innerH * (i / 4);
                return (
                    <g key={i}>
                        <text x={margin.left - 8} y={y} textAnchor="end" dominantBaseline="middle" fontSize={finalFontSize * 0.8} fill={palette.secondary}>{fmt(Math.round(value))}</text>
                        <line x1={margin.left} y1={y} x2={margin.left - 5} y2={y} stroke={palette.secondary} strokeOpacity="0.5" />
                    </g>
                );
            })}
        </>
    );
};

  const renderBar = () => {
    if (orientation === 'horizontal') {
        const groupHeight = innerH / data.labels.length;
        const barGap = 4;
        const seriesCount = ds.length;
        const barH = stacking !== 'none'
            ? (groupHeight - 16)
            : (groupHeight - 16 - (seriesCount - 1) * barGap) / seriesCount;

        return (
            <g>
                {data.labels.map((_, li) => {
                    let xOffset = 0;
                    return ds.map((set, si) => {
                        const v = asNumber(set.values[li]);
                        if (isNaN(v)) return null;
                        let w, x, y;

                        if (stacking === 'stacked') {
                            w = maxVal ? (v / maxVal) * innerW : 0;
                            x = margin.left + xOffset;
                            y = margin.top + groupHeight * li + 8;
                            xOffset += w;
                        } else if (stacking === 'percent') {
                            const percent = perLabelTotals[li] > 0 ? (v / perLabelTotals[li]) * 100 : 0;
                            w = (percent / 100) * innerW;
                            x = margin.left + xOffset;
                            y = margin.top + groupHeight * li + 8;
                            xOffset += w;
                        } else { // 'none'
                            w = maxVal ? (v / maxVal) * innerW : 0;
                            x = margin.left;
                            y = margin.top + groupHeight * li + 8 + si * (barH + barGap);
                        }
                        
                        const showValue =
                          labelDisplay === "value" ? fmt(v) :
                          labelDisplay === "percentage" && perLabelTotals[li] > 0
                            ? `${Math.round((v / perLabelTotals[li]) * 100)}%`
                            : "";
                        return (
                          <g key={`${si}-${li}`}>
                            <rect x={x} y={y} width={Math.max(0, w)} height={Math.max(0, barH)} fill={colors[si]} rx={2} />
                            {showValue && <text x={x + w + 6} y={y + barH / 2} dominantBaseline="middle" fontSize={finalFontSize * 0.9} fill={palette.text}>{showValue}</text>}
                          </g>
                        );
                    })
                })}
            </g>
        )
    }

    // --- Vertical (existing logic) ---
    const groupWidth = innerW / data.labels.length;
    const barGap = 6;
    const seriesCount = ds.length;
    const barW = stacking !== 'none' 
        ? (groupWidth - 24) 
        : (groupWidth - 24 - (seriesCount - 1) * barGap) / seriesCount;

    return (
      <g>
        {data.labels.map((_, li) => {
            let yOffset = 0;
            return ds.map((set, si) => {
                const v = asNumber(set.values[li]);
                if (isNaN(v)) return null;
                let h, x, y;

                if (stacking === 'stacked') {
                    h = maxVal ? (v / maxVal) * innerH : 0;
                    x = margin.left + groupWidth * li + 12;
                    y = height - margin.bottom - h - yOffset;
                    yOffset += h;
                } else if (stacking === 'percent') {
                    const percent = perLabelTotals[li] > 0 ? (v / perLabelTotals[li]) * 100 : 0;
                    h = (percent / 100) * innerH;
                    x = margin.left + groupWidth * li + 12;
                    y = height - margin.bottom - h - yOffset;
                    yOffset += h;
                } else { // 'none'
                    h = maxVal ? (v / maxVal) * innerH : 0;
                    x = margin.left + groupWidth * li + 12 + si * (barW + barGap);
                    y = height - margin.bottom - h;
                }
                
                const showValue =
                  labelDisplay === "value" ? fmt(v) :
                  labelDisplay === "percentage" && perLabelTotals[li] > 0
                    ? `${Math.round((v / perLabelTotals[li]) * 100)}%`
                    : "";
                return (
                  <g key={`${si}-${li}`}>
                    <rect x={x} y={y} width={Math.max(0, barW)} height={Math.max(0, h)} fill={colors[si]} rx={2} />
                    {showValue && <text x={x + barW / 2} y={y - 6} textAnchor="middle" fontSize={finalFontSize * 0.9} fill={palette.text}>{showValue}</text>}
                  </g>
                );
            })
        })}
      </g>
    );
  };

  const renderLine = () => {
    const yScale = (v: number) => height - margin.bottom - (maxVal ? (v / maxVal) * innerH : 0);
    const xFor = (li: number) => margin.left + (innerW / data.labels.length) * (li + 0.5);
    return (
      <g>
        {ds.map((set, si) => {
          const pts = data.labels.map((_, li) => {
              const val = asNumber(set.values[li]);
              return isNaN(val) ? null : { x: xFor(li), y: yScale(val), value: val };
          }).filter(Boolean) as {x: number, y: number, value: number}[];

          if (pts.length === 0) return null;

          const d = pts.map((p, i) => (i === 0 ? `M ${p.x},${p.y}` : `L ${p.x},${p.y}`)).join(" ");
          return (
            <g key={si}>
              <path d={d} fill="none" stroke={colors[si]} strokeWidth={2}/>
              {pts.map((p, li) => (
                <g key={li}>
                  <circle cx={p.x} cy={p.y} r={3.5} fill={colors[si]} />
                  {labelDisplay !== "none" && <text x={p.x} y={p.y - 8} textAnchor="middle" fontSize={finalFontSize * 0.9} fill={palette.text}>{labelDisplay === "value" ? fmt(p.value) : ""}</text>}
                </g>
              ))}
            </g>
          );
        })}
      </g>
    );
  };

  const renderPie = () => {
    const vals = ds[0].values.map(asNumber).filter(v => !isNaN(v));
    if (vals.length === 0) return null;
    const total = sum(vals);
    const cx = margin.left + innerW / 2;
    const cy = margin.top + innerH / 2;
    const r = Math.min(innerW, innerH) * 0.38;
    const r_inner = variant === 'donut' ? r * 0.6 : 0;
    let start = -Math.PI / 2;
    return (
      <g>
        {vals.map((v, i) => {
          const angle = total ? (v / total) * Math.PI * 2 : 0;
          const end = start + angle;
          
          const x1_outer = cx + r * Math.cos(start);
          const y1_outer = cy + r * Math.sin(start);
          const x2_outer = cx + r * Math.cos(end);
          const y2_outer = cy + r * Math.sin(end);

          const x1_inner = cx + r_inner * Math.cos(start);
          const y1_inner = cy + r_inner * Math.sin(start);
          const x2_inner = cx + r_inner * Math.cos(end);
          const y2_inner = cy + r_inner * Math.sin(end);

          const largeArcFlag = angle > Math.PI ? 1 : 0;

          const d = [
            `M ${x1_inner},${y1_inner}`,
            `L ${x1_outer},${y1_outer}`,
            `A ${r},${r} 0 ${largeArcFlag} 1 ${x2_outer},${y2_outer}`,
            `L ${x2_inner},${y2_inner}`,
            `A ${r_inner},${r_inner} 0 ${largeArcFlag} 0 ${x1_inner},${y1_inner}`,
            `Z`
          ].join(" ");
          
          const mid = start + angle / 2;
          const label_r = r_inner + (r - r_inner) / 2;
          const lx = cx + label_r * Math.cos(mid);
          const ly = cy + label_r * Math.sin(mid);
          const label = labelDisplay === "value" ? fmt(v) : labelDisplay === "percentage" && total > 0 ? `${Math.round((v / total) * 100)}%` : "";
          start = end;
          return (
            <g key={i}>
              <path d={d} fill={colors[i % colors.length]} stroke={palette.background} strokeWidth="2" />
              {label && <text x={lx} y={ly} fontSize={finalFontSize} textAnchor="middle" fill="#fff" fontWeight="600">{label}</text>}
            </g>
          );
        })}
        {ds[0].values.map((_, i) => (
            <g key={`leg-${i}`}>
                <rect x={cx + r + 20} y={cy - r + i * 20} width={12} height={12} fill={colors[i % colors.length]} rx={2}/>
                <text x={cx + r + 38} y={cy - r + i * 20 + 10} fontSize={finalFontSize} fill={palette.text}>{data.labels[i]}</text>
            </g>
        ))}
      </g>
    );
  };

  const renderFunnel = () => {
    const vals = ds[0].values.map(asNumber).filter(v => !isNaN(v));
    const maxValue = max(vals);
    if (maxValue === 0) return null;
    const stageCount = vals.length;
    const funnelColors = component.colors && component.colors.length > 0
        ? component.colors
        : [palette.primary, palette.secondary, ...COLORS_FALLBACK];
    const titleStyle: React.CSSProperties = { fontSize: `${finalFontSize * 1.5}px`, fontWeight: 600, color: palette.text, textAlign: 'center', width: '100%' };

    return (
      <g>
         {title && (!isEditable && onStartInlineEdit || isEditable && onDirectUpdate) && (
            <foreignObject x={margin.left} y={0} width={innerW} height={margin.top}>
                <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <h3
                        className={isEditable ? 'direct-editable' : ''}
                        style={titleStyle}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => {
                            if (!isEditable || !onDirectUpdate) return;
                            onDirectUpdate(`${path}.title`, e.currentTarget.innerText.trim());
                        }}
                        onDoubleClick={!isEditable ? (onStartInlineEdit ? e => onStartInlineEdit(e, `${path}.title`, titleStyle) : undefined) : undefined}
                    >
                        {title}
                    </h3>
                </div>
            </foreignObject>
        )}
        {orientation === 'horizontal' ? (
             (() => {
                const stageWidth = innerW / stageCount;
                const stageHeights = vals.map(v => (v / maxValue) * innerH * 0.8);
                const yCenter = margin.top + innerH / 2;

                return vals.map((value, i) => {
                    const currentHeight = stageHeights[i];
                    const nextHeight = i < stageCount - 1 ? stageHeights[i + 1] : 0;
                    
                    const x1 = margin.left + i * stageWidth;
                    const x2 = x1 + stageWidth;

                    const p1 = `${x1},${yCenter - currentHeight / 2}`; // Top-left
                    const p2 = `${x2},${yCenter - nextHeight / 2}`;   // Top-right
                    const p3 = `${x2},${yCenter + nextHeight / 2}`;   // Bottom-right
                    const p4 = `${x1},${yCenter + currentHeight / 2}`; // Bottom-left
                    
                    const points = `${p1} ${p2} ${p3} ${p4}`;
                    
                    const textX = x1 + stageWidth / 2;
                    const textStyle: React.CSSProperties = { fontSize: `${finalFontSize}px`, fill: palette.background, fontWeight: 600 };
                    const label = data.labels[i];
                    const valueText = `: ${fmt(value)}`;

                    return (
                        <g key={i}>
                            <polygon points={points} fill={funnelColors[i % funnelColors.length]} opacity={1 - i * 0.15} />
                            <text x={textX} y={yCenter} textAnchor="middle" dominantBaseline="middle" style={textStyle}>
                                <tspan onDoubleClick={onStartInlineEdit ? e => onStartInlineEdit(e, `${path}.data.labels[${i}]`, textStyle) : undefined}>{label}</tspan>
                                <tspan>{valueText}</tspan>
                            </text>
                        </g>
                    );
                });
            })()
        ) : (
            vals.map((value, i) => {
                const topWidth = (value / maxValue) * innerW * 0.8;
                const nextValue = i < stageCount - 1 ? vals[i + 1] : 0;
                const bottomWidth = (nextValue / maxValue) * innerW * 0.8;
                const stageHeight = innerH / stageCount;
                
                const y = margin.top + i * stageHeight;
                const xTop = margin.left + (innerW - topWidth) / 2;
                const xBottom = margin.left + (innerW - bottomWidth) / 2;
                
                const points = `${xTop},${y} ${xTop + topWidth},${y} ${xBottom + bottomWidth},${y + stageHeight} ${xBottom},${y + stageHeight}`;
                
                const textX = margin.left + innerW / 2;
                const textY = y + stageHeight / 2 + 5;
                const textStyle: React.CSSProperties = { fontSize: `${finalFontSize}px`, fill: palette.background, fontWeight: 600 };
                const label = data.labels[i];
                const valueText = `: ${fmt(value)}`;

                return (
                    <g key={i}>
                    <polygon points={points} fill={funnelColors[i % funnelColors.length]} opacity={1 - i * 0.15} />
                    <text x={textX} y={textY} textAnchor="middle" style={textStyle}>
                        <tspan onDoubleClick={onStartInlineEdit ? e => onStartInlineEdit(e, `${path}.data.labels[${i}]`, textStyle) : undefined}>{label}</tspan>
                        <tspan>{valueText}</tspan>
                    </text>
                    </g>
                );
            })
        )}
      </g>
    );
  };

  const renderLegend = () => (
    <g transform={`translate(${margin.left}, ${height - margin.bottom + 40})`}>
        {ds.map((set, si) => (
          <g key={`leg-${si}`} transform={`translate(${si * 120}, 0)`}>
            <rect x={0} y={0} width={12} height={12} fill={colors[si]} rx={2}/>
            <text x={18} y={10} fontSize={finalFontSize} fill={palette.text}>{set.label}</text>
          </g>
        ))}
    </g>
  );
  
  const titleStyle: React.CSSProperties = { fontSize: `${finalFontSize * 1.5}px`, fontWeight: 600, color: palette.text, textAlign: 'center', width: '100%' };

  return (
    <div className="w-full h-full" style={{ border: component.border ? `${component.border.width}px ${component.border.style} ${component.border.color}` : 'none' }}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full block" role="img" aria-label={title || graphType}>
        {graphType !== "pie" && graphType !== 'funnel' && renderAxes()}
        {title && graphType !== 'funnel' && (!isEditable && onStartInlineEdit || isEditable && onDirectUpdate) && (
             <foreignObject x={margin.left} y={0} width={innerW} height={margin.top}>
                <div style={{width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                    <h3
                        className={isEditable ? 'direct-editable' : ''}
                        style={titleStyle}
                        contentEditable={isEditable}
                        suppressContentEditableWarning={true}
                        onBlur={(e) => {
                            if (!isEditable || !onDirectUpdate) return;
                            onDirectUpdate(`${path}.title`, e.currentTarget.innerText.trim());
                        }}
                        onDoubleClick={!isEditable ? (onStartInlineEdit ? e => onStartInlineEdit(e, `${path}.title`, titleStyle) : undefined) : undefined}
                    >
                        {title}
                    </h3>
                </div>
            </foreignObject>
        )}
        {graphType === "bar" && renderBar()}
        {graphType === "line" && renderLine()}
        {graphType === "pie" && renderPie()}
        {graphType === "funnel" && renderFunnel()}
        {graphType !== "pie" && graphType !== "funnel" && ds.length > 1 && renderLegend()}
      </svg>
    </div>
  );
}
