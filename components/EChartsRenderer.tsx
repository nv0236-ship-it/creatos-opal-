import React, { useEffect, useRef, useLayoutEffect } from 'react';
// FIX: Corrected import for types
import type { GraphComponent, Palette } from "../design-service";

// Declare echarts to be available globally from the CDN script
declare const echarts: any;

// Helper to transform data for a Scatter Plot
const transformDataToScatterOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    const safeFormatter = (param: any) => {
        if (!param || !param.data) return '';
        if (Array.isArray(param.data)) {
            // param.data is [x, y], where x is index. We want to show the label.
            const label = component.data.labels?.[param.data[0]] || `Point ${param.data[0]}`;
            return `${label}: ${param.data[1]}`;
        }
        if (typeof param.data === 'object' && param.data !== null && Array.isArray(param.data.value)) {
            const label = component.data.labels?.[param.data.value[0]] || `Point ${param.data.value[0]}`;
            return `${label}: ${param.data.value[1]}`;
        }
        return '';
    };

    const series = component.data.datasets.map((dataset, i) => {
        const dataPoints = (dataset.values as number[]).map((value, index) => {
            return [index, value];
        });
        return {
            name: dataset.label,
            data: dataPoints,
            type: 'scatter',
            itemStyle: {
                color: dataset.color || palette.primary,
            },
            emphasis: {
                focus: 'series',
                label: {
                    show: true,
                    formatter: safeFormatter,
                    position: 'top'
                }
            },
        };
    });

    return {
        animation: false,
        grid: { top: 40, right: 40, bottom: 40, left: 50 },
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        xAxis: {
            type: 'category',
            data: component.data.labels,
            axisLine: { lineStyle: { color: palette.secondary } },
            axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 }
        },
        yAxis: {
            axisLine: { lineStyle: { color: palette.secondary } },
            axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 },
            splitLine: { lineStyle: { color: palette.secondary, opacity: 0.2 } }
        },
        series: series,
        tooltip: { 
            trigger: 'item',
            formatter: (param: any) => {
                 return `${param.seriesName}<br />${safeFormatter(param)}`;
            }
        },
        legend: {
            show: component.data.datasets.length > 1,
            bottom: 10,
            textStyle: { color: palette.text, fontSize: baseFontSize * 0.9 }
        }
    };
};

// Helper to transform data for a Radar Chart
const transformDataToRadarOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    let indicatorData = component.data.indicator || [];
    if (indicatorData.length === 0 && component.data.labels) {
        const allValues = component.data.datasets.flatMap(ds => ds.values as number[]).filter(v => typeof v === 'number' && isFinite(v));
        const maxValue = allValues.length > 0 ? Math.max(...allValues) : 100;
        indicatorData = component.data.labels.map(label => ({
            name: label,
            max: Math.ceil(maxValue * 1.1) // Add 10% padding and round up
        }));
    }
    
    return {
        animation: false,
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        radar: {
            indicator: indicatorData,
            axisName: { color: palette.text, fontSize: baseFontSize * 0.9 },
            splitArea: { areaStyle: { color: ['rgba(255, 255, 255, 0.05)', 'rgba(255, 255, 255, 0.1)'] } },
            splitLine: { lineStyle: { color: palette.secondary, opacity: 0.3 } },
            axisLine: { lineStyle: { color: palette.secondary, opacity: 0.5 } }
        },
        series: [{
            type: 'radar',
            data: component.data.datasets.map(dataset => ({
                value: dataset.values,
                name: dataset.label,
                itemStyle: { color: dataset.color || palette.primary },
                lineStyle: { color: dataset.color || palette.primary },
                areaStyle: { color: dataset.color || palette.primary, opacity: 0.3 }
            }))
        }],
        tooltip: { trigger: 'item' },
        legend: {
            show: component.data.datasets.length > 1,
            bottom: 10,
            textStyle: { color: palette.text, fontSize: baseFontSize }
        }
    };
};

// Helper for hierarchical data (Treemap, Sunburst)
const transformHierarchicalData = (component: GraphComponent, palette: Palette, type: 'treemap' | 'sunburst') => {
    const baseFontSize = component.fontSize || 12;
    // Check if data is already hierarchical, otherwise transform flat data.
    const isHierarchical = component.data.datasets[0]?.values.some(item => typeof item === 'object' && item !== null && 'children' in item);

    let hierarchicalData;
    if (isHierarchical) {
        hierarchicalData = component.data.datasets[0]?.values;
    } else {
        const flatData = component.data.datasets[0]?.values as number[] || [];
        const labels = component.data.labels || [];
        hierarchicalData = flatData.map((value, index) => ({
            name: labels[index] || `Item ${index + 1}`,
            value: value
        }));
    }

    const option: any = {
        animation: false,
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        series: [{
            type: type,
            data: hierarchicalData, 
            label: {
                show: true,
                formatter: '{b}',
                color: '#fff',
                fontFamily: 'Inter',
                fontSize: baseFontSize,
            },
            itemStyle: {
                borderColor: palette.background,
                borderWidth: 2,
                gapWidth: 2
            },
            levels: [
                { itemStyle: { borderColor: palette.background, borderWidth: 4, gapWidth: 4 } },
                { itemStyle: { borderColor: palette.background, gapWidth: 2 } }
            ]
        }],
        tooltip: { trigger: 'item', formatter: "{b}: {c}" },
    };

    if (component.colors && component.colors.length > 0) {
        option.color = component.colors;
    }

    return option;
};

const transformDataToGaugeOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    const value = (component.data.datasets[0]?.values[0] as number) || 0;
    const name = component.data.datasets[0]?.label || '';
    const max = component.data.indicator?.[0]?.max || 100;

    return {
        animation: false,
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        series: [{
            type: 'gauge',
            max: max,
            progress: { show: true, width: 18 },
            axisLine: { lineStyle: { width: 18 } },
            axisTick: { show: false },
            splitLine: { length: 15, lineStyle: { width: 2, color: palette.secondary } },
            axisLabel: { distance: 25, color: palette.secondary, fontSize: baseFontSize },
            anchor: { show: true, showAbove: true, size: 25, itemStyle: { borderWidth: 10 } },
            title: { show: true, offsetCenter: [0, '80%'], color: palette.text, fontSize: baseFontSize * 1.1 },
            detail: {
                valueAnimation: true,
                fontSize: baseFontSize * 2.5,
                offsetCenter: [0, '50%'],
                color: 'auto',
                formatter: '{value}'
            },
            data: [{ value: value, name: name }]
        }],
        tooltip: { formatter: '{a} <br/>{b} : {c}' }
    };
};

const transformDataToHeatmapOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    const xLabels = component.data.labels || [];
    const datasets = component.data.datasets || [];
    const yLabels = datasets.map((ds, i) => ds.label || `Series ${i+1}`);
    const heatmapData = [];

    for (let i = 0; i < datasets.length; i++) { // y-axis (datasets)
        for (let j = 0; j < (datasets[i].values as number[]).length; j++) { // x-axis (labels)
            // ECharts heatmap data format is [xIndex, yIndex, value]
            heatmapData.push([j, i, datasets[i].values[j]]);
        }
    }
    const allValues = heatmapData.map(d => d[2] || 0).filter(v => typeof v === 'number');
    const maxVal = allValues.length > 0 ? Math.max(...allValues) : 1;

    return {
        animation: false,
        grid: { height: '50%', top: '10%', left: '10%', right: '10%' },
        xAxis: { type: 'category', data: xLabels, splitArea: { show: true }, axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        yAxis: { type: 'category', data: yLabels, splitArea: { show: true }, axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        visualMap: {
            min: 0,
            max: maxVal,
            calculable: true,
            orient: 'horizontal',
            left: 'center',
            bottom: '15%',
            textStyle: { color: palette.text, fontSize: baseFontSize * 0.8 },
            inRange: { color: ['#6366F1', '#8B5CF6', '#EC4899'] }
        },
        series: [{
            name: component.title || 'Heatmap',
            type: 'heatmap',
            data: heatmapData,
            label: { show: true, fontSize: baseFontSize },
            emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0, 0, 0, 0.5)' } }
        }],
        tooltip: { trigger: 'item' }
    };
};

const transformDataToCandlestickOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    return {
        animation: false,
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        xAxis: { data: component.data.labels, axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        yAxis: { axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        series: [{
            type: 'candlestick',
            data: component.data.datasets[0]?.values,
            itemStyle: {
                color: '#22c55e', color0: '#ef4444',
                borderColor: '#22c55e', borderColor0: '#ef4444'
            }
        }],
        tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } }
    };
};

const transformDataToPictorialBarOption = (component: GraphComponent, palette: Palette) => {
    const baseFontSize = component.fontSize || 12;
    return {
        animation: false,
        title: {
            text: component.title,
            left: 'center',
            textStyle: { color: palette.text, fontFamily: 'Inter', fontSize: baseFontSize * 1.2 }
        },
        xAxis: { data: component.data.labels, axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        yAxis: { axisLabel: { color: palette.secondary, fontSize: baseFontSize * 0.8 } },
        series: component.data.datasets.map(ds => ({
            type: 'pictorialBar',
            symbol: 'rect',
            symbolRepeat: true,
            symbolSize: ['80%', '90%'],
            data: ds.values,
            name: ds.label,
            itemStyle: { color: ds.color || palette.primary }
        })),
        tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } }
    };
};


// Main switcher function to get ECharts options
const transformDataToOption = (component: GraphComponent, palette: Palette) => {
    switch (component.graphType) {
        case 'scatter': return transformDataToScatterOption(component, palette);
        case 'radar': return transformDataToRadarOption(component, palette);
        case 'treemap': return transformHierarchicalData(component, palette, 'treemap');
        case 'sunburst': return transformHierarchicalData(component, palette, 'sunburst');
        case 'gauge': return transformDataToGaugeOption(component, palette);
        case 'heatmap': return transformDataToHeatmapOption(component, palette);
        case 'candlestick': return transformDataToCandlestickOption(component, palette);
        case 'pictorialBar': return transformDataToPictorialBarOption(component, palette);
        default: return {};
    }
};

export const EChartsRenderer: React.FC<{ component: GraphComponent, palette: Palette }> = ({ component, palette }) => {
    const chartRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const chartElement = chartRef.current;
        if (!chartElement || typeof echarts === 'undefined') return;

        let chartInstance = echarts.getInstanceByDom(chartElement);
        if (!chartInstance) {
            chartInstance = echarts.init(chartElement, null, { renderer: 'svg' });
        }

        const option = transformDataToOption(component, palette);
        if (Object.keys(option).length > 0) {
            chartInstance.setOption(option, true);
        } else {
            chartInstance.clear();
        }

        const resizeObserver = new ResizeObserver(() => {
            requestAnimationFrame(() => {
                chartInstance?.resize();
            });
        });
        resizeObserver.observe(chartElement);

        return () => {
            resizeObserver.disconnect();
            chartInstance?.dispose();
        };
    }, [component, palette]);

    return <div ref={chartRef} className="w-full h-full" />;
};
