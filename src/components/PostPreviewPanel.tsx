import React from 'react';
import { 
  Heart, 
  MessageCircle, 
  Share2, 
  Bookmark, 
  MoreHorizontal, 
  Sparkles,
  CheckCircle2,
  Video as VideoIcon,
  Image as ImageIcon
} from 'lucide-react';

interface PostPreviewPanelProps {
  content: string;
  mediaUrls: string[];
  className?: string;
}

export const PostPreviewPanel: React.FC<PostPreviewPanelProps> = ({
  content,
  mediaUrls,
  className = ''
}) => {
  const isVideo = (url: string) => Boolean(url.match(/\.(mp4|webm|mov|mkv)$/i) || url.includes('/video/upload/'));
  const hasMedia = mediaUrls.length > 0;
  const charCount = content.length;

  return (
    <div className={`bg-[#121218] border border-white/10 rounded-3xl p-5 space-y-4 shadow-xl ${className}`}>
      
      {/* Header & Live Status */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <h2 className="text-xs font-black uppercase tracking-wider text-slate-300">Live Post Preview</h2>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {charCount} chars
        </span>
      </div>

      {/* Status banner */}
      <div className="flex items-center justify-between text-[11px] px-1 text-slate-400">
        <span className="flex items-center gap-1 text-emerald-400 font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" /> Preview Ready
        </span>
        <span className="font-mono text-slate-400">
          {mediaUrls.length} media item(s)
        </span>
      </div>

      {/* PREVIEW CONTAINER */}
      <div className="bg-[#0b0b0e] border border-white/10 rounded-2xl p-4 min-h-[320px] flex items-center justify-center">
        <div className="w-full max-w-sm bg-[#121216] border border-white/10 rounded-2xl overflow-hidden shadow-2xl text-slate-100 font-sans text-xs">
          {/* Header */}
          <div className="p-3 flex items-center justify-between border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 font-bold flex items-center justify-center">
                M
              </div>
              <div>
                <span className="font-bold text-white block text-xs">Media Creator</span>
                <span className="text-[10px] text-slate-400">Draft Post</span>
              </div>
            </div>
            <MoreHorizontal className="w-4 h-4 text-slate-400" />
          </div>

          {/* Media Box */}
          {hasMedia ? (
            <div className="relative aspect-square bg-black overflow-hidden flex items-center justify-center">
              {isVideo(mediaUrls[0]) ? (
                <video src={mediaUrls[0]} controls className="w-full h-full object-cover" />
              ) : (
                <img src={mediaUrls[0]} alt="Media preview" className="w-full h-full object-cover" />
              )}
              {mediaUrls.length > 1 && (
                <span className="absolute top-2 right-2 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full text-[10px] text-white font-mono font-bold">
                  1/{mediaUrls.length}
                </span>
              )}
            </div>
          ) : (
            <div className="aspect-square bg-slate-900/60 border-y border-white/5 flex flex-col items-center justify-center p-6 text-center text-slate-500 space-y-2">
              <Sparkles className="w-8 h-8 text-slate-600" />
              <p className="text-xs">Attach an image or video to preview media layout</p>
            </div>
          )}

          {/* Action Bar */}
          <div className="p-3 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-slate-200">
                <Heart className="w-5 h-5 hover:text-rose-500 cursor-pointer" />
                <MessageCircle className="w-5 h-5 hover:text-indigo-400 cursor-pointer" />
                <Share2 className="w-5 h-5 hover:text-indigo-400 cursor-pointer" />
              </div>
              <Bookmark className="w-5 h-5 text-slate-200 hover:text-amber-400 cursor-pointer" />
            </div>

            {/* Caption */}
            <div className="space-y-1 pt-1">
              <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">
                {content || <span className="text-slate-500 italic">Write your caption to preview here...</span>}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
