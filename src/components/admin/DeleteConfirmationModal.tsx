'use client';

import React, { useState, useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteConfirmationModalProps {
  isOpen: boolean;
  entityType: 'PROJECT' | 'ACHIEVEMENT';
  entityTitle: string;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export const DeleteConfirmationModal: React.FC<DeleteConfirmationModalProps> = ({
  isOpen,
  entityType,
  entityTitle,
  isDeleting,
  onClose,
  onConfirm,
}) => {
  const [confirmInput, setConfirmInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setConfirmInput('');
      setErrorMsg('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isDeleteEnabled = confirmInput.trim() === 'DELETE' && !isDeleting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDeleteEnabled) return;
    setErrorMsg('');
    try {
      await onConfirm();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to delete item');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm select-none"
    >
      <div className="w-full max-w-lg bg-white rounded-xl border border-black/15 shadow-2xl overflow-hidden transition-transform duration-200">
        {/* Modal Header */}
        <div className="p-6 bg-red-50 border-b border-red-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-red-100 border border-red-300 flex items-center justify-center text-red-700 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 id="delete-modal-title" className="text-base font-extrabold text-red-950 uppercase tracking-tight">
                DELETE {entityType}?
              </h3>
              <p className="text-[11px] font-mono text-red-700">
                Permanent Destructive Operation
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="p-1 text-neutral-500 hover:text-neutral-900 rounded-md hover:bg-black/5 disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-red-100 border border-red-300 text-red-900 text-xs font-mono rounded-lg">
              {errorMsg}
            </div>
          )}

          <div className="space-y-2">
            <p className="text-xs font-mono text-neutral-600 uppercase tracking-wider">
              You are about to permanently delete:
            </p>
            <div className="p-3.5 bg-neutral-100 rounded-lg border border-black/10 font-bold text-neutral-950 text-sm break-words">
              &ldquo;{entityTitle}&rdquo;
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed pt-1">
              This action will remove the {entityType.toLowerCase()} and its associated media files permanently. This action cannot be undone.
            </p>
          </div>

          {/* Typing Confirmation Requirement */}
          <div className="pt-2 border-t border-black/10 space-y-2">
            <label className="block text-xs font-mono font-bold text-neutral-800 uppercase">
              Type <span className="text-red-700 underline">DELETE</span> to confirm
            </label>
            <input
              type="text"
              value={confirmInput}
              onChange={(e) => setConfirmInput(e.target.value)}
              disabled={isDeleting}
              placeholder="DELETE"
              className="w-full px-4 py-2.5 border border-black/20 rounded-lg text-sm font-mono font-semibold focus:outline-none focus:border-red-600 disabled:opacity-50"
              autoFocus
            />
          </div>

          {/* Modal Footer Buttons */}
          <div className="pt-4 border-t border-black/10 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="px-5 py-2.5 bg-neutral-100 border border-black/15 rounded-md text-xs font-mono font-bold text-neutral-800 uppercase hover:bg-neutral-200 transition-colors disabled:opacity-50"
            >
              CANCEL
            </button>

            <button
              type="submit"
              disabled={!isDeleteEnabled}
              className={`px-6 py-2.5 rounded-md text-xs font-mono font-bold uppercase transition-colors shadow-sm ${
                isDeleteEnabled
                  ? 'bg-red-600 hover:bg-red-700 text-white cursor-pointer'
                  : 'bg-neutral-200 text-neutral-400 cursor-not-allowed border border-neutral-300'
              }`}
            >
              {isDeleting ? 'DELETING...' : `DELETE ${entityType}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
