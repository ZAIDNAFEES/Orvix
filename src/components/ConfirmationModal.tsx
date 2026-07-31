import React, { useState } from 'react';
import { AlertTriangle, X, Loader2, Trash2 } from 'lucide-react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  requireTextConfirmation?: string;
  isLoading?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'danger',
  requireTextConfirmation,
  isLoading = false,
}) => {
  const [typedText, setTypedText] = useState('');

  if (!isOpen) return null;

  const isConfirmedDisabled =
    isLoading ||
    (requireTextConfirmation
      ? typedText.trim().toUpperCase() !== requireTextConfirmation.toUpperCase()
      : false);

  const handleConfirm = async () => {
    await onConfirm();
    setTypedText('');
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />,
          btn: 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/25',
          border: 'border-rose-500/20',
        };
      case 'warning':
        return {
          icon: <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />,
          btn: 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg shadow-amber-600/25',
          border: 'border-amber-500/20',
        };
      default:
        return {
          icon: <AlertTriangle className="w-5 h-5 text-indigo-400 shrink-0" />,
          btn: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/25',
          border: 'border-indigo-500/20',
        };
    }
  };

  const styles = getVariantStyles();

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150">
      <div className={`bg-[#121218] rounded-3xl max-w-md w-full p-6 border ${styles.border} shadow-2xl space-y-5 animate-in zoom-in-95 duration-150`}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-white/5 border border-white/10">
              {styles.icon}
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{description}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-1 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {requireTextConfirmation && (
          <div className="space-y-2">
            <p className="text-xs text-slate-300">
              Type <strong className="text-white font-mono">{requireTextConfirmation}</strong> below to proceed:
            </p>
            <input
              type="text"
              value={typedText}
              onChange={(e) => setTypedText(e.target.value)}
              placeholder={`Type ${requireTextConfirmation}`}
              className="w-full px-4 py-2.5 text-xs rounded-xl border border-white/10 bg-white/5 text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 font-mono"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 rounded-full text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={handleConfirm}
            disabled={isConfirmedDisabled}
            className={`px-5 py-2.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed ${styles.btn}`}
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
