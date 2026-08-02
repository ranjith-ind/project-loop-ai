'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Sparkles, Edit2, Trash2, ArrowRight, Plus, X, Tag, CheckCircle2, Loader2, AlertCircle } from 'lucide-react';

interface Theme {
  id: string;
  name: string;
  description?: string;
  count: number;
  pos: number;
  neg: number;
  neu: number;
  createdAt: string;
  // Spike detection fields (from API — may be absent on optimistic-created themes)
  previousCount?: number;
  growth?: number;
  growthPercent?: number;
  isSpike?: boolean;
}

interface Toast {
  id: string;
  type: 'success' | 'error';
  message: string;
}

export default function ThemesPage() {
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loading, setLoading] = useState(true);
  const [clustering, setClustering] = useState(false);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editing, setEditing] = useState(false);

  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = (type: 'success' | 'error', message: string) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, type, message }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const fetchThemes = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/themes');
      if (res.ok) {
        const data = await res.json();
        setThemes(data.themes || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchThemes(); }, [fetchThemes]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await fetch('/api/themes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setThemes(prev => [{ ...data.theme, count: 0, pos: 0, neg: 0, neu: 0 }, ...prev]);
        setNewName('');
        setNewDesc('');
        setIsCreateOpen(false);
        addToast('success', `Theme "${data.theme.name}" created`);
      } else {
        const err = await res.json();
        addToast('error', err.error || 'Failed to create theme');
      }
    } catch {
      addToast('error', 'Network error');
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editId || !editName.trim()) return;
    setEditing(true);
    try {
      const res = await fetch(`/api/themes/${editId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim(), description: editDesc.trim() }),
      });
      if (res.ok) {
        const data = await res.json();
        setThemes(prev => prev.map(t => t.id === editId ? { ...t, name: data.theme.name, description: data.theme.description } : t));
        setEditId(null);
        addToast('success', 'Theme updated');
      } else {
        const err = await res.json();
        addToast('error', err.error || 'Failed to update theme');
      }
    } catch {
      addToast('error', 'Network error');
    } finally {
      setEditing(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/themes/${deleteId}`, { method: 'DELETE' });
      if (res.ok) {
        const name = themes.find(t => t.id === deleteId)?.name || '';
        setThemes(prev => prev.filter(t => t.id !== deleteId));
        setDeleteId(null);
        addToast('success', `Theme "${name}" deleted`);
      } else {
        addToast('error', 'Failed to delete theme');
      }
    } catch {
      addToast('error', 'Network error');
    } finally {
      setDeleting(false);
    }
  };

  const handleCluster = async () => {
    setClustering(true);
    try {
      const res = await fetch('/api/insights/cluster', { method: 'POST' });
      if (res.ok) {
        const data = await res.json();
        addToast('success', data.message || 'AI clustering complete');
        await fetchThemes();
      } else {
        const err = await res.json();
        addToast('error', err.error || 'Clustering failed');
      }
    } catch {
      addToast('error', 'Network error');
    } finally {
      setClustering(false);
    }
  };

  const openEdit = (t: Theme) => {
    setEditId(t.id);
    setEditName(t.name);
    setEditDesc(t.description || '');
  };

  return (
    <div className="p-8 max-w-[1200px] mx-auto">
      {/* Toast Container */}
      <div className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2">
        {toasts.map(toast => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 bg-[#181818] border rounded-[12px] px-4 py-3 w-[340px] shadow-[0_4px_24px_rgba(0,0,0,0.6)] animate-[toastIn_0.3s_cubic-bezier(0.16,1,0.3,1)] ${
              toast.type === 'success' ? 'border-[#16A34A]/30' : 'border-[#DC2626]/30'
            }`}
          >
            {toast.type === 'success'
              ? <CheckCircle2 className="w-4 h-4 text-[#16A34A] flex-shrink-0" />
              : <AlertCircle className="w-4 h-4 text-[#DC2626] flex-shrink-0" />
            }
            <span className="text-sm text-[#FAFAFA] font-medium">{toast.message}</span>
          </div>
        ))}
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[#FAFAFA] tracking-tight">Themes</h1>
          <p className="text-sm text-[#71717A] mt-1">
            AI-clustered feedback categories · {themes.length} theme{themes.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleCluster}
            disabled={clustering}
            className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200 disabled:opacity-50"
          >
            {clustering ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Clustering...</>
            ) : (
              <><Sparkles className="w-4 h-4" /> Auto-Cluster with AI</>
            )}
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90 transition-all duration-200"
          >
            <Plus className="w-4 h-4" /> New Theme
          </button>
        </div>
      </div>

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5 animate-pulse">
              <div className="h-5 bg-[#2A2A2A] rounded w-1/2 mb-3" />
              <div className="h-3 bg-[#222222] rounded w-3/4 mb-2" />
              <div className="h-3 bg-[#222222] rounded w-1/2 mb-5" />
              <div className="flex gap-2">
                <div className="h-5 w-16 bg-[#222222] rounded" />
                <div className="h-5 w-16 bg-[#222222] rounded" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && themes.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-14 h-14 bg-[#181818] border border-[#2A2A2A] rounded-[16px] flex items-center justify-center mb-5">
            <Tag className="w-7 h-7 text-[#3B3B3B]" />
          </div>
          <h2 className="text-base font-semibold text-[#FAFAFA] mb-1.5">No themes yet</h2>
          <p className="text-sm text-[#71717A] max-w-xs mb-6">
            Run AI clustering to auto-generate themes from your feedback, or create one manually.
          </p>
          <div className="flex gap-3">
            <button
              onClick={handleCluster}
              disabled={clustering}
              className="flex items-center gap-2 border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" /> Auto-Cluster with AI
            </button>
            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90"
            >
              <Plus className="w-4 h-4" /> Create Theme
            </button>
          </div>
        </div>
      )}

      {/* Themes Grid */}
      {!loading && themes.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {themes.map((theme) => {
            const total = theme.count || 1;
            const posWidth = Math.round((theme.pos / total) * 100);
            const negWidth = Math.round((theme.neg / total) * 100);
            const neuWidth = 100 - posWidth - negWidth;

            return (
              <div
                key={theme.id}
                className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] p-5 flex flex-col group hover:border-[#3B3B3B] transition-all duration-200"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-[#FAFAFA] truncate">{theme.name}</h3>
                    {theme.description && (
                      <p className="text-xs text-[#71717A] mt-0.5 line-clamp-2">{theme.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 ml-3 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => openEdit(theme)}
                      className="w-7 h-7 flex items-center justify-center text-[#71717A] hover:text-[#FAFAFA] hover:bg-[#2A2A2A] rounded-[6px] transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteId(theme.id)}
                      className="w-7 h-7 flex items-center justify-center text-[#71717A] hover:text-[#DC2626] hover:bg-[#DC2626]/10 rounded-[6px] transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Feedback count + spike detection */}
                <div className="mb-4 flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center bg-[#1F1F1F] border border-[#2A2A2A] text-[#A1A1AA] text-xs px-2.5 py-1 rounded-[6px] font-medium">
                    {theme.count} feedback item{theme.count !== 1 ? 's' : ''}
                  </span>

                  {/* 🔥 Spike badge — only when isSpike is true */}
                  {theme.isSpike && (
                    <span className="inline-flex items-center gap-1 bg-[#D97706]/10 border border-[#D97706]/30 text-[#D97706] text-[10px] font-semibold px-2 py-0.5 rounded-[6px] uppercase tracking-wide">
                      🔥 Spike
                    </span>
                  )}

                  {/* Growth indicator — shown whenever growthPercent is present */}
                  {typeof theme.growthPercent === 'number' && (
                    <span
                      className={`text-[10px] font-medium ${
                        theme.growthPercent > 0
                          ? 'text-[#16A34A]'
                          : theme.growthPercent < 0
                          ? 'text-[#DC2626]'
                          : 'text-[#71717A]'
                      }`}
                      title={`Previous 14 days: ${theme.previousCount ?? 0} items`}
                    >
                      {theme.growthPercent > 0
                        ? `↑ +${theme.growthPercent}%`
                        : theme.growthPercent < 0
                        ? `↓ ${theme.growthPercent}%`
                        : '— unchanged'}
                    </span>
                  )}
                </div>

                {/* Sentiment bar */}
                {theme.count > 0 && (
                  <div className="mb-4">
                    <div className="flex h-1.5 rounded-full overflow-hidden gap-0.5">
                      {posWidth > 0 && <div className="h-full bg-[#16A34A] rounded-full" style={{ width: `${posWidth}%` }} />}
                      {negWidth > 0 && <div className="h-full bg-[#DC2626] rounded-full" style={{ width: `${negWidth}%` }} />}
                      {neuWidth > 0 && <div className="h-full bg-[#3B3B3B] rounded-full" style={{ width: `${neuWidth}%` }} />}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-[10px] text-[#16A34A]">▲ {posWidth}%</span>
                      <span className="text-[10px] text-[#DC2626]">▼ {negWidth}%</span>
                      <span className="text-[10px] text-[#71717A]">~ {neuWidth}%</span>
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between mt-auto pt-3 border-t border-[#222222]">
                  <span className="text-[10px] text-[#71717A]">
                    {new Date(theme.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                  <a
                    href={`/inbox?theme=${encodeURIComponent(theme.name)}`}
                    className="flex items-center gap-1 text-xs text-[#71717A] hover:text-[#FAFAFA] transition-colors"
                  >
                    View feedback <ArrowRight className="w-3 h-3" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full max-w-md p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] animate-[scaleIn_0.15s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-[#FAFAFA]">Create Theme</h3>
              <button onClick={() => setIsCreateOpen(false)} className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] uppercase tracking-widest mb-1.5">Theme Name</label>
                <input
                  autoFocus
                  type="text"
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. Onboarding Experience"
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] uppercase tracking-widest mb-1.5">Description <span className="text-[#71717A] normal-case tracking-normal">(optional)</span></label>
                <textarea
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  placeholder="What kind of feedback does this theme cover?"
                  rows={3}
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!newName.trim() || creating}
                  className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90 disabled:opacity-50 transition-all duration-200"
                >
                  {creating ? <><Loader2 className="w-4 h-4 animate-spin" /> Creating...</> : 'Create Theme'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full max-w-md p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] animate-[scaleIn_0.15s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-semibold text-[#FAFAFA]">Edit Theme</h3>
              <button onClick={() => setEditId(null)} className="text-[#71717A] hover:text-[#FAFAFA] transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] uppercase tracking-widest mb-1.5">Theme Name</label>
                <input
                  autoFocus
                  type="text"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] focus:border-[#3B3B3B] focus:outline-none transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#A1A1AA] uppercase tracking-widest mb-1.5">Description</label>
                <textarea
                  value={editDesc}
                  onChange={e => setEditDesc(e.target.value)}
                  rows={3}
                  className="w-full bg-[#111111] border border-[#2A2A2A] rounded-[10px] px-3.5 py-2.5 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#3B3B3B] focus:outline-none transition-colors resize-none"
                />
              </div>
              <div className="flex gap-3 justify-end pt-2">
                <button type="button" onClick={() => setEditId(null)} className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all duration-200">Cancel</button>
                <button type="submit" disabled={!editName.trim() || editing} className="flex items-center gap-2 bg-[#FAFAFA] text-[#0A0A0A] text-sm font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90 disabled:opacity-50 transition-all duration-200">
                  {editing ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="bg-[#181818] border border-[#2A2A2A] rounded-[18px] w-full max-w-sm p-6 shadow-[0_24px_80px_rgba(0,0,0,0.8)] animate-[scaleIn_0.15s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="w-10 h-10 bg-[#DC2626]/10 border border-[#DC2626]/20 rounded-[10px] flex items-center justify-center mb-4">
              <Trash2 className="w-5 h-5 text-[#DC2626]" />
            </div>
            <h3 className="text-base font-semibold text-[#FAFAFA] mb-1.5">Delete theme?</h3>
            <p className="text-sm text-[#71717A] mb-6">
              <span className="text-[#FAFAFA] font-medium">{themes.find(t => t.id === deleteId)?.name}</span> will be permanently removed. Feedback items will not be deleted.
            </p>
            <div className="flex gap-3 justify-end">
              <button onClick={() => setDeleteId(null)} className="border border-[#2A2A2A] text-[#A1A1AA] text-sm px-4 py-2.5 rounded-[10px] hover:bg-[#1F1F1F] hover:text-[#FAFAFA] transition-all">Cancel</button>
              <button onClick={handleDelete} disabled={deleting} className="flex items-center gap-2 bg-[#DC2626] text-white text-sm font-medium px-4 py-2.5 rounded-[10px] hover:opacity-90 disabled:opacity-50 transition-all">
                {deleting ? <><Loader2 className="w-4 h-4 animate-spin" /> Deleting...</> : <><Trash2 className="w-4 h-4" /> Delete</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
