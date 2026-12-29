import React, { useState } from 'react';
import { Calendar, CheckCircle2, ExternalLink, Play, Plus, Square, Trash2, Video } from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import { formatDateTime, isSafeExternalUrl } from '../../utils/academicLogic';
import type { CampusSession, SessionType } from '../../types/academic';
import { btnEmeraldClass, btnSecondaryClass, EmptyState, inputClass, labelClass, Modal, StatusBadge } from '../ui/Primitives';

export function TeacherSessions() {
  const { sessions, batches, students, assignments, forms, submissions, account, saveSession, deleteSession } = useCampus();
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState<SessionType>('presentation');
  const [batchName, setBatchName] = useState(batches[0]?.name || 'All Batches');
  const [startAt, setStartAt] = useState(new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16));
  const [endAt, setEndAt] = useState(new Date(Date.now() + 7200 * 1000).toISOString().slice(0, 16));
  const [meetingUrl, setMeetingUrl] = useState('');
  const [linkedAssignmentId, setLinkedAssignmentId] = useState('');
  const [linkedFormId, setLinkedFormId] = useState('');
  const [presenterId, setPresenterId] = useState('');

  // Presentation evaluation
  const [evalSession, setEvalSession] = useState<CampusSession | null>(null);
  const [evalNote, setEvalNote] = useState('');
  const [evalMarks, setEvalMarks] = useState<number>(85);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const stu = students.find((s) => s.id === presenterId);
    const sub = stu ? submissions.find((s) => s.studentId === stu.id && (!linkedAssignmentId || s.assignmentId === linkedAssignmentId)) : undefined;

    const next: CampusSession = {
      id: makeId('sess'),
      title: title.trim(),
      description: description.trim(),
      type,
      batchName,
      startAt: new Date(startAt).toISOString(),
      endAt: new Date(endAt).toISOString(),
      meetingUrl: meetingUrl.trim() || undefined,
      linkedAssignmentId: linkedAssignmentId || undefined,
      linkedFormId: linkedFormId || undefined,
      resources: [],
      presenterStudentId: stu?.id,
      presenterStudentName: stu?.fullName,
      presenterProjectTitle: sub?.projectTitle,
      presenterGithubUrl: sub?.githubUrl,
      presenterLiveUrl: sub?.liveUrl,
      status: type === 'presentation' && stu ? 'waiting' : 'scheduled',
      createdBy: account?.uid || 'teacher_root',
    };
    await saveSession(next, true);
    setTitle('');
    setDescription('');
    setMeetingUrl('');
    setModalOpen(false);
  };

  const setSessionStatus = async (s: CampusSession, status: CampusSession['status']) => {
    await saveSession({ ...s, status }, status === 'live');
  };

  const savePresentationEval = async () => {
    if (!evalSession) return;
    await saveSession(
      { ...evalSession, evaluationNote: evalNote.trim(), evaluationMarks: Number(evalMarks) || 0, status: 'completed' },
      false
    );
    setEvalSession(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#142B3B]">
            Sessions &amp; Presentations
          </h2>
          <p className="text-xs text-[#6E7F8D] mt-0.5">
            Schedule classes, share meeting links and resources, and trigger real-time student presentation invites.
          </p>
        </div>
        <button type="button" onClick={() => setModalOpen(true)} className={btnEmeraldClass}>
          <Plus className="w-4 h-4" />
          Schedule Session
        </button>
      </div>

      {sessions.length === 0 ? (
        <EmptyState
          icon={Video}
          title="No sessions scheduled"
          description="Create a workshop, lecture, or live presentation session to share links and notify students."
          actionLabel="Schedule Session"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {sessions.map((s) => {
            const linkedAsgn = assignments.find((a) => a.id === s.linkedAssignmentId);
            const linkedForm = forms.find((f) => f.id === s.linkedFormId);
            return (
              <div
                key={s.id}
                className="bg-white border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs text-[#6E7F8D] capitalize">
                      {s.type.replace('_', ' ')} · {s.batchName}
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  <h3 className="mt-1.5 font-display text-base font-semibold text-[#142B3B]">
                    {s.title}
                  </h3>
                  {s.description && (
                    <p className="mt-1.5 text-xs text-[#526270] leading-relaxed">{s.description}</p>
                  )}

                  <div className="mt-3 flex items-center gap-1.5 text-xs font-mono text-[#526270]">
                    <Calendar className="w-3.5 h-3.5 text-[#147D64]" />
                    {formatDateTime(s.startAt)}
                  </div>

                  {s.presenterStudentName && (
                    <div className="mt-3 p-3 rounded-lg bg-[#F4F7F9] text-xs space-y-1">
                      <div className="font-semibold text-[#142B3B]">
                        Presenter: {s.presenterStudentName}
                        {s.presenterProjectTitle ? ` — ${s.presenterProjectTitle}` : ''}
                      </div>
                      <div className="flex flex-wrap gap-3">
                        {isSafeExternalUrl(s.presenterGithubUrl) && (
                          <a href={s.presenterGithubUrl} target="_blank" rel="noopener noreferrer" className="text-[#147D64] hover:underline inline-flex items-center gap-1">
                            GitHub <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {isSafeExternalUrl(s.presenterLiveUrl) && (
                          <a href={s.presenterLiveUrl} target="_blank" rel="noopener noreferrer" className="text-[#147D64] hover:underline inline-flex items-center gap-1">
                            Live Demo <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {s.evaluationNote && (
                        <div className="pt-1 text-[#425464]">
                          Evaluation ({s.evaluationMarks} marks): {s.evaluationNote}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-[#5A6B7A]">
                    {linkedAsgn && <span>Assignment: {linkedAsgn.title}</span>}
                    {linkedForm && <span>· Form: {linkedForm.title}</span>}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-[#EEF2F5] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {s.status !== 'live' && s.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => void setSessionStatus(s, 'live')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#147D64] hover:bg-[#0F6550] rounded-lg cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Start Session
                      </button>
                    )}
                    {s.status === 'live' && (
                      <button
                        type="button"
                        onClick={() => void setSessionStatus(s, 'completed')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#142B3B] hover:bg-[#1D3B50] rounded-lg cursor-pointer"
                      >
                        <Square className="w-3.5 h-3.5" />
                        End Session
                      </button>
                    )}
                    {s.type === 'presentation' && (
                      <button
                        type="button"
                        onClick={() => {
                          setEvalSession(s);
                          setEvalNote(s.evaluationNote || '');
                          setEvalMarks(s.evaluationMarks ?? 85);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#142B3B] border border-[#D4DCE4] rounded-lg cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Evaluate
                      </button>
                    )}
                    {isSafeExternalUrl(s.meetingUrl) && (
                      <a href={s.meetingUrl} target="_blank" rel="noopener noreferrer" className={btnSecondaryClass}>
                        Meeting Link <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => void deleteSession(s.id)}
                    aria-label={`Delete ${s.title}`}
                    className="p-1.5 text-[#6E7F8D] hover:text-[#DC2626] cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Session Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Session" subtitle="External meeting links are supported directly; students receive real-time invitations.">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="se-title" className={labelClass}>Session Title *</label>
            <input id="se-title" required value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="e.g., Batch 12 Final Project Review" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="se-type" className={labelClass}>Session Type</label>
              <select id="se-type" value={type} onChange={(e) => setType(e.target.value as SessionType)} className={inputClass}>
                <option value="presentation">Presentation</option>
                <option value="lecture">Lecture</option>
                <option value="workshop">Workshop</option>
                <option value="office_hours">Office Hours</option>
              </select>
            </div>
            <div>
              <label htmlFor="se-batch" className={labelClass}>Audience Batch</label>
              <select id="se-batch" value={batchName} onChange={(e) => setBatchName(e.target.value)} className={inputClass}>
                <option value="All Batches">All Batches</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="se-start" className={labelClass}>Start Date &amp; Time</label>
              <input id="se-start" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="se-end" className={labelClass}>End Date &amp; Time</label>
              <input id="se-end" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label htmlFor="se-desc" className={labelClass}>Description</label>
            <textarea id="se-desc" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="se-url" className={labelClass}>External Meeting URL</label>
              <input id="se-url" type="url" value={meetingUrl} onChange={(e) => setMeetingUrl(e.target.value)} className={inputClass} placeholder="https://meet.google.com/..." />
            </div>
            <div>
              <label htmlFor="se-stu" className={labelClass}>Invite Presenter (Optional)</label>
              <select id="se-stu" value={presenterId} onChange={(e) => setPresenterId(e.target.value)} className={inputClass}>
                <option value="">None selected</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.fullName} ({s.batchName})</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="se-asgn" className={labelClass}>Linked Assignment</label>
              <select id="se-asgn" value={linkedAssignmentId} onChange={(e) => setLinkedAssignmentId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {assignments.map((a) => (
                  <option key={a.id} value={a.id}>{a.title}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="se-form" className={labelClass}>Linked Form</label>
              <select id="se-form" value={linkedFormId} onChange={(e) => setLinkedFormId(e.target.value)} className={inputClass}>
                <option value="">None</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>{f.title}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E9EE]">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryClass}>Cancel</button>
            <button type="submit" className={btnEmeraldClass}>Publish Session</button>
          </div>
        </form>
      </Modal>

      {/* Evaluate Presentation Modal */}
      <Modal
        open={Boolean(evalSession)}
        onClose={() => setEvalSession(null)}
        title="Presentation Evaluation"
        subtitle={evalSession?.presenterStudentName ? `${evalSession.presenterStudentName} · ${evalSession.title}` : evalSession?.title}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="ev-marks" className={labelClass}>Presentation Marks (out of 100)</label>
            <input id="ev-marks" type="number" min={0} max={100} value={evalMarks} onChange={(e) => setEvalMarks(Number(e.target.value))} className={`${inputClass} tabular-nums`} />
          </div>
          <div>
            <label htmlFor="ev-note" className={labelClass}>Evaluation Notes</label>
            <textarea id="ev-note" rows={4} value={evalNote} onChange={(e) => setEvalNote(e.target.value)} className={inputClass} placeholder="Clarity, architecture walkthrough, Q&A handling…" />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5E9EE]">
            <button type="button" onClick={() => setEvalSession(null)} className={btnSecondaryClass}>Cancel</button>
            <button type="button" onClick={() => void savePresentationEval()} className={btnEmeraldClass}>Save &amp; Complete Session</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
