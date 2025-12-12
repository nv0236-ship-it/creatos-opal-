
import { useState, useCallback, useEffect } from 'react';
import type { UserProfile } from '../../design-service/types'; // Import from types to be safe
import { DEFAULT_AVATAR } from '../../design-service/assets'; // Import from assets file
import { supabase, checkConnection } from '../../services/supabaseClient';
import { setStorageAdapter } from '../../services/storageService';
import { SupabaseStorageAdapter } from '../../services/supabase-storage-adapter';
import { LocalStorageAdapter } from '../../services/local-storage-adapter';
import { CompositeStorageAdapter } from '../../services/composite-storage-adapter';

const LOCAL_ADMIN_KEY = 'creatos_local_admin_session';
const DATA_SOURCE_KEY = 'creatos_data_source';

export const useUserState = (onInsufficientCredits?: (feature: string) => void) => {
    const [userProfile, setUserProfile] = useState<UserProfile>({
        name: 'Guest User', jobRole: 'Designer', avatarUrl: DEFAULT_AVATAR, theme: 'dark', 
        communityScope: 'public', showThirdPartyTemplates: true, teamMembers: [], plan: 'free',
        aiCredits: 10, layoutGridStyle: { color: '#4b5563', width: 1, style: 'dashed' },
        developerMode: false,
    });
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isCloud, setIsCloud] = useState(false);
    const [loading, setLoading] = useState(true);

    const handleSession = async (session: any) => {
        setIsAuthenticated(true);
        
        // Check user preference for data source
        const preferredSource = localStorage.getItem(DATA_SOURCE_KEY);
        
        if (preferredSource === 'local') {
            console.log("Session found, but user prefers Local Storage.");
            setIsCloud(false);
            setStorageAdapter(new LocalStorageAdapter());
        } else {
            console.log("Session found, connecting to Cloud Storage.");
            setIsCloud(true); 
            setStorageAdapter(new SupabaseStorageAdapter(session.user.id));
        }
        
        try {
            // Fetch profile if it exists, otherwise use default
            // Using maybeSingle() to avoid error if no row exists yet
            const { data, error } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
            
            if (error) {
                console.warn("Error fetching profile:", error.message);
            }

            if (data) {
                 setUserProfile(prev => ({
                    ...prev,
                    name: data.full_name || prev.name,
                    plan: data.plan || prev.plan,
                    aiCredits: data.credits ?? prev.aiCredits,
                    // Check both is_admin boolean and role text for flexibility
                    isAdmin: data.is_admin || data.role === 'admin' || false,
                 }));
            } else {
                // SELF-HEALING: Profile missing despite active session (e.g. Google login w/o trigger).
                // Create it now.
                console.log("Profile missing for user, creating default profile...");
                const newProfile = {
                    id: session.user.id,
                    full_name: session.user.user_metadata.full_name || session.user.email?.split('@')[0] || 'New User',
                    avatar_url: session.user.user_metadata.avatar_url || DEFAULT_AVATAR,
                    email: session.user.email,
                    plan: 'free',
                    credits: 10,
                    updated_at: new Date().toISOString()
                };

                const { error: insertError } = await supabase.from('profiles').insert(newProfile);
                
                if (!insertError) {
                     setUserProfile(prev => ({
                        ...prev,
                        name: newProfile.full_name,
                        avatarUrl: newProfile.avatar_url,
                        plan: 'free' as any,
                        aiCredits: 10
                    }));
                } else {
                    console.error("Failed to auto-create profile:", insertError);
                    // Fallback to session metadata even if DB save failed, so UI works
                     if (session.user.user_metadata) {
                        setUserProfile(prev => ({
                            ...prev,
                            name: session.user.user_metadata.full_name || prev.name,
                            avatarUrl: session.user.user_metadata.avatar_url || prev.avatarUrl
                        }));
                    }
                }
            }
        } catch (e) {
            console.error("Failed to fetch/create user profile:", e);
        }
        setLoading(false);
    };

    useEffect(() => {
        const initSession = async () => {
            try {
                // 1. Fallback to Local Admin Backdoor immediately if present
                const localAdmin = localStorage.getItem(LOCAL_ADMIN_KEY);
                if (localAdmin) {
                    setIsAuthenticated(true);
                    setIsCloud(false); // Local Admin is offline
                    setUserProfile(JSON.parse(localAdmin));
                    setStorageAdapter(new LocalStorageAdapter());
                    setLoading(false);
                    return;
                }

                // 2. Check Supabase Session with Timeout
                // If Supabase is paused or network is down, getSession() might hang indefinitely.
                const sessionPromise = supabase.auth.getSession();
                const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("Timeout")), 5000));

                const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]) as any;

                if (session) {
                    await handleSession(session);
                } else {
                    // No session, default to local guest using Composite adapter to include community defaults
                    setStorageAdapter(new CompositeStorageAdapter());
                    setIsCloud(false);
                    setLoading(false);
                }
            } catch (err) {
                console.warn("Supabase session check failed or timed out (likely paused project or network issue). Defaulting to local storage.", err);
                setStorageAdapter(new CompositeStorageAdapter());
                setIsCloud(false);
                setLoading(false);
            }
        };

        initSession();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session) {
                handleSession(session);
            } else if (!localStorage.getItem(LOCAL_ADMIN_KEY)) {
                setIsAuthenticated(false);
                setIsCloud(false);
                setStorageAdapter(new CompositeStorageAdapter());
                setUserProfile(prev => ({ ...prev, name: 'Guest User', plan: 'free', isAdmin: false }));
                setLoading(false);
            }
        });
        return () => subscription.unsubscribe();
    }, []);

    const consumeAiCredit = useCallback((feature: string): boolean => {
        if (userProfile.developerMode || userProfile.isAdmin || userProfile.plan === 'pro' || userProfile.plan === 'enterprise') return true;

        if (userProfile.aiCredits > 0) {
            setUserProfile(p => ({ ...p, aiCredits: p.aiCredits - 1 }));
            return true;
        } else {
            if (onInsufficientCredits) {
                onInsufficientCredits(feature);
            }
            return false;
        }
    }, [userProfile.aiCredits, userProfile.plan, userProfile.developerMode, userProfile.isAdmin, onInsufficientCredits]);

    const handleUpdateProfile = useCallback((updatedProfile: UserProfile) => {
        setUserProfile(updatedProfile);
    }, []);

    const handleUpgradePrompt = useCallback((featureName: string) => {
        if (onInsufficientCredits) {
            onInsufficientCredits(featureName);
        }
    }, [onInsufficientCredits]);

    const login = useCallback(async (email: string) => {
        // Legacy mock login - keep for compatibility
        setIsAuthenticated(true);
        setIsCloud(false);
        setUserProfile(prev => ({
            ...prev,
            name: email.split('@')[0],
            plan: 'pro', 
            aiCredits: 100
        }));
    }, []);
    
    const loginWithPassword = useCallback(async (email: string, password: string) => {
        // BACKDOOR OFFLINE ADMIN CHECK (For pure local dev without Supabase)
        if (email === 'demo@opal.dev' && password === 'password123') {
            const adminProfile: UserProfile = { 
                ...userProfile, 
                name: 'Local Demo Admin', 
                jobRole: 'Admin', 
                plan: 'enterprise', 
                developerMode: true, 
                isAdmin: true, // Mark local admin as Admin too
                aiCredits: 9999,
                dataSource: 'local'
            };
            setUserProfile(adminProfile);
            setIsAuthenticated(true);
            setIsCloud(false); // Admin backdoor is always local
            setStorageAdapter(new LocalStorageAdapter()); // Keep admin local
            localStorage.setItem(LOCAL_ADMIN_KEY, JSON.stringify(adminProfile));
            return;
        }
        // Standard Supabase Login
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
             // DEV HELP: Handle "Email not confirmed" by allowing local access
             if (error.message.includes("Email not confirmed")) {
                 const proceed = window.confirm("Dev Mode: Email not confirmed. Do you want to log in as a local user (Cloud sync disabled)?");
                 if (proceed) {
                     const fallbackProfile: UserProfile = { 
                        ...userProfile, 
                        name: email.split('@')[0], 
                        jobRole: 'Admin', // Assume admin intent for dev
                        plan: 'pro', 
                        isAdmin: true, 
                        aiCredits: 100,
                        dataSource: 'local'
                    };
                    setUserProfile(fallbackProfile);
                    setIsAuthenticated(true);
                    setIsCloud(false);
                    setStorageAdapter(new LocalStorageAdapter());
                    return;
                 }
             }
             throw error;
        }
    }, [userProfile]);
    
    const loginWithGoogle = useCallback(async () => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin
            }
        });
        if (error) throw error;
    }, []);

    const loginWithGithub = useCallback(async () => {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'github',
            options: {
                redirectTo: window.location.origin
            }
        });
        if (error) throw error;
    }, []);

    const signup = useCallback(async (name: string, email: string, password: string) => {
        const { data, error } = await supabase.auth.signUp({
            email,
            password: password,
            options: { 
                data: { full_name: name },
                emailRedirectTo: window.location.origin // Dynamically set redirect to current environment
            }
        });
        if (error) throw error;
        
        // Check if we got a session immediately (Email confirmation disabled in Supabase)
        if (data.session) {
            await handleSession(data.session);
            // Ensure the local state reflects the name immediately
            setUserProfile(prev => ({ ...prev, name: name }));
        } else {
            // Standard flow: User must verify email. 
            // In Dev, we offer a bypass to keep things moving.
            const proceed = window.confirm("Signup successful! If you don't receive a confirmation email (common in dev), click OK to log in as a local user immediately.");
            if (proceed) {
                 const fallbackProfile: UserProfile = { 
                    ...userProfile, 
                    name: name, 
                    plan: 'free', 
                    isAdmin: false, 
                    aiCredits: 10,
                    dataSource: 'local'
                };
                setUserProfile(fallbackProfile);
                setIsAuthenticated(true);
                setIsCloud(false);
                setStorageAdapter(new CompositeStorageAdapter());
            }
        }
    }, [userProfile]);

    const resetPassword = useCallback(async (email: string) => {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: window.location.origin,
        });
        if (error) throw error;
    }, []);

    const logout = useCallback(async () => {
        localStorage.removeItem(LOCAL_ADMIN_KEY);
        // Clear preference on logout? Maybe not, keep preference.
        await supabase.auth.signOut();
        setIsAuthenticated(false);
        setIsCloud(false);
        window.location.reload();
    }, []);

    return {
        userProfile,
        setUserProfile,
        isAuthenticated,
        isCloud,
        setIsCloud,
        consumeAiCredit,
        handleUpdateProfile,
        handleUpgradePrompt,
        login,
        loginWithPassword,
        loginWithGoogle,
        loginWithGithub,
        signup,
        resetPassword,
        logout
    };
};
