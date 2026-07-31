import React, { useEffect, useState } from 'react';
import { PostVersion } from '../types';
import { useApp } from '../context/AppContext';
import { History, RotateCcw, Clock, Calendar, FileText, Loader2, X, AlertCircle } from 'lucide-react';

interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: string;
  onRestore: (version: PostVersion) => void;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  isOpen,
  onClose,
  postId,
  onRestore,
}) => {
  const { getPostVersions, addNotification } = useApp();
  const [versions, setVersions] = useState<PostVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [confirmVersion, setConfirmVersion] = useState<PostVersion | null>(null);

  useEffect(() => {
    if (isOpen && postId) {
      setLoading(true);
      getPostVersions(postId)
        .then((list) => {
          setVersions(list);
        })
        .catch((err) => {
          console.error('Failed to load version history:', err);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [isOpen, postId]);

  if (!isOpen) return null;

  const handleConfirmRestore = (ver: PostVersion) => {
    setRestoringId(ver.id);
    try {
      onRestore(ver);
      addNotification('success', 'Version Restored', 'Draft content reverted to selected version.');
      setConfirmVersion(null);
      onClose();
    } catch (err) {
      addNotification('error', 'Restore Failed', 'Unable to restore version.');
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <History className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Version History
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  Last 10 Revisions
                </span>
              </h3>
              <p className="text-xs text-slate-400">Revert draft or post changes to any saved checkpoint</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-3">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-400" />
              <p className="text-xs font-medium">Fetching revision checkpoints from Firestore...</p>
            </div>
          ) : versions.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center p-6 bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
              <History className="w-10 h-10 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-300">No Version Snapshots Found</p>
              <p className="text-xs text-slate-500 mt-1 max-w-sm">
                Versions are automatically saved as you edit content and media. Keep editing to create revisions.
              </p>
            </div>
          ) : (
            versions.map((ver, idx) => {
              const dt = new Date(ver.createdAt);
              const dateStr = dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
              const timeStr = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const mediaCount = ver.mediaUrls ? ver.mediaUrls.length : 0;

              return (
                <div
                  key={ver.id}
                  className="p-4 rounded-xl border border-slate-800 bg-slate-950/50 hover:border-slate-700 transition-all flex flex-col gap-3 group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 text-xs text-slate-400">
                      <span className="font-bold text-white px-2 py-0.5 rounded bg-slate-800 text-[11px]">
                        v{versions.length - idx}
                      </span>
                      <span className="flex items-center gap-1 text-slate-300 font-medium">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {dateStr}
                      </span>
                      <span className="flex items-center gap-1 text-slate-400">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {timeStr}
                      </span>
                      {mediaCount > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                          {mediaCount} {mediaCount === 1 ? 'Media Asset' : 'Media Assets'}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setConfirmVersion(ver)}
                      disabled={restoringId === ver.id}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm active:scale-95 disabled:opacity-50"
                    >
                      {restoringId === ver.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <RotateCcw className="w-3.5 h-3.5" />
                      )}
                      <span>Restore</span>
                    </button>
                  </div>

                  {/* Caption Preview */}
                  <div className="bg-slate-900/90 rounded-lg p-3 text-xs text-slate-200 border border-slate-800/80 font-normal leading-relaxed line-clamp-3">
                    {ver.content ? (
                      ver.content
                    ) : (
                      <span className="italic text-slate-500">No caption text saved in this version</span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Restore Confirmation Dialog Sub-Modal */}
        {confirmVersion && (
          <div className="p-4 bg-amber-500/10 border-t border-amber-500/30 flex items-center justify-between gap-3 animate-in fade-in duration-150">
            <div className="flex items-center gap-2.5 text-xs text-amber-200 font-medium">
              <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Restore revision from{' '}
                <strong className="text-white">
                  {new Date(confirmVersion.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </strong>
                ? Current unsaved editor text will be replaced.
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmVersion(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleConfirmRestore(confirmVersion)}
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition-colors flex items-center gap-1.5 shadow-sm"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Confirm Restore
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
