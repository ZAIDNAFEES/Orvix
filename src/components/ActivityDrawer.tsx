import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { PublishJob } from '../types';
import { 
  Activity, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ExternalLink, 
  RotateCcw, 
  X, 
  Send, 
  Info
} from 'lucide-react';

interface ActivityDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ActivityDrawer: React.FC<ActivityDrawerProps> = ({ isOpen, onClose }) => {
  const { 
    publishJobs, 
    activityLogs, 
    retryPublishJob, 
    posts 
  } = useApp();

  const [activeTab, setActiveTab] = useState<'queue' | 'activity'>('queue');
  const [isRetryingMap, setIsRetryingMap] = useState<Record<string, boolean>>({});

  if (!isOpen) return null;

  const handleRetryJob = async (job: PublishJob) => {
    setIsRetryingMap((prev) => ({ ...prev, [job.jobId]: true }));
    try {
      await retryPublishJob(job);
    } finally {
      setIsRetryingMap((prev) => ({ ...prev, [job.jobId]: false }));
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-[#121218] border-l border-white/10 shadow-2xl flex flex-col">
          
          {/* Header */}
          <div className="p-5 border-b border-white/10 flex items-center justify-between bg-[#0A0A0F]/80">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                  Publishing & Activity
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </h2>
                <p className="text-[11px] text-slate-400">Live dispatch status & system logs</p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Subtabs */}
          <div className="flex items-center gap-1 p-3 border-b border-white/10 bg-[#0A0A0F]">
            <button
              onClick={() => setActiveTab('queue')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'queue'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              Queue Jobs ({publishJobs.length})
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                activeTab === 'activity'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Audit Trail ({activityLogs.length})
            </button>
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {activeTab === 'queue' && (
              <>
                {publishJobs.length === 0 ? (
                  <div className="p-8 text-center space-y-2 text-slate-400 my-12">
                    <Clock className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs font-semibold">No publishing jobs yet</p>
                    <p className="text-[11px] text-slate-500">
                      When you publish posts, real-time status and logs will appear here.
                    </p>
                  </div>
                ) : (
                  publishJobs.map((job) => {
                    const linkedPost = posts.find((p) => p.id === job.postId);

                    return (
                      <div
                        key={job.jobId}
                        className="p-4 rounded-2xl bg-[#181822] border border-white/10 space-y-2.5 text-xs shadow-md"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-white">
                            Job #{job.jobId.slice(-6)}
                          </span>

                          {/* Status */}
                          {job.status === 'published' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3" /> Published
                            </span>
                          )}
                          {job.status === 'publishing' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
                              <RefreshCw className="w-3 h-3 animate-spin" /> Publishing...
                            </span>
                          )}
                          {job.status === 'failed' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              <XCircle className="w-3 h-3" /> Failed
                            </span>
                          )}
                        </div>

                        <p className="text-slate-300 font-medium line-clamp-2 bg-[#0A0A0F] p-2 rounded-xl text-[11px]">
                          {linkedPost?.content || 'Post content'}
                        </p>

                        {job.error && (
                          <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[10px]">
                            {job.error}
                          </div>
                        )}

                        {job.publishedUrl && (
                          <a
                            href={job.publishedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-400 hover:underline"
                          >
                            View Post <ExternalLink className="w-3 h-3" />
                          </a>
                        )}

                        {job.status === 'failed' && (
                          <div className="pt-2 flex items-center justify-end">
                            <button
                              onClick={() => handleRetryJob(job)}
                              disabled={isRetryingMap[job.jobId] || (job.retryCount || 0) >= 3}
                              className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-500 text-white flex items-center gap-1"
                            >
                              <RotateCcw className={`w-3 h-3 ${isRetryingMap[job.jobId] ? 'animate-spin' : ''}`} />
                              Retry ({job.retryCount || 0}/3)
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </>
            )}

            {activeTab === 'activity' && (
              <>
                {activityLogs.length === 0 ? (
                  <div className="p-8 text-center space-y-2 text-slate-400 my-12">
                    <Info className="w-8 h-8 text-slate-600 mx-auto" />
                    <p className="text-xs font-semibold">No audit logs recorded</p>
                  </div>
                ) : (
                  activityLogs.map((log) => (
                    <div key={log.id} className="p-3 rounded-xl bg-[#181822] border border-white/5 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white uppercase">{log.action.replace('_', ' ')}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300">{log.details}</p>
                    </div>
                  ))
                )}
              </>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
