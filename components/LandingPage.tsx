import React, { useState, useRef, useEffect } from 'react';
import type { Presentation } from '../design-service';
import { Icon } from './icons';
import { SlideDisplay } from './SlideDisplay';
import { INSPIRATION_PROMPTS } from '../design-service';
import { PromptInput } from './PromptInput';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';

const TemplateCard: React.FC<{
    item: Presentation;
    onClick: () => void;
}> = ({ item, onClick }) => {
    const firstSlide = item.slides[0];
    const name = item.name || 'Untitled';

    return (
        <div onClick={onClick} className="group cursor-pointer flex-shrink-0 w-80">
            <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden border-2 border-gray-700 group-hover:border-violet-500 transition-all duration-200 mb-3 shadow-lg group-hover:shadow-2xl group-hover:-translate-y-1">
                <div className="w-[400%] h-[400%] transform scale-[0.25] origin-top-left pointer-events-none bg-gray-800">
                    <SlideDisplay slideData={firstSlide} />
                </div>
            </div>
            <div>
                <h3 className="font-semibold text-white truncate group-hover:text-violet-400">{name}</h3>
                <p className="text-sm text-gray-400">{item.slides.length} slides</p>
            </div>
        </div>
    );
};

interface LandingPageProps {
    onEnter: (data: { prompt: string; file?: File; image?: { base64: string; mimeType: string } }, slideCount: 'auto' | number) => void;
    templates: Presentation[];
    onUseTemplate: (template: Presentation) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onEnter, templates, onUseTemplate }) => {
    const { setIsLoginModalOpen } = useUIContext();
    const { isAuthenticated, userProfile, logout } = useUserContext();
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);
    const [prompt, setPrompt] = useState('');
    const [slideCount, setSlideCount] = useState<'auto' | number>('auto');

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleSubmit = (data: { prompt: string; file?: File; image?: { base64: string; mimeType: string } }) => {
        onEnter({ ...data, prompt }, slideCount);
    };

    return (
        <div className="theme-dark w-screen h-screen font-sans flex flex-col bg-[#111827] text-white overflow-y-auto">
            <header className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-10">
                <div className="flex items-center gap-2">
                    <Icon name="sparkles" className="w-8 h-8 text-violet-400" />
                    <h1 className="text-xl font-bold text-white">Creatos Opal</h1>
                </div>
                <div className="flex items-center gap-4">
                    {isAuthenticated ? (
                        <div className="hidden md:flex items-center gap-4">
                             <span className="text-sm font-semibold text-gray-300">Welcome, {userProfile.name}</span>
                            <button onClick={logout} className="px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white transition-colors">
                                Sign Out
                            </button>
                        </div>
                    ) : (
                        <button onClick={() => setIsLoginModalOpen(true)} className="hidden md:block px-4 py-2 text-sm font-semibold text-gray-300 hover:text-white transition-colors">
                            Sign In
                        </button>
                    )}
                    <button onClick={() => onEnter({ prompt: '' }, 'auto')} className="hidden md:block px-4 py-2 text-sm font-bold bg-white text-gray-900 rounded-full hover:bg-gray-200 transition-colors">
                        {isAuthenticated ? 'Go to App' : 'Get Started'}
                    </button>
                    <div className="relative" ref={menuRef}>
                        <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="md:hidden p-2 text-gray-300 hover:text-white hover:bg-white/10 rounded-full">
                            <Icon name="ellipsis-vertical" className="w-6 h-6" />
                        </button>
                        {isMenuOpen && (
                            <div className="absolute top-full right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl p-2 animate-subtle-fade-in">
                                <ul>
                                    <li><a href="#" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-md">Features</a></li>
                                    <li><a href="#" className="block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-md">Pricing</a></li>
                                    <li className="my-1 h-px bg-gray-700"></li>
                                    {isAuthenticated ? (
                                        <>
                                            <li><span className="block px-3 py-2 text-sm text-gray-400 truncate">User: {userProfile.name}</span></li>
                                            <li><button onClick={logout} className="w-full text-left block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-md">Sign Out</button></li>
                                        </>
                                    ) : (
                                        <li><button onClick={() => setIsLoginModalOpen(true)} className="w-full text-left block px-3 py-2 text-sm text-gray-300 hover:bg-gray-700 rounded-md">Sign In</button></li>
                                    )}
                                    <li><button onClick={() => onEnter({ prompt: '' }, 'auto')} className="w-full text-left block px-3 py-2 text-sm text-white bg-violet-600 hover:bg-violet-500 rounded-md font-semibold mt-1">{isAuthenticated ? 'Go to App' : 'Get Started'}</button></li>
                                </ul>
                            </div>
                        )}
                    </div>
                </div>
            </header>

            <main className="flex-grow flex flex-col items-center justify-center p-8 text-center">
                <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
                    Create at the speed of thought
                </h1>
                <p className="text-gray-300 mt-4 max-w-2xl text-lg">Your vision. Our AI. A presentation in seconds</p>

                <div className="mt-10 w-full max-w-2xl">
                     <PromptInput
                        prompt={prompt}
                        onPromptChange={setPrompt}
                        onSubmit={handleSubmit}
                        isLoading={false}
                        placeholder="Describe the presentation you need, attach a file, or paste an image..."
                        showAttachButton={true}
                        fileInputAccept="image/*, .pdf, .doc, .docx, .xls, .xlsx, .ppt, .pptx, .txt, .md, text/plain, application/pdf, application/msword, application/vnd.openxmlformats-officedocument.wordprocessingml.document, application/vnd.ms-excel, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-powerpoint, application/vnd.openxmlformats-officedocument.presentationml.presentation"
                    />
                     <div className="mt-6 w-full overflow-hidden [mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]">
                        <div className="flex animate-scroll-suggestions hover:[animation-play-state:paused]">
                            {[...INSPIRATION_PROMPTS, ...INSPIRATION_PROMPTS].map((suggestion, index) => (
                                <button
                                    key={index}
                                    onClick={() => setPrompt(suggestion.text)}
                                    className="flex-shrink-0 flex items-center gap-2 mx-3 px-4 py-2 text-sm text-gray-300 bg-gray-800/60 rounded-full hover:bg-gray-700 hover:text-white transition-colors whitespace-nowrap"
                                >
                                    <Icon name={suggestion.icon} className="w-4 h-4 text-violet-400" />
                                    <span>{suggestion.text}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    {prompt && (
                        <div className="mt-6 flex items-center justify-center gap-4 animate-subtle-fade-in">
                            <span className="text-sm text-gray-400">Number of slides:</span>
                            <div className="flex items-center gap-2">
                                {(['auto', 1, 3, 5, 7, 10] as const).map((count) => (
                                    <button
                                        key={count}
                                        onClick={() => setSlideCount(count)}
                                        className={`px-3 py-1 text-xs font-semibold rounded-full transition-colors ${
                                            slideCount === count
                                                ? 'bg-violet-600 text-white'
                                                : 'bg-gray-700/50 text-gray-300 hover:bg-gray-600'
                                        }`}
                                    >
                                        {typeof count === 'string' ? 'Auto' : count}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <footer className="flex-shrink-0 w-full bg-black/30 backdrop-blur-lg border-t border-white/10 p-6">
                <div className="max-w-7xl mx-auto">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-200">Or, start with a popular template</h2>
                        <button onClick={() => onEnter({ prompt: '' }, 'auto')} className="text-sm font-semibold text-gray-400 hover:text-white">
                            Explore More →
                        </button>
                    </div>
                    <div className="flex gap-6 overflow-x-auto pb-4 -mx-6 px-6">
                        {templates.slice(0, 4).map(t => <TemplateCard key={t.id} item={t} onClick={() => onUseTemplate(t)} />)}
                        <div onClick={() => onEnter({ prompt: '' }, 'auto')} className="group cursor-pointer flex-shrink-0 w-80">
                            <div className="aspect-video bg-gray-800/50 rounded-lg border-2 border-dashed border-gray-600 group-hover:border-violet-500 transition-all duration-200 mb-3 shadow-lg group-hover:shadow-violet-500/20 group-hover:-translate-y-1 flex items-center justify-center">
                                <div className="text-gray-400 group-hover:text-violet-400 transition-colors text-center">
                                    <Icon name="collection" className="w-12 h-12 mx-auto" />
                                    <p className="mt-2 font-semibold">Explore All Templates</p>
                                </div>
                            </div>
                             <div>
                                <h3 className="font-semibold text-white truncate invisible">Placeholder</h3>
                                <p className="text-sm text-gray-400 invisible">Placeholder</p>
                            </div>
                        </div>
                    </div>
                </div>
            </footer>
        </div>
    );
};