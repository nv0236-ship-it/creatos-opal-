import React from 'react';
import { Icon } from './icons';
import { useUIContext } from '../context/UIContext';
import { useUserContext } from '../context/UserContext';
import { Modal } from './Modal';

export const UpgradeModal: React.FC = () => {
    const { isUpgradeModalOpen, setIsUpgradeModalOpen, upgradeModalFeatureName } = useUIContext();
    const { userProfile, handleUpdateProfile } = useUserContext();

    const onClose = () => setIsUpgradeModalOpen(false);

    const onUpgrade = () => {
        handleUpdateProfile({ ...userProfile, plan: 'pro' });
        onClose();
    };

    const benefits = [
        "Access all Premium templates",
        "Get 100 AI credits per month",
        "Priority support",
        "Advanced brand kit options"
    ];

    return (
        <Modal isOpen={isUpgradeModalOpen} onClose={onClose} containerClassName="bg-gradient-to-br from-[#1F2437] to-[#111827] border-violet-500/50 max-w-lg" showCloseButton={false}>
            <div className="flex flex-col items-center text-center p-8">
                <div className="p-4 bg-yellow-400/20 rounded-full border-2 border-yellow-400/50 mb-4">
                    <Icon name="crown" className="w-10 h-10 text-yellow-300" />
                </div>
                
                <h2 className="text-3xl font-bold text-white">Upgrade to Pro</h2>
                <p className="text-gray-300 mt-2">
                    To use {upgradeModalFeatureName || "this feature"}, please upgrade your plan.
                </p>

                <div className="my-6 w-full space-y-3 text-left">
                    {benefits.map((benefit, i) => (
                        <div key={i} className="flex items-center gap-3 bg-white/5 p-3 rounded-lg">
                            <Icon name="check-circle" className="w-6 h-6 text-green-400 flex-shrink-0" />
                            <span className="text-gray-200">{benefit}</span>
                        </div>
                    ))}
                </div>

                <button 
                    onClick={onUpgrade} 
                    className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-3 px-6 rounded-lg transition-transform hover:scale-105"
                >
                    Upgrade Now
                </button>
                <button onClick={onClose} className="mt-4 text-sm text-gray-500 hover:text-gray-300">
                    Maybe later
                </button>
            </div>
        </Modal>
    );
};