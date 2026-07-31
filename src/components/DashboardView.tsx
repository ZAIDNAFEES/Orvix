import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { ConfirmationModal } from './ConfirmationModal';
import { 
  Plus, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Sparkles,
  FileText,
  Copy,
  Trash2,
  PenTool
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const { posts, setEditingPost, setActiveView, deletePost, duplicatePost, addNotification } = useApp();
  const { userProfile } = useAuth();

  const [filterTab, setFilterTab] = useState<'all' | 'scheduled' | 'published' | 'drafts'>('all');
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const firstName = userProfile?.displayName?.split(' ')[0] || 'there';

  const scheduledPosts = posts.filter((p) => p.status === 'scheduled');
  const publishedPosts = posts.filter((p) => p.status === 'published');

  const filteredPosts = posts.filter((p) => {
    if (filterTab === 'scheduled') return p.status === 'scheduled';
    if (filterTab === 'published') return p.status === 'published';
    if (filterTab === 'drafts') return p.status === 'draft';
    return true;
  });

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10 space-y-8 animate-in fade-in duration-200">
      
      {/* Top Banner: Greeting & One Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-8 rounded-3xl bg-[#121218] border border-white/10 shadow-xl relative overflow-hidden">
        <div className="space-y-1 z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Media Management Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Hello, {firstName} 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 font-medium">
            Ready to publish or schedule your next content update?
          </p>
        </div>

        {/* Primary Action Button */}
        <button
          onClick={() => {
            setEditingPost(null);
            setActiveView('composer');
          }}
          className="z-10 inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:brightness-110 active:scale-95 text-white font-extrabold text-xs sm:text-sm shadow-xl shadow-indigo-600/30 border border-white/10 transition-all shrink-0"
        >
          <Plus className="w-5 h-5" />
          <span>Create Post</span>
        </button>

        <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Quick Status Bar */}
      <div className="grid grid-cols-3 gap-3">
        <div 
          onClick={() => setFilterTab('all')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filterTab === 'all' 
              ? 'bg-[#181824] border-indigo-500/50 text-white' 
              : 'bg-[#121218] border-white/5 hover:border-white/20 text-slate-400'
          }`}
        >
          <p className="text-xl sm:text-2xl font-black text-white">{posts.length}</p>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mt-0.5">Total Posts</p>
        </div>

        <div 
          onClick={() => setFilterTab('scheduled')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filterTab === 'scheduled' 
              ? 'bg-[#181824] border-indigo-500/50 text-white' 
              : 'bg-[#121218] border-white/5 hover:border-white/20 text-slate-400'
          }`}
        >
          <p className="text-xl sm:text-2xl font-black text-amber-400">{scheduledPosts.length}</p>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mt-0.5">Scheduled</p>
        </div>

        <div 
          onClick={() => setFilterTab('published')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filterTab === 'published' 
              ? 'bg-[#181824] border-indigo-500/50 text-white' 
              : 'bg-[#121218] border-white/5 hover:border-white/20 text-slate-400'
          }`}
        >
          <p className="text-xl sm:text-2xl font-black text-emerald-400">{publishedPosts.length}</p>
          <p className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400 mt-0.5">Published</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          {(['all', 'scheduled', 'published', 'drafts'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilterTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-bold capitalize transition-all whitespace-nowrap ${
                filterTab === tab
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab === 'all' ? 'All Activity' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Posts Stream / Feed */}
      <div className="space-y-4">
        {filteredPosts.length === 0 ? (
          <div className="p-10 rounded-3xl bg-[#121218] border border-dashed border-white/10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-400 mx-auto flex items-center justify-center">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-200">No posts found in this view</p>
              <p className="text-xs text-slate-500 mt-1">
                Start by creating your first post using our caption editor.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingPost(null);
                setActiveView('composer');
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-indigo-600 text-white font-bold text-xs hover:bg-indigo-500 transition-all shadow-md shadow-indigo-600/20"
            >
              <Plus className="w-4 h-4" /> Create Post Now
            </button>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <div
              key={post.id}
              className="p-5 sm:p-6 rounded-3xl bg-[#121218] border border-white/10 hover:border-white/20 transition-all space-y-4 shadow-lg group"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-bold text-slate-400">Post #{post.id.slice(-6)}</span>

                <div>
                  {post.status === 'published' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> Published
                    </span>
                  )}
                  {post.status === 'scheduled' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      <Clock className="w-3 h-3 text-indigo-400" />
                      {post.scheduledAt ? new Date(post.scheduledAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Scheduled'}
                    </span>
                  )}
                  {post.status === 'publishing' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 animate-pulse">
                      Publishing...
                    </span>
                  )}
                  {post.status === 'draft' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-500/15 text-slate-400 border border-slate-500/30">
                      Draft
                    </span>
                  )}
                  {post.status === 'failed' && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                      <AlertCircle className="w-3 h-3" /> Failed
                    </span>
                  )}
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 font-medium leading-relaxed whitespace-pre-wrap">
                {post.content}
              </p>

              {post.mediaUrls && post.mediaUrls.length > 0 && (
                <div className="grid grid-cols-2 gap-2 rounded-2xl overflow-hidden border border-white/10 max-h-52 bg-slate-900">
                  {post.mediaUrls.map((url, i) => (
                    <img key={i} src={url} alt="Post asset" className="w-full h-full object-cover" />
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-white/5 flex items-center justify-between text-xs">
                <span className="text-[11px] text-slate-500 font-mono">
                  {new Date(post.createdAt || Date.now()).toLocaleDateString()}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingPost(post);
                      setActiveView('composer');
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <PenTool className="w-3.5 h-3.5 text-indigo-400" />
                    Edit
                  </button>

                  <button
                    onClick={() => duplicatePost(post)}
                    className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                    title="Duplicate Post"
                  >
                    <Copy className="w-3.5 h-3.5 text-indigo-400" />
                    Duplicate
                  </button>

                  <button
                    onClick={() => setDeletingPostId(post.id)}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 font-bold text-xs flex items-center gap-1.5 border border-rose-500/20 transition-colors"
                    title="Delete Post"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmationModal
        isOpen={Boolean(deletingPostId)}
        onClose={() => setDeletingPostId(null)}
        title="Delete Post?"
        description="Are you sure you want to permanently delete this post? This action cannot be undone."
        confirmText="Delete Post"
        cancelText="Keep Post"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={async () => {
          if (!deletingPostId) return;
          setIsDeleting(true);
          try {
            await deletePost(deletingPostId);
            addNotification('success', 'Post Deleted', 'The post has been deleted.');
          } catch (err: any) {
            addNotification('error', 'Delete Failed', 'Unable to delete post. Please try again.');
          } finally {
            setIsDeleting(false);
            setDeletingPostId(null);
          }
        }}
      />

    </div>
  );
};
