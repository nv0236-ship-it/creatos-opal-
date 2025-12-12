
import React, { useState } from 'react';
import { Modal } from './Modal';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { Icon } from './icons';

export const SignUpModal: React.FC = () => {
    const { isSignUpModalOpen, setIsSignUpModalOpen, setIsLoginModalOpen } = useUIContext();
    const { signup } = useUserContext();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    if (!isSignUpModalOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        
        try {
            await signup(name, email, password);
            setIsLoading(false);
            setIsSignUpModalOpen(false);
        } catch (err: any) {
            setError(err.message || "Signup failed");
            setIsLoading(false);
        }
    };

    const handleSwitchToLogin = () => {
        setIsSignUpModalOpen(false);
        setIsLoginModalOpen(true);
    };

    return (
        <Modal isOpen={isSignUpModalOpen} onClose={() => setIsSignUpModalOpen(false)} containerClassName="max-w-md" showCloseButton={true}>
            <div className="p-8 pt-12">
                <div className="flex flex-col items-center mb-6">
                    <div className="w-12 h-12 bg-violet-600 rounded-xl flex items-center justify-center mb-4 shadow-lg shadow-violet-500/30">
                        <Icon name="sparkles" className="w-6 h-6 text-white" />
                    </div>
                    <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Create an account</h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Join Creatos Opal today.</p>
                </div>

                {error && (
                    <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative mb-4 text-sm" role="alert">
                        <span className="block sm:inline">{error}</span>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 uppercase">Full Name</label>
                        <input 
                            type="text" 
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                            placeholder="John Doe"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 uppercase">Email</label>
                        <input 
                            type="email" 
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                            placeholder="you@example.com"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 uppercase">Password</label>
                        <input 
                            type="password" 
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white focus:ring-2 focus:ring-violet-500 outline-none transition-all"
                            placeholder="••••••••"
                        />
                    </div>
                    <button 
                        type="submit" 
                        disabled={isLoading}
                        className="w-full py-2.5 bg-violet-600 hover:bg-violet-500 text-white font-bold rounded-lg shadow-md transition-all transform active:scale-95 flex justify-center items-center"
                    >
                        {isLoading ? <Icon name="arrow-path" className="w-5 h-5 animate-spin" /> : 'Create Account'}
                    </button>
                </form>

                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Already have an account?{' '}
                        <button onClick={handleSwitchToLogin} className="font-bold text-violet-600 dark:text-violet-400 hover:underline">
                            Sign in
                        </button>
                    </p>
                </div>
            </div>
        </Modal>
    );
};
