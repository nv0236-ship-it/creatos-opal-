
import { useState, useCallback, useRef } from 'react';
import { nanoid } from 'nanoid';
import type { View } from '../../design-service';
import type { BackgroundTask } from '../UIContext';

export const useUIState = () => {
    const [view, setView] = useState<View>('HOME');
    const [activeSubView, setActiveSubView] = useState<string | null>(null);
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
    const [isUpgradeModalOpen, setIsUpgradeModalOpen] = useState(false);
    const [upgradeModalFeatureName, setUpgradeModalFeatureName] = useState('');
    const [isAiCreateModalOpen, setIsAiCreateModalOpen] = useState(false);
    const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
    const [isSignUpModalOpen, setIsSignUpModalOpen] = useState(false);

    const [isPresenting, setIsPresenting] = useState(false);
    const [confirmationModal, setConfirmationModal] = useState<{ isOpen: boolean; message: string; onConfirm: () => void; } | null>(null);
    const [tasks, setTasks] = useState<BackgroundTask[]>([]);
    const [isInsertHubOpen, setIsInsertHubOpenState] = useState(false);
    const [insertHubInitialSection, setInsertHubInitialSection] = useState<string | null>(null);
    const [insertHubInitialSearchTerm, setInsertHubInitialSearchTerm] = useState<string | null>(null);
    const [isAddSlideModalOpen, setIsAddSlideModalOpen] = useState(false);
    const [addToKitState, setAddToKitState] = useState<{ templateId: string } | null>(null);
    const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
    const createMenuRef = useRef<HTMLDivElement>(null);

    const navigateTo = useCallback((view: View, subView?: any) => { 
        setView(view); 
        setActiveSubView(subView || null); 
    }, []);

    const addTask = useCallback((name: string, onCancel?: () => void): string => {
        const newTask: BackgroundTask = { id: nanoid(), name, status: 'pending', createdAt: Date.now(), onCancel };
        setTasks(prev => [...prev, newTask]);
        return newTask.id;
    }, []);

    const updateTask = useCallback((id: string, status: BackgroundTask['status'], message?: string) => {
        setTasks(prev => prev.map(task => task.id === id ? { ...task, status, message } : task));
    }, []);

    const clearTasks = useCallback(() => { 
        setTasks(tasks => tasks.filter(t => t.status === 'in-progress')); 
    }, []);

    const setIsInsertHubOpen = useCallback((isOpen: boolean, section?: string, searchTerm?: string) => {
        if (isOpen) {
            setInsertHubInitialSection(section || null);
            setInsertHubInitialSearchTerm(searchTerm || null);
        }
        setIsInsertHubOpenState(isOpen);
        if (!isOpen) {
            setInsertHubInitialSection(null);
            setInsertHubInitialSearchTerm(null);
        }
    }, []);

    return {
        view, setView,
        activeSubView, setActiveSubView,
        isSidebarCollapsed, setIsSidebarCollapsed,
        isProfileModalOpen, setIsProfileModalOpen,
        isUpgradeModalOpen, setIsUpgradeModalOpen,
        upgradeModalFeatureName, setUpgradeModalFeatureName,
        isAiCreateModalOpen, setIsAiCreateModalOpen,
        isLoginModalOpen, setIsLoginModalOpen,
        isSignUpModalOpen, setIsSignUpModalOpen,
        isPresenting, setIsPresenting,
        confirmationModal, setConfirmationModal,
        tasks, addTask, updateTask, clearTasks,
        isInsertHubOpen, setIsInsertHubOpen, insertHubInitialSection, insertHubInitialSearchTerm,
        isAddSlideModalOpen, setIsAddSlideModalOpen,
        addToKitState, setAddToKitState,
        isCreateMenuOpen, setIsCreateMenuOpen, createMenuRef,
        navigateTo,
        libraryInitialTab: 'my-library' as const
    };
};
