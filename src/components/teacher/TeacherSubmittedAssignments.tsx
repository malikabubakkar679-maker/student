import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  GitBranch,
  Globe,
  History,
  MoreVertical,
  Search,
  UserX,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import {
  formatDateTime,
  formatShortDate,
  isAssignmentDeadlineOver,
  isSafeExternalUrl,
  sortAssignmentsNewestFirst,
} from '../../utils/academicLogic';
import type { Assignment, Submission, SubmissionEvalStatus } from '../../types/academic';
import {
  Avatar,
  btnEmeraldClass,
  btnSecondaryClass,
  EmptyState,
  ImageLightbox,
  inputClass,
  labelClass,
  Modal,
  SlideDrawer,
  StatusBadge,
} from '../ui/Primitives';

export function TeacherSubmittedAssignments({ globalSearch }: { globalSearch: string }) {
  const { assignments, submissions, students, account, evaluateSubmission, toggleSubmissionCheck } = useCampus();

  const [mainTab, setMainTab] = useState<'submitted' | 'unsubmitted' | 'checked'>('submitted');
  const [search, setSearch] = useState('');
  const [assignmentDateFilter, setAssignmentDateFilter] = useState('all');

  // History 3-dot modal
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const [selectedSub, setSelectedSub] = useState<{
    submission: Submission;
    assignment?: Assignment;
  } | null>(null);

  const [previewPhoto, setPreviewPhoto] = useState<{
    src?: string;
    name: string;
    subtitle?: string;
  } | null>(null);

  const [evalMarks, setEvalMarks] = useState<number>(0);
  const [evalFeedback, setEvalFeedback] = useState('');
  const [evalSaving, setEvalSaving] = useState(false);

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

  const sortedAssignments = useMemo(
    () => sortAssignmentsNewestFirst(assignments.filter((a) => a.status !== 'archived')),
    [assignments]
  );

  // Assignment issuance dates for filter dropdown (only dates when assignments were issued)
  const issuanceDateOptions = useMemo(() => {
    const map = new Map<string, { dateStr: string; label: string; assignmentId: string }>();
    for (const a of sortedAssignments) {
      const d = formatShortDate(a.startAt);
      if (!map.has(d)) {
        map.set(d, { dateStr: a.startAt, label: `${a.title} (${d})`, assignmentId: a.id });
      }
    }
    return Array.from(map.entries()).map(([dateText, info]) => ({
      dateText,
      ...info,
    }));
  }, [sortedAssignments]);

  const rows = useMemo(() => {
    return [...submissions]
      .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime())
      .filter((sub) => {
        if (mainTab === 'submitted' && sub.checked) return false;
        if (mainTab === 'checked' && !sub.checked) return false;
        if (assignmentDateFilter !== 'all') {
          const asgn = assignments.find((a) => a.id === sub.assignmentId);
          if (!asgn || formatShortDate(asgn.startAt) !== assignmentDateFilter) return false;
        }
        if (effectiveSearch) {
          const asgn = assignments.find((a) => a.id === sub.assignmentId);
          const hay = `${sub.projectTitle} ${sub.studentName} ${sub.projectDescription} ${asgn?.title || ''}`.toLowerCase();
          if (!hay.includes(effectiveSearch)) return false;
        }
        return true;
      })
      .map((sub) => ({
        submission: sub,
        assignment: assignments.find((a) => a.id === sub.assignmentId),
        student: students.find((s) => s.id === sub.studentId),
      }));
  }, [submissions, mainTab, assignmentDateFilter, effectiveSearch, assignments, students]);

  // Target assignment for unsubmitted tab
  const unsubmittedTargetAssignment = useMemo(() => {
    if (assignmentDateFilter !== 'all') {
      const match = sortedAssignments.find((a) => formatShortDate(a.startAt) === assignmentDateFilter);
      if (match) return match;
    }
    return sortedAssignments[0];
  }, [assignmentDateFilter, sortedAssignments]);

  const unsubmittedStudents = useMemo(() => {
    if (!unsubmittedTargetAssignment) return [];
    const scope =
      unsubmittedTargetAssignment.targetStudentIds?.length > 0
        ? students.filter((s) => unsubmittedTargetAssignment.targetStudentIds.includes(s.id))
        : students.filter(
            (s) =>
              unsubmittedTargetAssignment.batchId === 'all' ||
              s.batchId === unsubmittedTargetAssignment.batchId ||
              s.batchName === unsubmittedTargetAssignment.batchName
          );
    const turnedInIds = new Set(
      submissions
        .filter((sub) => sub.assignmentId === unsubmittedTargetAssignment.id)
        .map((sub) => sub.studentId)
    );
    return scope.filter((stu) => {
      if (turnedInIds.has(stu.id)) return false;
      if (effectiveSearch) {
        return `${stu.fullName} ${stu.studentId} ${stu.email}`.toLowerCase().includes(effectiveSearch);
      }
      return true;
    });
  }, [unsubmittedTargetAssignment, students, submissions, effectiveSearch]);

  const counts = useMemo(
    () => ({
      submitted: submissions.filter((s) => !s.checked).length,
      checked: submissions.filter((s) => s.checked).length,
    }),
    [submissions]
  );

  const openDrawer = (submission: Submission, assignment?: Assignment) => {
    setSelectedSub({ submission, assignment });
    setEvalMarks(submission.marks ?? 85);
    setEvalFeedback(submission.feedback || '');
  };

  const handleEvaluate = async (nextStatus: SubmissionEvalStatus) => {
    if (!selectedSub) return;
    setEvalSaving(true);
    try {
      const max = selectedSub.assignment?.maxMarks || 100;
      await evaluateSubmission(selectedSub.submission.id, {
        evaluationStatus: nextStatus,
        marks: Math.min(max, Math.max(0, Number(evalMarks) || 0)),
        feedback: evalFeedback.trim(),
        evaluatedBy: account?.displayName || 'Sir Tatheer',
      });
      setSelectedSub(null);
    } finally {
      setEvalSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Clean Classic Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E5EEFA]">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F274A]">
            Submitted Assignments
          </h2>
          <p className="text-xs text-[#526F99] mt-0.5">
            Manage student project submissions, verify repository links, and review checks.
          </p>
        </div>

        {/* Date Calendar Filter & 3-dot History Tab */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Calendar className="w-3.5 h-3.5 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Filter submissions by issuance date"
              value={assignmentDateFilter}
              onChange={(e) => setAssignmentDateFilter(e.target.value)}
              className={`${inputClass} pl-8 pr-3 py-2 text-xs w-auto bg-white`}
            >
              <option value="all">Filter by Date / Week</option>
              {issuanceDateOptions.map((opt) => (
                <option key={opt.dateText} value={opt.dateText}>
                  {opt.dateText} — {opt.label.split(' (')[0]}
                </option>
              ))}
            </select>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Assignment History Menu"
              title="History &amp; Archives"
              className="p-2 rounded-xl bg-white border border-[#C7D7EE] text-[#0F274A] hover:border-[#1D4ED8] cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-[#DCE7F7] rounded-xl shadow-lg py-1.5 z-30 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setHistoryModalOpen(true);
                  }}
                  className="w-full text-left px-4 py-2.5 font-semibold text-[#0F274A] hover:bg-[#F8FBFF] flex items-center gap-2.5 cursor-pointer"
                >
                  <History className="w-4 h-4 text-[#1D4ED8]" />
                  <span>View Assignment History</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 Action Buttons / Tabs Bar: Submitted, Unsubmitted, Checked */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 rounded-xl bg-white border border-[#DCE7F7]">
          <button
            type="button"
            onClick={() => setMainTab('submitted')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mainTab === 'submitted'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-[#476285]'
            }`}
          >
            Submitted ({counts.submitted})
          </button>
          <button
            type="button"
            onClick={() => setMainTab('unsubmitted')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mainTab === 'unsubmitted'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-[#476285]'
            }`}
          >
            Unsubmitted ({unsubmittedStudents.length})
          </button>
          <button
            type="button"
            onClick={() => setMainTab('checked')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              mainTab === 'checked'
                ? 'bg-[#1D4ED8] text-white'
                : 'text-[#476285]'
            }`}
          >
            Checked ({counts.checked})
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#526F99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student or project…"
            className={`${inputClass} pl-9 text-xs`}
          />
        </div>
      </div>

      {/* Main Content Body */}
      {mainTab === 'unsubmitted' ? (
        !unsubmittedTargetAssignment ? (
          <EmptyState
            icon={UserX}
            title="No assignments found"
            description="Create an assignment first to view unsubmitted students."
          />
        ) : unsubmittedStudents.length === 0 ? (
          <EmptyState
            icon={CheckCircle2}
            title="All students submitted!"
            description={`Every assigned student has turned in their work for "${unsubmittedTargetAssignment.title}".`}
          />
        ) : (
          <div className="bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
            <div className="px-5 py-3.5 bg-[#F8FBFF] border-b border-[#E5EEFA] flex items-center justify-between text-xs">
              <span className="font-semibold text-[#0F274A]">
                Unsubmitted Students for: <span className="text-[#1D4ED8]">{unsubmittedTargetAssignment.title}</span>
              </span>
              <span className="font-mono text-[#526F99]">
                Due {formatShortDate(unsubmittedTargetAssignment.deadlineAt)}
              </span>
            </div>
            <div className="divide-y divide-[#E5EEFA]">
              {unsubmittedStudents.map((stu, idx) => {
                const overdue = isAssignmentDeadlineOver(unsubmittedTargetAssignment);
                return (
                  <div
                    key={stu.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FBFF]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#526F99] w-5 text-right">{idx + 1}.</span>
                      <Avatar
                        src={stu.avatarUrl}
                        name={stu.fullName}
                        size="sm"
                        onClick={() =>
                          setPreviewPhoto({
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
                        <div className="text-xs font-mono text-[#526F99] truncate">
                          {stu.studentId} · {stu.whatsapp}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      status={overdue ? 'overdue' : 'waiting'}
                      labelOverride={overdue ? 'Missing' : 'Pending'}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title={mainTab === 'checked' ? 'No checked submissions yet' : 'No pending submitted assignments'}
          description={
            mainTab === 'checked'
              ? 'Click the Check button on verified student submissions to move them here.'
              : 'All submitted assignments have been checked and verified.'
          }
        />
      ) : (
        <>
          <div className="hidden md:block bg-white border border-[#DCE7F7] rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F8FBFF] border-b border-[#E5EEFA] text-[10.5px] font-mono uppercase tracking-wider text-[#526F99]">
                    <th className="py-3 px-4 font-semibold w-12 text-center">#</th>
                    <th className="py-3 px-5 font-semibold whitespace-nowrap">Student</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Project &amp; Description</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Assignment</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Links</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Score</th>
                    <th className="py-3 px-4 font-semibold whitespace-nowrap">Status</th>
                    <th className="py-3 px-5 text-right font-semibold whitespace-nowrap">Check / Review</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EEFA] text-xs">
                  {rows.map(({ submission, assignment, student }, idx) => {
                    const isChecked = Boolean(submission.checked);
                    return (
                      <tr
                        key={submission.id}
                        className={`relative transition-colors ${
                          isChecked ? 'bg-[#EFF6FF]/75' : 'hover:bg-[#F8FBFF]'
                        }`}
                      >
                        <td className="py-3.5 px-4 font-mono font-bold text-center text-[#526F99]">
                          {idx + 1}
                        </td>

                        <td className="py-3.5 px-5 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              src={student?.avatarUrl}
                              name={submission.studentName}
                              size="sm"
                              onClick={() =>
                                setPreviewPhoto({
                                  src: student?.avatarUrl,
                                  name: submission.studentName,
                                  subtitle: student?.studentId,
                                })
                              }
                            />
                            <div>
                              <div
                                className={`font-semibold ${
                                  isChecked
                                    ? 'line-through decoration-2 decoration-[#1D4ED8] text-[#476285]'
                                    : 'text-[#0F274A]'
                                }`}
                              >
                                {submission.studentName}
                              </div>
                              <div className="font-mono text-[10.5px] text-[#526F99]">
                                {student?.studentId || 'Batch 5'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-[240px]">
                          <div
                            className={`font-semibold truncate ${
                              isChecked
                                ? 'line-through decoration-2 decoration-[#1D4ED8] text-[#476285]'
                                : 'text-[#0F274A]'
                            }`}
                          >
                            {submission.projectTitle}
                            <span className="ml-1.5 font-mono text-[10px] text-[#526F99]">
                              v{submission.version}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#526F99] line-clamp-1 mt-0.5">
                            {submission.projectDescription}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-[#0F274A] font-medium max-w-[175px] truncate">
                            {assignment?.title || 'Project Task'}
                          </div>
                          <div className="text-[10.5px] text-[#526F99]">
                            {formatShortDate(submission.submittedAt)}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            {isSafeExternalUrl(submission.githubUrl) ? (
                              <a
                                href={submission.githubUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#0F274A] hover:text-[#1D4ED8] font-semibold"
                              >
                                <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8]" /> GitHub
                              </a>
                            ) : (
                              <span className="text-[#7D95B5]">—</span>
                            )}
                            {isSafeExternalUrl(submission.liveUrl) ? (
                              <a
                                href={submission.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-semibold"
                              >
                                <Globe className="w-3.5 h-3.5" /> Live
                              </a>
                            ) : null}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 font-mono font-semibold text-[#0F274A] tabular-nums whitespace-nowrap">
                          {typeof submission.marks === 'number'
                            ? `${submission.marks}/${assignment?.maxMarks || 100}`
                            : '—'}
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <StatusBadge
                              status={submission.isLate ? 'late' : submission.evaluationStatus}
                              labelOverride={submission.isLate ? 'Late' : undefined}
                            />
                          </div>
                        </td>

                        <td className="py-3.5 px-5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void toggleSubmissionCheck(submission.id, !isChecked)}
                              aria-label={isChecked ? `Uncheck ${submission.studentName}` : `Check ${submission.studentName}`}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                                isChecked
                                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]'
                                  : 'bg-white text-[#0F274A] border-[#C7D7EE] hover:border-[#1D4ED8]'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isChecked ? 'Checked' : 'Check'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openDrawer(submission, assignment)}
                              className="px-3 py-1.5 text-xs font-semibold text-[#0F274A] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors cursor-pointer"
                            >
                              Review
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="md:hidden space-y-3">
            {rows.map(({ submission, assignment, student }, idx) => {
              const isChecked = Boolean(submission.checked);
              return (
                <div
                  key={submission.id}
                  className={`bg-white border rounded-xl p-4 space-y-3 shadow-xs ${
                    isChecked ? 'border-[#93C5FD] bg-[#EFF6FF]/60' : 'border-[#DCE7F7]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono text-xs font-bold text-[#526F99] shrink-0">#{idx + 1}</span>
                      <Avatar
                        src={student?.avatarUrl}
                        name={submission.studentName}
                        size="sm"
                        onClick={() =>
                          setPreviewPhoto({
                            src: student?.avatarUrl,
                            name: submission.studentName,
                            subtitle: student?.studentId,
                          })
                        }
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-[#0F274A] truncate">{submission.studentName}</div>
                        <div className="text-xs text-[#526F99] truncate">{assignment?.title || 'Project Task'}</div>
                      </div>
                    </div>
                    <StatusBadge
                      status={submission.isLate ? 'late' : submission.evaluationStatus}
                      labelOverride={submission.isLate ? 'Late' : undefined}
                    />
                  </div>

                  <div>
                    <div className="font-semibold text-xs text-[#0F274A]">
                      {submission.projectTitle} <span className="font-mono text-[#526F99]">v{submission.version}</span>
                    </div>
                    <p className="text-xs text-[#526F99] line-clamp-2 mt-0.5">{submission.projectDescription}</p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E5EEFA] text-xs">
                    <div className="flex items-center gap-3">
                      {isSafeExternalUrl(submission.githubUrl) && (
                        <a href={submission.githubUrl} target="_blank" rel="noopener noreferrer" className="text-[#0F274A] font-semibold inline-flex items-center gap-1">
                          <GitBranch className="w-3.5 h-3.5 text-[#1D4ED8]" /> GitHub
                        </a>
                      )}
                      {isSafeExternalUrl(submission.liveUrl) && (
                        <a href={submission.liveUrl} target="_blank" rel="noopener noreferrer" className="text-[#1D4ED8] font-semibold inline-flex items-center gap-1">
                          <Globe className="w-3.5 h-3.5" /> Live
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void toggleSubmissionCheck(submission.id, !isChecked)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border ${
                          isChecked ? 'bg-[#1D4ED8] text-white border-[#1D4ED8]' : 'bg-white text-[#0F274A] border-[#C7D7EE]'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{isChecked ? 'Checked' : 'Check'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDrawer(submission, assignment)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#0F274A] bg-[#EFF6FF] rounded-lg"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Assignment History & Archives Modal (from 3-dot menu) */}
      <Modal
        open={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title="Assignment History &amp; Archives"
        subtitle="Complete chronological log of all historical Batch 5 assignments and issuance weeks."
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
          {sortedAssignments.map((a) => {
            const count = submissions.filter((s) => s.assignmentId === a.id).length;
            return (
              <div
                key={a.id}
                className="p-4 rounded-xl bg-[#F4F7FC] border border-[#DCE7F7] flex items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2 text-[10.5px] font-mono uppercase tracking-wider text-[#1D4ED8]">
                    <span>{a.batchName}</span>
                    <span>·</span>
                    <span>Issued {formatShortDate(a.startAt)}</span>
                  </div>
                  <h4 className="font-display text-sm font-bold text-[#0F274A] mt-0.5">
                    {a.title}
                  </h4>
                  {a.projectName && (
                    <p className="text-xs text-[#526F99]">Topic: {a.projectName}</p>
                  )}
                </div>
                <div className="text-right shrink-0 font-mono text-xs">
                  <div className="font-bold text-[#0F274A]">{count} submissions</div>
                  <div className="text-[#526F99]">Due {formatShortDate(a.deadlineAt)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </Modal>

      {/* Evaluation Drawer */}
      <SlideDrawer
        open={Boolean(selectedSub)}
        onClose={() => setSelectedSub(null)}
        title={selectedSub?.submission.projectTitle || 'Submission Review'}
        subtitle={
          selectedSub
            ? `${selectedSub.submission.studentName} · Submitted ${formatDateTime(selectedSub.submission.submittedAt)}`
            : ''
        }
      >
        {selectedSub && (
          <div className="space-y-6">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E5EEFA]">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#526F99]">
                  Assignment
                </div>
                <div className="text-sm font-semibold text-[#0F274A] mt-0.5">
                  {selectedSub.assignment?.title || 'Student Project'}
                </div>
              </div>
              <StatusBadge status={selectedSub.submission.evaluationStatus} />
            </div>

            <div>
              <div className="text-xs font-semibold text-[#476285] mb-1.5">
                Project Description
              </div>
              <p className="text-sm leading-relaxed text-[#0F274A] whitespace-pre-line">
                {selectedSub.submission.projectDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {isSafeExternalUrl(selectedSub.submission.githubUrl) && (
                <a
                  href={selectedSub.submission.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#F4F7FC] border border-[#C7D7EE] text-xs font-semibold text-[#0F274A] hover:border-[#1D4ED8]"
                >
                  <span className="inline-flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-[#1D4ED8]" />
                    GitHub Repository
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#526F99]" />
                </a>
              )}
              {isSafeExternalUrl(selectedSub.submission.liveUrl) && (
                <a
                  href={selectedSub.submission.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#EFF6FF] border border-[#BFDBFE] text-xs font-semibold text-[#1D4ED8]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Live Website
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>

            <div className="pt-4 border-t border-[#E5EEFA] space-y-4">
              <div>
                <label htmlFor="sub-eval-marks" className={labelClass}>
                  Marks (out of {selectedSub.assignment?.maxMarks || 100})
                </label>
                <input
                  id="sub-eval-marks"
                  type="number"
                  min={0}
                  max={selectedSub.assignment?.maxMarks || 100}
                  value={evalMarks}
                  onChange={(e) => setEvalMarks(Number(e.target.value))}
                  className={`${inputClass} w-32 font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="sub-eval-fb" className={labelClass}>
                  Instructor Feedback
                </label>
                <textarea
                  id="sub-eval-fb"
                  rows={4}
                  value={evalFeedback}
                  onChange={(e) => setEvalFeedback(e.target.value)}
                  placeholder="Write constructive feedback for the student…"
                  className={inputClass}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={evalSaving}
                  onClick={() => void handleEvaluate('approved')}
                  className={btnEmeraldClass}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Approve &amp; Save Marks
                </button>
                <button
                  type="button"
                  disabled={evalSaving}
                  onClick={() => void handleEvaluate('reviewed')}
                  className={btnSecondaryClass}
                >
                  Save as Reviewed
                </button>
                <button
                  type="button"
                  disabled={evalSaving}
                  onClick={() => void handleEvaluate('revision_requested')}
                  className="px-4 py-2 text-sm font-semibold text-[#B45309] bg-[#FEF3C7] hover:bg-[#FDE68A] rounded-lg transition-colors cursor-pointer"
                >
                  Request Revision
                </button>
              </div>
            </div>
          </div>
        )}
      </SlideDrawer>

      <ImageLightbox
        open={Boolean(previewPhoto)}
        src={previewPhoto?.src}
        title={previewPhoto?.name || ''}
        subtitle={previewPhoto?.subtitle}
        onClose={() => setPreviewPhoto(null)}
      />
    </div>
  );
}
