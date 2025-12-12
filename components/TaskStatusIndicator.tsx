
import React, { useState, useEffect, useRef } from 'react';
import { useUIContext } from '../context/UIContext';
import { Icon } from './icons';

export const TaskStatusIndicator: React.FC = () => {
    const { tasks, clearTasks } = useUIContext();
    const [expanded, setExpanded] = useState(false);
    const prevTasksLength = useRef(tasks.length);

    // Auto-expand when new tasks are added
    useEffect(() => {
        if (tasks.length > prevTasksLength.current) {
            setExpanded(true);
            // Auto-collapse after 5 seconds if all tasks are done
            const timer = setTimeout(() => {
                const allDone = tasks.every(t => t.status === 'completed' || t.status === 'failed');
                if (allDone) setExpanded(false);
            }, 5000);
            return () => clearTimeout(timer);
        }
        prevTasksLength.current = tasks.length;
    }, [tasks]);

    if (tasks.length === 0) return null;

    const inProgressCount = tasks.filter(t => t.status === 'in-progress').length;
    // const completedCount = tasks.filter(t => t.status === 'completed').length;
    const failedCount = tasks.filter(t => t.status === 'failed').length;

    return (
        <div className={`fixed bottom-4 right-4 z-50 flex flex-col items-end transition-all duration-300 ${expanded ? 'w-80' : 'w-auto'}`}>
            {expanded && (
                <div className="bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl w-full overflow-hidden mb-2 max-h-64 overflow-y-auto animate-subtle-fade-in">
                    <div className="flex items-center justify-between p-3 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
                        <h4 className="text-sm font-bold text-gray-900 dark:text-white">Background Tasks</h4>
                        <button onClick={() => clearTasks()} className="text-xs text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">Clear Completed</button>
                    </div>
                    <ul>
                        {tasks.map(task => (
                            <li key={task.id} className="p-3 border-b border-gray-100 dark:border-gray-700/50 last:border-0 flex items-center justify-between">
                                <div className="flex items-center gap-3 overflow-hidden">
                                    {task.status === 'in-progress' && <Icon name="arrow-path" className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />}
                                    {task.status === 'completed' && <Icon name="check-circle" className="w-4 h-4 text-green-500 flex-shrink-0" />}
                                    {task.status === 'failed' && <Icon name="x" className="w-4 h-4 text-red-500 flex-shrink-0" />}
                                    {task.status === 'pending' && <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-gray-600 flex-shrink-0" />}
                                    
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate" title={task.name}>{task.name}</p>
                                        {task.message && <p className="text-xs text-gray-500 dark:text-gray-400 truncate" title={task.message}>{task.message}</p>}
                                    </div>
                                </div>
                                {task.onCancel && task.status === 'in-progress' && (
                                    <button onClick={task.onCancel} className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-gray-400 hover:text-red-500">
                                        <Icon name="x" className="w-3 h-3" />
                                    </button>
                                )}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
            
            <button 
                onClick={() => setExpanded(!expanded)}
                className="bg-white dark:bg-[#1F2437] border border-gray-200 dark:border-gray-700 rounded-full shadow-lg p-2 flex items-center gap-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
            >
                <div className="flex items-center justify-center w-8 h-8 bg-violet-100 dark:bg-violet-900/30 rounded-full text-violet-600 dark:text-violet-400 relative">
                    {inProgressCount > 0 ? (
                        <Icon name="arrow-path" className="w-5 h-5 animate-spin" />
                    ) : failedCount > 0 ? (
                        <Icon name="x" className="w-5 h-5 text-red-500" />
                    ) : (
                         <Icon name="check" className="w-5 h-5 text-green-500" />
                    )}
                    {(inProgressCount > 0 || failedCount > 0) && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full border-2 border-white dark:border-gray-900"></span>
                    )}
                </div>
                {expanded && (
                    <span className="text-sm font-semibold text-gray-700 dark:text-gray-200 pr-2">
                        {inProgressCount > 0 ? `${inProgressCount} running` : 'Tasks'}
                    </span>
                )}
            </button>
        </div>
    );
};
