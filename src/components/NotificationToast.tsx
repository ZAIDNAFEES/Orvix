import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2, AlertCircle, Info, XCircle, X } from 'lucide-react';

export const NotificationToast: React.FC = () => {
  const { notifications, clearNotifications } = useApp();

  if (notifications.length === 0) return null;

  const activeNotif = notifications[0];

  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
    info: <Info className="w-5 h-5 text-indigo-500" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-500" />,
    error: <XCircle className="w-5 h-5 text-rose-500" />,
  };

  const bgStyles = {
    success: 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800',
    info: 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800',
    warning: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800',
    error: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800',
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 max-w-sm w-full transition-all duration-300 transform translate-y-0">
      <div className={`p-4 rounded-xl border shadow-lg backdrop-blur-md flex items-start gap-3 ${bgStyles[activeNotif.type]}`}>
        <div className="mt-0.5 flex-shrink-0">{icons[activeNotif.type]}</div>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{activeNotif.title}</h4>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">{activeNotif.message}</p>
        </div>
        <button
          onClick={clearNotifications}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-md transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
