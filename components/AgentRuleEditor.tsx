
import React, { useState, useEffect, useMemo } from 'react';
import { Icon } from './icons';
import { useLibraryContext } from '../context/LibraryContext';
import { type AgentRuleSet, type AllowedComponentType, type SlideData, SlideArchetype, type IconName } from '../design-service';
import { SlideDisplay } from './SlideDisplay';

interface AgentRuleEditorProps {
  rule: AgentRuleSet;
  onSave: (rule: AgentRuleSet) => void;
  onDelete: () => void;
  onAfterSave?: () => void;
}

const COMPONENT_TYPES: { name: AllowedComponentType; icon: IconName }[] = [
  { name: 'Textbox', icon: 'text-size' },
  { name: 'Image', icon: 'image' },
  { name: 'Graph', icon: 'chart' },
  { name: 'Table', icon: 'view-columns' },
  { name: 'Diagram', icon: 'share' },
  { name: 'Shape', icon: 'star' },
];

const DIAGRAM_ARCHETYPES = [
    { key: SlideArchetype.TIMELINE, label: 'Timeline' },
    { key: SlideArchetype.SEQUENTIAL_FLOW, label: 'Process Flow' },
    { key: SlideArchetype.GROUPING, label: 'Grouping' },
    { key: SlideArchetype.COMPARISON, label: 'Comparison' },
    { key: SlideArchetype.SWOT, label: 'SWOT Analysis' },
    { key: SlideArchetype.MATRIX, label: 'Matrix' },
    { key: SlideArchetype.FUNNEL, label: 'Funnel' },
    { key: SlideArchetype.VENN, label: 'Venn' },
    { key: SlideArchetype.ORGANIZATION_CHART, label: 'Org Chart' },
    { key: SlideArchetype.FLOW_CHART, label: 'Flow Chart' },
];

const CollapsibleSection: React.FC<{ title: string; children: React.ReactNode; defaultOpen?: boolean, description?: string }> = ({ title, children, defaultOpen = false, description }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-gray-700 py-4">
            <button onClick={() => setIsOpen(!isOpen)} className="w-full flex justify-between items-center text-left">
                <h3 className="font-semibold text-gray-200">{title}</h3>
                <Icon name="chevron-down" className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && <div className="mt-4 space-y-4">
              {description && <p className="text-sm text-gray-400 -mt-2 mb-3">{description}</p>}
              {children}
            </div>}
        </div>
    );
};


