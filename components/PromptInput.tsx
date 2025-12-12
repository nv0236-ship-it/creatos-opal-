
import React, { useState, useRef, useEffect } from 'react';
import { Icon } from './icons';

interface PromptInputProps {
  prompt: string;
  onPromptChange: (newPrompt: string) => void;
  onSubmit: (data: { prompt: string; file?: File, image?: { base64: string, mimeType: string }, useDeepResearch?: boolean }) => void;
  isLoading: boolean;
  fileInputAccept?: string;
  placeholder?: string;
  showAttachButton?: boolean;
  onImagePaste?: (dataUrl: string | null) => void;
  disabled?: boolean;
}

const LoadingSpinner: React.FC = () => (
    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
);

export const PromptInput: React.FC<PromptInputProps> = ({ 
    prompt, onPromptChange, onSubmit, isLoading, 
    fileInputAccept, placeholder,
    showAttachButton, onImagePaste,
    disabled = false
}) => {
  const [pastedImage, setPastedImage] = useState<{ dataUrl: string; base64: string; mimeType: string } | null>(null);
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isActionsMenuOpen, setIsActionsMenuOpen] = useState(false);
  const [useDeepResearch, setUseDeepResearch] = useState(false);
  const actionsMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const textarea = textareaRef.current;
        if (textarea) {
            textarea.style.height = 'auto'; // Reset height to shrink if text is deleted
            const scrollHeight = textarea.scrollHeight;
            const maxHeight = 200; // Max height of 200px
            textarea.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
            textarea.style.overflowY = scrollHeight > maxHeight ? 'auto' : 'hidden';
        }
    }, [prompt]); // Rerun when the text content (prompt) changes

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (actionsMenuRef.current && !actionsMenuRef.current.contains(event.target as Node)) {
            setIsActionsMenuOpen(false);
        }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((prompt.trim() || pastedImage || attachedFile) && !isLoading && !disabled) {
      onSubmit({ 
        prompt, 
        image: pastedImage ? { base64: pastedImage.base64, mimeType: pastedImage.mimeType } : undefined,
        file: attachedFile,
        useDeepResearch: useDeepResearch,
      });
      setPastedImage(null);
      setAttachedFile(null);
      onImagePaste?.(null);
    }
  };
  
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
      if (isLoading || disabled) return;
      const items = e.clipboardData.items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image')) {
          const file = items[i].getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
              const dataUrl = reader.result as string;
              const base64 = dataUrl.split(',')[1];
              setPastedImage({ dataUrl, base64, mimeType: file.type });
              onImagePaste?.(dataUrl);
            };
            reader.readAsDataURL(file);
            return;
          }
        }
      }
  };
  
  const removeImage = () => {
      setPastedImage(null);
      onImagePaste?.(null);
  };
  const removeFile = () => setAttachedFile(null);

  const handleAttachClick = () => fileInputRef.current?.click();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
        setAttachedFile(file);
        e.target.value = '';
    }
  };

  return (
    <div className="w-full">
        <form onSubmit={handleSubmit} className="w-full relative">
            <div className="w-full bg-transparent border border-slate-600/50 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/50 rounded-2xl transition-all flex items-end p-2 gap-2">
                <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept={fileInputAccept} aria-hidden="true" />
                
                {showAttachButton && (
                    <div className="relative self-end" ref={actionsMenuRef}>
                        <button type="button" onClick={() => setIsActionsMenuOpen(o => !o)} className="w-8 h-8 flex items-center justify-center bg-gray-200 dark:bg-gray-700/50 hover:bg-gray-300 dark:hover:bg-gray-600 rounded-full text-gray-500 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors" title="More actions">
                            <Icon name="plus" className="w-5 h-5" />
                        </button>
                        {isActionsMenuOpen && (
                            <div className="absolute bottom-full mb-2 w-48 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-1 z-10 animate-subtle-fade-in">
                                <button onClick={() => { handleAttachClick(); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left text-gray-800 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-md">
                                    <Icon name="paper-clip" className="w-4 h-4" /> Attach File
                                </button>
                                <button onClick={() => { setUseDeepResearch(d => !d); setIsActionsMenuOpen(false); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left text-gray-800 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700/50 rounded-md">
                                    <Icon name="globe-alt" className="w-4 h-4" /> Deep Research
                                    <div className={`w-4 h-4 ml-auto rounded-full border-2 ${useDeepResearch ? 'border-violet-500 bg-violet-500' : 'border-gray-500'} flex items-center justify-center`}>
                                        {useDeepResearch && <div className="w-1.5 h-1.5 bg-white rounded-full"></div>}
                                    </div>
                                </button>
                            </div>
                        )}
                    </div>
                )}
                
                <textarea
                    ref={textareaRef}
                    value={prompt}
                    onChange={(e) => onPromptChange(e.target.value)}
                    onKeyDown={handleKeyDown}
                    onPaste={handlePaste}
                    placeholder={placeholder || "Describe a change..."}
                    className="w-full bg-transparent border-none resize-none focus:ring-0 focus:outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 flex-1 self-center max-h-[200px]"
                    rows={1}
                    disabled={isLoading || disabled}
                />
                
                <button
                    type="submit"
                    disabled={isLoading || disabled || (!prompt.trim() && !pastedImage && !attachedFile)}
                    className="self-end w-8 h-8 flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-white bg-gray-200 dark:bg-gray-700/50 hover:bg-violet-600 dark:hover:bg-violet-600 disabled:bg-transparent disabled:text-gray-400 dark:disabled:text-gray-600 rounded-full transition-colors flex-shrink-0"
                    title="Submit"
                >
                    {isLoading ? <LoadingSpinner/> : <Icon name="arrow-up" className="w-5 h-5" />}
                </button>
            </div>
             {useDeepResearch && (
                <div className="mt-2 flex items-center justify-center gap-1.5 bg-violet-500/20 text-violet-500 dark:text-violet-300 text-xs font-semibold px-2 py-0.5 rounded-full w-fit mx-auto">
                    <Icon name="globe-alt" className="w-3 h-3" />
                    <span>Deep Research Mode is Active</span>
                </div>
            )}
        </form>
        {(pastedImage || attachedFile) && (
            <div className={`mt-2 flex gap-2 ${showAttachButton ? 'pl-12' : ''}`}>
                {pastedImage && (
                    <div className="p-1 bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg relative w-24 group">
                        <img src={pastedImage.dataUrl} alt="Pasted content" className="rounded-md w-full h-auto object-contain" />
                        <button onClick={removeImage} className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100">&times;</button>
                    </div>
                )}
                {attachedFile && (
                     <div className="p-2 bg-gray-200 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg relative group text-sm flex items-center gap-2">
                        <Icon name="paper-clip" className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        <span className="text-gray-800 dark:text-gray-300 truncate max-w-[150px]">{attachedFile.name}</span>
                        <button onClick={removeFile} className="ml-1 text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white">&times;</button>
                    </div>
                )}
            </div>
        )}
    </div>
  );
};
