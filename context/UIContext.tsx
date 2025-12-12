
import React, { createContext, useContext } from 'react';
import type { View } from '../design-service';

export interface BackgroundTask {
    id: string;
    name: string;
    status: 'pending' | 'in-progress' | 'completed' | 'failed';
    createdAt: number;
    message?: string;
    onCancel?: () => void;
}

export interface UIContextType {
    view: View;
    setView: (view: View) => void;
    activeSubView: string | null;
    isPresenting: boolean;
    setIsPresenting: (isPresenting: boolean) => void;
    isSidebarCollapsed: boolean;
    setIsSidebarCollapsed: (collapsed: boolean) => void;
    
    // Modals
    isProfileModalOpen: boolean;
    setIsProfileModalOpen: (isOpen: boolean) => void;
    isUpgradeModalOpen: boolean;
    setIsUpgradeModalOpen: (isOpen: boolean) => void;
    upgradeModalFeatureName: string;
    isCreateMenuOpen: boolean;
    setIsCreateMenuOpen: (isOpen: boolean) => void;
    isAiCreateModalOpen: boolean;
    setIsAiCreateModalOpen: (isOpen: boolean) => void;
    isLoginModalOpen: boolean;
    setIsLoginModalOpen: (isOpen: boolean) => void;
    isSignUpModalOpen: boolean;
    setIsSignUpModalOpen: (isOpen: boolean) => void;

    createMenuRef: React.RefObject<HTMLDivElement>;
    libraryInitialTab: 'my-library' | 'community';
    addToKitState: { templateId: string } | null;
    setAddToKitState: (state: { templateId: string } | null) => void;
    
    navigateTo: (view: View, subView?: any) => void;

    confirmationModal: {
        isOpen: boolean;
        message: string;
        onConfirm: () => void;
    } | null;
    setConfirmationModal: (state: { isOpen: boolean; message: string; onConfirm: () => void; } | null) => void;
    
    tasks: BackgroundTask[];
    addTask: (name: string, onCancel?: () => void) => string;
    updateTask: (id: string, status: BackgroundTask['status'], message?: string) => void;
    clearTasks: () => void;

    isInsertHubOpen: boolean;
    setIsInsertHubOpen: (isOpen: boolean, section?: string, searchTerm?: string) => void;
    insertHubInitialSection: string | null;
    insertHubInitialSearchTerm: string | null;
    isAddSlideModalOpen: boolean;
    setIsAddSlideModalOpen: (isOpen: boolean) => void;
    setUpgradeModalFeatureName: (name: string) => void;
}

const UIContext = createContext<UIContextType | undefined>(undefined);

export { UIContext };

export const UIProvider: React.FC<{ value: UIContextType, children: React.ReactNode }> = ({ value, children }) => (
    <UIContext.Provider value={value}>{children}</UIContext.Provider>
);

export const useUIContext = () => {
    const context = useContext(UIContext);
    if (context === undefined) {
        throw new Error('useUIContext must be used within an UIProvider');
    }
    return context;
};
