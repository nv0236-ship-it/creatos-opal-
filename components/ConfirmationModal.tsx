import React from 'react';
import { Modal } from './Modal';
import { useUIContext } from '../context/UIContext';
import { Icon } from './icons';

export const ConfirmationModal: React.FC = () => {
    const { confirmationModal, setConfirmationModal } = useUIContext();

    if (!confirmationModal || !confirmationModal.isOpen) {
        return null;
    }

    const handleClose = () => {
        setConfirmationModal(null);
    };

    const handleConfirm = () => {
        confirmationModal.onConfirm();
        handleClose();
    };

    return (
        <Modal isOpen={true} onClose={handleClose} containerClassName="max-w-md">
            <div className="p-6">
                <div className="flex items-start gap-4">
                    <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-yellow-100 dark:bg-yellow-800/50 sm:mx-0 sm:h-10 sm:w-10">
                        <Icon name="question-mark-circle" className="h-6 w-6 text-yellow-600 dark:text-yellow-300" />
                    </div>
                    <div className="mt-0 text-left">
                        <h3 className="text-lg leading-6 font-bold text-gray-900 dark:text-white" id="modal-title">
                            Are you sure?
                        </h3>
                        <div className="mt-2">
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                {confirmationModal.message}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-800/50 px-6 py-3 flex justify-end gap-3 rounded-b-xl">
                <button
                    type="button"
                    className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/80 dark:hover:bg-gray-700 font-semibold text-sm"
                    onClick={handleClose}
                >
                    Cancel
                </button>
                <button
                    type="button"
                    className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 font-semibold text-sm text-white"
                    onClick={handleConfirm}
                >
                    Confirm
                </button>
            </div>
        </Modal>
    );
};