export const AgentRuleEditor: React.FC<AgentRuleEditorProps> = ({ rule, onSave, onDelete, onAfterSave }) => {
  const [editedRule, setEditedRule] = useState<AgentRuleSet>(rule);
  const [keywordsInput, setKeywordsInput] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const { masterTemplates } = useLibraryContext();

  useEffect(() => {
    setEditedRule(rule);
    setKeywordsInput(rule.triggerKeywords.join(', '));
  }, [rule]);

  const layoutsByCategory = useMemo(() => {
    const categoryOrder = ['Full Bleed', 'Columns', 'Rows', 'Grids', 'Asymmetric', 'Shaped'];
    const grouped: Record<string, SlideData[]> = {};

    masterTemplates.forEach(layout => {
        const mainCat = categoryOrder.find(cat => layout.categories?.includes(cat)) || 'Other';
        if (!grouped[mainCat]) {
            grouped[mainCat] = [];
        }
        grouped[mainCat].push(layout);
    });

    const sortedGrouped: Record<string, SlideData[]> = {};
    categoryOrder.forEach(cat => {
      if (grouped[cat]) {
        sortedGrouped[cat] = grouped[cat];
      }
    });
    if (grouped.Other) {
      sortedGrouped.Other = grouped.Other;
    }

    return sortedGrouped;
  }, [masterTemplates]);

  const handleFieldChange = (field: keyof AgentRuleSet, value: any) => {
    setEditedRule(prev => ({ ...prev, [field]: value }));
  };

  const handleKeywordsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    setKeywordsInput(inputValue);

    const newKeywords = inputValue.split(',').map(k => k.trim()).filter(Boolean);
    
    setEditedRule(prev => {
        const isDefaultName = /^New Rule \d+$/.test(prev.name) || prev.name.trim() === '';
        
        const oldFirstKeyword = prev.triggerKeywords[0] || '';
        const wasPreviouslyAutoNamed = oldFirstKeyword && prev.name === (oldFirstKeyword.charAt(0).toUpperCase() + oldFirstKeyword.slice(1));

        let newName = prev.name;

        if (isDefaultName || wasPreviouslyAutoNamed) {
            const newFirstKeyword = newKeywords[0];
            if (newFirstKeyword) {
                newName = newFirstKeyword.charAt(0).toUpperCase() + newFirstKeyword.slice(1);
            }
        }

        return {
            ...prev,
            name: newName,
            triggerKeywords: newKeywords,
        };
    });
  };

  const toggleComponent = (component: AllowedComponentType) => {
    const newSet = new Set(editedRule.allowedComponents);
    if (newSet.has(component)) {
      newSet.delete(component);
    } else {
      newSet.add(component);
    }
    handleFieldChange('allowedComponents', Array.from(newSet));
  };

  const toggleDiagramType = (archetype: SlideArchetype) => {
    const currentAllowed = editedRule.allowedDiagrams || [];
    const newSet = new Set(currentAllowed);
    if (newSet.has(archetype)) {
        newSet.delete(archetype);
    } else {
        newSet.add(archetype);
    }
    handleFieldChange('allowedDiagrams', Array.from(newSet));
  };
  
  const toggleLayout = (layoutId: string) => {
    const newSet = new Set(editedRule.layoutIds);
    if (newSet.has(layoutId)) {
        newSet.delete(layoutId);
    } else {
        newSet.add(layoutId);
    }
    handleFieldChange('layoutIds', Array.from(newSet));
  };
  
  const handleSaveClick = () => {
      setSaveState('saving');
      onSave(editedRule);
      setTimeout(() => {
          setSaveState('saved');
          setTimeout(() => {
              onAfterSave?.();
              setSaveState('idle');
          }, 1500);
      }, 500);
  };

  const showDiagramSubTypes = editedRule.componentMode === 'allow' && editedRule.allowedComponents.includes('Diagram');

  return (
    <div className="flex flex-col h-full text-white">
      <main className="flex-1 overflow-y-auto pr-4 -mr-4">
        <CollapsibleSection title="Trigger Keywords" defaultOpen description='Comma-separated words that activate this rule set (e.g., "title, cover page"). The first keyword is used to name the rule.'>
          <input
            type="text"
            value={keywordsInput}
            onChange={handleKeywordsChange}
            className="w-full bg-gray-900/50 p-2 rounded-lg border border-gray-600"
          />
        </CollapsibleSection>

        <CollapsibleSection title="Component Rules" defaultOpen description="Control which types of content the AI can add to a slide using this rule.">
            <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg w-fit">
                <button onClick={() => handleFieldChange('componentMode', 'allow')} className={`px-3 py-1 text-xs rounded-md ${editedRule.componentMode === 'allow' ? 'bg-gray-700' : ''}`}>Allow these components</button>
                <button onClick={() => handleFieldChange('componentMode', 'deny')} className={`px-3 py-1 text-xs rounded-md ${editedRule.componentMode === 'deny' ? 'bg-gray-700' : ''}`}>Deny these components</button>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
                {COMPONENT_TYPES.map(comp => {
                    const isSelected = editedRule.allowedComponents.includes(comp.name);
                    return (
                        <button key={comp.name} onClick={() => toggleComponent(comp.name)} className={`p-3 rounded-lg flex items-center gap-3 text-sm font-semibold transition-colors ${isSelected ? 'bg-violet-600 text-white' : 'bg-gray-900/50 hover:bg-gray-800'}`}>
                            <Icon name={comp.icon} className="w-5 h-5" />
                            {comp.name}
                        </button>
                    )
                })}
            </div>
            {showDiagramSubTypes && (
                <div className="mt-4 p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                    <h4 className="text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">Allowed Diagram Types</h4>
                    <div className="grid grid-cols-2 gap-2">
                        {DIAGRAM_ARCHETYPES.map(archetype => {
                            const isSelected = editedRule.allowedDiagrams?.includes(archetype.key);
                            return (
                                <label key={archetype.key} className="flex items-center gap-2 p-2 rounded-md hover:bg-gray-800 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => toggleDiagramType(archetype.key)}
                                        className="h-4 w-4 rounded bg-gray-700 border-gray-500 text-violet-600 focus:ring-violet-500"
                                    />
                                    <span className="text-sm text-gray-300">{archetype.label}</span>
                                </label>
                            );
                        })}
                    </div>
                </div>
            )}
        </CollapsibleSection>

         <CollapsibleSection title="Allowed Layouts" description="The AI will choose from the layouts selected below based on the prompt.">
            <div className="flex items-center gap-1 bg-gray-900/50 p-1 rounded-lg w-fit">
                <button onClick={() => handleFieldChange('layoutMode', 'allow')} className={`px-3 py-1 text-xs rounded-md ${editedRule.layoutMode === 'allow' ? 'bg-gray-700' : ''}`}>Allow these layouts</button>
                <button onClick={() => handleFieldChange('layoutMode', 'deny')} className={`px-3 py-1 text-xs rounded-md ${editedRule.layoutMode === 'deny' ? 'bg-gray-700' : ''}`}>Deny these layouts</button>
            </div>

            <div className="mt-3 space-y-6">
                {Object.entries(layoutsByCategory).map(([category, layouts]) => (
                    <div key={category}>
                        <h4 className="text-md font-bold text-gray-300 mb-3">{category}</h4>
                        <div className="grid grid-cols-2 gap-4">
                            {(layouts as SlideData[]).map(layout => {
                                const isSelected = editedRule.layoutIds.includes(layout.id!);
                                return (
                                    <div key={layout.id} onClick={() => toggleLayout(layout.id!)} className={`relative group`}>
                                        <div className={`aspect-video bg-gray-800 rounded-lg overflow-hidden border-2 cursor-pointer ${isSelected ? 'border-violet-500' : 'border-gray-700 group-hover:border-violet-600'}`}>
                                            <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                                                <SlideDisplay slideData={layout} />
                                            </div>
                                            {isSelected && <div className="absolute top-1 right-1 bg-violet-600 rounded-full p-1"><Icon name="check" className="w-3 h-3 text-white" /></div>}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1 truncate group-hover:text-white">{layout.name}</p>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                ))}
            </div>
        </CollapsibleSection>
      </main>
      <footer className="flex-shrink-0 flex items-center justify-end p-4 border-t border-gray-700 gap-2 mt-auto -mx-4">
            <button onClick={onDelete} className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30">
                Delete
            </button>
            <button onClick={handleSaveClick} className="px-4 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 min-w-[120px] flex items-center justify-center gap-2">
                {saveState === 'idle' && 'Save Rule'}
                {saveState === 'saving' && <>
                    <Icon name="arrow-path" className="w-4 h-4 animate-spin"/>
                    Saving...
                </>}
                {saveState === 'saved' && <>
                    <Icon name="check" className="w-5 h-5"/>
                    Saved!
                </>}
            </button>
        </footer>
    </div>
  );
};
