
import React, { useState, useEffect, useMemo } from 'react';
import { 
  type Presentation, 
  type SlideData, 
  isDeck, 
  getSlideTitle, 
  adaptSlideContent, 
  setNestedProperty, 
  getFlattenedComponentsWithAbsolutePositions, 
  findComponentAndParent,
  type GraphComponent,
  type SlideComponent
} from '../design-service';
import { Modal } from './Modal';
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';

// Helper functions for chart data serialization
const serializeChartData = (data: GraphComponent['data']): string => {
    if (!data || !data.labels || !data.datasets) return '';
    const headers = ['Category', ...data.datasets.map(ds => ds.label || 'Series')];
    const rows = data.labels.map((label, index) => {
        const values = data.datasets.map(ds => {
            const value = ds.values[index];
            if (Array.isArray(value)) {
                return `"[${value.join(',')}]"`; // Quote array values
            }
            return value ?? '';
        });
        return [label, ...values].join(',');
    });
    return [headers.join(','), ...rows].join('\n');
};

const deserializeChartData = (csv: string): GraphComponent['data'] => {
    const lines = csv.trim().split('\n');
    if (lines.length < 2) return { labels: [], datasets: [] };

    const headers = lines[0].split(',').map(h => h.trim());
    const datasetLabels = headers.slice(1);
    
    const labels: string[] = [];
    const valueMatrix: (number | any[])[][] = datasetLabels.map(() => []);

    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        labels.push(values[0] || '');
        for (let j = 0; j < datasetLabels.length; j++) {
            const strValue = values[j + 1];
            if (strValue?.startsWith('"[') && strValue.endsWith(']"')) {
                try {
                    const parsedArray = JSON.parse(strValue.slice(1, -1));
                    if (Array.isArray(parsedArray)) {
                        valueMatrix[j].push(parsedArray);
                        continue;
                    }
                } catch (e) {}
            }
            const numValue = parseFloat(strValue);
            valueMatrix[j].push(isNaN(numValue) ? 0 : numValue);
        }
    }

    const datasets = datasetLabels.map((label, index) => ({
        label: label,
        values: valueMatrix[index]
    }));

    return { labels, datasets };
};


interface AiSlideComposerModalProps {
  item: Presentation | SlideData;
  onClose: () => void;
  onFinish: (newItem: Presentation | SlideData) => void;
}

