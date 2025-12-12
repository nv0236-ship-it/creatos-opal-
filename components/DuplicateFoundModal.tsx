import React from 'react';
import { Modal } from './Modal';
import { SlideDisplay } from './SlideDisplay';
import { Icon } from './icons';
import type { SlideData, Presentation, DuplicateCheckState } from '../design-service';

interface DuplicateFoundModalProps {
    state: DuplicateCheckState;
}

export const DuplicateFoundModal: React.FC<DuplicateFoundModalProps> = ({ state }) => {
    const { newTemplate, existingTemplate, rationale, resolve } = state;

    const newSlide = 'slides' in newTemplate ? newTemplate.slides[0] : newTemplate;
    const existingSlide = 'slides' in existingTemplate ? existingTemplate.slides[0] : existingTemplate;

    return (
        <Modal isOpen={true} onClose={() => resolve('discard')} containerClassName="max-w-4xl">
            <header className="p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">Duplicate Detected</h2>
            </header>
            <main className="p-6 space-y-4">
                <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm text-blue-800 dark:text-blue-300">
                    <p><strong>AI Analysis:</strong> {rationale}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <h3 className="font-semibold mb-2 text-center text-gray-800 dark:text-gray-200">New Template</h3>
                        <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
                            <SlideDisplay slideData={newSlide} />
                        </div>
                    </div>
                    <div>
                        <h3 className="font-semibold mb-2 text-center text-gray-800 dark:text-gray-200">Existing Template</h3>
                        <div className="aspect-video bg-gray-100 dark:bg-gray-800 rounded-lg overflow-hidden">
                            <SlideDisplay slideData={existingSlide} />
                        </div>
                    </div>
                </div>
            </main>
            <footer className="p-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                <button onClick={() => resolve('discard')} className="px-4 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 font-semibold text-sm text-red-500 dark:text-red-400">Discard New</button>
                <button onClick={() => resolve('replace')} className="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700/80 font-semibold text-sm">Replace Existing</button>
                <button onClick={() => resolve('keep')} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Keep Both</button>
            </footer>
        </Modal>
    );
};