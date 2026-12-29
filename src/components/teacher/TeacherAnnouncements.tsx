import React, { useMemo, useState } from 'react';
import { Archive, Megaphone, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import { formatShortDate } from '../../utils/academicLogic';
import type { Announcement } from '../../types/academic';
import {
  btnEmeraldClass,
  btnSecondaryClass,
  EmptyState,
  inputClass,
  labelClass,
  Modal,
  StatusBadge,
} from '../ui/Primitives';

export function TeacherAnnouncements({
  openCreateAnn,
  onCloseCreateAnn,
  onOpenCreateAnn,
}: {
  openCreateAnn: boolean;
  onOpenCreateAnn: () => void;
  onCloseCreateAnn: () => void;
}) {
  const { announcements, batches, account, saveAnnouncement, deleteAnnouncement } = useCampus();
  const [tab, setTab] = useState<'published' | 'scheduled' | 'draft' | 'archived'>('published');
  const [search, setSearch] = useState('');

  const [editingAnn, setEditingAnn] = useState<Announcement | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('general');
  const [batchName, setBatchName] = useState(batches[0]?.name || 'Batch 5');
  const [scheduledFor, setScheduledFor] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const tabCounts = useMemo(
    () => ({
      published: announcements.filter((a) => a.status === 'published').length,
      scheduled: announcements.filter((a) => a.status === 'scheduled').length,
      draft: announcements.filter((a) => a.status === 'draft').length,
      archived: announcements.filter((a) => a.status === 'archived').length,
    }),
    [announcements]
  );

  const filteredAnnouncements = useMemo(
    () =>
      announcements
        .filter((a) => {
          if (a.status !== tab) return false;
          if (search.trim()) {
            const hay = `${a.title} ${a.body} ${a.batchName}`.toLowerCase();
            if (!hay.includes(search.toLowerCase())) return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            new Date(b.publishedAt || b.scheduledFor || 0).getTime() -
            new Date(a.publishedAt || a.scheduledFor || 0).getTime()
        ),
    [announcements, tab, search]
  );

  const openNewModal = () => {
    setEditingAnn(null);
    setTitle('');
    setBody('');
    setCategory('general');
    setBatchName(batches[0]?.name || 'Batch 5');
    setScheduledFor('');
    setError('');
    onOpenCreateAnn();
  };

  const openEditModal = (ann: Announcement) => {
    setEditingAnn(ann);
    setTitle(ann.title);
    setBody(ann.body);
    setCategory(ann.category);
    setBatchName(ann.batchName);
    setScheduledFor(ann.scheduledFor ? ann.scheduledFor.slice(0, 16) : '');
    setError('');
    onOpenCreateAnn();
  };

  const closeModal = () => {
    setEditingAnn(null);
    setError('');
    onCloseCreateAnn();
  };

  const handleSave = async (status: Announcement['status']) => {
    if (!title.trim() || !body.trim()) {
      setError('Title and message body are required.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      const next: Announcement = {
        id: editingAnn?.id || makeId('ann'),
        title: title.trim().slice(0, 175),
        body: body.trim().slice(0, 3950),
        category,
        batchName,
        status,
        ...(status === 'scheduled' && scheduledFor
          ? { scheduledFor: new Date(scheduledFor).toISOString() }
          : {}),
        ...(status === 'published'
          ? { publishedAt: editingAnn?.publishedAt || new Date().toISOString() }
          : {}),
        authorName: editingAnn?.authorName || account?.displayName || 'Sir Tatheer',
        createdBy: editingAnn?.createdBy || account?.uid || 'teacher_root',
      };
      await saveAnnouncement(next, status === 'published' && editingAnn?.status !== 'published');
      setEditingAnn(null);
      setTitle('');
      setBody('');
      setScheduledFor('');
      onCloseCreateAnn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save announcement.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">
            Announcements
          </h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Publish real-time notices and important updates exclusively for Batch 5 students.
          </p>
        </div>
        <button type="button" onClick={openNewModal} className={btnEmeraldClass}>
          <Plus className="w-4 h-4" />
          New Announcement
        </button>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DCE7F7]">
        <div className="flex items-center gap-6 overflow-x-auto">
          {([
            ['published', `Published (${tabCounts.published})`],
            ['scheduled', `Scheduled (${tabCounts.scheduled})`],
            ['draft', `Drafts (${tabCounts.draft})`],
            ['archived', `Archived (${tabCounts.archived})`],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`pb-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer tabular-nums ${
                tab === id
                  ? 'border-[#1D4ED8] text-[#1D4ED8]'
                  : 'border-transparent text-[#526F99] hover:text-[#0F274A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative pb-2">
          <Search className="w-3.5 h-3.5 text-[#526F99] absolute left-2.5 top-[calc(50%-4px)] -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter announcements…"
            className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#C7D7EE] rounded-lg w-52 text-[#0F274A] focus:outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      {filteredAnnouncements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={`No ${tab} announcements`}
          description="Publish a notice to immediately notify Batch 5 students."
          actionLabel="New Announcement"
          onAction={openNewModal}
        />
      ) : (
        <div className="space-y-3">
          {filteredAnnouncements.map((ann) => (
            <article
              key={ann.id}
              className="bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs hover:border-[#2563EB]/50 transition-colors"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#526F99] mb-1">
                    <span className="capitalize font-semibold text-[#1D4ED8]">
                      {ann.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.batchName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{ann.authorName}</span>
                    {ann.publishedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDate(ann.publishedAt)}</span>
                      </>
                    )}
                    {ann.scheduledFor && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>Scheduled {formatShortDate(ann.scheduledFor)}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-[#0F274A]">
                    {ann.title}
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <StatusBadge status={ann.status} />
                  {ann.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() =>
                        void saveAnnouncement(
                          { ...ann, status: 'published', publishedAt: new Date().toISOString() },
                          true
                        )
                      }
                      className="px-2 py-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openEditModal(ann)}
                    aria-label={`Edit ${ann.title}`}
                    className="p-1.5 text-[#526F99] hover:text-[#1D4ED8] cursor-pointer"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  {ann.status !== 'archived' && (
                    <button
                      type="button"
                      onClick={() => void saveAnnouncement({ ...ann, status: 'archived' }, false)}
                      aria-label={`Archive ${ann.title}`}
                      className="p-1.5 text-[#526F99] hover:text-[#0F274A] cursor-pointer"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteAnnouncement(ann.id)}
                    aria-label={`Delete ${ann.title}`}
                    className="p-1.5 text-[#526F99] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="mt-2.5 text-sm text-[#476285] leading-relaxed whitespace-pre-line">
                {ann.body}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Create / Edit Announcement Modal */}
      <Modal
        open={openCreateAnn}
        onClose={closeModal}
        title={editingAnn ? 'Edit Announcement' : 'New Announcement'}
        subtitle={editingAnn ? 'Update notice content, batch audience, or publish status.' : 'Send a real-time notice to Batch 5 students.'}
      >
        <div className="space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-[#FEF2F2] text-sm text-[#991B1B]">{error}</div>
          )}
          <div>
            <label htmlFor="ann-title" className={labelClass}>Announcement Title *</label>
            <input
              id="ann-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              placeholder="e.g., Lab Timing Updated for Friday"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ann-batch" className={labelClass}>Audience Batch</label>
              <select
                id="ann-batch"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                className={inputClass}
              >
                <option value="All Batches">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ann-cat" className={labelClass}>Category</label>
              <select
                id="ann-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Announcement['category'])}
                className={inputClass}
              >
                <option value="general">General</option>
                <option value="deadline">Deadline</option>
                <option value="event">Event</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ann-body" className={labelClass}>Message *</label>
            <textarea
              id="ann-body"
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={inputClass}
              placeholder="Write the full announcement…"
            />
          </div>
          <div>
            <label htmlFor="ann-sched" className={labelClass}>Schedule for Later (Optional)</label>
            <input
              id="ann-sched"
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[#E5EEFA]">
            <button type="button" onClick={closeModal} className={btnSecondaryClass}>Cancel</button>
            <button type="button" disabled={saving} onClick={() => void handleSave('draft')} className={btnSecondaryClass}>Save Draft</button>
            {scheduledFor && (
              <button type="button" disabled={saving} onClick={() => void handleSave('scheduled')} className={btnSecondaryClass}>Schedule</button>
            )}
            <button type="button" disabled={saving} onClick={() => void handleSave('published')} className={btnEmeraldClass}>
              {saving ? 'Saving…' : editingAnn ? 'Update & Publish' : 'Publish Now'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
