
import React, { useState, useMemo, useEffect } from 'react';
import { useLibraryContext } from '../../context/LibraryContext';
import { AgentRuleEditor } from '../../components/AgentRuleEditor';
import type { AgentRuleSet } from '../../design-service';
import { Icon } from '../../components/icons';

interface AgentRulesManagerProps {
    onSelectRule: (rule: AgentRuleSet | null) => void;
}

export const AgentRulesManager: React.FC<AgentRulesManagerProps> = ({ onSelectRule }) => {
    const { agentRuleSets, handleSaveAgentRuleSet, handleDeleteAgentRuleSet } = useLibraryContext();
    const [activeEditorRuleId, setActiveEditorRuleId] = useState<string | null>(null);

    const activeRuleForEditor = useMemo(() => agentRuleSets.find(rule => rule.id === activeEditorRuleId), [agentRuleSets, activeEditorRuleId]);
    
    const handleNewRule = () => {
        const newRule: AgentRuleSet = {
            id: `rule-${Date.now()}`,
            name: `New Rule ${agentRuleSets.length + 1}`,
            triggerKeywords: [],
            componentMode: 'allow',
            allowedComponents: [],
            layoutMode: 'allow',
            layoutIds: [],
            templateIds: [],
        };
        handleSaveAgentRuleSet(newRule);
        setActiveEditorRuleId(newRule.id);
    };

    const handleDelete = () => {
        if (!activeRuleForEditor) return;
        const confirmed = confirm('Are you sure you want to delete this rule set?');
        if (confirmed) {
            handleDeleteAgentRuleSet(activeRuleForEditor.id);
            setActiveEditorRuleId(null);
        }
    };

    return (
        <div className="flex flex-col h-full">
            <header className="flex-shrink-0 flex items-center justify-between pb-4 border-b border-gray-700">
                <h2 className="text-lg font-bold">Rule Sets</h2>
                <button onClick={handleNewRule} className="p-2 rounded-lg bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30">
                    <Icon name="plus" className="w-5 h-5" />
                </button>
            </header>
            <div className="flex-1 flex flex-col min-h-0">
                <div className="py-4 space-y-2 flex-shrink-0">
                    {agentRuleSets.map(rule => (
                        <div key={rule.id} className="group flex items-center gap-2">
                            <button
                                onClick={() => setActiveEditorRuleId(prevId => prevId === rule.id ? null : rule.id)}
                                className={`flex-1 text-left p-3 rounded-lg font-semibold text-sm transition-colors ${activeEditorRuleId === rule.id ? 'bg-gray-700' : 'bg-gray-800 hover:bg-gray-700'}`}
                            >
                                {rule.name}
                            </button>
                             <button
                                onClick={(e) => { e.stopPropagation(); onSelectRule(rule); }}
                                className="p-2 rounded-lg bg-violet-600/20 text-violet-400 hover:bg-violet-600/30 opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Edit Templates"
                            >
                                <Icon name="pencil" className="w-5 h-5" />
                            </button>
                        </div>
                    ))}
                </div>

                {activeRuleForEditor ? (
                    <div className="flex-1 overflow-hidden border-t border-gray-700 pt-4 -mx-4 px-4">
                        <AgentRuleEditor 
                            key={activeRuleForEditor.id}
                            rule={activeRuleForEditor} 
                            onSave={handleSaveAgentRuleSet} 
                            onDelete={handleDelete}
                            onAfterSave={() => setActiveEditorRuleId(null)}
                        />
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-600">
                        <Icon name="puzzle-piece" className="w-12 h-12 text-gray-700"/>
                        <p className="mt-2 text-sm">Select a rule to edit or create a new one.</p>
                    </div>
                )}
            </div>
        </div>
    );
};
