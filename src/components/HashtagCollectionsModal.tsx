import React, { useState } from 'react';
import { HashtagCollection } from '../types';
import { useApp } from '../context/AppContext';
import { Hash, Plus, Edit3, Trash2, Copy, Check, X, Search, Sparkles, Clock, ArrowRight } from 'lucide-react';

interface HashtagCollectionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertTags: (tags: string[]) => void;
}

export const HashtagCollectionsModal: React.FC<HashtagCollectionsModalProps> = ({
  isOpen,
  onClose,
  onInsertTags,
}) => {
  const {
    hashtagCollections,
    createHashtagCollection,
    updateHashtagCollection,
    deleteHashtagCollection,
    duplicateHashtagCollection,
    markHashtagCollectionUsed,
    addNotification,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingItem, setEditingItem] = useState<HashtagCollection | null>(null);

  // Form State
  const [groupName, setGroupName] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const filteredCollections = hashtagCollections.filter((item) =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const openCreateForm = () => {
    setEditingItem(null);
    setGroupName('');
    setTagsInput('');
    setMode('create');
  };

  const openEditForm = (item: HashtagCollection) => {
    setEditingItem(item);
    setGroupName(item.name);
    setTagsInput(item.tags.join(' '));
    setMode('edit');
  };

  const handleSaveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      addNotification('warning', 'Name Required', 'Please provide a name for the hashtag group.');
      return;
    }

    // Process tags input (split by whitespace or commas)
    const rawTags = tagsInput
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    if (rawTags.length === 0) {
      addNotification('warning', 'Tags Required', 'Please add at least one hashtag.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'create') {
        await createHashtagCollection(groupName, rawTags);
      } else if (mode === 'edit' && editingItem) {
        const formattedTags = rawTags.map(t => t.startsWith('#') ? t : `#${t}`);
        await updateHashtagCollection(editingItem.id, {
          name: groupName.trim(),
          tags: formattedTags,
        });
      }
      setMode('list');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInsert = async (item: HashtagCollection) => {
    onInsertTags(item.tags);
    await markHashtagCollectionUsed(item.id);
    addNotification('success', 'Hashtags Inserted', `Inserted ${item.tags.length} hashtags from "${item.name}".`);
    onClose();
  };

  const handleDelete = async (item: HashtagCollection) => {
    if (window.confirm(`Delete hashtag group "${item.name}"?`)) {
      await deleteHashtagCollection(item.id);
    }
  };

  const handleDuplicate = async (item: HashtagCollection) => {
    await duplicateHashtagCollection(item);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Hash className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                Hashtag Collections
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {hashtagCollections.length} Groups
                </span>
              </h3>
              <p className="text-xs text-slate-400">One-click insert targeted hashtag sets into post captions</p>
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

        {/* Modal Main Content */}
        {mode === 'list' ? (
          <div className="flex flex-col flex-1 overflow-hidden">
            {/* Search and Add Topbar */}
            <div className="p-4 border-b border-slate-800/80 bg-slate-950/40 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search collections or hashtags..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <button
                type="button"
                onClick={openCreateForm}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-all flex items-center gap-1.5 shrink-0 shadow-sm"
              >
                <Plus className="w-4 h-4" /> New Group
              </button>
            </div>

            {/* List Body */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1">
              {filteredCollections.length === 0 ? (
                <div className="py-12 text-center p-6 bg-slate-950/40 rounded-xl border border-dashed border-slate-800">
                  <Hash className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-300">No Hashtag Groups Found</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {searchQuery ? 'Try a different search query' : 'Create your first group to reuse hashtags'}
                  </p>
                </div>
              ) : (
                filteredCollections.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-800 bg-slate-950/50 hover:border-slate-700 transition-all flex flex-col gap-2.5 group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white">{item.name}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                          {item.tags.length} tags
                        </span>
                        {item.lastUsedAt && (
                          <span className="text-[9px] font-medium text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" /> Recently Used
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        {/* One-click Insert */}
                        <button
                          type="button"
                          onClick={() => handleInsert(item)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition-colors flex items-center gap-1 shadow-sm active:scale-95"
                          title="Insert hashtags into post caption"
                        >
                          <span>Insert</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>

                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => openEditForm(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                          title="Edit group"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>

                        {/* Duplicate */}
                        <button
                          type="button"
                          onClick={() => handleDuplicate(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                          title="Duplicate group"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        {/* Delete */}
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                          title="Delete group"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Hashtag Pills */}
                    <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                      {item.tags.map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="text-[11px] font-medium text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded-md border border-indigo-500/20"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          /* Form for Create / Edit */
          <form onSubmit={handleSaveGroup} className="p-6 space-y-4 overflow-y-auto">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Group Name</label>
              <input
                type="text"
                placeholder="e.g. Tech, Travel, Fitness, Business"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider">Hashtags</label>
              <textarea
                placeholder="Enter hashtags separated by spaces or commas (e.g., #Tech #Coding #AI #Innovation)"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
                rows={5}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 leading-relaxed"
              />
              <p className="text-[11px] text-slate-400">
                Tip: Type tags with or without # symbols. They will be formatted automatically.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setMode('list')}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs transition-colors shadow-sm disabled:opacity-50"
              >
                {isSubmitting ? 'Saving...' : mode === 'create' ? 'Create Group' : 'Save Changes'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
