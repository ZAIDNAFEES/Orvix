import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { 
  Search, 
  Copy, 
  Edit3, 
  Trash2, 
  RotateCcw, 
  Plus, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  RefreshCw, 
  FileText,
  AlertCircle,
  ExternalLink,
  Sparkles
} from 'lucide-react';

type FilterType = 'all' | 'published' | 'scheduled' | 'failed' | 'draft';

export const ActivityView: React.FC = () => {
  const { 
    posts, 
    activities, 
    publishJobs, 
    deletePost, 
    duplicatePost, 
    setEditingPost, 
    setActiveView, 
    publishPostNow,
    retryPublishJob
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const combinedItems = useMemo(() => {
    const postItems = posts.map((post) => {
      const linkedActivity = activities.find((a) => a.postId === post.id);
      const linkedJob = publishJobs.find((j) => j.postId === post.id);

      const status = linkedJob?.status || linkedActivity?.status || post.status || 'draft';
      const errorMsg = linkedJob?.error || linkedActivity?.error || '';
      const publishedUrl = linkedJob?.publishedUrl || linkedActivity?.publishedUrl || '';
      const platformPostId = linkedJob?.platformPostId || linkedActivity?.platformPostId || '';

      return {
        id: post.id,
        post,
        caption: post.content || '',
        mediaUrl: post.mediaUrls?.[0] || '',
        status,
        error: errorMsg,
        createdAt: post.createdAt || linkedJob?.createdAt || linkedActivity?.createdAt || new Date().toISOString(),
        publishedAt: post.publishedAt || post.scheduledAt || post.createdAt,
        publishedUrl,
        platformPostId
      };
    });

    publishJobs.forEach((job) => {
      if (!postItems.some((p) => p.id === job.postId)) {
        postItems.push({
          id: job.postId || job.jobId,
          post: {
            id: job.postId || job.jobId,
            userId: job.userId,
            content: job.caption || '',
            mediaUrls: job.mediaUrls || [],
            status: job.status as any,
            createdAt: job.createdAt,
            updatedAt: job.createdAt
          },
          caption: job.caption || '',
          mediaUrl: job.mediaUrls?.[0] || '',
          status: job.status,
          error: job.error || '',
          createdAt: job.createdAt,
          publishedAt: job.createdAt,
          publishedUrl: job.publishedUrl || '',
          platformPostId: job.platformPostId || ''
        });
      }
    });

    activities.forEach((act) => {
      if (!postItems.some((p) => p.id === act.postId)) {
        postItems.push({
          id: act.postId || act.activityId,
          post: {
            id: act.postId || act.activityId,
            userId: act.userId,
            content: act.content || '',
            mediaUrls: act.mediaUrls || [],
            status: act.status as any,
            createdAt: act.createdAt,
            updatedAt: act.createdAt
          },
          caption: act.content || '',
          mediaUrl: act.mediaUrls?.[0] || '',
          status: act.status,
          error: act.error || '',
          createdAt: act.createdAt,
          publishedAt: act.createdAt,
          publishedUrl: act.publishedUrl || '',
          platformPostId: act.platformPostId || ''
        });
      }
    });

    return postItems.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [posts, activities, publishJobs]);

  const filteredItems = useMemo(() => {
    return combinedItems.filter((item) => {
      if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        if (!item.caption.toLowerCase().includes(query)) {
          return false;
        }
      }

      if (activeFilter === 'published') return item.status === 'published';
      if (activeFilter === 'scheduled') return item.status === 'scheduled';
      if (activeFilter === 'failed') return item.status === 'failed';
      if (activeFilter === 'draft') return item.status === 'draft';
      if (activeFilter === 'all') return true;

      return true;
    });
  }, [combinedItems, searchQuery, activeFilter]);

  const handleRetry = async (item: typeof combinedItems[0]) => {
    setRetryingId(item.id);
    try {
      const linkedJob = publishJobs.find((j) => j.postId === item.id && j.status === 'failed');
      if (linkedJob) {
        await retryPublishJob(linkedJob);
      } else {
        await publishPostNow(item.post);
      }
    } finally {
      setRetryingId(null);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'published':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3" /> Published
          </span>
        );
      case 'publishing':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
            <RefreshCw className="w-3 h-3 animate-spin" /> Publishing...
          </span>
        );
      case 'scheduled':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
            <Clock className="w-3 h-3 text-indigo-400" /> Scheduled
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <XCircle className="w-3 h-3" /> Failed
          </span>
        );
      case 'draft':
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-500/15 text-slate-400 border border-slate-500/30">
            <FileText className="w-3 h-3" /> Draft
          </span>
        );
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return dateStr;
    }
  };

  const formatCaption = (text: string) => {
    if (!text || text.trim() === '') return 'No caption text';
    const trimmed = text.trim();
    return trimmed.length > 80 ? `${trimmed.slice(0, 80)}...` : trimmed;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-in fade-in duration-200">
      
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Activity
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            See what happened to your posts.
          </p>
        </div>

        <button
          onClick={() => setActiveView('composer')}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors border border-indigo-400/30 shadow-md shadow-indigo-600/20 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Create Post</span>
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by caption..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-[#121218] text-xs font-medium text-white placeholder-slate-500 border border-white/10 focus:border-indigo-500 focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-white"
            >
              ✕
            </button>
          )}
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 sm:pb-0 scrollbar-none bg-[#121218] p-1 rounded-xl border border-white/10">
          {(['all', 'published', 'scheduled', 'failed', 'draft'] as FilterType[]).map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors whitespace-nowrap ${
                activeFilter === filter
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {filteredItems.length === 0 ? (
        <div className="p-10 sm:p-12 text-center bg-[#121218] rounded-2xl border border-white/10 space-y-4 my-8">
          <div className="w-12 h-12 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-white">No posts yet.</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              {searchQuery || activeFilter !== 'all' 
                ? 'No activity items match your search or filter criteria.' 
                : 'Start creating posts to track activity here.'}
            </p>
          </div>
          <div>
            <button
              onClick={() => {
                setEditingPost(null);
                setActiveView('composer');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/25 border border-indigo-400/30"
            >
              <Plus className="w-4 h-4" />
              <span>Create Your First Post</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const isFailed = item.status === 'failed';

            return (
              <div
                key={item.id}
                className="p-3.5 sm:p-4 rounded-2xl bg-[#121218] border border-white/10 hover:border-white/20 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 group"
              >
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="shrink-0">
                    {item.mediaUrl ? (
                      <img
                        src={item.mediaUrl}
                        alt="Post media thumbnail"
                        className="w-14 h-14 rounded-xl object-cover ring-1 ring-white/10 bg-slate-900"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-900/90 border border-white/10 flex items-center justify-center text-slate-500">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-100 line-clamp-2 leading-snug">
                      {formatCaption(item.caption)}
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {renderStatusBadge(item.status)}
                    </div>

                    {isFailed && item.error && (
                      <div className="flex items-center gap-1.5 text-xs text-rose-400 font-medium pt-0.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{item.error}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-0.5">
                      <Clock className="w-3 h-3 text-slate-500 shrink-0" />
                      <span>{formatDate(item.publishedAt || item.createdAt)}</span>
                      {item.publishedUrl && (
                        <a
                          href={item.publishedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-400 hover:underline flex items-center gap-0.5 font-semibold ml-1"
                        >
                          <span>View</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0 border-t sm:border-t-0 border-white/5 pt-2 sm:pt-0 w-full sm:w-auto justify-end">
                  {isFailed && (
                    <button
                      onClick={() => handleRetry(item)}
                      disabled={retryingId === item.id}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 transition-colors shadow-sm"
                    >
                      <RotateCcw className={`w-3.5 h-3.5 ${retryingId === item.id ? 'animate-spin' : ''}`} />
                      <span>Retry</span>
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setEditingPost(item.post);
                      setActiveView('composer');
                    }}
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>

                  <button
                    onClick={async () => {
                      await duplicatePost(item.post);
                      setActiveView('composer');
                    }}
                    className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
                  >
                    <Copy className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => deletePost(item.id)}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
