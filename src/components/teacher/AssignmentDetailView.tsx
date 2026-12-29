import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  GitBranch,
  Globe,
  Save,
  Trash2,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import {
  formatCountdown,
  formatDateTime,
  isAssignmentDeadlineOver,
  isSafeExternalUrl,
} from '../../utils/academicLogic';
import type { Assignment, StudentProfile, Submission } from '../../types/academic';
import {
  Avatar,
  btnEmeraldClass,
  btnSecondaryClass,
  ImageLightbox,
  inputClass,
  labelClass,
  StatusBadge,
} from '../ui/Primitives';

export function AssignmentDetailView({
  assignment,
  onBack,
  onOpenShareForm,
}: {
  assignment: Assignment;
  onBack: () => void;
  onOpenShareForm: (formId: string) => void;
}) {
  const {
    students,
    submissions,
    formResponses,
    forms,
    updateAssignmentSchedule,
    toggleSubmissionCheck,
    deleteAssignment,
    pushToast,
  } = useCampus();

  const toLocalDateTimeInput = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const [startInput, setStartInput] = useState(() => toLocalDateTimeInput(assignment.startAt));
  const [deadlineInput, setDeadlineInput] = useState(() => toLocalDateTimeInput(assignment.deadlineAt));
  const [presentationInput, setPresentationInput] = useState(() =>
    assignment.presentationAt ? assignment.presentationAt.slice(0, 10) : ''
  );
  const [savingSchedule, setSavingSchedule] = useState(false);

  const [mobilePanel, setMobilePanel] = useState<'submitted' | 'unsubmitted'>('submitted');
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [previewStudent, setPreviewStudent] = useState<{
    src?: string;
    name: string;
    subtitle?: string;
  } | null>(null);

  const deadlineClosed = isAssignmentDeadlineOver(assignment);
  const linkedForm = assignment.sourceFormId
    ? forms.find((f) => f.id === assignment.sourceFormId)
    : undefined;

  // Target students in cohort
  const targetStudents = useMemo(() => {
    if (assignment.targetStudentIds?.length > 0) {
      return students.filter((s) => assignment.targetStudentIds.includes(s.id));
    }
    return students.filter(
      (s) => assignment.batchId === 'all' || s.batchId === assignment.batchId || s.batchName === assignment.batchName
    );
  }, [students, assignment]);

  const assignmentSubmissions = useMemo(
    () =>
      submissions
        .filter((sub) => sub.assignmentId === assignment.id)
        .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()),
    [submissions, assignment.id]
  );

  const submittedStudentIds = useMemo(
    () => new Set(assignmentSubmissions.map((s) => s.studentId)),
    [assignmentSubmissions]
  );

  const unsubmittedStudents = useMemo(
    () => targetStudents.filter((s) => !submittedStudentIds.has(s.id)),
    [targetStudents, submittedStudentIds]
  );

  const getProposalForStudent = (stu: StudentProfile) => {
    if (!assignment.sourceFormId) return undefined;
    return formResponses.find(
      (r) =>
        r.formId === assignment.sourceFormId &&
        ((r.studentId && r.studentId.toLowerCase() === stu.studentId.toLowerCase()) ||
          r.respondentEmail.toLowerCase() === stu.email.toLowerCase() ||
          (stu.uid && r.respondentUid === stu.uid))
    );
  };

  const extractProposalTitle = (stu: StudentProfile) => {
    const resp = getProposalForStudent(stu);
    if (!resp || !linkedForm) return undefined;
    const projectQ = linkedForm.questions.find(
      (q) =>
        q.type !== 'section' &&
        /project|title|idea|topic|assignment|name/i.test(q.label) &&
        !/your name|full name|student name|roll/i.test(q.label)
    );
    const val = projectQ ? resp.answers[projectQ.id] : undefined;
    return typeof val === 'string' && val.trim() ? val.trim() : undefined;
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startInput || !deadlineInput) {
      pushToast('Both start and last date/time are required.', 'error');
      return;
    }
    const startMs = new Date(startInput).getTime();
    const deadMs = new Date(deadlineInput).getTime();
    if (deadMs <= startMs) {
      pushToast('Last date & time must be after start date & time.', 'error');
      return;
    }
    setSavingSchedule(true);
    try {
      await updateAssignmentSchedule(assignment.id, {
        startAt: new Date(startInput).toISOString(),
        deadlineAt: new Date(deadlineInput).toISOString(),
        presentationAt: presentationInput
          ? new Date(`${presentationInput}T14:00:00.000Z`).toISOString()
          : undefined,
      });
    } finally {
      setSavingSchedule(false);
    }
  };

  const copyFormLink = async () => {
    if (!assignment.sourceFormId) return;
    const url = `${window.location.origin}/?form=${encodeURIComponent(assignment.sourceFormId)}`;
    try {
      await navigator.clipboard.writeText(url);
      pushToast('Public form URL copied to clipboard.');
    } catch {
      pushToast(url, 'info');
    }
  };

  const handleToggleCheck = async (sub: Submission) => {
    await toggleSubmissionCheck(sub.id, !sub.checked);
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button type="button" onClick={onBack} className={btnSecondaryClass}>
            <ArrowLeft className="w-4 h-4" />
            Assignments
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#DBEAFE] text-[#1D4ED8] font-semibold">
                {assignment.assignmentMode === 'form_proposal' ? 'Assignment by Form' : 'Manual Assignment'}
              </span>
              <StatusBadge
                status={deadlineClosed ? 'overdue' : 'active'}
                labelOverride={deadlineClosed ? 'Submissions Closed' : 'Open for Submissions'}
              />
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-[#0F274A] truncate">
              {assignment.title}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {assignment.sourceFormId && (
            <>
              <button type="button" onClick={() => void copyFormLink()} className={btnSecondaryClass}>
                <Copy className="w-3.5 h-3.5 text-[#1D4ED8]" />
                Copy Form URL
              </button>
              <button
                type="button"
                onClick={() => onOpenShareForm(assignment.sourceFormId!)}
                className={btnSecondaryClass}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Form
              </button>
            </>
          )}
          <button
            type="button"
            onClick={async () => {
              await deleteAssignment(assignment.id);
              onBack();
            }}
            aria-label={`Delete ${assignment.title}`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Brief + Editable Deadline Schedule Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-4 bg-white border border-[#DCE7F7] rounded-xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#1D4ED8]">
              Brief &amp; Cohort Scope
            </span>
            <span className="text-xs font-semibold text-[#0F274A]">{assignment.batchName}</span>
          </div>
          {assignment.projectName && (
            <div className="p-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE]">
              <div className="text-[10.5px] font-mono uppercase text-[#1D4ED8]">
                Base Project Topic
              </div>
              <div className="text-sm font-bold text-[#0F274A] mt-0.5">
                {assignment.projectName}
              </div>
            </div>
          )}
          <p className="text-xs text-[#476285] leading-relaxed">
            {assignment.summary || assignment.instructions || 'Students submit their GitHub repository and live website URL here.'}
          </p>
          <div className="pt-2 border-t border-[#E5EEFA] flex items-center justify-between text-xs">
            <span className="text-[#526F99]">Deadline Status</span>
            <span className="font-mono font-semibold text-[#1D4ED8]">
              {formatCountdown(assignment.deadlineAt)}
            </span>
          </div>
        </div>

        {/* Inline Schedule & Deadline Control */}
        <form
          onSubmit={handleSaveSchedule}
          className="lg:col-span-8 bg-white border border-[#DCE7F7] rounded-xl p-5 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#1D4ED8]">
                Schedule Control · Adjust Anytime
              </span>
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Increase or Decrease Assignment Deadline
              </h3>
            </div>
            <button type="submit" disabled={savingSchedule} className={btnEmeraldClass}>
              <Save className="w-3.5 h-3.5" />
              {savingSchedule ? 'Updating…' : 'Update Dates & Time'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="det-start" className={labelClass}>Start Date &amp; Time</label>
              <input
                id="det-start"
                type="datetime-local"
                value={startInput}
                onChange={(e) => setStartInput(e.target.value)}
                className={`${inputClass} px-2.5 text-xs`}
              />
            </div>
            <div>
              <label htmlFor="det-deadline" className={labelClass}>Last Date &amp; Time</label>
              <input
                id="det-deadline"
                type="datetime-local"
                value={deadlineInput}
                onChange={(e) => setDeadlineInput(e.target.value)}
                className={`${inputClass} px-2.5 text-xs`}
              />
            </div>
            <div>
              <label htmlFor="det-pres" className={labelClass}>Presentation Date</label>
              <input
                id="det-pres"
                type="date"
                value={presentationInput}
                onChange={(e) => setPresentationInput(e.target.value)}
                className={`${inputClass} px-2.5 text-xs`}
              />
            </div>
          </div>
          <p className="text-[11px] text-[#526F99]">
            Once Last Date &amp; Time passes, submissions automatically lock in the Student Portal. Extend the date here anytime to re-open.
          </p>
        </form>
      </div>

      {/* Mobile Tab Switcher */}
      <div className="flex lg:hidden items-center gap-1 p-1 bg-white border border-[#DCE7F7] rounded-xl">
        <button
          type="button"
          onClick={() => setMobilePanel('submitted')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            mobilePanel === 'submitted'
              ? 'bg-[#1D4ED8] text-white'
              : 'text-[#476285]'
          }`}
        >
          Submitted ({assignmentSubmissions.length})
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel('unsubmitted')}
          className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
            mobilePanel === 'unsubmitted'
              ? 'bg-[#1D4ED8] text-white'
              : 'text-[#476285]'
          }`}
        >
          Unsubmitted ({unsubmittedStudents.length})
        </button>
      </div>

      {/* Split Panels: Submitted Students (Left) vs Unsubmitted Students (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Submitted Students Column */}
        <section
          className={`${
            mobilePanel === 'submitted' ? 'block' : 'hidden lg:block'
          } bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs`}
        >
          <div className="px-5 py-3.5 bg-[#F8FBFF] border-b border-[#E5EEFA] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#1D4ED8]" />
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Submitted Students
              </h3>
            </div>
            <span className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
              {assignmentSubmissions.length} / {targetStudents.length || assignmentSubmissions.length}
            </span>
          </div>

          <div className="divide-y divide-[#E5EEFA]">
            {assignmentSubmissions.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#526F99]">
                No students have submitted this assignment yet.
              </div>
            ) : (
              assignmentSubmissions.map((sub) => {
                const stu = students.find((s) => s.id === sub.studentId);
                const isExpanded = expandedSubId === sub.id;
                const isChecked = Boolean(sub.checked);

                return (
                  <div
                    key={sub.id}
                    className={`transition-colors ${
                      isChecked
                        ? 'bg-[#EFF6FF]/60'
                        : 'hover:bg-[#F8FBFF]'
                    }`}
                  >
                    {/* Main Row with Center Horizontal Strikethrough Line when Checked */}
                    <div className="relative px-4 py-3 flex items-center justify-between gap-3">
                      {isChecked && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 right-24 top-1/2 -translate-y-1/2 h-[2px] bg-[#1D4ED8]/75 z-10 rounded-full"
                        />
                      )}

                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <Avatar
                          src={stu?.avatarUrl}
                          name={sub.studentName}
                          size="sm"
                          onClick={() =>
                            setPreviewStudent({
                              src: stu?.avatarUrl,
                              name: sub.studentName,
                              subtitle: stu?.studentId,
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() => setExpandedSubId(isExpanded ? null : sub.id)}
                          className="min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold truncate ${
                                isChecked
                                  ? 'line-through text-[#476285]'
                                  : 'text-[#0F274A]'
                              }`}
                            >
                              {sub.studentName}
                            </span>
                            <StatusBadge
                              status={sub.isLate ? 'late' : 'submitted'}
                              labelOverride={sub.isLate ? 'Late' : 'Submitted'}
                            />
                          </div>
                          <div
                            className={`text-xs truncate mt-0.5 ${
                              isChecked
                                ? 'line-through text-[#526F99]'
                                : 'text-[#526F99]'
                            }`}
                          >
                            {sub.projectTitle} · {formatDateTime(sub.submittedAt)}
                          </div>
                        </button>
                      </div>

                      {/* Check Toggle Button */}
                      <button
                        type="button"
                        onClick={() => void handleToggleCheck(sub)}
                        aria-label={isChecked ? `Uncheck ${sub.studentName}` : `Check ${sub.studentName}`}
                        className={`relative z-20 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors shrink-0 cursor-pointer ${
                          isChecked
                            ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                            : 'bg-white text-[#0F274A] border-[#C7D7EE] hover:border-[#1D4ED8]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isChecked ? 'Checked' : 'Check'}</span>
                      </button>
                    </div>

                    {/* Expanded Project Details & Clickable Links */}
                    {isExpanded && (
                      <div className="px-4 pb-4 pt-1 border-t border-[#E5EEFA] bg-[#F8FBFF]/80 space-y-2.5 text-xs">
                        <div className="text-[#0F274A] font-semibold">
                          Project: {sub.projectTitle}
                        </div>
                        <p className="text-[#476285] leading-relaxed">
                          {sub.projectDescription}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {isSafeExternalUrl(sub.githubUrl) && (
                            <a
                              href={sub.githubUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#C7D7EE] text-[#0F274A] font-semibold hover:border-[#1D4ED8]"
                            >
                              <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8]" />
                              GitHub Repo
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {isSafeExternalUrl(sub.liveUrl) && (
                            <a
                              href={sub.liveUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white font-semibold hover:bg-[#1E40AF]"
                            >
                              <Globe className="w-3.5 h-3.5" />
                              Live Website
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Unsubmitted Students Column */}
        <section
          className={`${
            mobilePanel === 'unsubmitted' ? 'block' : 'hidden lg:block'
          } bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs`}
        >
          <div className="px-5 py-3.5 bg-[#F8FBFF] border-b border-[#E5EEFA] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <UserX className="w-4 h-4 text-[#D97706]" />
              <h3 className="font-display text-sm font-bold text-[#0F274A]">
                Unsubmitted Students
              </h3>
            </div>
            <span className="font-mono text-xs font-bold text-[#B45309] tabular-nums">
              {unsubmittedStudents.length} pending
            </span>
          </div>

          <div className="divide-y divide-[#E5EEFA]">
            {unsubmittedStudents.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#1D4ED8] font-medium inline-flex items-center justify-center gap-2 w-full">
                <CheckCircle2 className="w-4 h-4" />
                Every student in this cohort has submitted!
              </div>
            ) : (
              unsubmittedStudents.map((stu) => {
                const chosenProposal = extractProposalTitle(stu);
                return (
                  <div
                    key={stu.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#F8FBFF] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar
                        src={stu.avatarUrl}
                        name={stu.fullName}
                        size="sm"
                        onClick={() =>
                          setPreviewStudent({
                            src: stu.avatarUrl,
                            name: stu.fullName,
                            subtitle: `${stu.studentId} · ${stu.batchName}`,
                          })
                        }
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#0F274A] truncate">
                          {stu.fullName}
                        </div>
                        <div className="text-[11px] font-mono text-[#526F99] truncate">
                          {stu.studentId} · {stu.whatsapp}
                        </div>
                        {chosenProposal && (
                          <div className="text-[11px] text-[#1D4ED8] font-medium truncate mt-0.5">
                            Form Project: {chosenProposal}
                          </div>
                        )}
                      </div>
                    </div>
                    <StatusBadge
                      status={deadlineClosed ? 'overdue' : 'waiting'}
                      labelOverride={deadlineClosed ? 'Missing' : 'Pending'}
                    />
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      <ImageLightbox
        open={Boolean(previewStudent)}
        src={previewStudent?.src}
        title={previewStudent?.name || ''}
        subtitle={previewStudent?.subtitle}
        onClose={() => setPreviewStudent(null)}
      />
    </div>
  );
}
