
import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { Icon } from './icons';
import { DatabaseInstructionsModal } from './DatabaseInstructionsModal'; // Import new component

type ViewState = 'login' | 'forgot-password';

export const LoginModal: React.FC = () => {
    const { isLoginModalOpen, setIsLoginModalOpen, setIsSignUpModalOpen } = useUIContext();
    const { loginWithPassword, loginWithGoogle, loginWithGithub, resetPassword } = useUserContext();
    const [view, setView] = useState<ViewState>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    const [currentUrl, setCurrentUrl] = useState('');
    const [copyFeedback, setCopyFeedback] = useState(false);
    const [showDbInstructions, setShowDbInstructions] = useState(false); // State for DB Modal

    useEffect(() => {
        if (typeof window !== 'undefined') {
            setCurrentUrl(window.location.origin);
        }
    }, []);

    if (!isLoginModalOpen) return null;

    const resetState = () => {
        setEmail('');
        setPassword('');
        setError(null);
        setSuccessMessage(null);
        setIsLoading(false);
        setView('login');
    };

    const handleClose = () => {
        resetState();
        setIsLoginModalOpen(false);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);
        
        try {
            if (view === 'login') {
                await loginWithPassword(email, password);
                handleClose();
            } else {
                await resetPassword(email);
                setSuccessMessage("Password reset link sent! Check your email.");
            }
        } catch (err: any) {
            setError(err.message || "Action failed");
        } finally {
            setIsLoading(false);
        }
    };

    const handleLocalDevLogin = async () => {
        setIsLoading(true);
        try {
            await loginWithPassword('demo@opal.dev', 'password123');
            handleClose();
        } catch (err) {
            setError("Dev login failed");
        } finally {
            setIsLoading(false);
        }
    };

    const handleSupabaseTestLogin = async (role: 'admin' | 'user') => {
        setIsLoading(true);
        const testEmail = role === 'admin' ? 'admin@test.com' : 'user@test.com';
        try {
            await loginWithPassword(testEmail, 'password123');
            handleClose();
        } catch (err: any) {
            setError(`Failed to login as ${role}. Ensure user exists in Supabase. (${err.message})`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleGoogleLogin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            await loginWithGoogle();
        } catch (err: any) {
            setError(err.message || "Google login failed");
            setIsLoading(false);
        }
    };

    const handleGithubLogin = async () => {
        setIsLoading(true);
        setError(null);
        try {
            await loginWithGithub();
        } catch (err: any) {
            setError(err.message || "GitHub login failed");
            setIsLoading(false);
        }
    };

    const handleSwitchToSignUp = () => {
        handleClose();
        setIsSignUpModalOpen(true);
    };

    const copyUrl = () => {
        navigator.clipboard.writeText(currentUrl);
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
    };

    return (
        <>
            <Modal isOpen={isLoginModalOpen} onClose={handleClose} containerClassName="max-w-md" showCloseButton={true}>
                <div className="p-8 pt-12">
                    <div className="flex flex-col items-center mb-6">
                        <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-violet-500/30">
                            <Icon name="sparkles" className="w-6 h-6 text-white" />
                        </div>
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                            {view === 'login' ? 'Welcome back' : 'Reset Password'}
                        </h2>
                    </div>

                    {/* Dev Environment Warning & Role Switcher */}
                    {view === 'login' && (
                        <div className="mb-6 p-3 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg text-xs text-amber-800 dark:text-amber-200">
                            <div className="flex items-center gap-2 font-bold mb-2">
                                <Icon name="lightbulb" className="w-4 h-4" />
                                <span>Preview / Dev Mode Tools</span>
                            </div>
                            
                            <button 
                                onClick={() => setShowDbInstructions(true)}
                                className="w-full py-2 mb-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/40 dark:hover:bg-blue-800 text-blue-800 dark:text-blue-200 font-bold rounded flex items-center justify-center gap-2 transition-colors border border-blue-200 dark:border-blue-800"
                            >
                                <Icon name="gear" className="w-3 h-3" />
                                <span>Get Database Setup SQL</span>
                            </button>

                            <p className="mb-3">Social Login may not work in preview. Use these test accounts:</p>
                            
                            <div className="grid grid-cols-2 gap-2 mb-2">
                                <button 
                                    onClick={() => handleSupabaseTestLogin('admin')}
                                    disabled={isLoading}
                                    className="py-2 bg-amber-200 dark:bg-amber-800 hover:bg-amber-300 dark:hover:bg-amber-700 text-amber-900 dark:text-white font-bold rounded flex items-center justify-center gap-2 transition-colors border border-amber-300 dark:border-amber-600"
                                >
                                    <Icon name="crown" className="w-3 h-3" />
                                    <span>Test Admin</span>
                                </button>
                                <button 
                                    onClick={() => handleSupabaseTestLogin('user')}
                                    disabled={isLoading}
                                    className="py-2 bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-800 text-amber-900 dark:text-white font-bold rounded flex items-center justify-center gap-2 transition-colors border border-amber-200 dark:border-amber-700"
                                >
                                    <Icon name="user" className="w-3 h-3" />
                                    <span>Test User</span>
                                </button>
                            </div>
                            <button 
                                onClick={handleLocalDevLogin}
                                disabled={isLoading}
                                className="w-full py-1.5 bg-transparent hover:bg-amber-100 dark:hover:bg-amber-900/30 text-amber-700 dark:text-amber-300 font-semibold rounded flex items-center justify-center gap-2 transition-colors text-[10px]"
                            >
                                <span>Offline Local Demo Mode</span>
                            </button>
                        </div>
                    )}

                    {error && (
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4 text-sm" role="alert">
                            <span className="block sm:inline">{error}</span>
                        </div>
                    )}
                    
                    {successMessage && (
                        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative mb-4 text-sm" role="alert">
                            <span className="block sm:inline">{successMessage}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 uppercase">Email</label>
                            <input 
                                type="text" 
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                                placeholder="you@example.com"
                            />
                        </div>
                        
                        {view === 'login' && (
                            <div>
                                <div className="flex justify-between items-center mb-1">
                                    <label className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase">Password</label>
                                    <button 
                                        type="button" 
                                        onClick={() => { setView('forgot-password'); setError(null); }}
                                        className="text-xs text-violet-600 dark:text-violet-400 hover:underline"
                                    >
                                        Forgot password?
                                    </button>
                                </div>
                                <input 
                                    type="password" 
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                                    placeholder="••••••••"
                                />
                            </div>
                        )}
                        
                        <button 
                            type="submit" 
                            disabled={isLoading}
                            className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-lg shadow-md transition-all transform active:scale-95 flex justify-center items-center"
                        >
                            {isLoading ? <Icon name="arrow-path" className="w-5 h-5 animate-spin" /> : (view === 'login' ? 'Sign In' : 'Send Reset Link')}
                        </button>
                        
                        {view === 'login' && (
                            <>
                                <div className="relative my-4">
                                    <div className="absolute inset-0 flex items-center">
                                        <div className="w-full border-t border-gray-300 dark:border-gray-600"></div>
                                    </div>
                                    <div className="relative flex justify-center text-sm">
                                        <span className="px-2 bg-white dark:bg-[#1F2437] text-gray-500">Or continue with</span>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={handleGoogleLogin}
                                    disabled={isLoading}
                                    className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-white font-medium text-sm"
                                >
                                    <svg className="w-5 h-5" viewBox="0 0 24 24">
                                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                                    </svg>
                                    Sign in with Google
                                </button>
                                <button
                                    type="button"
                                    onClick={handleGithubLogin}
                                    disabled={isLoading}
                                    className="w-full flex items-center justify-center gap-3 px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-white font-medium text-sm mt-3"
                                >
                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" />
                                    </svg>
                                    Sign in with GitHub
                                </button>
                            </>
                        )}
                        
                        {view === 'forgot-password' && (
                            <button 
                                type="button"
                                onClick={() => { setView('login'); setError(null); setSuccessMessage(null); }}
                                className="w-full py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                            >
                                Back to Sign In
                            </button>
                        )}
                    </form>

                    {view === 'login' && (
                        <>
                            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                    Don't have an account?{' '}
                                    <button onClick={handleSwitchToSignUp} className="font-bold text-violet-600 dark:text-violet-400 hover:underline">
                                        Sign up
                                    </button>
                                </p>
                            </div>
                            
                            {/* Configuration Helper */}
                            <div className="mt-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg text-xs text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700">
                                <div className="flex items-center gap-2 mb-2">
                                    <Icon name="gear" className="w-4 h-4 text-violet-500" />
                                    <span className="font-bold text-gray-800 dark:text-gray-200">Configuration Helper</span>
                                </div>
                                <p className="mb-2">For deployment, add this URL to <strong>Supabase Auth -&gt; URL Configuration</strong> as the Site URL.</p>
                                <div className="flex items-center gap-2 bg-white dark:bg-black/20 p-1.5 rounded border border-gray-200 dark:border-gray-700">
                                    <code className="flex-1 font-mono truncate select-all text-violet-600 dark:text-violet-300">
                                        {currentUrl}
                                    </code>
                                    <button 
                                        onClick={copyUrl}
                                        className="p-1 hover:bg-gray-100 dark:hover:bg-white/10 rounded text-gray-500 hover:text-gray-700 dark:hover:text-white transition-colors relative"
                                        title="Copy to clipboard"
                                    >
                                        {copyFeedback ? <Icon name="check" className="w-4 h-4 text-green-500" /> : <Icon name="copy" className="w-4 h-4" />}
                                    </button>
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </Modal>
            {showDbInstructions && <DatabaseInstructionsModal isOpen={showDbInstructions} onClose={() => setShowDbInstructions(false)} />}
        </>
    );
};
