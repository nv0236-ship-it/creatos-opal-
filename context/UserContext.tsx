
import React, { createContext, useContext } from 'react';
import type { UserProfile } from '../design-service';

export interface UserContextType {
    userProfile: UserProfile;
    isAuthenticated: boolean;
    isCloud: boolean; // Track if connected to cloud DB
    setIsCloud: React.Dispatch<React.SetStateAction<boolean>>;
    handleUpdateProfile: (updatedProfile: UserProfile) => void;
    consumeAiCredit: (featureName: string) => boolean;
    handleUpgradePrompt: (featureName: string) => void;
    login: (email: string) => Promise<void>;
    loginWithPassword: (email: string, password: string) => Promise<void>;
    loginWithGoogle: () => Promise<void>;
    loginWithGithub: () => Promise<void>;
    signup: (name: string, email: string, password: string) => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    logout: () => void;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider: React.FC<{ value: UserContextType, children: React.ReactNode }> = ({ value, children }) => (
    <UserContext.Provider value={value}>{children}</UserContext.Provider>
);

export const useUserContext = () => {
    const context = useContext(UserContext);
    if (context === undefined) {
        throw new Error('useUserContext must be used within a UserProvider');
    }
    return context;
};
