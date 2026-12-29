import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  CheckCircle2,
  Copy,
  FolderPlus,
  MoreVertical,
  Pencil,
  Plus,
  Presentation,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import {
  formatShortDate,
  isAssignmentDeadlineOver,
  sortAssignmentsNewestFirst,
} from '../../utils/academicLogic';
import type { Assignment, FormDefinition, FormResponse, TeacherNavPage } from '../../types/academic';
import {
  Avatar,
  btnEmeraldClass,
  btnSecondaryClass,
  EmptyState,
  inputClass,
  labelClass,
  Modal,
  StatusBadge,
} from '../ui/Primitives';
import { FormAssignmentBuilder } from './FormAssignmentBuilder';
import { ManualAssignmentForm } from './ManualAssignmentForm';

interface TeacherAssignmentsProps {
  globalSearch: string;
  onOpenCreateAssignment: () => void;
  onEditAssignment: (assignment: Assignment) => void;
  onConvertProposal: (preset: {
    title: string;
    studentIds: string[];
    sourceFormId: string;
    sourceResponseId: string;
  }) => void;
  onNavigate?: (page: TeacherNavPage) => void;
  onOpenShareForm: (formId: string) => void;
}

export function TeacherAssignments({
  globalSearch,
  onEditAssignment,
  onConvertProposal,
  onOpenShareForm,
}: TeacherAssignmentsProps) {
  const {
    students,
    assignments,
    forms,
    formResponses,
    deleteAssignment,
    updateAssignmentSchedule,
    pushToast,
  } = useCampus();

  const [subView, setSubView] = useState<'list' | 'create_form' | 'create_manual'>('list');
  const [tab, setTab] = useState<'all' | 'manual' | 'form' | 'proposals'>('all');
  const [search, setSearch] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);

  // Edit schedule modal state
  const [editingAssignment, setEditingAssignment] = useState<Assignment | null>(null);
  const [startInput, setStartInput] = useState('');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [presentationInput, setPresentationInput] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [menuOpen]);

  const effectiveSearch = (search || globalSearch).trim().toLowerCase();

  const proposalForms = useMemo(() => {
    const flagged = forms.filter((f) => f.isProjectProposalForm);
    return flagged.length > 0 ? flagged : forms.filter((f) => f.status === 'published');
  }, [forms]);

  const proposalResponses = useMemo(() => {
    const proposalFormIds = new Set(proposalForms.map((f) => f.id));
    return formResponses
      .filter((r) => proposalFormIds.has(r.formId))
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .filter((r) => {
        if (!effectiveSearch) return true;
        const form = forms.find((f) => f.id === r.formId);
        const answerText = Object.values(r.answers).join(' ');
        return `${r.respondentName} ${r.respondentEmail} ${form?.title || ''} ${answerText}`
          .toLowerCase()
          .includes(effectiveSearch);
      });
  }, [formResponses, proposalForms, forms, effectiveSearch]);

  const filteredAssignments = useMemo(() => {
    const base = assignments
      .filter((a) => a.status !== 'archived')
      .filter((a) => {
        if (tab === 'manual') return a.assignmentMode !== 'form_proposal';
        if (tab === 'form') return a.assignmentMode === 'form_proposal';
        return true;
      })
      .filter((a) => {
        if (!effectiveSearch) return true;
        return `${a.title} ${a.projectName || ''} ${a.batchName} ${a.projectType}`
          .toLowerCase()
          .includes(effectiveSearch);
      });
    return sortAssignmentsNewestFirst(base);
  }, [assignments, tab, effectiveSearch]);

  const extractProposalTitle = (resp: FormResponse, form?: FormDefinition): string => {
    if (!form) return `${resp.respondentName}'s Project`;
    const projectQ = form.questions.find(
      (q) =>
        q.type !== 'section' &&
        /project|title|idea|topic|assignment|name/i.test(q.label) &&
        !/your name|full name|student name|roll/i.test(q.label)
    );
    const val = projectQ ? resp.answers[projectQ.id] : undefined;
    if (typeof val === 'string' && val.trim().length > 1) return val.trim();
    return `${resp.respondentName}'s Project`;
  };

  const findStudentForResponse = (resp: FormResponse) =>
    students.find(
      (s) =>
        (resp.studentId && s.studentId.toLowerCase() === resp.studentId.toLowerCase()) ||
        s.email.toLowerCase() === resp.respondentEmail.toLowerCase() ||
        s.fullName.toLowerCase() === resp.respondentName.toLowerCase()
    );

  const isResponseAssigned = (respId: string) =>
    assignments.some((a) => a.sourceResponseId === respId);

  const copyFormUrl = async (formId: string) => {
    const url = `${window.location.origin}/?form=${encodeURIComponent(formId)}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Copied shareable form URL.');
    } catch {
      pushToast(url, 'info');
    }
  };

  const openEditModal = (a: Assignment) => {
    setEditingAssignment(a);
    setStartInput(a.startAt ? a.startAt.slice(0, 16) : '');
    setDeadlineInput(a.deadlineAt ? a.deadlineAt.slice(0, 16) : '');
    setPresentationInput(a.presentationAt ? a.presentationAt.slice(0, 10) : '');
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAssignment) return;
    setSavingSchedule(true);
    try {
      await updateAssignmentSchedule(editingAssignment.id, {
        startAt: new Date(startInput).toISOString(),
        deadlineAt: new Date(deadlineInput).toISOString(),
        presentationAt: presentationInput ? new Date(`${presentationInput}T14:00:00.000Z`).toISOString() : undefined,
      });
      setEditingAssignment(null);
    } finally {
      setSavingSchedule(false);
    }
  };

  if (subView === 'create_form') {
    return (
      <FormAssignmentBuilder
        onCancel={() => setSubView('list')}
        onPublished={() => setSubView('list')}
        onOpenShareForm={onOpenShareForm}
      />
    );
  }

  if (subView === 'create_manual') {
    return (
      <ManualAssignmentForm
        onCancel={() => setSubView('list')}
        onCreated={() => setSubView('list')}
      />
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">
            Assignments Management
          </h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Create manual class assignments or proposal forms, and manage active deadlines.
          </p>
        </div>

        {/* Create Dropdown Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label="Create new assignment"
            className={btnEmeraldClass}
          >
            <Plus className="w-4 h-4" />
            <span>Create Assignment</span>
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DCE7F7] rounded-xl shadow-lg py-1.5 z-30">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSubView('create_form');
                }}
                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#0F274A] hover:bg-[#F8FBFF] flex items-center gap-2.5 cursor-pointer"
              >
                <FolderPlus className="w-4 h-4 text-[#1D4ED8]" />
                <div>
                  <div>Assignment by Form</div>
                  <div className="text-[10.5px] font-normal text-[#526F99]">Students pick own project via public URL</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setSubView('create_manual');
                }}
                className="w-full text-left px-4 py-2.5 text-xs font-semibold text-[#0F274A] hover:bg-[#F8FBFF] flex items-center gap-2.5 border-t border-[#E5EEFA] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#10B981]" />
                <div>
                  <div>Manual Assignment</div>
                  <div className="text-[10.5px] font-normal text-[#526F99]">Teacher-assigned task &amp; brief</div>
                </div>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5EEFA] pb-3">
        <div className="flex items-center gap-2 overflow-x-auto text-xs font-semibold">
          {[
            { id: 'all', label: 'All Assignments' },
            { id: 'manual', label: 'Manual' },
            { id: 'form', label: 'By Form' },
            { id: 'proposals', label: `Proposals (${proposalResponses.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3.5 py-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                tab === t.id
                  ? 'border-[#1D4ED8] text-[#1D4ED8] font-bold'
                  : 'border-transparent text-[#526F99] hover:text-[#0F274A]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assignments…"
            className={`${inputClass} pl-8 py-1.5 w-52 text-xs`}
          />
        </div>
      </div>

      {/* Proposals Tab */}
      {tab === 'proposals' ? (
        proposalResponses.length === 0 ? (
          <EmptyState
            icon={FolderPlus}
            title="No form proposals yet"
            description="Create an Assignment by Form and share the public URL with Batch 5."
            actionLabel="Create Assignment by Form"
            onAction={() => setSubView('create_form')}
          />
        ) : (
          <>
            <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[10.5px] font-mono uppercase tracking-wider text-[#526F99]">
                    <th className="py-3 px-5 font-semibold whitespace-nowrap">Student</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Submitted Project / Idea</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Source Form</th>
                    <th className="py-3 px-5 text-right font-semibold whitespace-nowrap">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EEFA] text-xs">
                  {proposalResponses.map((resp) => {
                    const form = forms.find((f) => f.id === resp.formId);
                    const matchedStu = findStudentForResponse(resp);
                    const proposalTitle = extractProposalTitle(resp, form);
                    const assigned = isResponseAssigned(resp.id) || Boolean(resp.convertedAssignmentId);

                    return (
                      <tr key={resp.id} className="hover:bg-[#F8FBFF]">
                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <Avatar src={matchedStu?.avatarUrl} name={resp.respondentName} size="sm" />
                            <div>
                              <div className="font-semibold text-[#0F274A]">
                                {resp.respondentName}
                              </div>
                              <div className="text-[11px] font-mono text-[#526F99]">{resp.respondentEmail}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 max-w-[280px]">
                          <div className="font-semibold text-[#0F274A] truncate">
                            {proposalTitle}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-[#476285] whitespace-nowrap">
                          {form?.title || 'Project Form'}
                        </td>
                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          {assigned ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#DBEAFE] text-[#1D4ED8] font-semibold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Assigned
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                onConvertProposal({
                                  title: proposalTitle,
                                  studentIds: matchedStu ? [matchedStu.id] : [],
                                  sourceFormId: resp.formId,
                                  sourceResponseId: resp.id,
                                })
                              }
                              className={btnEmeraldClass}
                            >
                              <FolderPlus className="w-3.5 h-3.5" />
                              Assign as Task
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {proposalResponses.map((resp) => {
                const form = forms.find((f) => f.id === resp.formId);
                const matchedStu = findStudentForResponse(resp);
                const proposalTitle = extractProposalTitle(resp, form);
                const assigned = isResponseAssigned(resp.id) || Boolean(resp.convertedAssignmentId);

                return (
                  <div
                    key={resp.id}
                    className="bg-white border border-[#DCE7F7] rounded-xl p-4 shadow-xs space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar src={matchedStu?.avatarUrl} name={resp.respondentName} size="sm" />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[#0F274A] truncate">{resp.respondentName}</div>
                          <div className="text-[11px] font-mono text-[#526F99] truncate">{resp.respondentEmail}</div>
                        </div>
                      </div>
                      {assigned && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#DBEAFE] text-[#1D4ED8] font-semibold text-[11px] shrink-0">
                          <CheckCircle2 className="w-3 h-3" /> Assigned
                        </span>
                      )}
                    </div>
                    <div className="text-xs">
                      <div className="font-semibold text-[#0F274A]">{proposalTitle}</div>
                      <div className="text-[11px] text-[#526F99] mt-0.5">{form?.title || 'Project Form'}</div>
                    </div>
                    {!assigned && (
                      <button
                        type="button"
                        onClick={() =>
                          onConvertProposal({
                            title: proposalTitle,
                            studentIds: matchedStu ? [matchedStu.id] : [],
                            sourceFormId: resp.formId,
                            sourceResponseId: resp.id,
                          })
                        }
                        className={`${btnEmeraldClass} w-full justify-center`}
                      >
                        <FolderPlus className="w-3.5 h-3.5" />
                        Assign as Task
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )
      ) : filteredAssignments.length === 0 ? (
        <EmptyState
          icon={FolderPlus}
          title="No assignments yet"
          description="Click 'Create Assignment' above to publish either an Assignment by Form or a Manual Assignment."
          actionLabel="Create Manual Assignment"
          onAction={() => setSubView('create_manual')}
        />
      ) : (
        /* Sleek Compact Horizontal Row Cards */
        <div className="space-y-3">
          {filteredAssignments.map((a) => {
            const isClosed = isAssignmentDeadlineOver(a);

            return (
              <div
                key={a.id}
                className="bg-white border border-[#DCE7F7] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs hover:border-[#1D4ED8] transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <FolderPlus className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                      <span>{a.assignmentMode === 'form_proposal' ? 'Form Assignment' : 'Manual Assignment'}</span>
                      <span className="text-[#C7D7EE]">·</span>
                      <span className="text-[#526F99]">{a.batchName}</span>
                    </div>
                    <h3 className="font-display text-sm font-bold text-[#0F274A] truncate">
                      {a.title}
                    </h3>
                    {a.projectName && (
                      <p className="text-xs text-[#526F99] truncate mt-0.5">
                        Topic: {a.projectName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 shrink-0">
                  <div className="hidden lg:flex items-center gap-4 text-xs font-mono text-[#526F99]">
                    <div>Start: <strong className="text-[#0F274A]">{formatShortDate(a.startAt)}</strong></div>
                    <div>Last: <strong className="text-[#0F274A]">{formatShortDate(a.deadlineAt)}</strong></div>
                    <div>Demo: <strong className="text-[#0F274A]">{a.presentationAt ? formatShortDate(a.presentationAt) : 'TBA'}</strong></div>
                  </div>

                  <StatusBadge
                    status={isClosed ? 'overdue' : a.status}
                    labelOverride={isClosed ? 'Closed' : 'Open'}
                  />

                  <div className="flex items-center gap-1">
                    {a.sourceFormId && (
                      <button
                        type="button"
                        onClick={() => void copyFormUrl(a.sourceFormId!)}
                        aria-label={`Copy form link for ${a.title}`}
                        title="Copy Public Form URL"
                        className="p-1.5 rounded-lg text-[#526F99] hover:text-[#1D4ED8] hover:bg-[#EFF6FF] cursor-pointer"
                      >
                        <Copy className="w-4 h-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(a)}
                      aria-label={`Edit schedule for ${a.title}`}
                      title="Edit Schedule & Dates"
                      className="p-1.5 rounded-lg text-[#526F99] hover:text-[#0F274A] hover:bg-[#EFF6FF] cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteAssignment(a.id)}
                      aria-label={`Delete ${a.title}`}
                      title="Delete Assignment"
                      className="p-1.5 rounded-lg text-[#526F99] hover:text-[#DC2626] hover:bg-[#FEE2E2]/50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Edit Schedule Modal */}
      <Modal
        open={Boolean(editingAssignment)}
        onClose={() => setEditingAssignment(null)}
        title={editingAssignment ? `Edit Schedule: ${editingAssignment.title}` : 'Edit Assignment Schedule'}
        subtitle="Modify start date, deadline, and presentation date anytime."
        maxWidth="max-w-md"
      >
        {editingAssignment && (
          <form onSubmit={handleSaveSchedule} className="space-y-4">
            <div>
              <label htmlFor="edit-start" className={labelClass}>Start Date &amp; Time</label>
              <input
                id="edit-start"
                type="datetime-local"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="edit-deadline" className={labelClass}>Last Date &amp; Time (Deadline)</label>
              <input
                id="edit-deadline"
                type="datetime-local"
                value={deadlineInput}
                onChange={(e) => setDeadlineInput(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="edit-pres" className={labelClass}>Presentation Date</label>
              <input
                id="edit-pres"
                type="date"
                value={presentationInput}
                onChange={(e) => setPresentationInput(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[#E5EEFA]">
              <button type="button" onClick={() => setEditingAssignment(null)} className={btnSecondaryClass}>
                Cancel
              </button>
              <button type="submit" disabled={savingSchedule} className={btnEmeraldClass}>
                {savingSchedule ? 'Saving…' : 'Save Schedule'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
