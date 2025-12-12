
import React, { useState, useRef, useEffect } from 'react';
import type { UserProfile } from '../design-service/types';
import { Icon } from './icons';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { useLibraryContext } from '../context/LibraryContext';
import { Modal } from './Modal';
import { ai } from '../design-service/gemini/core';
import { performBatchSync } from '../services/syncService';
import { setStorageAdapter, getLocalStorageAdapter, getRemoteStorageAdapter, clearAllData } from '../services/storageService';
import { DatabaseInstructionsModal } from './DatabaseInstructionsModal';

export const ProfileModal: React.FC = () => {
    const { isProfileModalOpen, setIsProfileModalOpen, setIsLoginModalOpen } = useUIContext();
    const { userProfile, handleUpdateProfile, isAuthenticated, logout, isCloud, setIsCloud } = useUserContext();

    const [profile, setProfile] = useState<UserProfile>(userProfile);
    const [teamEmailInput, setTeamEmailInput] = useState('');
    const avatarInputRef = useRef<HTMLInputElement>(null);

    // Connection Test State
    const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle');
    const [connectionError, setConnectionError] = useState<string | null>(null);

    // Sync State
    const [isSyncing, setIsSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState<string | null>(null);
    const [showDbInstructions, setShowDbInstructions] = useState(false);

    // Check API Key status safely
    const apiKeyStatus = React.useMemo(() => {
        const key = process.env.API_KEY;
        if (!key) return { status: 'Missing', color: 'text-red-500' };
        if (key === 'MISSING_API_KEY' || key === 'YOUR_GEMINI_API_KEY_HERE') return { status: 'Invalid Placeholder', color: 'text-red-500' };
        return { status: `Configured (Ends in ...${key.slice(-4)})`, color: 'text-green-500' };
    }, []);

    useEffect(() => {
        if (isProfileModalOpen) {
            setProfile(userProfile);
            setConnectionStatus('idle');
            setConnectionError(null);
            setSyncMessage(null);
        }
    }, [isProfileModalOpen, userProfile]);

    const onClose = () => setIsProfileModalOpen(false);

    const handleFieldChange = (field: keyof UserProfile, value: any) => {
        setProfile(prev => ({ ...prev, [field]: value }));
    };

    const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                handleFieldChange('avatarUrl', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleAddTeamMembers = () => {
        const emails = teamEmailInput.split(',').map(e => e.trim()).filter(e => e);
        if (emails.length === 0) return;

        const newEmails = emails.filter(e => !(profile.teamMembers || []).includes(e));
        handleFieldChange('teamMembers', [...(profile.teamMembers || []), ...newEmails]);
        setTeamEmailInput('');
    };

    const handleRemoveTeamMember = (emailToRemove: string) => {
        handleFieldChange('teamMembers', (profile.teamMembers || []).filter(e => e !== emailToRemove));
    };

    const handleSave = () => {
        handleUpdateProfile(profile);
        onClose();
    };
    
    const handleSignIn = () => {
        onClose();
        setIsLoginModalOpen(true);
    };
    
    const handleLogout = () => {
        logout();
        onClose();
    };

    const onPurchaseCredits = (amount: number) => {
        handleFieldChange('aiCredits', profile.aiCredits + amount);
    };

    const onUpgradePlan = () => {
        handleUpdateProfile({...profile, plan: 'pro' });
        onClose();
    };

    const handleTestConnection = async () => {
        setConnectionStatus('testing');
        setConnectionError(null);
        try {
            await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: { parts: [{ text: 'Hello' }] }
            });
            setConnectionStatus('success');
        } catch (e: any) {
            console.error("Connection Test Failed:", e);
            setConnectionStatus('error');
            let msg = e.message || "Unknown error";
            if (msg.includes("403")) msg = "Error 403: API Key is invalid or has no quota/permissions.";
            if (msg.includes("400")) msg = "Error 400: Bad Request (Invalid API Key format?).";
            if (msg.includes("API key not valid")) msg = "API Key not valid. Please check .env file.";
            setConnectionError(msg);
        }
    };

    const handleDataSourceSwitch = async (useCloud: boolean) => {
        if (!isAuthenticated && useCloud) {
            alert("Please sign in to use Cloud storage.");
            return;
        }

        try {
            // Save preference to localStorage so it persists on reload
            localStorage.setItem('creatos_data_source', useCloud ? 'cloud' : 'local');
            
            // Reload to apply the change fully via the UserState hook initialization logic
            if(confirm(`Switching to ${useCloud ? 'Cloud' : 'Local'} storage. The page will reload to apply changes.`)) {
                window.location.reload();
            }
        } catch (e) {
            console.error("Failed to switch adapter", e);
        }
    };

    const handleSync = async (direction: 'pull' | 'push') => {
        if (!isAuthenticated) return;
        
        const confirmMsg = direction === 'pull' 
            ? "This will OVERWRITE your local data with data from the Cloud. Are you sure?" 
            : "This will OVERWRITE your Cloud data with your local data. Are you sure?";
            
        if (!confirm(confirmMsg)) return;

        setIsSyncing(true);
        setSyncMessage("Syncing... please wait.");
        
        try {
            const stats = await performBatchSync(direction);
            setSyncMessage(`Sync Complete! Moved: ${stats.presentations} decks, ${stats.templates} templates, ${stats.assets} assets.`);
        } catch (e: any) {
            console.error("Sync failed", e);
            setSyncMessage(`Sync Failed: ${e.message}`);
        } finally {
            setIsSyncing(false);
        }
    };

    const handleClearLocalData = async () => {
        if (confirm("Are you sure you want to delete ALL local data? This includes all presentations, templates, and assets saved in your browser. This action cannot be undone.")) {
             await clearAllData();
             window.location.reload();
        }
    };
    
    const SettingRow: React.FC<{ label: string; description: string; children: React.ReactNode }> = ({ label, description, children }) => (
        <div className="flex justify-between items-start py-4 border-b border-gray-200 dark:border-gray-700 last:border-b-0">
            <div className="pr-4">
                <p className="font-semibold text-gray-900 dark:text-white">{label}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
            </div>
            <div className="flex-shrink-0">{children}</div>
        </div>
    );
    
    const ToggleSwitch: React.FC<{ checked: boolean; onChange: (checked: boolean) => void }> = ({ checked, onChange }) => (
        <button
            onClick={() => onChange(!checked)}
            className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${checked ? 'bg-violet-600' : 'bg-gray-300 dark:bg-gray-600'}`}
        >
            <span
                className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${checked ? 'translate-x-6' : 'translate-x-1'}`}
            />
        </button>
    );

    const CreditPurchaseButton: React.FC<{ amount: number, price: number }> = ({ amount, price }) => (
        <button onClick={() => onPurchaseCredits(amount)} className="flex-1 text-center p-3 bg-gray-100 dark:bg-gray-700/50 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
            <p className="font-bold text-lg text-violet-600 dark:text-violet-300">{amount}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">Credits</p>
            <p className="text-sm font-semibold mt-1 text-gray-800 dark:text-gray-200">${price}</p>
        </button>
    );

    return (
        <>
            <Modal isOpen={isProfileModalOpen} onClose={onClose} containerClassName="max-w-3xl">
                <div className="relative flex flex-col h-full">
                    <header className="p-6 pr-16 border-b border-gray-200 dark:border-gray-700">
                        <div className="flex justify-between items-start">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Profile</h2>
                                <p className="text-gray-500 dark:text-gray-400">Customize your application experience and preferences.</p>
                            </div>
                            <div className="flex items-center gap-2">
                                {isAuthenticated ? (
                                    <button onClick={handleLogout} className="text-sm font-semibold text-red-500 hover:text-red-600 dark:hover:text-red-400">
                                        Sign Out
                                    </button>
                                ) : (
                                     <button onClick={handleSignIn} className="px-4 py-2 text-sm font-semibold bg-violet-600 text-white rounded-lg hover:bg-violet-500">
                                        Sign In
                                    </button>
                                )}
                            </div>
                        </div>
                        {isAuthenticated && (
                            <div className="mt-2 flex gap-2">
                                <div className="inline-flex items-center gap-2 px-2 py-1 rounded bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                                    <div className={`w-2 h-2 rounded-full ${isCloud ? 'bg-green-500' : 'bg-orange-500'}`}></div>
                                    <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                                        Data Source: {isCloud ? 'Cloud (Supabase)' : 'Local Storage'}
                                    </span>
                                </div>
                                 {profile.isAdmin && (
                                    <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-violet-100 dark:bg-violet-900/30 border border-violet-200 dark:border-violet-700/50 text-violet-700 dark:text-violet-300">
                                        <Icon name="crown" className="w-3 h-3" />
                                        <span className="text-xs font-bold">System Admin</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </header>

                    <main className="p-6 flex-1 overflow-y-auto space-y-6">
                        {isAuthenticated && (
                            <section className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-xl border border-blue-100 dark:border-blue-800/50">
                                 <div className="flex items-center justify-between mb-3">
                                     <div className="flex items-center gap-2">
                                         <Icon name="database" className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                                         <h3 className="font-bold text-gray-900 dark:text-white">Data Synchronization</h3>
                                     </div>
                                     <button 
                                         onClick={() => setShowDbInstructions(true)}
                                         className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                                         title="View Database SQL Schema"
                                     >
                                         <Icon name="code-bracket" className="w-3 h-3" /> Schema
                                     </button>
                                 </div>
                                 
                                 <div className="grid grid-cols-2 gap-4">
                                     <div>
                                         <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">Active Source</label>
                                         <div className="flex bg-white dark:bg-gray-900 p-1 rounded-lg border border-gray-200 dark:border-gray-700">
                                             <button 
                                                onClick={() => handleDataSourceSwitch(false)}
                                                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${!isCloud ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                             >
                                                 Local (Dev)
                                             </button>
                                             <button 
                                                onClick={() => handleDataSourceSwitch(true)}
                                                className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-colors ${isCloud ? 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300' : 'text-gray-500 hover:text-gray-700 dark:text-gray-400'}`}
                                             >
                                                 Cloud
                                             </button>
                                         </div>
                                     </div>
                                     
                                     <div>
                                         <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2 uppercase tracking-wider">Sync Actions</label>
                                         <div className="flex gap-2">
                                             <button 
                                                onClick={() => handleSync('pull')}
                                                disabled={isSyncing}
                                                className="flex-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg py-1.5 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
                                                title="Download Cloud data to Local"
                                            >
                                                 <Icon name="arrow-down" className="w-3 h-3" /> Pull
                                             </button>
                                             <button 
                                                onClick={() => handleSync('push')}
                                                disabled={isSyncing}
                                                className="flex-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg py-1.5 text-xs font-semibold flex items-center justify-center gap-1 disabled:opacity-50"
                                                title="Upload Local data to Cloud"
                                            >
                                                 <Icon name="arrow-up" className="w-3 h-3" /> Push
                                             </button>
                                         </div>
                                     </div>
                                 </div>
                                 
                                 {syncMessage && (
                                     <div className="mt-3 text-xs text-center p-2 bg-white/50 dark:bg-black/20 rounded border border-blue-200 dark:border-blue-900/30 text-blue-800 dark:text-blue-300">
                                         {isSyncing && <Icon name="arrow-path" className="w-3 h-3 inline animate-spin mr-2" />}
                                         {syncMessage}
                                     </div>
                                 )}
                            </section>
                        )}

                        <section className="flex items-center gap-6 pb-6 border-b border-gray-200 dark:border-gray-700">
                            <div className="relative group">
                                <img src={profile.avatarUrl} alt="User avatar" className="w-24 h-24 rounded-full object-cover" />
                                <button 
                                    onClick={() => avatarInputRef.current?.click()}
                                    className="absolute inset-0 bg-black/50 rounded-full flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    Change
                                </button>
                                <input type="file" ref={avatarInputRef} onChange={handleAvatarUpload} className="hidden" accept="image/*"/>
                            </div>
                            <div className="flex-1">
                                <label htmlFor="profileName" className="text-sm font-semibold text-gray-500 dark:text-gray-400">Name</label>
                                <input
                                    id="profileName"
                                    type="text"
                                    value={profile.name}
                                    onChange={(e) => handleFieldChange('name', e.target.value)}
                                    className="w-full text-2xl font-bold bg-transparent border-none focus:ring-0 p-0 mt-1 text-gray-900 dark:text-white"
                                />
                            </div>
                        </section>
                        
                        <section>
                             <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">System Status</h3>
                             <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg space-y-3">
                                 <div className="flex justify-between items-center">
                                     <span className="text-sm text-gray-600 dark:text-gray-400">Google Gemini API Key</span>
                                     <span className={`text-sm font-mono font-bold ${apiKeyStatus.color}`}>
                                         {apiKeyStatus.status}
                                     </span>
                                 </div>
                                 
                                 <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Connection Test</span>
                                    <button 
                                        onClick={handleTestConnection}
                                        disabled={connectionStatus === 'testing'}
                                        className="px-3 py-1.5 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white text-xs font-bold rounded-md transition-colors flex items-center gap-2"
                                    >
                                        {connectionStatus === 'testing' && <Icon name="arrow-path" className="w-3 h-3 animate-spin" />}
                                        {connectionStatus === 'testing' ? 'Testing...' : 'Test Now'}
                                    </button>
                                 </div>

                                 {connectionStatus === 'success' && (
                                     <div className="p-2 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 text-xs rounded border border-green-200 dark:border-green-900/50 flex items-center gap-2">
                                         <Icon name="check-circle" className="w-4 h-4" />
                                         API Connection Successful!
                                     </div>
                                 )}

                                 {(connectionStatus === 'error' || apiKeyStatus.status.includes('Missing')) && (
                                     <div className="p-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs rounded border border-red-200 dark:border-red-900/50">
                                         <div className="flex items-start gap-2">
                                             <Icon name="x" className="w-4 h-4 flex-shrink-0 mt-0.5" />
                                             <div>
                                                <p className="font-bold mb-1">Connection Failed</p>
                                                <p>{connectionError || "Ensure you have a .env file with API_KEY=..."}</p>
                                             </div>
                                         </div>
                                     </div>
                                 )}
                             </div>
                        </section>

                        <section>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Settings</h3>
                            <SettingRow label="Light Appearance" description="Switch between light and dark themes.">
                                <ToggleSwitch checked={profile.theme === 'light'} onChange={(checked) => handleFieldChange('theme', checked ? 'light' : 'dark')} />
                            </SettingRow>
                        </section>
                        
                         <section>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Team Members</h3>
                            <div className="flex gap-2 mb-4">
                                <input
                                    type="email"
                                    value={teamEmailInput}
                                    onChange={e => setTeamEmailInput(e.target.value)}
                                    onKeyDown={e => e.key === 'Enter' && handleAddTeamMembers()}
                                    placeholder="Enter email addresses to invite..."
                                    className="w-full bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg p-2 text-gray-900 dark:text-white placeholder:text-gray-500 focus:ring-1 focus:ring-violet-500"
                                 />
                                 <button onClick={handleAddTeamMembers} className="px-4 py-2 rounded-lg bg-gray-200 hover:bg-gray-300 font-semibold text-sm text-gray-800 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white">Add</button>
                            </div>
                            <ul className="space-y-2">
                                 {(profile.teamMembers || []).map(email => (
                                    <li key={email} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                                        <span className="text-gray-800 dark:text-gray-200">{email}</span>
                                        <button onClick={() => handleRemoveTeamMember(email)} className="text-sm font-semibold text-red-500 dark:text-red-400 hover:underline">Remove</button>
                                    </li>
                                 ))}
                            </ul>
                        </section>
                        
                        <section>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Plan & Billing</h3>
                            <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg flex justify-between items-center mb-4">
                                <div>
                                    <p className="font-semibold text-gray-900 dark:text-white">Your current plan is <span className="capitalize text-violet-600 dark:text-violet-300">{profile.plan}</span></p>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">{profile.plan === 'pro' ? 'You have access to all premium features.' : 'Upgrade to unlock more features.'}</p>
                                </div>
                                {profile.plan === 'free' && <button onClick={onUpgradePlan} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Upgrade to Pro</button>}
                            </div>
                             <div className="p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg">
                                <p className="font-semibold text-gray-900 dark:text-white">You have <span className="text-violet-600 dark:text-violet-300">{profile.aiCredits}</span> AI Credits</p>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">Purchase more to continue using AI generation features.</p>
                                <div className="flex gap-3">
                                    <CreditPurchaseButton amount={50} price={5} />
                                    <CreditPurchaseButton amount={100} price={9} />
                                    <CreditPurchaseButton amount={250} price={20} />
                                </div>
                            </div>
                        </section>
                        
                        <section>
                             <h3 className="text-xl font-bold text-red-600 dark:text-red-400 mb-2">Danger Zone</h3>
                             <div className="p-4 bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30 rounded-lg">
                                <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                                    If you are working offline without a database, you can reset the local storage to delete all created templates, presentations, and assets.
                                </p>
                                <button 
                                    onClick={handleClearLocalData}
                                    className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-sm transition-colors flex items-center gap-2"
                                >
                                    <Icon name="trash" className="w-4 h-4" />
                                    Factory Reset (Clear All Local Data)
                                </button>
                             </div>
                        </section>

                    </main>

                    <footer className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
                        <button onClick={onClose} className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm">Cancel</button>
                        <button onClick={handleSave} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white">Save Changes</button>
                    </footer>
                </div>
            </Modal>
            {showDbInstructions && <DatabaseInstructionsModal isOpen={showDbInstructions} onClose={() => setShowDbInstructions(false)} />}
        </>
    );
};
