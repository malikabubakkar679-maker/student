import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  ClipboardCheck,
  ExternalLink,
  GitBranch,
  Globe,
  Lock,
  Presentation,
  Upload,
} from 'lucide-react';
import { makeId, useCampus } from '../../context/CampusContext';
import {
  formatCountdown,
  formatDateTime,
  formatShortDate,
  getStudentSubmissionStatus,
  isAssignmentDeadlineOver,
  isSafeExternalUrl,
  sortAssignmentsNewestFirst,
  validateSubmissionPayload,
} from '../../utils/academicLogic';
import type { Assignment, NotificationItem, Submission } from '../../types/academic';
import {
  btnEmeraldClass,
  btnSecondaryClass,
  EmptyState,
  inputClass,
  labelClass,
  Modal,
  StatusBadge,
} from '../ui/Primitives';

interface FocusedTarget {
  type: NotificationItem['type'];
  targetId?: string;
  nonce: number;
}

interface StudentAssignmentsProps {
  focusTarget?: FocusedTarget | null;
  searchQuery?: string;
}

export function StudentAssignments({ focusTarget, searchQuery = '' }: StudentAssignmentsProps) {
  const { account, currentStudentProfile, assignments, submissions, forms, formResponses, submitAssignment } = useCampus();
  const [selected, setSelected] = useState<Assignment | null>(null);
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'submitted'>('all');
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [projectTitle, setProjectTitle] = useState('');
  const [projectDescription, setProjectDescription] = useState('');
  const [githubUrl, setGithubUrl] = useState('');
  const [liveUrl, setLiveUrl] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const getExistingSubmission = (assignmentId: string) =>
    submissions.find(
      (s) =>
        s.assignmentId === assignmentId &&
        (s.studentId === currentStudentProfile?.id || s.studentUid === account?.uid)
    );

  const allMyAssignments = useMemo(() => {
    const stuId = currentStudentProfile?.id;
    const batchId = currentStudentProfile?.batchId;
    const filtered = assignments.filter((a) => {
      if (a.status !== 'published') return false;
      if (a.targetStudentIds?.length > 0 && stuId) return a.targetStudentIds.includes(stuId);
      return a.batchId === 'all' || !batchId || a.batchId === batchId;
    });
    return sortAssignmentsNewestFirst(filtered);
  }, [assignments, currentStudentProfile]);

  const myAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMyAssignments.filter((a) => {
      const hasSub = Boolean(getExistingSubmission(a.id));
      if (filterTab === 'submitted' && !hasSub) return false;
      if (filterTab === 'pending' && hasSub) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        (a.projectName || '').toLowerCase().includes(q) ||
        (a.summary || a.instructions || '').toLowerCase().includes(q)
      );
    });
  }, [allMyAssignments, filterTab, searchQuery, submissions, currentStudentProfile, account]);

  const getMyFormProposal = (a: Assignment): string | undefined => {
    if (!a.sourceFormId) return undefined;
    const myEmail = (currentStudentProfile?.email || account?.email || '').toLowerCase();
    const mySid = (currentStudentProfile?.studentId || '').toLowerCase();
    const resp = formResponses.find(
      (r) =>
        r.formId === a.sourceFormId &&
        ((account?.uid && r.respondentUid === account.uid) ||
          (mySid && r.studentId?.toLowerCase() === mySid) ||
          (myEmail && r.respondentEmail.toLowerCase() === myEmail))
    );
    if (!resp) return undefined;
    const linkedForm = forms.find((f) => f.id === a.sourceFormId);
    const projectQ = linkedForm?.questions.find(
      (q) =>
        q.type !== 'section' &&
        /project|title|idea|topic|assignment|name/i.test(q.label) &&
        !/your name|full name|student name|roll/i.test(q.label)
    );
    const val = projectQ ? resp.answers[projectQ.id] : undefined;
    return typeof val === 'string' && val.trim() ? val.trim() : undefined;
  };

  const openSubmitModal = (a: Assignment) => {
    if (isAssignmentDeadlineOver(a)) return;
    const existing = getExistingSubmission(a.id);
    const proposalTitle = getMyFormProposal(a);
    setSelected(a);
    setProjectTitle(existing?.projectTitle || proposalTitle || '');
    setProjectDescription(existing?.projectDescription || '');
    setGithubUrl(existing?.githubUrl || '');
    setLiveUrl(existing?.liveUrl || '');
    setErrors([]);
  };

  // React to deep-link notification clicks
  useEffect(() => {
    if (!focusTarget?.targetId) return;
    if (
      focusTarget.type !== 'assignment' &&
      focusTarget.type !== 'deadline' &&
      focusTarget.type !== 'revision'
    ) {
      return;
    }
    const targetAsgn = allMyAssignments.find((a) => a.id === focusTarget.targetId);
    if (!targetAsgn) return;
    setFilterTab('all');
    setHighlightedId(targetAsgn.id);
    if (!isAssignmentDeadlineOver(targetAsgn)) {
      openSubmitModal(targetAsgn);
    }
    const timer = window.setTimeout(() => setHighlightedId(null), 5000);
    return () => window.clearTimeout(timer);
  }, [focusTarget, allMyAssignments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    if (!currentStudentProfile) {
      setErrors(['Please complete your student profile / onboarding before submitting assignments.']);
      return;
    }

    if (isAssignmentDeadlineOver(selected)) {
      setErrors(['Deadline has passed. Submissions are closed unless your instructor extends the deadline.']);
      return;
    }

    const validation = validateSubmissionPayload(selected, {
      projectTitle,
      projectDescription,
      githubUrl,
      liveUrl,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors([]);
    setSubmitting(true);
    try {
      const existing = getExistingSubmission(selected.id);
      const nextVersion = existing ? existing.version + 1 : 1;
      const nowIso = new Date().toISOString();

      const canUpdateExisting = Boolean(existing && account?.uid && existing.studentUid === account.uid);
      const cleanTitle = projectTitle.trim().slice(0, 155);
      const cleanDesc = projectDescription.trim().slice(0, 2400);

      const snapshotEntry = {
        version: nextVersion,
        projectTitle: cleanTitle,
        projectDescription: cleanDesc,
        githubUrl: githubUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        attachmentNames: [],
        submittedAt: nowIso,
        isLate: validation.isLate,
      };

      const prevVersions = existing?.versions?.length
        ? existing.versions
        : existing
        ? [
            {
              version: existing.version,
              projectTitle: existing.projectTitle,
              projectDescription: existing.projectDescription,
              githubUrl: existing.githubUrl,
              liveUrl: existing.liveUrl,
              attachmentNames: [],
              submittedAt: existing.submittedAt,
              isLate: existing.isLate,
            },
          ]
        : [];

      const payload: Submission = {
        id: canUpdateExisting ? existing!.id : makeId('sub'),
        assignmentId: selected.id,
        studentId: currentStudentProfile.id,
        studentUid: account?.uid,
        studentName: currentStudentProfile.fullName,
        projectTitle: cleanTitle,
        projectDescription: cleanDesc,
        githubUrl: githubUrl.trim() || undefined,
        liveUrl: liveUrl.trim() || undefined,
        attachments: [],
        submittedAt: nowIso,
        isLate: validation.isLate,
        version: nextVersion,
        versions: [...prevVersions, snapshotEntry],
        evaluationStatus: 'pending_review',
      };
      await submitAssignment(payload);
      setSelected(null);
    } catch (err) {
      setErrors([
        err instanceof Error
          ? err.message
          : 'Could not save your submission. Please verify your connection and try again.',
      ]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#DCE7F7]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">My Assignments</h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            View assigned tasks and submit your project name, description, GitHub URL, and website URL before the deadline closes.
          </p>
        </div>

        <div className="inline-flex p-1 bg-white border border-[#DCE7F7] rounded-xl shadow-xs shrink-0 self-start sm:self-auto">
          {([
            ['all', `All (${allMyAssignments.length})`],
            ['pending', 'Pending'],
            ['submitted', 'Submitted'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilterTab(id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                filterTab === id ? 'bg-[#1D4ED8] text-white' : 'text-[#526F99] hover:text-[#0F274A]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {myAssignments.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No matching assignments"
          description="Class assignments and form-based projects assigned to your batch will appear here."
        />
      ) : (
        <div className="space-y-4">
          {myAssignments.map((a) => {
            const sub = getExistingSubmission(a.id);
            const displayStatus = getStudentSubmissionStatus(a, sub);
            const deadlineClosed = isAssignmentDeadlineOver(a);
            const myProposal = getMyFormProposal(a);
            const isHighlighted = highlightedId === a.id;

            return (
              <div
                key={a.id}
                className={`bg-white border rounded-2xl p-6 shadow-xs transition-all ${
                  isHighlighted
                    ? 'border-[#1D4ED8] ring-2 ring-[#2563EB]/25'
                    : 'border-[#DCE7F7]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#1D4ED8] mb-1">
                      <span>{a.assignmentMode === 'form_proposal' ? 'Form Assignment' : 'Manual Assignment'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#526F99]">{a.batchName}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#0F274A]">{a.title}</h3>
                    {a.projectName && (
                      <p className="mt-1 text-xs font-semibold text-[#1D4ED8]">
                        Assigned Project Topic: {a.projectName}
                      </p>
                    )}
                    {myProposal && (
                      <p className="mt-1 text-xs font-semibold text-[#1D4ED8]">
                        Your Selected Project: {myProposal}
                      </p>
                    )}
                    {(a.summary || a.instructions) && (
                      <p className="mt-1.5 text-xs text-[#476285] leading-relaxed">
                        {a.summary || a.instructions}
                      </p>
                    )}
                  </div>
                  <StatusBadge
                    status={deadlineClosed && !sub ? 'overdue' : displayStatus}
                    labelOverride={deadlineClosed && !sub ? 'Closed' : undefined}
                  />
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F4F7FC] text-[#0F274A]">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>Start: <strong>{formatShortDate(a.startAt)}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F4F7FC] text-[#0F274A]">
                    <CalendarClock className="w-3.5 h-3.5 text-[#D97706] shrink-0" />
                    <span>Last: <strong>{formatShortDate(a.deadlineAt)}</strong></span>
                  </div>
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[#F4F7FC] text-[#0F274A]">
                    <Presentation className="w-3.5 h-3.5 text-[#0EA5E9] shrink-0" />
                    <span>
                      Presentation: <strong>{a.presentationAt ? formatShortDate(a.presentationAt) : 'TBA'}</strong>
                    </span>
                  </div>
                </div>

                {sub && (
                  <div className="mt-4 p-4 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-semibold text-[#0F274A]">{sub.projectTitle}</span>
                        <span className="text-[#526F99] ml-2">
                          v{sub.version} · {formatDateTime(sub.submittedAt)}
                          {typeof sub.marks === 'number' ? ` · ${sub.marks}/${a.maxMarks}` : ''}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        {isSafeExternalUrl(sub.githubUrl) && (
                          <a
                            href={sub.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1D4ED8] hover:underline inline-flex items-center gap-1 font-semibold"
                          >
                            GitHub <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        {isSafeExternalUrl(sub.liveUrl) && (
                          <a
                            href={sub.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#1D4ED8] hover:underline inline-flex items-center gap-1 font-semibold"
                          >
                            Website <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <p className="text-[#476285]">{sub.projectDescription}</p>
                    {sub.feedback && (
                      <p className="text-[#1D4ED8] font-semibold">Instructor Feedback: {sub.feedback}</p>
                    )}
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-[#E5EEFA] flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#526F99]">
                    <CalendarClock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    {formatCountdown(a.deadlineAt)}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {a.sourceFormId && !myProposal && !deadlineClosed && (
                      <a href={`/?form=${encodeURIComponent(a.sourceFormId)}`} className={btnSecondaryClass}>
                        Fill Proposal Form
                      </a>
                    )}

                    {deadlineClosed ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#B91C1C] bg-[#FEE2E2] rounded-lg cursor-not-allowed opacity-90"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Submissions Closed — Time Over
                      </button>
                    ) : (
                      <button type="button" onClick={() => openSubmitModal(a)} className={btnEmeraldClass}>
                        <Upload className="w-4 h-4" />
                        {sub ? 'Update Submission' : 'Submit Assignment'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Submit: ${selected.title}` : 'Submit Assignment'}
        subtitle="Enter your project name, description, GitHub URL, and website URL."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errors.length > 0 && (
            <div className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B]">
              <ul className="list-disc list-inside space-y-0.5">
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <label htmlFor="sub-title" className={labelClass}>
              Project Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="sub-title"
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g., CampusFlow Portal"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="sub-desc" className={labelClass}>
              Description <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="sub-desc"
              rows={3}
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Briefly describe what your project does and key features…"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="sub-gh" className={labelClass}>
              GitHub URL
            </label>
            <div className="relative">
              <GitBranch className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="sub-gh"
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div>
            <label htmlFor="sub-live" className={labelClass}>
              Website URL
            </label>
            <div className="relative">
              <Globe className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="sub-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://your-project.vercel.app"
                className={`${inputClass} pl-9`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E5EEFA]">
            <button type="button" onClick={() => setSelected(null)} className={btnSecondaryClass}>
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={btnEmeraldClass}>
              {submitting ? 'Submitting…' : 'Submit Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
