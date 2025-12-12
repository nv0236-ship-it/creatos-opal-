
import React, { useRef, useState } from 'react';
import { useLibraryContext } from '../../context/LibraryContext';
import { usePresentationContext } from '../../context/PresentationContext';
import { Icon } from '../../components/icons';
import { SlideDisplay } from '../../components/SlideDisplay';

export const KnowledgeBase: React.FC = () => {
    const { sourceDocuments, handleIngestDocument, handleDeleteSourceDocument, handleUpdateSourceDocument } = useLibraryContext();
    const { handleCreatePresentation } = usePresentationContext();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
    const [isRenaming, setIsRenaming] = useState(false);
    const [renameValue, setRenameValue] = useState('');

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            handleIngestDocument(e.target.files[0]);
            e.target.value = ''; // Reset
        }
    };
    
    const selectedDoc = sourceDocuments.find(d => d.id === selectedDocId);

    const startRenaming = () => {
        if (selectedDoc) {
            setRenameValue(selectedDoc.name);
            setIsRenaming(true);
        }
    };

    const saveRename = () => {
        if (selectedDoc && renameValue.trim()) {
            handleUpdateSourceDocument(selectedDoc.id, { name: renameValue.trim() });
        }
        setIsRenaming(false);
    };

    return (
        <div className="flex h-full bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-white">
            {/* List Sidebar */}
            <aside className="w-80 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 bg-white dark:bg-[#1F2437] flex flex-col">
                <header className="p-6 border-b border-gray-200 dark:border-gray-700">
                    <h2 className="text-xl font-bold mb-1">Knowledge Base</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">Upload PDF, PPTX or Images to extract slides.</p>
                </header>
                
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {sourceDocuments.length === 0 && (
                        <div className="text-center py-10 text-gray-400">
                            <Icon name="collection" className="w-12 h-12 mx-auto mb-2 opacity-20" />
                            <p className="text-sm">No documents yet.</p>
                        </div>
                    )}
                    {sourceDocuments.map(doc => (
                        <div 
                            key={doc.id} 
                            onClick={() => { setSelectedDocId(doc.id); setIsRenaming(false); }}
                            className={`p-3 rounded-lg border cursor-pointer transition-all relative overflow-hidden ${selectedDocId === doc.id ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20' : 'border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800'}`}
                        >
                            {/* Progress bar background for processing items */}
                            {doc.status === 'processing' && doc.totalPages && doc.totalPages > 0 && (
                                <div 
                                    className="absolute bottom-0 left-0 h-1 bg-violet-500 transition-all duration-500"
                                    style={{ width: `${((doc.processedPages || 0) / doc.totalPages) * 100}%` }}
                                />
                            )}
                            
                            <div className="flex items-start gap-3">
                                <div className="w-12 h-12 bg-gray-200 dark:bg-gray-700 rounded overflow-hidden flex-shrink-0 flex items-center justify-center">
                                    {doc.thumbnailUrl ? (
                                        <img src={doc.thumbnailUrl} className="w-full h-full object-cover" alt="thumb" />
                                    ) : (
                                        <Icon name={doc.type === 'pdf' ? 'book-open' : (doc.type === 'ppt' ? 'device' : 'image')} className="w-6 h-6 text-gray-400" />
                                    )}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-semibold text-sm truncate" title={doc.name}>{doc.name}</h4>
                                    <div className="flex items-center gap-2 mt-1">
                                        {doc.status === 'processing' ? (
                                            <span className="text-xs text-violet-500 font-medium flex items-center gap-1">
                                                <Icon name="arrow-path" className="w-3 h-3 animate-spin"/>
                                                {doc.processedPages} / {doc.totalPages}
                                            </span>
                                        ) : doc.status === 'error' ? (
                                            <span className="text-xs text-red-500 font-medium">Failed</span>
                                        ) : (
                                            <span className="text-xs text-gray-500 dark:text-gray-400">{doc.extractedSlides.length} slide(s)</span>
                                        )}
                                        {doc.type === 'ppt' && <span className="text-[10px] bg-orange-100 text-orange-800 px-1 rounded">Text</span>}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                <div className="p-4 border-t border-gray-200 dark:border-gray-700">
                    <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" accept="image/*,application/pdf,application/vnd.openxmlformats-officedocument.presentationml.presentation,.pptx" />
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="w-full py-3 bg-violet-600 hover:bg-violet-500 text-white rounded-lg font-semibold flex items-center justify-center gap-2"
                    >
                        <Icon name="upload" className="w-5 h-5" />
                        Ingest Document
                    </button>
                    <p className="text-xs text-gray-400 text-center mt-2">Supports PDF, PPTX & Images</p>
                </div>
            </aside>

            {/* Main Content / Preview */}
            <main className="flex-1 flex flex-col overflow-hidden">
                {selectedDoc ? (
                    <div className="flex-1 flex flex-col h-full">
                        <header className="p-6 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center bg-white dark:bg-[#1F2437]">
                            <div className="flex-1 mr-4">
                                {isRenaming ? (
                                    <div className="flex items-center gap-2">
                                        <input 
                                            type="text" 
                                            value={renameValue} 
                                            onChange={(e) => setRenameValue(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && saveRename()}
                                            className="text-lg font-bold bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded px-2 py-1 w-full max-w-md focus:ring-2 focus:ring-violet-500 outline-none text-gray-900 dark:text-white"
                                            autoFocus
                                        />
                                        <button onClick={saveRename} className="p-1 text-green-500 hover:bg-green-100 dark:hover:bg-green-900/30 rounded"><Icon name="check" className="w-5 h-5"/></button>
                                        <button onClick={() => setIsRenaming(false)} className="p-1 text-red-500 hover:bg-red-100 dark:hover:bg-red-900/30 rounded"><Icon name="x" className="w-5 h-5"/></button>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 group">
                                        <h3 className="text-lg font-bold">{selectedDoc.name}</h3>
                                        <button onClick={startRenaming} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Icon name="pencil" className="w-4 h-4"/>
                                        </button>
                                    </div>
                                )}
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {selectedDoc.status === 'processing' 
                                        ? `Processing... ${selectedDoc.processedPages || 0} of ${selectedDoc.totalPages || '?'} pages done.`
                                        : `Extracted on ${new Date(selectedDoc.createdAt).toLocaleDateString()} • ${selectedDoc.type === 'ppt' ? 'Reconstructed from Text' : 'Visual Scan'}`
                                    }
                                </p>
                            </div>
                            <div className="flex gap-2">
                                <button 
                                    onClick={() => handleDeleteSourceDocument(selectedDoc.id)}
                                    className="px-4 py-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-sm font-semibold"
                                >
                                    Delete
                                </button>
                                <button 
                                    onClick={() => handleCreatePresentation({ name: `From ${selectedDoc.name}`, slides: selectedDoc.extractedSlides })}
                                    disabled={selectedDoc.status !== 'ready' || selectedDoc.extractedSlides.length === 0}
                                    className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:bg-gray-400 text-white rounded-lg text-sm font-semibold flex items-center gap-2"
                                >
                                    <Icon name="plus" className="w-4 h-4" />
                                    Create Presentation
                                </button>
                            </div>
                        </header>
                        <div className="flex-1 overflow-y-auto p-8 bg-gray-100 dark:bg-gray-900">
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                                {selectedDoc.extractedSlides.map((slide, idx) => (
                                    <div key={idx} className="space-y-2 animate-subtle-fade-in">
                                        <div className="aspect-video bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
                                            <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none">
                                                <SlideDisplay slideData={slide} />
                                            </div>
                                        </div>
                                        <p className="text-center text-sm font-medium text-gray-500">Page {idx + 1}</p>
                                    </div>
                                ))}
                                {selectedDoc.status === 'processing' && (
                                     <div className="aspect-video bg-gray-200 dark:bg-gray-800 rounded-lg shadow-sm border border-dashed border-gray-400 dark:border-gray-600 flex items-center justify-center animate-pulse">
                                         <p className="text-gray-500 font-medium">Processing next page...</p>
                                     </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
                        <Icon name="book-open" className="w-16 h-16 opacity-20 mb-4" />
                        <p className="text-lg">Select a document to view extracted slides</p>
                    </div>
                )}
            </main>
        </div>
    );
};
