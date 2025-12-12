import React from 'react';
import type { GanttChartComponent, Palette } from '../design-service';

export const GanttRenderer: React.FC<{ component: GanttChartComponent; palette: Palette; }> = ({ component, palette }) => {
    const { title, tasks, fontSize = 12 } = component;
    if (!tasks || tasks.length === 0) return <div className="p-4 text-center text-sm" style={{color: palette.text}}>No tasks for Gantt chart.</div>;

    const parseDate = (dateStr: string) => new Date(dateStr);
    const dayDiff = (start: Date, end: Date) => (end.getTime() - start.getTime()) / (1000 * 3600 * 24);

    try {
        const sortedTasks = [...tasks].sort((a, b) => parseDate(a.start).getTime() - parseDate(b.start).getTime());
        const startDate = parseDate(sortedTasks[0].start);
        const endDate = new Date(Math.max(...sortedTasks.map(t => parseDate(t.end).getTime())));
        const totalDays = dayDiff(startDate, endDate) + 1;

        if (isNaN(totalDays) || totalDays <= 0) {
            return <div className="p-4 text-center text-sm" style={{color: palette.text}}>Invalid date range for Gantt chart.</div>;
        }

        const rowHeight = 40;
        const headerHeight = 50;
        const taskNameWidth = 150;
        const chartWidth = totalDays * 20; // 20 units per day
        const totalWidth = taskNameWidth + chartWidth;
        const chartHeight = headerHeight + tasks.length * rowHeight;
        const barPadding = 8;
        const barHeight = rowHeight - barPadding * 2;

        return (
            <div className="w-full h-full p-4 overflow-auto">
                {title && <h3 className="text-xl font-bold text-center mb-4" style={{ color: palette.text, fontSize: `${fontSize * 1.5}px` }}>{title}</h3>}
                <svg width={totalWidth} height={chartHeight} viewBox={`0 0 ${totalWidth} ${chartHeight}`} className="min-w-full">
                    
                    {/* Month Headers */}
                    <g>
                        {Array.from({length: totalDays}).map((_, dayIndex) => {
                            const currentDate = new Date(startDate);
                            currentDate.setDate(startDate.getDate() + dayIndex);
                            if(currentDate.getDate() === 1 || dayIndex === 0) {
                                return (
                                    <text key={`month-${dayIndex}`}
                                        x={taskNameWidth + dayIndex * 20}
                                        y={headerHeight - 25}
                                        fill={palette.secondary}
                                        fontSize={fontSize}
                                    >
                                        {currentDate.toLocaleString('default', { month: 'short' })}
                                    </text>
                                )
                            }
                            return null;
                        })}
                    </g>
                    
                    {/* Day Headers and Grid Lines */}
                    {Array.from({ length: totalDays }).map((_, i) => {
                         const currentDate = new Date(startDate);
                         currentDate.setDate(startDate.getDate() + i);
                         const x = taskNameWidth + i * 20;
                         return (
                            <g key={`grid-${i}`}>
                                <line
                                    x1={x} y1={headerHeight}
                                    x2={x} y2={chartHeight}
                                    stroke={palette.secondary}
                                    strokeWidth="0.5"
                                    opacity="0.3"
                                />
                                <text x={x + 10} y={headerHeight-5} textAnchor="middle" fill={palette.secondary} fontSize={fontSize * 0.83}>{currentDate.getDate()}</text>
                            </g>
                         );
                    })}

                    {sortedTasks.map((task, index) => {
                        const taskStart = parseDate(task.start);
                        const taskEnd = parseDate(task.end);
                        const startOffsetDays = dayDiff(startDate, taskStart);
                        const durationDays = dayDiff(taskStart, taskEnd) + 1;

                        const barX = taskNameWidth + startOffsetDays * 20;
                        const barY = headerHeight + index * rowHeight + barPadding;
                        const barWidth = durationDays * 20;
                        const progressWidth = barWidth * (task.progress / 100);

                        return (
                            <g key={task.id} >
                                {/* Task Name */}
                                <foreignObject x="0" y={headerHeight + index * rowHeight} width={taskNameWidth} height={rowHeight}>
                                    <p className="text-right pr-2 leading-tight flex items-center h-full justify-end" style={{ color: palette.text, fontSize: `${fontSize}px` }}>
                                        {task.name}
                                    </p>
                                </foreignObject>
                                
                                <g>
                                    <title>{`${task.name}: ${task.start} to ${task.end} (${task.progress}%)`}</title>
                                    {/* Bar Background */}
                                    <rect
                                        x={barX} y={barY}
                                        width={barWidth} height={barHeight}
                                        rx="3" ry="3"
                                        fill={palette.secondary}
                                        opacity="0.3"
                                    />
                                    {/* Progress Bar */}
                                    <rect
                                        x={barX} y={barY}
                                        width={progressWidth} height={barHeight}
                                        rx="3" ry="3"
                                        fill={palette.primary}
                                    />
                                </g>
                            </g>
                        );
                    })}
                </svg>
            </div>
        );

    } catch (e) {
        console.error("Error rendering Gantt Chart:", e);
        return <div className="p-4 text-center text-sm text-red-500">Error rendering Gantt chart. Please check task dates.</div>;
    }
};