export const AiSlideComposerModal: React.FC<AiSlideComposerModalProps> = ({ item, onClose, onFinish }) => {
  const isDeckItem = isDeck(item);
  
  const [editedItem, setEditedItem] = useState(() => JSON.parse(JSON.stringify(item)));
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
  const [slidePrompt, setSlidePrompt] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // New state for inline editing
  const [selectedComponentId, setSelectedComponentId] = useState<string | null>(null);
  const [editedChartData, setEditedChartData] = useState('');


  const slides = isDeck(editedItem) ? editedItem.slides : [editedItem];
  const currentSlide = slides[currentSlideIndex];

  // Reset selection when slide changes
  useEffect(() => {
    setSelectedComponentId(null);
  }, [currentSlideIndex]);

  const flattenedComponents = useMemo(() => {
    if (!currentSlide) return [];
    return getFlattenedComponentsWithAbsolutePositions(currentSlide.components);
  }, [currentSlide]);

  const selectedGraph = useMemo(() => {
    if (!selectedComponentId || !currentSlide) return null;
    const { component } = findComponentAndParent(currentSlide.components, selectedComponentId);
    if (component && component.type === 'graph') {
      return component as GraphComponent;
    }
    return null;
  }, [selectedComponentId, currentSlide]);

  useEffect(() => {
    if (selectedGraph) {
      setEditedChartData(serializeChartData(selectedGraph.data));
    }
  }, [selectedGraph]);


  const handleNextSlide = () => {
    if (isDeckItem && currentSlideIndex < slides.length - 1) {
      setCurrentSlideIndex(prev => prev + 1);
      setSlidePrompt('');
    }
  };

  const handlePrevSlide = () => {
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex(prev => prev - 1);
      setSlidePrompt('');
    }
  };

  const handleGenerateContent = async () => {
    if (!slidePrompt.trim() || !currentSlide) return;
    setIsLoading(true);
    try {
      const adaptedSlide = await adaptSlideContent(currentSlide, slidePrompt);
      const newEditedItem = JSON.parse(JSON.stringify(editedItem));

      if (isDeck(newEditedItem)) {
        newEditedItem.slides[currentSlideIndex] = adaptedSlide;
      } else {
        Object.assign(newEditedItem, adaptedSlide);
      }
      setEditedItem(newEditedItem);
    } catch (error) {
      console.error("Failed to generate slide content:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDirectUpdate = (path: string, value: any) => {
    const pathPrefix = isDeckItem ? `slides[${currentSlideIndex}]` : '';
    const fullPath = pathPrefix ? `${pathPrefix}.${path}` : path;
    
    setEditedItem(prev => {
        const newCopy = JSON.parse(JSON.stringify(prev));
        return setNestedProperty(newCopy, fullPath, value);
    });
  };

  const handleUpdateChartData = () => {
    if (!selectedGraph) return;
    const newData = deserializeChartData(editedChartData);

    const newEditedItem = JSON.parse(JSON.stringify(editedItem));
    let slidesRef = isDeck(newEditedItem) ? newEditedItem.slides : [newEditedItem];
    let slideToUpdate = slidesRef[currentSlideIndex];

    const findAndUpdate = (components: SlideComponent[]): boolean => {
      for (let i = 0; i < components.length; i++) {
        if (components[i].id === selectedGraph.id) {
          (components[i] as GraphComponent).data = newData;
          return true;
        }
        if (components[i].type === 'container' && (components[i] as any).children) {
          if (findAndUpdate((components[i] as any).children)) return true;
        }
      }
      return false;
    }

    if (findAndUpdate(slideToUpdate.components)) {
        setEditedItem(newEditedItem);
    }
    setSelectedComponentId(null); // Go back to instructions view
  };
  
  const handleFinish = () => {
    onFinish(editedItem);
  };

  const isLastSlide = isDeckItem ? currentSlideIndex === slides.length - 1 : true;

  return (
    <Modal isOpen={true} onClose={onClose} containerClassName="max-w-7xl h-5/6 !p-0" showCloseButton={false}>
      <div className="flex h-full">
        <div className="w-2/3 bg-gray-100 dark:bg-gray-900/50 p-8 flex flex-col items-center justify-center">
          <div className="w-full aspect-video bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden relative">
            {currentSlide && <SlideDisplay slideData={currentSlide} isEditable={true} onDirectUpdate={handleDirectUpdate} />}
            {/* Interactive Overlays */}
            {flattenedComponents.map(({ component, absolutePosition, absoluteSize }) => {
                const isSelected = component.id === selectedComponentId;
                const isGraph = component.type === 'graph';
                return (
                    <div
                        key={component.id}
                        className={`absolute ${isGraph ? 'cursor-pointer' : ''} ${isSelected ? 'outline outline-2 outline-violet-500' : (isGraph ? 'hover:outline hover:outline-1 hover:outline-dashed hover:outline-violet-400' : '')}`}
                        style={{
                            left: `${absolutePosition.x}%`,
                            top: `${absolutePosition.y}%`,
                            width: `${absoluteSize.width}%`,
                            height: `${absoluteSize.height}%`,
                        }}
                        onClick={(e) => {
                            if (!isGraph) return;
                            e.stopPropagation();
                            setSelectedComponentId(prevId => prevId === component.id ? null : component.id);
                        }}
                    />
                );
            })}
          </div>
        </div>

        <div className="w-1/3 flex flex-col bg-white dark:bg-[#1F2437]">
          <header className="p-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {selectedGraph ? "Chart Editor" : "AI Slide Composer"}
            </h2>
            <button onClick={onClose} className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                <Icon name="x" className="w-5 h-5 text-gray-500 dark:text-gray-400" />
            </button>
          </header>
          
          <main className="flex-1 p-6 overflow-y-auto space-y-6">
            {selectedGraph ? (
                <div className="space-y-4">
                    <button onClick={() => setSelectedComponentId(null)} className="text-sm font-semibold text-violet-500 dark:text-violet-400 hover:underline flex items-center gap-1">
                        <Icon name="chevron-left" className="w-4 h-4" /> Back to Instructions
                    </button>
                    <div>
                        <label className="text-sm font-semibold text-gray-800 dark:text-gray-200 block mb-2">
                            Chart Data (CSV format)
                        </label>
                        <textarea
                            value={editedChartData}
                            onChange={(e) => setEditedChartData(e.target.value)}
                            className="w-full h-48 p-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-violet-500 font-mono text-xs"
                            placeholder="Category,Series1,Series2..."
                        />
                    </div>
                    <button
                        onClick={handleUpdateChartData}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 text-white"
                    >
                        Update Chart
                    </button>
                </div>
            ) : (
                <div className="space-y-4">
                    <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
                        Slide {currentSlideIndex + 1} of {slides.length}: {getSlideTitle(currentSlide)}
                    </p>
                    <label className="block font-semibold text-gray-800 dark:text-gray-200">
                        Provide your notes, content, or instructions for this slide:
                    </label>
                    <textarea 
                        value={slidePrompt}
                        onChange={(e) => setSlidePrompt(e.target.value)}
                        className="w-full h-48 p-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-violet-500"
                        placeholder="e.g., paste notes from a document, or write 'Explain our Q3 growth in sales, marketing, and engineering.'"
                    />
                    <button onClick={handleGenerateContent} disabled={isLoading || !slidePrompt} className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:bg-gray-500">
                        {isLoading ? <><Icon name="arrow-path" className="w-4 h-4 animate-spin" /> Generating...</> : <><Icon name="sparkles" className="w-4 h-4" /> Generate Content</>}
                    </button>
                </div>
            )}
          </main>
          
          <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-between items-center">
             <button onClick={handlePrevSlide} disabled={currentSlideIndex === 0} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm disabled:opacity-50">
                Previous Slide
            </button>
            {isLastSlide ? (
                <button onClick={handleFinish} className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">
                    Finish & Create
                </button>
            ) : (
                <button onClick={handleNextSlide} className="px-6 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">
                    Next Slide
                </button>
            )}
          </footer>
        </div>
      </div>
    </Modal>
  );
};
